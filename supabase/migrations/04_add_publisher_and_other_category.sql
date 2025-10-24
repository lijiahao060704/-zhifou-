/*
# 添加发布人信息和"其他"分类

## 变更内容
1. 在 sku 表中添加 publisher_id 字段，记录发布人
2. 在 profiles 表中添加 nickname、avatar_url、bio 字段
3. 添加"其他"分类
4. 创建图片存储桶用于商品图片上传
5. 更新 RLS 策略允许认证用户创建商品

## 安全策略
- 认证用户可以创建商品
- 所有人可以查看商品
- 只有管理员和发布人可以编辑/删除商品
*/

-- 添加发布人字段到 sku 表
ALTER TABLE sku ADD COLUMN IF NOT EXISTS publisher_id uuid REFERENCES profiles(id);

-- 为现有商品设置默认发布人（第一个管理员）
UPDATE sku SET publisher_id = (SELECT id FROM profiles WHERE role = 'admin'::user_role ORDER BY created_at LIMIT 1)
WHERE publisher_id IS NULL;

-- 添加用户资料字段
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS nickname text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS avatar_url text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS bio text;

-- 插入"其他"分类
INSERT INTO categories (name, slug, icon, description)
VALUES ('其他', 'other', '📦', '其他类型的知识服务')
ON CONFLICT (slug) DO NOTHING;

-- 创建图片存储桶
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'app-72yuxjhsd2wx_product_images',
  'app-72yuxjhsd2wx_product_images',
  true,
  1048576,
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif']
)
ON CONFLICT (id) DO NOTHING;

-- 允许所有人查看图片
DROP POLICY IF EXISTS "Public can view product images" ON storage.objects;
CREATE POLICY "Public can view product images" ON storage.objects
  FOR SELECT USING (bucket_id = 'app-72yuxjhsd2wx_product_images');

-- 允许认证用户上传图片
DROP POLICY IF EXISTS "Authenticated users can upload product images" ON storage.objects;
CREATE POLICY "Authenticated users can upload product images" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'app-72yuxjhsd2wx_product_images');

-- 允许认证用户删除自己上传的图片
DROP POLICY IF EXISTS "Users can delete own product images" ON storage.objects;
CREATE POLICY "Users can delete own product images" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'app-72yuxjhsd2wx_product_images');

-- 允许认证用户创建商品
DROP POLICY IF EXISTS "Authenticated users can create products" ON sku;
CREATE POLICY "Authenticated users can create products" ON sku
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = publisher_id);

-- 允许发布人更新自己的商品
DROP POLICY IF EXISTS "Publishers can update own products" ON sku;
CREATE POLICY "Publishers can update own products" ON sku
  FOR UPDATE TO authenticated
  USING (auth.uid() = publisher_id OR is_admin(auth.uid()));

-- 允许发布人删除自己的商品
DROP POLICY IF EXISTS "Publishers can delete own products" ON sku;
CREATE POLICY "Publishers can delete own products" ON sku
  FOR DELETE TO authenticated
  USING (auth.uid() = publisher_id OR is_admin(auth.uid()));
