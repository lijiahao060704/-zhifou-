import { supabase } from "./supabase";
import type { Category, SKU, Order, Profile, Conversation, Message, ConversationWithDetails } from "@/types/types";

export const api = {
  // 分类相关
  async getCategories(): Promise<Category[]> {
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("created_at", { ascending: true });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  // 商品相关
  async getAllProducts(): Promise<SKU[]> {
    const { data, error } = await supabase
      .from("sku")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  async getFeaturedProducts(): Promise<SKU[]> {
    const { data, error } = await supabase
      .from("sku")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(8);

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  async getProductsByCategory(categoryId: string): Promise<SKU[]> {
    const { data, error } = await supabase
      .from("sku")
      .select("*")
      .eq("category_id", categoryId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  async getProductBySkuCode(skuCode: string): Promise<SKU | null> {
    const { data, error } = await supabase
      .from("sku")
      .select("*")
      .eq("sku_code", skuCode)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async searchProducts(query: string): Promise<SKU[]> {
    const { data, error } = await supabase
      .from("sku")
      .select("*")
      .or(`name.ilike.%${query}%,description.ilike.%${query}%`)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  // 订单相关
  async getMyOrders(): Promise<Order[]> {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  async getOrderByOrderNo(orderNo: string): Promise<Order | null> {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .eq("order_no", orderNo)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  // 用户相关
  async getProfile(userId: string): Promise<Profile | null> {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async getAllProfiles(): Promise<Profile[]> {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  async updateProfile(userId: string, updates: Partial<Profile>): Promise<Profile | null> {
    const { data, error } = await supabase
      .from("profiles")
      .update(updates)
      .eq("id", userId)
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  // 管理员 - 商品管理
  async createProduct(product: Partial<SKU>): Promise<SKU | null> {
    const { data, error } = await supabase
      .from("sku")
      .insert(product)
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async updateProduct(id: string, updates: Partial<SKU>): Promise<SKU | null> {
    const { data, error } = await supabase
      .from("sku")
      .update(updates)
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async deleteProduct(id: string): Promise<void> {
    const { error } = await supabase.rpc("soft_delete_product", {
      product_id: id
    });

    if (error) throw error;
  },

  async restoreProduct(id: string): Promise<void> {
    const { error } = await supabase.rpc("restore_product", {
      product_id: id
    });

    if (error) throw error;
  },

  // 管理员 - 订单管理
  async getAllOrders(): Promise<Order[]> {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  // 对话相关
  async getOrCreateConversation(productId: string, sellerId: string): Promise<Conversation | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("未登录");

    // 先查询是否已存在对话
    const { data: existing, error: queryError } = await supabase
      .from("conversations")
      .select("*")
      .eq("product_id", productId)
      .eq("buyer_id", user.id)
      .eq("seller_id", sellerId)
      .maybeSingle();

    if (queryError) throw queryError;
    if (existing) return existing;

    // 不存在则创建新对话
    const { data, error } = await supabase
      .from("conversations")
      .insert({
        product_id: productId,
        buyer_id: user.id,
        seller_id: sellerId,
      })
      .select()
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async getMyConversations(): Promise<ConversationWithDetails[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("未登录");

    const { data, error } = await supabase
      .from("conversations")
      .select(`
        *,
        product:sku(*),
        buyer:profiles!conversations_buyer_id_fkey(*),
        seller:profiles!conversations_seller_id_fkey(*)
      `)
      .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
      .order("last_message_at", { ascending: false });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  async getConversationById(conversationId: string): Promise<ConversationWithDetails | null> {
    const { data, error } = await supabase
      .from("conversations")
      .select(`
        *,
        product:sku(*),
        buyer:profiles!conversations_buyer_id_fkey(*),
        seller:profiles!conversations_seller_id_fkey(*)
      `)
      .eq("id", conversationId)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async getMessages(conversationId: string): Promise<Message[]> {
    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  async sendMessage(conversationId: string, content: string): Promise<Message | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("未登录");

    // 发送消息
    const { data: message, error: messageError } = await supabase
      .from("messages")
      .insert({
        conversation_id: conversationId,
        sender_id: user.id,
        content,
      })
      .select()
      .maybeSingle();

    if (messageError) throw messageError;

    // 更新对话的最后消息
    const { error: updateError } = await supabase
      .from("conversations")
      .update({
        last_message: content,
        last_message_at: new Date().toISOString(),
      })
      .eq("id", conversationId);

    if (updateError) throw updateError;

    return message;
  },

  async markMessagesAsRead(conversationId: string): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("未登录");

    const { error } = await supabase
      .from("messages")
      .update({ is_read: true })
      .eq("conversation_id", conversationId)
      .neq("sender_id", user.id)
      .eq("is_read", false);

    if (error) throw error;
  },

  // 获取用户发布的商品
  async getMyPublishedProducts(): Promise<SKU[]> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("未登录");

    const { data, error } = await supabase
      .from("sku")
      .select("*")
      .eq("publisher_id", user.id)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return Array.isArray(data) ? data : [];
  },

  // 身份认证文件上传
  async uploadIdentityVerificationFile(userId: string, file: File): Promise<string> {
    // 验证文件名不包含中文字符
    const chineseRegex = /[\u4e00-\u9fa5]/;
    if (chineseRegex.test(file.name)) {
      throw new Error("文件名不能包含中文字符，请重命名后再上传");
    }

    // 验证文件大小（1MB = 1048576 bytes）
    if (file.size > 1048576) {
      throw new Error("文件大小不能超过 1MB");
    }

    // 生成唯一文件名
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}/${Date.now()}.${fileExt}`;

    // 上传文件
    const { error: uploadError } = await supabase.storage
      .from("app-72yuxjhsd2wx_identity_verification")
      .upload(fileName, file, {
        cacheControl: "3600",
        upsert: false
      });

    if (uploadError) throw uploadError;

    // 获取公开URL
    const { data: { publicUrl } } = supabase.storage
      .from("app-72yuxjhsd2wx_identity_verification")
      .getPublicUrl(fileName);

    return publicUrl;
  },

  // 删除身份认证文件
  async deleteIdentityVerificationFile(fileUrl: string): Promise<void> {
    // 从URL中提取文件路径
    const urlParts = fileUrl.split('/');
    const bucketIndex = urlParts.findIndex(part => part === 'app-72yuxjhsd2wx_identity_verification');
    if (bucketIndex === -1) throw new Error("无效的文件URL");
    
    const filePath = urlParts.slice(bucketIndex + 1).join('/');

    const { error } = await supabase.storage
      .from("app-72yuxjhsd2wx_identity_verification")
      .remove([filePath]);

    if (error) throw error;
  },
};
