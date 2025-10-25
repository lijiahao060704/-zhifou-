/*
# 添加身份认证字段

## 说明
为用户个人资料表添加身份认证字段，用于存储用户的身份认证信息。

## 变更内容
1. 新增字段
   - `identity_verification` (text, nullable) - 身份认证信息

## 安全性
- 无需修改 RLS 策略，继承现有的 profiles 表权限设置
*/

-- 添加身份认证字段
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS identity_verification text;

-- 添加注释
COMMENT ON COLUMN profiles.identity_verification IS '身份认证信息';
