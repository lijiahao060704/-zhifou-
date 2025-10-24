/*
# 知识付费咨询平台数据库初始化

## 1. 新建表

### profiles 表
- `id` (uuid, 主键, 引用 auth.users)
- `phone` (text, 唯一)
- `email` (text, 唯一)
- `role` (user_role, 默认: 'user', 非空)
- `created_at` (timestamptz, 默认: now())

### categories 表
- `id` (uuid, 主键, 默认: gen_random_uuid())
- `name` (text, 非空, 唯一)
- `slug` (text, 非空, 唯一)
- `icon` (text)
- `description` (text)
- `created_at` (timestamptz, 默认: now())

### sku 表
- `id` (uuid, 主键, 默认: gen_random_uuid())
- `sku_code` (text, 非空, 唯一)
- `name` (text, 非空)
- `description` (text)
- `price` (numeric(10,2), 非空)
- `image_url` (text)
- `category_id` (uuid, 引用 categories)
- `stock_total` (int, 默认: 999999)
- `stock_available` (int, 默认: 999999)
- `stock_reserved` (int, 默认: 0)
- `stock_sold` (int, 默认: 0)
- `is_featured` (boolean, 默认: false)
- `created_by` (uuid, 引用 auth.users)
- `created_at` (timestamptz, 默认: now())
- `updated_at` (timestamptz, 默认: now())

### orders 表
- `id` (uuid, 主键, 默认: gen_random_uuid())
- `order_no` (text, 唯一, 非空)
- `user_id` (uuid, 引用 auth.users)
- `status` (order_status, 默认: 'pending')
- `wechat_pay_url` (text)
- `sku_code` (text, 引用 sku)
- `quantity` (int, 默认: 1)
- `total_amount` (numeric(12,2), 非空)
- `sku_snapshot` (jsonb, 非空)
- `created_at` (timestamptz, 默认: now())
- `updated_at` (timestamptz, 默认: now())

## 2. 安全策略

### profiles 表
- 启用 RLS
- 管理员拥有完全访问权限
- 用户可以查看和更新自己的资料

### categories 表
- 公开表，所有人可读
- 只有管理员可以修改

### sku 表
- 公开表，所有人可读
- 只有管理员可以修改

### orders 表
- 启用 RLS
- 用户只能查看自己的订单
- 管理员可以查看所有订单
- 只有 Edge Functions 可以修改订单状态

## 3. 辅助函数

- `is_admin()`: 检查用户是否为管理员
- `handle_new_user()`: 处理新用户注册，首位用户自动成为管理员
- `manage_sku_stock()`: 管理库存的原子操作

## 4. 初始数据

插入默认分类数据
*/

CREATE TYPE user_role AS ENUM ('user', 'admin');
CREATE TYPE order_status AS ENUM ('pending', 'paid', 'shipped', 'completed', 'cancelled', 'refunded');

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  phone text UNIQUE,
  email text UNIQUE,
  role user_role DEFAULT 'user'::user_role NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION is_admin(uid uuid)
RETURNS boolean LANGUAGE sql SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = uid AND p.role = 'admin'::user_role
  );
$$;

CREATE POLICY "管理员拥有完全访问权限" ON profiles
  FOR ALL TO authenticated USING (is_admin(auth.uid()));

