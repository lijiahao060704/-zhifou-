import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/db/api";
import type { Order } from "@/types/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function MyOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      setLoading(true);
      const data = await api.getMyOrders();
      setOrders(data);
    } catch (error) {
      console.error("加载订单失败:", error);
      toast.error("加载订单失败，请刷新页面重试");
    } finally {
      setLoading(false);
    }
  };

  const getStatusText = (status: string) => {
    const statusMap: Record<string, string> = {
      pending: '待支付',
      paid: '已支付',
      shipped: '已发货',
      completed: '已完成',
      cancelled: '已取消',
      refunded: '已退款'
    };
    return statusMap[status] || status;
  };

  const getStatusColor = (status: string) => {
    const colorMap: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      paid: 'bg-green-100 text-green-800',
      shipped: 'bg-blue-100 text-blue-800',
      completed: 'bg-gray-100 text-gray-800',
      cancelled: 'bg-red-100 text-red-800',
      refunded: 'bg-orange-100 text-orange-800'
    };
    return colorMap[status] || 'bg-gray-100 text-gray-800';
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
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">我的订单</h1>

        {orders.length === 0 ? (
          <Card>
            <CardContent className="py-20 text-center">
              <p className="text-xl text-gray-500 mb-4">暂无订单</p>
              <Button asChild>
                <Link to="/products">去购物</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <Card key={order.id} className="hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-lg">订单号: {order.order_no}</CardTitle>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(order.status)}`}>
                      {getStatusText(order.status)}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500">
                    {new Date(order.created_at).toLocaleString('zh-CN')}
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-4">
                    <img
                      src={order.sku_snapshot.image_url || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=200'}
                      alt={order.sku_snapshot.name}
                      className="w-24 h-24 object-cover rounded"
                    />
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 mb-1">
                        {order.sku_snapshot.name}
                      </h3>
                      <p className="text-sm text-gray-600 mb-2">
                        数量: {order.quantity}
                      </p>
                      <p className="text-lg font-bold text-blue-600">
                        ¥{order.total_amount.toFixed(2)}
                      </p>
                    </div>
                    <div className="flex flex-col justify-center gap-2">
                      <Button asChild>
                        <Link to={`/order/${order.order_no}`}>查看详情</Link>
                      </Button>
                      {order.status === 'pending' && (
                        <Button variant="outline" asChild>
                          <Link to={`/order/${order.order_no}`}>去支付</Link>
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
