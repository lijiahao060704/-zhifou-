import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/db/api";
import type { Category, SKU } from "@/types/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function Home() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<SKU[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [cats, products] = await Promise.all([
        api.getCategories(),
        api.getFeaturedProducts()
      ]);
      setCategories(cats);
      setFeaturedProducts(products);
    } catch (error) {
      console.error("加载数据失败:", error);
      toast.error("加载数据失败，请刷新页面重试");
    } finally {
      setLoading(false);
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
    <div className="min-h-screen bg-gray-50">
      {/* Category Navigation Bar */}
      <section className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center gap-8 overflow-x-auto">
            <Link
              to="/products"
              className="text-gray-700 hover:text-blue-600 transition-colors whitespace-nowrap font-medium"
            >
              全部
            </Link>
            <Link
              to="/ai-chat"
              className="text-gray-700 hover:text-blue-600 transition-colors whitespace-nowrap font-medium"
            >
              AI问答
            </Link>
            {categories.map((category) => (
              <Link
                key={category.id}
                to={`/category/${category.slug}`}
                className="text-gray-700 hover:text-blue-600 transition-colors whitespace-nowrap font-medium"
              >
                {category.name}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Hero Banner */}
      <section className="bg-gradient-to-r from-slate-700 via-slate-600 to-slate-500 text-white">
        <div className="max-w-7xl mx-auto px-4 py-32">
          <div className="max-w-2xl">
            <h1 className="text-5xl font-bold mb-6">分享知识，创造价值</h1>
            <p className="text-xl mb-8 text-gray-200">在这里，每个人都可以成为知识的传播者</p>
            <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white" asChild>
              <Link to="/products">立即探索</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Category Icons Section */}
      <section className="py-12 px-4 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-4 md:grid-cols-8 gap-8">
            {categories.map((category) => (
              <Link
                key={category.id}
                to={`/category/${category.slug}`}
                className="flex flex-col items-center group"
              >
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 flex items-center justify-center mb-3 group-hover:shadow-lg transition-all duration-300 group-hover:scale-110">
                  <span className="text-3xl">{category.icon}</span>
                </div>
                <div className="text-sm font-medium text-gray-700 text-center group-hover:text-blue-600 transition-colors">
                  {category.name}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products Section */}
      <section className="py-12 px-4 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="flex justify-between items-center mb-8">
            <h2 className="text-2xl font-bold text-gray-900">热门知识服务</h2>
            <Link to="/products" className="text-blue-600 hover:text-blue-700 text-sm font-medium">
              查看更多 →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProducts.map((product) => (
              <Card key={product.id} className="hover:shadow-xl transition-shadow duration-300 overflow-hidden">
                <CardHeader className="p-0">
                  <div className="aspect-video w-full overflow-hidden">
                    <img
                      src={product.image_url || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800'}
                      alt={product.name}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                </CardHeader>
                <CardContent className="p-4">
                  <CardTitle className="text-base mb-2 line-clamp-1">{product.name}</CardTitle>
                  <CardDescription className="line-clamp-2 text-sm mb-3">
                    {product.description || '暂无描述'}
                  </CardDescription>
                  <div className="text-xl font-bold text-red-600">
                    ¥{product.price.toFixed(2)}
                  </div>
                </CardContent>
                <CardFooter className="p-4 pt-0">
                  <Button className="w-full" size="sm" asChild>
                    <Link to={`/product/${product.sku_code}`}>查看详情</Link>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
