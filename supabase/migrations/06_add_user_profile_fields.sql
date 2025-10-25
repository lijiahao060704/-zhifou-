/*
# 添加用户个人资料字段

## 1. 修改 profiles 表

添加以下字段：
- `credit_score` (int, 默认: 600) - 信用评分，初始值为600
- `education` (text) - 学历
- `age` (int) - 年龄
- `expertise` (text) - 擅长领域
- `certificates` (text) - 证书
- `experience` (text) - 经历

## 2. 说明

这些字段用于用户个人资料展示和编辑，所有字段都是可选的。
信用评分字段有默认值600，其他字段允许为空。

*/

-- 添加信用评分字段，默认值为600
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS credit_score int DEFAULT 600;

-- 添加学历字段
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS education text;

-- 添加年龄字段
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS age int;

-- 添加擅长领域字段
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS expertise text;

-- 添加证书字段
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS certificates text;

-- 添加经历字段
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS experience text;

-- 为已存在的用户设置默认信用评分
UPDATE profiles SET credit_score = 600 WHERE credit_score IS NULL;
