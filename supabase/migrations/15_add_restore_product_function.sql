/*
# 添加商品恢复功能

## 1. 功能描述
允许管理员恢复已软删除的商品

## 2. 安全性
- 只有管理员可以恢复商品
- 使用 SECURITY DEFINER 确保权限检查

## 3. 实现
创建 restore_product 函数用于恢复已删除的商品
*/

CREATE OR REPLACE FUNCTION restore_product(product_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- 只有管理员可以恢复商品
  IF NOT is_admin(auth.uid()) THEN
    RAISE EXCEPTION '只有管理员可以恢复商品';
  END IF;

  UPDATE sku
  SET 
    is_deleted = false,
    deleted_at = NULL,
    updated_at = now()
  WHERE id = product_id;
END;
$$;
