import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/db/api";
import { SKU, Profile as ProfileType } from "@/types/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Package, MessageCircle, ShoppingBag, Loader2, Plus, Trash2, User, Star, Save, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "miaoda-auth-react";

export default function Profile() {
  const { user } = useAuth();
  const [myProducts, setMyProducts] = useState<SKU[]>([]);
  const [profile, setProfile] = useState<ProfileType | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  
  // 个人资料表单状态
  const [formData, setFormData] = useState({
    education: "",
    age: "",
    expertise: "",
    certificates: "",
    experience: "",
    identity_verification: ""
  });

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [productsData, profileData] = await Promise.all([
        api.getMyPublishedProducts(),
        user ? api.getProfile(user.id) : Promise.resolve(null)
      ]);
      setMyProducts(productsData);
      setProfile(profileData);
      
      // 初始化表单数据
      if (profileData) {
        setFormData({
          education: profileData.education || "",
          age: profileData.age?.toString() || "",
          expertise: profileData.expertise || "",
          certificates: profileData.certificates || "",
          experience: profileData.experience || "",
          identity_verification: profileData.identity_verification || ""
        });
      }
    } catch (error) {
      console.error("加载数据失败:", error);
      toast.error("加载数据失败");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProduct = async (productId: string, productName: string) => {
    try {
      setDeleting(productId);
      await api.deleteProduct(productId);
      toast.success(`已删除商品：${productName}`);
      setMyProducts(myProducts.filter(p => p.id !== productId));
    } catch (error) {
      console.error("删除商品失败:", error);
      toast.error("删除商品失败，请重试");
    } finally {
      setDeleting(null);
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    
    try {
      setSaving(true);
      
      // 验证年龄
      const age = formData.age ? parseInt(formData.age) : null;
      if (formData.age && (isNaN(age as number) || (age as number) < 0 || (age as number) > 150)) {
        toast.error("请输入有效的年龄（0-150）");
        return;
      }
      
      const updates = {
        education: formData.education || null,
        age: age,
        expertise: formData.expertise || null,
        certificates: formData.certificates || null,
        experience: formData.experience || null,
        identity_verification: formData.identity_verification || null
      };
      
      const updatedProfile = await api.updateProfile(user.id, updates);
      setProfile(updatedProfile);
      toast.success("个人资料保存成功");
    } catch (error) {
      console.error("保存个人资料失败:", error);
      toast.error("保存个人资料失败，请重试");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">个人中心</h1>
          <p className="text-gray-600 mt-2">管理您的发布、订单和对话</p>
        </div>

        <Tabs defaultValue="profile" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 max-w-2xl">
            <TabsTrigger value="profile" className="flex items-center gap-2">
              <User className="h-4 w-4" />
              个人资料
            </TabsTrigger>
            <TabsTrigger value="published" className="flex items-center gap-2">
              <Package className="h-4 w-4" />
              我的发布
            </TabsTrigger>
            <TabsTrigger value="orders" className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" />
              我的订单
            </TabsTrigger>
            <TabsTrigger value="conversations" className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4" />
              我的对话
            </TabsTrigger>
          </TabsList>

          {/* 个人资料标签页 */}
          <TabsContent value="profile" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Star className="h-5 w-5 text-yellow-500" />
                  信用评分
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-gradient-to-r from-yellow-50 to-orange-50 p-6 rounded-lg border border-yellow-200">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-lg font-medium text-gray-700">当前评分</span>
                    <span className="text-4xl font-bold text-yellow-600">
                      {profile?.credit_score || 600}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div 
                      className="bg-gradient-to-r from-yellow-400 to-orange-500 h-3 rounded-full transition-all"
                      style={{ width: `${((profile?.credit_score || 600) / 1000) * 100}%` }}
                    />
                  </div>
                  <p className="text-sm text-gray-600 mt-2">满分1000分</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-blue-500" />
                  身份认证
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-lg border border-blue-200">
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="identity_verification" className="text-base font-medium text-gray-700">
                        认证信息
                      </Label>
                      <p className="text-sm text-gray-500 mt-1 mb-3">
                        请填写您的身份认证信息，例如：身份证号、护照号等（此信息将在商品详情页展示给其他用户）
                      </p>
                      <Textarea
                        id="identity_verification"
                        placeholder="请填写您的身份认证信息"
                        value={formData.identity_verification}
                        onChange={(e) => setFormData({ ...formData, identity_verification: e.target.value })}
                        rows={3}
                        className="bg-white"
                      />
                    </div>
                    <Button 
                      onClick={handleSaveProfile} 
                      disabled={saving}
                      className="w-full"
                    >
                      {saving ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          保存中...
                        </>
                      ) : (
                        <>
                          <Save className="mr-2 h-4 w-4" />
                          保存认证信息
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>编辑个人资料</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="education">学历</Label>
                  <Input
                    id="education"
                    placeholder="例如：本科、硕士、博士等"
                    value={formData.education}
                    onChange={(e) => setFormData({ ...formData, education: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="age">年龄</Label>
                  <Input
                    id="age"
                    type="number"
                    placeholder="请输入您的年龄"
                    value={formData.age}
                    onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                    min="0"
                    max="150"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="expertise">擅长领域</Label>
                  <Textarea
                    id="expertise"
                    placeholder="请描述您擅长的领域和技能"
                    value={formData.expertise}
                    onChange={(e) => setFormData({ ...formData, expertise: e.target.value })}
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="certificates">证书资质</Label>
                  <Textarea
                    id="certificates"
                    placeholder="请列出您获得的证书和资质"
                    value={formData.certificates}
                    onChange={(e) => setFormData({ ...formData, certificates: e.target.value })}
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="experience">工作经历</Label>
                  <Textarea
                    id="experience"
                    placeholder="请描述您的工作经历和项目经验"
                    value={formData.experience}
                    onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                    rows={4}
                  />
                </div>

                <Button 
                  onClick={handleSaveProfile} 
                  disabled={saving}
                  className="w-full"
                >
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      保存中...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      保存个人资料
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="published" className="space-y-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">我发布的商品</h2>
              <Link to="/publish">
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  发布新商品
                </Button>
              </Link>
            </div>

            {myProducts.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 mb-4">您还没有发布任何商品</p>
                  <Link to="/publish">
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      立即发布
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {myProducts.map((product) => (
                  <Card key={product.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                    <div className="aspect-video relative overflow-hidden bg-gray-100">
                      {product.image_url ? (
                        <img
                          src={product.image_url}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Package className="h-16 w-16 text-gray-400" />
                        </div>
                      )}
                    </div>
                    <CardHeader>
                      <CardTitle className="line-clamp-2">{product.name}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-gray-600 text-sm line-clamp-2 mb-4">
                        {product.description || "暂无描述"}
                      </p>
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-2xl font-bold text-blue-600">
                          ¥{product.price.toFixed(2)}
                        </span>
                        <Link to={`/product/${product.sku_code}`}>
                          <Button variant="outline" size="sm">
                            查看详情
                          </Button>
                        </Link>
                      </div>
                      <div className="mb-4 text-sm text-gray-500">
                        <p>库存：{product.stock_available}</p>
                        <p>已售：{product.stock_sold}</p>
                      </div>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button 
                            variant="destructive" 
                            size="sm" 
                            className="w-full"
                            disabled={deleting === product.id}
                          >
                            {deleting === product.id ? (
                              <>
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                删除中...
                              </>
                            ) : (
                              <>
                                <Trash2 className="h-4 w-4 mr-2" />
                                删除商品
                              </>
                            )}
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>确认删除商品？</AlertDialogTitle>
                            <AlertDialogDescription>
                              您确定要删除商品「{product.name}」吗？此操作无法撤销。
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>取消</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={() => handleDeleteProduct(product.id, product.name)}
                              className="bg-red-600 hover:bg-red-700"
                            >
                              确认删除
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="orders">
            <Card>
              <CardHeader>
                <CardTitle>我的订单</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <ShoppingBag className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 mb-4">查看您的购买记录</p>
                  <Link to="/my-orders">
                    <Button>查看订单</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="conversations">
            <Card>
              <CardHeader>
                <CardTitle>我的对话</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <MessageCircle className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 mb-4">查看与发布者或购买者的对话</p>
                  <Link to="/conversations">
                    <Button>查看对话</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
