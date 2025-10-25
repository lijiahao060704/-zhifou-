/*
# 添加昵称字段到个人资料表

## 说明
为个人资料表添加昵称字段，允许用户设置自己的显示名称。

## 变更内容
1. 添加字段
   - `nickname` (text) - 用户昵称，可选字段
*/

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS nickname text;
