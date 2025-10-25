import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "@/db/api";
import { ConversationWithDetails, Message } from "@/types/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Send, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "miaoda-auth-react";

export default function ConversationDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [conversation, setConversation] = useState<ConversationWithDetails | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (id) {
      loadConversation();
      loadMessages();
    }
  }, [id]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const loadConversation = async () => {
    try {
      if (!id) return;
      const data = await api.getConversationById(id);
      setConversation(data);
    } catch (error) {
      console.error("加载对话失败:", error);
      toast.error("加载对话失败");
    }
  };

  const loadMessages = async () => {
    try {
      if (!id) return;
      setLoading(true);
      const data = await api.getMessages(id);
      setMessages(data);
      await api.markMessagesAsRead(id);
    } catch (error) {
      console.error("加载消息失败:", error);
      toast.error("加载消息失败");
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !id) return;

    try {
      setSending(true);
      const message = await api.sendMessage(id, newMessage.trim());
      if (message) {
        setMessages([...messages, message]);
        setNewMessage("");
      }
    } catch (error) {
      console.error("发送消息失败:", error);
      toast.error("发送消息失败");
    } finally {
      setSending(false);
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString("zh-CN", {
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!conversation) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">对话不存在</p>
          <Button onClick={() => navigate("/conversations")}>返回对话列表</Button>
        </div>
      </div>
    );
  }

  const otherUser = conversation.buyer_id === user?.id 
    ? conversation.seller 
    : conversation.buyer;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <Button
          variant="ghost"
          onClick={() => navigate("/conversations")}
          className="mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          返回对话列表
        </Button>

        <Card className="mb-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-semibold">
                {otherUser?.nickname?.[0] || otherUser?.phone?.[0] || "用"}
              </div>
              <div>
                <h2 className="text-xl font-bold">
                  {otherUser?.nickname || otherUser?.phone || "未知用户"}
                </h2>
                <p className="text-sm text-gray-500 font-normal">
                  关于商品：{conversation.product?.name || "未知商品"}
                </p>
              </div>
            </CardTitle>
          </CardHeader>
        </Card>

        <Card className="mb-4">
          <CardContent className="p-6">
            <div className="h-[500px] overflow-y-auto mb-4 space-y-4">
              {messages.length === 0 ? (
                <div className="text-center text-gray-500 py-12">
                  暂无消息，开始对话吧
                </div>
              ) : (
                messages.map((message) => {
                  const isMe = message.sender_id === user?.id;
                  return (
                    <div
                      key={message.id}
                      className={`flex ${isMe ? "justify-end" : "justify-start"}`}
                    >
                      <div className={`max-w-[70%] ${isMe ? "order-2" : "order-1"}`}>
                        <div
                          className={`rounded-lg px-4 py-2 ${
                            isMe
                              ? "bg-blue-600 text-white"
                              : "bg-gray-200 text-gray-900"
                          }`}
                        >
                          <p className="break-words">{message.content}</p>
                        </div>
                        <p className={`text-xs text-gray-500 mt-1 ${isMe ? "text-right" : "text-left"}`}>
                          {formatTime(message.created_at)}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSendMessage} className="flex gap-2">
              <Input
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="输入消息..."
                disabled={sending}
              />
              <Button type="submit" disabled={sending || !newMessage.trim()}>
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
