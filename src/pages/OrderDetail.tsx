import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "@/db/api";
import type { Order } from "@/types/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import QRCode from "qrcode";

export default function OrderDetail() {
  const { orderNo } = useParams<{ orderNo: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [qrCodeUrl, setQrCodeUrl] = useState("");

  useEffect(() => {
    loadOrder();
  }, [orderNo]);

  useEffect(() => {
    if (order?.wechat_pay_url) {
      generateQRCode(order.wechat_pay_url);
    }
  }, [order]);

  const loadOrder = async () => {
    try {
      setLoading(true);
      if (!orderNo) return;
      const data = await api.getOrderByOrderNo(orderNo);
      setOrder(data);
    } catch (error) {
      console.error("加载订单失败:", error);
      toast.error("加载订单失败，请刷新页面重试");
    } finally {
      setLoading(false);
    }
  };

  const generateQRCode = async (url: string) => {
    try {
      const qr = await QRCode.toDataURL(url, {
        width: 300,
        margin: 2
      });
      setQrCodeUrl(qr);
    } catch (error) {
      console.error("生成二维码失败:", error);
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
      pending: 'text-yellow-600',
      paid: 'text-green-600',
      shipped: 'text-blue-600',
      completed: 'text-gray-600',
      cancelled: 'text-red-600',
      refunded: 'text-orange-600'
    };
    return colorMap[status] || 'text-gray-600';
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-xl text-gray-500 mb-4">订单不存在</p>
          <Button onClick={() => navigate("/")}>返回首页</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">订单详情</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold text-gray-700 mb-2">订单信息</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">订单号:</span>
                    <span className="font-medium">{order.order_no}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">订单状态:</span>
                    <span className={`font-medium ${getStatusColor(order.status)}`}>
                      {getStatusText(order.status)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">创建时间:</span>
                    <span className="font-medium">
                      {new Date(order.created_at).toLocaleString('zh-CN')}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">商品数量:</span>
                    <span className="font-medium">{order.quantity}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">订单金额:</span>
                    <span className="font-bold text-blue-600 text-lg">
                      ¥{order.total_amount.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-gray-700 mb-2">商品信息</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">商品名称:</span>
                    <span className="font-medium">{order.sku_snapshot.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">商品编码:</span>
                    <span className="font-medium">{order.sku_code}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">单价:</span>
                    <span className="font-medium">¥{order.sku_snapshot.price.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>

            {order.status === 'pending' && order.wechat_pay_url && (
              <div className="border-t pt-6">
                <h3 className="font-semibold text-gray-700 mb-4 text-center">微信扫码支付</h3>
                <div className="flex flex-col items-center">
                  {qrCodeUrl ? (
                    <img src={qrCodeUrl} alt="支付二维码" className="w-64 h-64" />
                  ) : (
                    <div className="w-64 h-64 flex items-center justify-center bg-gray-100 rounded">
                      <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
                    </div>
                  )}
                  <p className="text-sm text-gray-500 mt-4 text-center">
                    请使用微信扫描二维码完成支付
                  </p>
                  <p className="text-xs text-gray-400 mt-2">
                    订单将在30分钟后自动取消
                  </p>
                </div>
              </div>
            )}

            {order.status === 'paid' && (
              <div className="border-t pt-6 text-center">
                <div className="text-green-600 text-lg font-semibold mb-2">✓ 支付成功</div>
                <p className="text-gray-600">感谢您的购买！</p>
              </div>
            )}

            <div className="flex gap-4 justify-center pt-4">
              <Button variant="outline" onClick={() => navigate("/my-orders")}>
                查看我的订单
              </Button>
              <Button onClick={() => navigate("/")}>
                返回首页
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