CREATE POLICY "用户可以查看自己的资料" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "用户可以更新自己的资料" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  user_count int;
BEGIN
  IF OLD.confirmed_at IS NULL AND NEW.confirmed_at IS NOT NULL THEN
    SELECT COUNT(*) INTO user_count FROM profiles;
    INSERT INTO profiles (id, phone, email, role)
    VALUES (
      NEW.id,
      NEW.phone,
      NEW.email,
      CASE WHEN user_count = 0 THEN 'admin'::user_role ELSE 'user'::user_role END
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_confirmed ON auth.users;
CREATE TRIGGER on_auth_user_confirmed
  AFTER UPDATE ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  icon text,
  description text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "所有人可以查看分类" ON categories
  FOR SELECT TO authenticated, anon USING (true);

CREATE POLICY "管理员可以管理分类" ON categories
  FOR ALL TO authenticated USING (is_admin(auth.uid()));

CREATE TABLE IF NOT EXISTS sku (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sku_code text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  price numeric(10,2) NOT NULL,
  image_url text,
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  stock_total int NOT NULL DEFAULT 999999,
  stock_available int NOT NULL DEFAULT 999999,
  stock_reserved int NOT NULL DEFAULT 0,
  stock_sold int NOT NULL DEFAULT 0,
  is_featured boolean DEFAULT false,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE sku
  ADD CONSTRAINT sku_stock_available_nonneg CHECK (stock_available >= 0),
  ADD CONSTRAINT sku_stock_reserved_nonneg CHECK (stock_reserved >= 0),
  ADD CONSTRAINT sku_stock_sold_nonneg CHECK (stock_sold >= 0);

ALTER TABLE sku ENABLE ROW LEVEL SECURITY;

CREATE POLICY "所有人可以查看商品" ON sku
  FOR SELECT TO authenticated, anon USING (true);

CREATE POLICY "管理员可以管理商品" ON sku
  FOR ALL TO authenticated USING (is_admin(auth.uid()));

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_no text UNIQUE NOT NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id),
  status order_status NOT NULL DEFAULT 'pending'::order_status,
  wechat_pay_url text,
  sku_code text REFERENCES sku(sku_code),
  quantity int NOT NULL DEFAULT 1,
  total_amount numeric(12,2) NOT NULL,
  sku_snapshot jsonb NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "用户可以查看自己的订单" ON orders
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "管理员可以查看所有订单" ON orders
  FOR SELECT TO authenticated USING (is_admin(auth.uid()));

CREATE OR REPLACE FUNCTION manage_sku_stock(
  sku_code_in text,
  qty_in int,
  action text
) RETURNS sku
LANGUAGE plpgsql
AS $$
DECLARE
  result sku;
BEGIN
  IF qty_in IS NULL OR qty_in <= 0 THEN
    result := NULL;
    RETURN result;
  END IF;

  IF action = 'order' THEN
    UPDATE sku
    SET stock_available = stock_available - qty_in,
        stock_reserved = stock_reserved + qty_in,
        updated_at = now()
    WHERE sku_code = sku_code_in
      AND stock_available >= qty_in
    RETURNING * INTO result;

  ELSIF action = 'pay_success' THEN
    UPDATE sku
    SET stock_reserved = stock_reserved - qty_in,
        stock_sold = stock_sold + qty_in,
        updated_at = now()
    WHERE sku_code = sku_code_in
      AND stock_reserved >= qty_in
    RETURNING * INTO result;

  ELSIF action = 'pay_cancel' THEN
    UPDATE sku
    SET stock_available = stock_available + qty_in,
        stock_reserved = stock_reserved - qty_in,
        updated_at = now()
    WHERE sku_code = sku_code_in
      AND stock_reserved >= qty_in
    RETURNING * INTO result;

  ELSIF action = 'refund' THEN
    UPDATE sku
    SET stock_available = stock_available + qty_in,
        stock_sold = stock_sold - qty_in,
        updated_at = now()
    WHERE sku_code = sku_code_in
      AND stock_sold >= qty_in
    RETURNING * INTO result;

  ELSE
    result := NULL;
  END IF;

  RETURN result;
END;
$$;

INSERT INTO categories (name, slug, icon, description) VALUES
  ('AI问答', 'ai-qa', '🤖', 'AI智能问答服务'),
  ('考研', 'kaoyan', '🎓', '考研辅导与咨询'),
  ('科研', 'research', '🔬', '科研指导与论文辅导'),
  ('行业知识', 'industry', '💼', '各行业专业知识'),
  ('绘画', 'painting', '🎨', '绘画技巧与艺术指导'),
  ('摄影', 'photography', '📷', '摄影技术与后期处理'),
  ('健康养生', 'health', '💚', '健康养生知识咨询'),
  ('穿搭', 'fashion', '👗', '时尚穿搭建议')
ON CONFLICT (slug) DO NOTHING;
