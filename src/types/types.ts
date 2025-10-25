export type UserRole = 'user' | 'admin';
export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'completed' | 'cancelled' | 'refunded';

export interface Profile {
  id: string;
  phone: string | null;
  email: string | null;
  role: UserRole;
  nickname?: string | null;
  avatar_url?: string | null;
  bio?: string | null;
  credit_score: number;
  education: string | null;
  age: number | null;
  expertise: string | null;
  certificates: string | null;
  experience: string | null;
  identity_verification: string | null;
  created_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  description: string | null;
  created_at: string;
}

export interface SKU {
  id: string;
  sku_code: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  category_id: string | null;
  stock_total: number;
  stock_available: number;
  stock_reserved: number;
  stock_sold: number;
  is_featured: boolean;
  created_by: string | null;
  publisher_id?: string | null;
  is_deleted: boolean;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Order {
  id: string;
  order_no: string;
  user_id: string;
  status: OrderStatus;
  wechat_pay_url: string | null;
  sku_code: string | null;
  quantity: number;
  total_amount: number;
  sku_snapshot: SKU;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  id?: string;
}

export interface Conversation {
  id: string;
  product_id: string;
  buyer_id: string;
  seller_id: string;
  last_message: string | null;
  last_message_at: string;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

export interface ConversationWithDetails extends Conversation {
  product?: SKU;
  buyer?: Profile;
  seller?: Profile;
}
