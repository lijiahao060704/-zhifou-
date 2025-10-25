/*
# 同步商品所有权字段

## 1. 问题描述
确保所有商品的 publisher_id 和 created_by 字段保持一致，避免删除权限问题

## 2. 数据修复
- 将 created_by 复制到 publisher_id（如果 publisher_id 为空）
- 将 publisher_id 复制到 created_by（如果 created_by 为空）
- 确保两个字段都有值

## 3. 注意事项
- 只更新缺失的字段，不覆盖已有数据
- 如果两个字段都为空，设置为第一个管理员
*/

-- 如果 publisher_id 为空但 created_by 有值，复制 created_by 到 publisher_id
UPDATE sku 
SET publisher_id = created_by 
WHERE publisher_id IS NULL AND created_by IS NOT NULL;

-- 如果 created_by 为空但 publisher_id 有值，复制 publisher_id 到 created_by
UPDATE sku 
SET created_by = publisher_id 
WHERE created_by IS NULL AND publisher_id IS NOT NULL;

-- 如果两个字段都为空，设置为第一个管理员
UPDATE sku 
SET 
  publisher_id = (SELECT id FROM profiles WHERE role = 'admin'::user_role ORDER BY created_at LIMIT 1),
  created_by = (SELECT id FROM profiles WHERE role = 'admin'::user_role ORDER BY created_at LIMIT 1)
WHERE publisher_id IS NULL AND created_by IS NULL;
