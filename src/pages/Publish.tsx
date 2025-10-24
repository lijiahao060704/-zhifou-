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
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "miaoda-auth-react";

export default function Publish() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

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
      setCategories(cats);
    } catch (error) {
      console.error("加载分类失败:", error);
      toast.error("加载分类失败");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      toast.error("请输入服务名称");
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
        is_featured: false
      });

      toast.success("发布成功！");
      navigate("/products");
    } catch (error) {
      console.error("发布失败:", error);
      toast.error("发布失败，请重试");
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
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="请输入价格"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">服务描述</Label>
                <Textarea
                  id="description"
                  placeholder="请输入服务描述"
                  rows={6}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="image_url">封面图片链接</Label>
                <Input
                  id="image_url"
                  type="url"
                  placeholder="请输入图片链接（可选）"
                  value={formData.image_url}
                  onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                />
                <p className="text-sm text-gray-500">
                  如不填写，将使用默认图片
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="stock">库存数量</Label>
                <Input
                  id="stock"
                  type="number"
                  min="1"
                  placeholder="请输入库存数量"
                  value={formData.stock_available}
                  onChange={(e) => setFormData({ ...formData, stock_available: e.target.value })}
                />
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
