/*
# 创建对话系统

## 1. 新增表

### conversations 表（对话会话）
- `id` (uuid, 主键)
- `product_id` (uuid, 外键关联 sku 表)
- `buyer_id` (uuid, 外键关联 profiles 表，购买者)
- `seller_id` (uuid, 外键关联 profiles 表，发布者)
- `last_message` (text, 最后一条消息内容)
- `last_message_at` (timestamptz, 最后消息时间)
- `created_at` (timestamptz, 创建时间)
- `updated_at` (timestamptz, 更新时间)

### messages 表（消息记录）
- `id` (uuid, 主键)
- `conversation_id` (uuid, 外键关联 conversations 表)
- `sender_id` (uuid, 外键关联 profiles 表)
- `content` (text, 消息内容)
- `is_read` (boolean, 是否已读)
- `created_at` (timestamptz, 创建时间)

## 2. 安全策略
- 对话参与者可以查看自己的对话
- 对话参与者可以发送消息
- 对话参与者可以查看对话中的消息
- 管理员可以查看所有对话和消息

## 3. 索引
- conversations 表：product_id, buyer_id, seller_id
- messages 表：conversation_id, sender_id, created_at
*/

-- 创建 conversations 表
CREATE TABLE IF NOT EXISTS conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES sku(id) ON DELETE CASCADE,
  buyer_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  seller_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  last_message text,
  last_message_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(product_id, buyer_id, seller_id)
);

-- 创建 messages 表
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  content text NOT NULL,
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_conversations_product_id ON conversations(product_id);
CREATE INDEX IF NOT EXISTS idx_conversations_buyer_id ON conversations(buyer_id);
CREATE INDEX IF NOT EXISTS idx_conversations_seller_id ON conversations(seller_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at DESC);

-- 启用 RLS
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- conversations 表的 RLS 策略
-- 对话参与者可以查看自己的对话
CREATE POLICY "Users can view own conversations" ON conversations
  FOR SELECT TO authenticated
  USING (auth.uid() = buyer_id OR auth.uid() = seller_id OR is_admin(auth.uid()));

-- 购买者可以创建对话
CREATE POLICY "Buyers can create conversations" ON conversations
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = buyer_id);

-- 对话参与者可以更新对话
CREATE POLICY "Participants can update conversations" ON conversations
  FOR UPDATE TO authenticated
  USING (auth.uid() = buyer_id OR auth.uid() = seller_id OR is_admin(auth.uid()));

-- messages 表的 RLS 策略
-- 对话参与者可以查看消息
CREATE POLICY "Participants can view messages" ON messages
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id
      AND (c.buyer_id = auth.uid() OR c.seller_id = auth.uid() OR is_admin(auth.uid()))
    )
  );

-- 对话参与者可以发送消息
CREATE POLICY "Participants can send messages" ON messages
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id
      AND (c.buyer_id = auth.uid() OR c.seller_id = auth.uid())
    )
  );

-- 消息发送者可以更新自己的消息（标记已读）
CREATE POLICY "Users can update own messages" ON messages
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM conversations c
      WHERE c.id = messages.conversation_id
      AND (c.buyer_id = auth.uid() OR c.seller_id = auth.uid() OR is_admin(auth.uid()))
    )
  );

-- 创建更新 updated_at 的触发器函数
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 为 conversations 表创建触发器
DROP TRIGGER IF EXISTS update_conversations_updated_at ON conversations;
CREATE TRIGGER update_conversations_updated_at
  BEFORE UPDATE ON conversations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
