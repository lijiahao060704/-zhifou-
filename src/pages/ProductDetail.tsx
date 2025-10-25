import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "@/db/api";
import { supabase } from "@/db/supabase";
import type { SKU, Profile } from "@/types/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, ShoppingCart, MessageCircle, User } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "miaoda-auth-react";

export default function ProductDetail() {
  const { skuCode } = useParams<{ skuCode: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [product, setProduct] = useState<SKU | null>(null);
  const [publisher, setPublisher] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [loadingPublisher, setLoadingPublisher] = useState(false);

  useEffect(() => {
    loadProduct();
  }, [skuCode]);

  const loadProduct = async () => {
    try {
      setLoading(true);
      if (!skuCode) return;
      const data = await api.getProductBySkuCode(skuCode);
      setProduct(data);
      
      // 加载发布人信息
      if (data?.publisher_id) {
        loadPublisher(data.publisher_id);
      }
    } catch (error) {
      console.error("加载商品失败:", error);
      toast.error("加载商品失败，请刷新页面重试");
    } finally {
      setLoading(false);
    }
  };

  const loadPublisher = async (publisherId: string) => {
    try {
      setLoadingPublisher(true);
      const data = await api.getProfile(publisherId);
      setPublisher(data);
    } catch (error) {
      console.error("加载发布人信息失败:", error);
    } finally {
      setLoadingPublisher(false);
    }
  };

  const handleConsult = async () => {
    if (!user) {
      toast.error("请先登录");
      navigate("/login");
      return;
    }

    if (!product || !product.publisher_id) {
      toast.error("无法获取发布者信息");
      return;
    }

    if (product.publisher_id === user.id) {
      toast.error("不能与自己对话");
      return;
    }

    try {
      // 创建或获取对话
      const conversation = await api.getOrCreateConversation(product.id, product.publisher_id);
      if (conversation) {
        navigate(`/conversation/${conversation.id}`);
      }
    } catch (error) {
      console.error("创建对话失败:", error);
      toast.error("创建对话失败，请重试");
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
      <div className="max-w-6xl mx-auto space-y-6">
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
              <div className="space-y-3">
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
                <Button
                  size="lg"
                  variant="outline"
                  className="w-full"
                  onClick={handleConsult}
                >
                  <MessageCircle className="h-5 w-5 mr-2" />
                  立即咨询
                </Button>
                <div className="text-sm text-gray-500 text-center">
                  购买后将跳转到支付页面
                </div>
              </div>
            </CardContent>
          </div>
        </Card>

        {/* 发布人资料卡片 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              发布人资料
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loadingPublisher ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
              </div>
            ) : publisher ? (
              <div className="space-y-4">
                <div className="flex items-start gap-4">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white text-2xl font-bold">
                    {publisher.email?.[0]?.toUpperCase() || publisher.phone?.[0] || 'U'}
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">
                      {publisher.nickname || publisher.email || publisher.phone || '匿名用户'}
                    </h3>
                    <div className="space-y-1 text-sm text-gray-600">
                      {publisher.email && (
                        <p>邮箱：{publisher.email}</p>
                      )}
                      {publisher.phone && (
                        <p>电话：{publisher.phone}</p>
                      )}
                      {publisher.bio && (
                        <p className="mt-2 text-gray-700">{publisher.bio}</p>
                      )}
                      {!publisher.bio && (
                        <p className="mt-2 text-gray-500 italic">该用户暂未填写个人简介</p>
                      )}
                    </div>
                  </div>
                </div>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="w-full">
                      查看完整资料
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>发布人详细资料</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="flex items-center justify-center">
                        <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white text-4xl font-bold">
                          {publisher.email?.[0]?.toUpperCase() || publisher.phone?.[0] || 'U'}
                        </div>
                      </div>
                      <div className="space-y-3">
                        <div>
                          <label className="text-sm font-medium text-gray-500">用户名</label>
                          <p className="text-base text-gray-900">
                            {publisher.nickname || publisher.email || publisher.phone || '匿名用户'}
                          </p>
                        </div>
                        {publisher.email && (
                          <div>
                            <label className="text-sm font-medium text-gray-500">邮箱</label>
                            <p className="text-base text-gray-900">{publisher.email}</p>
                          </div>
                        )}
                        {publisher.phone && (
                          <div>
                            <label className="text-sm font-medium text-gray-500">电话</label>
                            <p className="text-base text-gray-900">{publisher.phone}</p>
                          </div>
                        )}
                        <div>
                          <label className="text-sm font-medium text-gray-500">角色</label>
                          <p className="text-base text-gray-900">
                            {publisher.role === 'admin' ? '管理员' : '普通用户'}
                          </p>
                        </div>
                        {publisher.bio && (
                          <div>
                            <label className="text-sm font-medium text-gray-500">个人简介</label>
                            <p className="text-base text-gray-900">{publisher.bio}</p>
                          </div>
                        )}
                        <div>
                          <label className="text-sm font-medium text-gray-500">注册时间</label>
                          <p className="text-base text-gray-900">
                            {new Date(publisher.created_at).toLocaleDateString('zh-CN')}
                          </p>
                        </div>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            ) : (
              <p className="text-gray-500 text-center py-8">暂无发布人信息</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
