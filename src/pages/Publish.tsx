import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/db/api";
import type { Category } from "@/types/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Loader2, Upload, X, Image as ImageIcon } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "miaoda-auth-react";
import { uploadProductImage, deleteProductImage } from "@/utils/imageUpload";

export default function Publish() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    category_id: "",
    image_url: "",
    stock_available: "999"
  });

  useEffect(() => {
    if (!user) {
      toast.error("请先登录");
      navigate("/login");
      return;
    }
    loadCategories();
  }, [user, navigate]);

  const loadCategories = async () => {
    try {
      setLoading(true);
      const cats = await api.getCategories();
      // 过滤掉AI问答分类
      const filteredCats = cats.filter(cat => cat.slug !== 'ai-qa');
      setCategories(filteredCats);
    } catch (error) {
      console.error("加载分类失败:", error);
      toast.error("加载分类失败");
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploading(true);
      setUploadProgress(0);

      const result = await uploadProductImage(file, (progress) => {
        setUploadProgress(progress);
      });

      setFormData({ ...formData, image_url: result.url });
      
      if (result.compressed) {
        toast.success(`图片上传成功！已自动压缩至 ${(result.size / 1024).toFixed(2)} KB`);
      } else {
        toast.success("图片上传成功！");
      }
    } catch (error) {
      console.error("图片上传失败:", error);
      toast.error(error instanceof Error ? error.message : "图片上传失败");
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleRemoveImage = async () => {
    if (formData.image_url) {
      try {
        await deleteProductImage(formData.image_url);
        setFormData({ ...formData, image_url: "" });
        toast.success("图片已删除");
      } catch (error) {
        console.error("删除图片失败:", error);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user?.id) {
      toast.error("用户信息获取失败，请重新登录");
      navigate("/login");
      return;
    }

    if (!formData.name.trim()) {
      toast.error("请输入服务名称");
      return;
    }

    if (!formData.description.trim()) {
      toast.error("请输入服务描述");
      return;
    }

    if (formData.description.trim().length < 20) {
      toast.error("服务描述至少需要20个字");
      return;
    }

    if (!formData.price || parseFloat(formData.price) <= 0) {
      toast.error("请输入有效的价格");
      return;
    }

    if (!formData.category_id) {
      toast.error("请选择分类");
      return;
    }

    try {
      setSubmitting(true);

      const skuCode = `SKU-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
      
      await api.createProduct({
        sku_code: skuCode,
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        price: parseFloat(formData.price),
        category_id: formData.category_id,
        image_url: formData.image_url.trim() || null,
        stock_available: parseInt(formData.stock_available) || 999,
        stock_total: parseInt(formData.stock_available) || 999,
        publisher_id: user.id,
        created_by: user.id,
        is_featured: true
      });

      toast.success("发布成功！");
      navigate("/products");
    } catch (error) {
      console.error("发布失败:", error);
      const errorMessage = error instanceof Error ? error.message : "发布失败，请重试";
      toast.error(errorMessage);
    } finally {
      setSubmitting(false);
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
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 py-8 px-4">
      <div className="max-w-3xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">发布知识服务</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name">服务名称 *</Label>
                <Input
                  id="name"
                  placeholder="请输入服务名称"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">分类 *</Label>
                <Select
                  value={formData.category_id}
                  onValueChange={(value) => setFormData({ ...formData, category_id: value })}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="请选择分类" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.icon} {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="price">价格（元）*</Label>
                <Input
                  id="price"
                  type="text"
                  placeholder="请输入价格"
                  value={formData.price}
                  onChange={(e) => {
                    const value = e.target.value;
                    // 只允许输入数字和小数点
                    if (value === '' || /^\d*\.?\d*$/.test(value)) {
                      setFormData({ ...formData, price: value });
                    }
                  }}
                  onBlur={(e) => {
                    // 失去焦点时格式化为两位小数
                    const value = e.target.value;
                    if (value && !isNaN(parseFloat(value))) {
                      const formatted = parseFloat(value).toFixed(2);
                      setFormData({ ...formData, price: formatted });
                    }
                  }}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">
                  服务描述 <span className="text-red-500">*</span>
                  <span className="text-sm text-gray-500 ml-2">
                    (至少20字，当前 {formData.description.length} 字)
                  </span>
                </Label>
                <Textarea
                  id="description"
                  placeholder="请详细描述您的服务内容、特点、适用人群等（至少20字）"
                  rows={6}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className={formData.description.length > 0 && formData.description.length < 20 ? "border-red-500" : ""}
                />
                {formData.description.length > 0 && formData.description.length < 20 && (
                  <p className="text-sm text-red-500">
                    还需要 {20 - formData.description.length} 个字
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label>封面图片</Label>
                {formData.image_url ? (
                  <div className="relative">
                    <img
                      src={formData.image_url}
                      alt="封面预览"
                      className="w-full h-48 object-cover rounded-lg border"
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      className="absolute top-2 right-2"
                      onClick={handleRemoveImage}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-500 transition-colors">
                    <input
                      type="file"
                      id="image-upload"
                      accept="image/jpeg,image/png,image/gif,image/webp,image/avif"
                      onChange={handleImageUpload}
                      disabled={uploading}
                      className="hidden"
                    />
                    <label
                      htmlFor="image-upload"
                      className="cursor-pointer flex flex-col items-center gap-2"
                    >
                      {uploading ? (
                        <>
                          <Loader2 className="h-12 w-12 text-blue-600 animate-spin" />
                          <p className="text-sm text-gray-600">上传中...</p>
                          <Progress value={uploadProgress} className="w-full max-w-xs" />
                        </>
                      ) : (
                        <>
                          <Upload className="h-12 w-12 text-gray-400" />
                          <p className="text-sm text-gray-600">
                            点击上传图片或拖拽图片到此处
                          </p>
                          <p className="text-xs text-gray-500">
                            支持 JPEG、PNG、GIF、WEBP、AVIF 格式，最大 1MB
                          </p>
                          <p className="text-xs text-gray-500">
                            超过 1MB 将自动压缩
                          </p>
                        </>
                      )}
                    </label>
                  </div>
                )}
              </div>

              <div className="flex gap-4 pt-4">
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      发布中...
                    </>
                  ) : (
                    "立即发布"
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate(-1)}
                  disabled={submitting}
                >
                  取消
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
