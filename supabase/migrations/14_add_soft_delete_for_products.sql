/*
# 为商品添加软删除功能

## 1. 问题描述
用户无法删除已有订单的商品，因为 orders 表的外键约束设置为 NO ACTION。
直接删除会导致订单数据丢失，这是不可接受的。

## 2. 解决方案
实现软删除机制：
- 添加 deleted_at 字段标记商品是否被删除
- 添加 is_deleted 字段用于快速查询
- 修改查询逻辑，默认不显示已删除的商品
- 保留订单数据的完整性

## 3. 变更内容
- 在 sku 表添加 deleted_at 和 is_deleted 字段
- 创建索引提高查询性能
- 更新 RLS 策略，隐藏已删除的商品（管理员除外）

## 4. 优势
- 保护订单历史数据
- 允许用户"删除"自己的商品
- 管理员可以查看和恢复已删除的商品
- 符合数据审计要求
*/

-- 添加软删除字段
ALTER TABLE sku ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
ALTER TABLE sku ADD COLUMN IF NOT EXISTS is_deleted boolean DEFAULT false NOT NULL;

-- 创建索引提高查询性能
CREATE INDEX IF NOT EXISTS idx_sku_is_deleted ON sku(is_deleted) WHERE is_deleted = false;

-- 更新现有数据
UPDATE sku SET is_deleted = false WHERE is_deleted IS NULL;

-- 更新查询策略，默认隐藏已删除的商品
DROP POLICY IF EXISTS "所有人可以查看商品" ON sku;
CREATE POLICY "所有人可以查看未删除的商品" ON sku
  FOR SELECT TO authenticated, anon
  USING (is_deleted = false OR is_admin(auth.uid()));

-- 创建软删除函数
CREATE OR REPLACE FUNCTION soft_delete_product(product_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE sku
  SET 
    is_deleted = true,
    deleted_at = now(),
    updated_at = now()
  WHERE id = product_id
  AND (auth.uid() = publisher_id OR auth.uid() = created_by OR is_admin(auth.uid()));
END;
$$;
