import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "@/db/api";
import { supabase } from "@/db/supabase";
import type { SKU, Profile } from "@/types/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, ShoppingCart, MessageCircle, User, Star, GraduationCap, Calendar, Award, Briefcase, FileText, ShieldCheck } from "lucide-react";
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
                  <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>发布人详细资料</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-6 py-4">
                      <div className="flex items-center justify-center">
                        <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white text-4xl font-bold">
                          {publisher.email?.[0]?.toUpperCase() || publisher.phone?.[0] || 'U'}
                        </div>
                      </div>
                      
                      {/* 信用评分 */}
                      <div className="bg-gradient-to-r from-yellow-50 to-orange-50 p-4 rounded-lg border border-yellow-200">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Star className="h-5 w-5 text-yellow-600" />
                            <span className="text-sm font-medium text-gray-700">信用评分</span>
                          </div>
                          <div className="text-2xl font-bold text-yellow-600">
                            {publisher.credit_score}
                          </div>
                        </div>
                        <div className="mt-2">
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-gradient-to-r from-yellow-400 to-orange-500 h-2 rounded-full transition-all"
                              style={{ width: `${(publisher.credit_score / 1000) * 100}%` }}
                            />
                          </div>
                          <p className="text-xs text-gray-500 mt-1">满分1000分</p>
                        </div>
                      </div>

                      {/* 基本信息 */}
                      <div className="space-y-3">
                        <h3 className="text-sm font-semibold text-gray-700 border-b pb-2">基本信息</h3>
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
                        {publisher.age && (
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-gray-500" />
                            <div>
                              <label className="text-sm font-medium text-gray-500">年龄</label>
                              <p className="text-base text-gray-900">{publisher.age}岁</p>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* 教育背景 */}
                      {publisher.education && (
                        <div className="space-y-2">
                          <h3 className="text-sm font-semibold text-gray-700 border-b pb-2 flex items-center gap-2">
                            <GraduationCap className="h-4 w-4" />
                            教育背景
                          </h3>
                          <p className="text-base text-gray-900 whitespace-pre-wrap">{publisher.education}</p>
                        </div>
                      )}

                      {/* 擅长领域 */}
                      {publisher.expertise && (
                        <div className="space-y-2">
                          <h3 className="text-sm font-semibold text-gray-700 border-b pb-2 flex items-center gap-2">
                            <Briefcase className="h-4 w-4" />
                            擅长领域
                          </h3>
                          <p className="text-base text-gray-900 whitespace-pre-wrap">{publisher.expertise}</p>
                        </div>
                      )}

                      {/* 证书资质 */}
                      {publisher.certificates && (
                        <div className="space-y-2">
                          <h3 className="text-sm font-semibold text-gray-700 border-b pb-2 flex items-center gap-2">
                            <Award className="h-4 w-4" />
                            证书资质
                          </h3>
                          <p className="text-base text-gray-900 whitespace-pre-wrap">{publisher.certificates}</p>
                        </div>
                      )}

                      {/* 工作经历 */}
                      {publisher.experience && (
                        <div className="space-y-2">
                          <h3 className="text-sm font-semibold text-gray-700 border-b pb-2 flex items-center gap-2">
                            <FileText className="h-4 w-4" />
                            工作经历
                          </h3>
                          <p className="text-base text-gray-900 whitespace-pre-wrap">{publisher.experience}</p>
                        </div>
                      )}

                      {/* 身份认证 */}
                      {publisher.identity_verification && (
                        <div className="space-y-2">
                          <h3 className="text-sm font-semibold text-gray-700 border-b pb-2 flex items-center gap-2">
                            <ShieldCheck className="h-4 w-4" />
                            身份认证
                          </h3>
                          <p className="text-base text-gray-900 whitespace-pre-wrap">{publisher.identity_verification}</p>
                        </div>
                      )}

                      {/* 个人简介 */}
                      {publisher.bio && (
                        <div className="space-y-2">
                          <h3 className="text-sm font-semibold text-gray-700 border-b pb-2">个人简介</h3>
                          <p className="text-base text-gray-900 whitespace-pre-wrap">{publisher.bio}</p>
                        </div>
                      )}

                      <div className="pt-2 border-t">
                        <label className="text-sm font-medium text-gray-500">注册时间</label>
                        <p className="text-base text-gray-900">
                          {new Date(publisher.created_at).toLocaleDateString('zh-CN')}
                        </p>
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
