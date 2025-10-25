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
import { Package, MessageCircle, ShoppingBag, Loader2, Plus, Trash2, User, Star, Save, ShieldCheck, Upload, X, FileText } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "miaoda-auth-react";

export default function Profile() {
  const { user } = useAuth();
  const [myProducts, setMyProducts] = useState<SKU[]>([]);
  const [profile, setProfile] = useState<ProfileType | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  
  // 个人资料表单状态
  const [formData, setFormData] = useState({
    nickname: "",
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
          nickname: profileData.nickname || "",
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
      const errorMessage = error instanceof Error ? error.message : "删除商品失败";
      
      // 提供更友好的错误提示
      if (errorMessage.includes("permission") || errorMessage.includes("policy")) {
        toast.error("没有权限删除该商品，请确认您是商品的发布者");
      } else if (errorMessage.includes("foreign key") || errorMessage.includes("constraint")) {
        toast.error("该商品已有订单，无法删除");
      } else {
        toast.error(`删除失败：${errorMessage}`);
      }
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
        nickname: formData.nickname || null,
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

  // 处理身份认证文件上传
  const handleIdentityFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user) return;

    try {
      setUploading(true);

      // 上传文件并获取URL
      const fileUrl = await api.uploadIdentityVerificationFile(user.id, file);

      // 如果已有旧文件，先删除
      if (profile?.identity_verification) {
        try {
          await api.deleteIdentityVerificationFile(profile.identity_verification);
        } catch (error) {
          console.error("删除旧文件失败:", error);
        }
      }

      // 更新数据库中的文件URL
      const updatedProfile = await api.updateProfile(user.id, {
        identity_verification: fileUrl
      });

      setProfile(updatedProfile);
      setFormData({ ...formData, identity_verification: fileUrl });
      toast.success("身份认证文件上传成功");
    } catch (error: unknown) {
      console.error("上传文件失败:", error);
      const errorMessage = error instanceof Error ? error.message : "上传文件失败，请重试";
      toast.error(errorMessage);
    } finally {
      setUploading(false);
      // 清空input，允许重新上传同一文件
      event.target.value = "";
    }
  };

  // 删除身份认证文件
  const handleDeleteIdentityFile = async () => {
    if (!user || !profile?.identity_verification) return;

    try {
      setUploading(true);

      // 删除存储中的文件
      await api.deleteIdentityVerificationFile(profile.identity_verification);

      // 更新数据库
      const updatedProfile = await api.updateProfile(user.id, {
        identity_verification: null
      });

      setProfile(updatedProfile);
      setFormData({ ...formData, identity_verification: "" });
      toast.success("身份认证文件已删除");
    } catch (error) {
      console.error("删除文件失败:", error);
      toast.error("删除文件失败，请重试");
    } finally {
      setUploading(false);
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
                      <Label className="text-base font-medium text-gray-700">
                        认证文件
                      </Label>
                      <p className="text-sm text-gray-500 mt-1 mb-3">
                        请上传身份证、护照等证件照片（支持 JPG、PNG、WEBP、PDF 格式，文件大小不超过 1MB，文件名不能包含中文字符）
                      </p>
                      
                      {profile?.identity_verification ? (
                        <div className="space-y-3">
                          {/* 显示已上传的文件 */}
                          <div className="bg-white p-4 rounded-lg border border-gray-200">
                            {profile.identity_verification.match(/\.(jpg|jpeg|png|webp)$/i) ? (
                              <img 
                                src={profile.identity_verification} 
                                alt="身份认证文件" 
                                className="max-w-full h-auto rounded-lg"
                              />
                            ) : (
                              <div className="flex items-center gap-3 text-gray-700">
                                <FileText className="h-8 w-8" />
                                <span className="text-sm">已上传认证文件</span>
                              </div>
                            )}
                          </div>
                          
                          {/* 删除按钮 */}
                          <Button 
                            onClick={handleDeleteIdentityFile}
                            disabled={uploading}
                            variant="destructive"
                            className="w-full"
                          >
                            {uploading ? (
                              <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                删除中...
                              </>
                            ) : (
                              <>
                                <X className="mr-2 h-4 w-4" />
                                删除认证文件
                              </>
                            )}
                          </Button>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {/* 文件上传区域 */}
                          <div className="relative">
                            <input
                              type="file"
                              id="identity-file-upload"
                              accept="image/jpeg,image/jpg,image/png,image/webp,application/pdf"
                              onChange={handleIdentityFileUpload}
                              disabled={uploading}
                              className="hidden"
                            />
                            <label
                              htmlFor="identity-file-upload"
                              className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${
                                uploading 
                                  ? "border-gray-300 bg-gray-50 cursor-not-allowed" 
                                  : "border-blue-300 bg-white hover:bg-blue-50"
                              }`}
                            >
                              {uploading ? (
                                <>
                                  <Loader2 className="h-8 w-8 text-blue-500 animate-spin mb-2" />
                                  <span className="text-sm text-gray-500">上传中...</span>
                                </>
                              ) : (
                                <>
                                  <Upload className="h-8 w-8 text-blue-500 mb-2" />
                                  <span className="text-sm text-gray-700 font-medium">点击上传认证文件</span>
                                  <span className="text-xs text-gray-500 mt-1">支持 JPG、PNG、WEBP、PDF</span>
                                </>
                              )}
                            </label>
                          </div>
                        </div>
                      )}
                    </div>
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
                  <Label htmlFor="nickname">昵称</Label>
                  <Input
                    id="nickname"
                    placeholder="请输入您的昵称"
                    value={formData.nickname}
                    onChange={(e) => setFormData({ ...formData, nickname: e.target.value })}
                  />
                </div>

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
