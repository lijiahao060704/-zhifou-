import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "@/db/api";
import { supabase } from "@/db/supabase";
import type { SKU } from "@/types/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "miaoda-auth-react";

export default function ProductDetail() {
  const { skuCode } = useParams<{ skuCode: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [product, setProduct] = useState<SKU | null>(null);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);

  useEffect(() => {
    loadProduct();
  }, [skuCode]);

  const loadProduct = async () => {
    try {
      setLoading(true);
      if (!skuCode) return;
      const data = await api.getProductBySkuCode(skuCode);
      setProduct(data);
    } catch (error) {
      console.error("加载商品失败:", error);
      toast.error("加载商品失败，请刷新页面重试");
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = async () => {
    if (!user) {
      toast.error("请先登录");
      navigate("/login");
      return;
    }

    if (!product) return;

    try {
      setPurchasing(true);
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        toast.error("请先登录");
        navigate("/login");
        return;
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create_wechat_payment`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${session.access_token}`
          },
          body: JSON.stringify({
            sku_code: product.sku_code,
            quantity: 1
          })
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || "创建订单失败");
      }

      const result = await response.json();
      
      if (result.success && result.order_no) {
        toast.success("订单创建成功");
        navigate(`/order/${result.order_no}`);
      } else {
        throw new Error("创建订单失败");
      }
    } catch (error) {
      console.error("购买失败:", error);
      toast.error("购买失败，请重试");
    } finally {
      setPurchasing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-xl text-gray-500 mb-4">商品不存在</p>
          <Button onClick={() => navigate("/")}>返回首页</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        <Card className="overflow-hidden">
          <div className="grid md:grid-cols-2 gap-8">
            <div className="aspect-square w-full overflow-hidden">
              <img
                src={product.image_url || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800'}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            </div>
            <CardContent className="p-8">
              <h1 className="text-3xl font-bold text-gray-900 mb-4">{product.name}</h1>
              <div className="text-4xl font-bold text-blue-600 mb-6">
                ¥{product.price.toFixed(2)}
              </div>
              <div className="prose prose-sm mb-8">
                <p className="text-gray-700 whitespace-pre-wrap">
                  {product.description || '暂无描述'}
                </p>
              </div>
              <div className="space-y-4">
                <Button
                  size="lg"
                  className="w-full"
                  onClick={handlePurchase}
                  disabled={purchasing}
                >
                  {purchasing ? (
                    <>
                      <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                      处理中...
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="h-5 w-5 mr-2" />
                      立即购买
                    </>
                  )}
                </Button>
                <div className="text-sm text-gray-500 text-center">
                  购买后将跳转到支付页面
                </div>
              </div>
            </CardContent>
          </div>
        </Card>
      </div>
    </div>
  );
}
