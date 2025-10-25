/*
# 修复用户无法删除已发布商品的问题

## 1. 问题描述
用户有时无法删除自己发布的商品，可能的原因：
- RLS 策略只检查 publisher_id，但某些旧商品可能只有 created_by
- 需要同时支持两个字段的检查以确保兼容性

## 2. 解决方案
- 更新删除策略，同时检查 publisher_id 和 created_by 字段
- 确保用户可以删除自己通过任一字段标识的商品
- 管理员仍然可以删除所有商品

## 3. 安全性
- 只允许商品的发布者或管理员删除商品
- 使用 OR 条件确保最大兼容性
*/

-- 删除旧的删除策略
DROP POLICY IF EXISTS "Publishers can delete own products" ON sku;

-- 创建新的删除策略，同时检查 publisher_id 和 created_by
CREATE POLICY "Users can delete own products" ON sku
  FOR DELETE TO authenticated
  USING (
    is_admin(auth.uid()) OR 
    auth.uid() = publisher_id OR 
    auth.uid() = created_by
  );

-- 同时更新更新策略以保持一致性
DROP POLICY IF EXISTS "Publishers can update own products" ON sku;
CREATE POLICY "Users can update own products" ON sku
  FOR UPDATE TO authenticated
  USING (
    is_admin(auth.uid()) OR 
    auth.uid() = publisher_id OR 
    auth.uid() = created_by
  );
