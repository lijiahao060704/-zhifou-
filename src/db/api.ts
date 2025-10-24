import { supabase } from "./supabase";
import type { Category, SKU, Order, Profile } from "@/types/types";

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
      .eq("is_featured", true)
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
    const { error } = await supabase
      .from("sku")
      .delete()
      .eq("id", id);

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
};
