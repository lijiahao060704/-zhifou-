/*
# 创建身份认证文件存储桶

## 说明
为身份认证功能创建专用的存储桶，用于存储用户上传的身份证、护照等证件文件。

## 变更内容
1. 创建存储桶
   - 名称：app-72yuxjhsd2wx_identity_verification
   - 公开访问：是（允许查看已上传的认证文件）
   - 文件大小限制：1MB
   - 允许的文件类型：图片和PDF

2. 安全策略
   - 用户只能上传自己的认证文件
   - 所有人可以查看已上传的认证文件
   - 用户可以删除自己的认证文件
*/

-- 创建存储桶
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'app-72yuxjhsd2wx_identity_verification',
  'app-72yuxjhsd2wx_identity_verification',
  true,
  1048576,
  ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO NOTHING;

-- 允许认证用户上传自己的文件
CREATE POLICY "Users can upload their own identity files"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'app-72yuxjhsd2wx_identity_verification' AND
  (storage.foldername(name))[1] = auth.uid()::text
);

-- 允许所有人查看已上传的文件
CREATE POLICY "Anyone can view identity files"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'app-72yuxjhsd2wx_identity_verification');

-- 允许用户删除自己的文件
CREATE POLICY "Users can delete their own identity files"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'app-72yuxjhsd2wx_identity_verification' AND
  (storage.foldername(name))[1] = auth.uid()::text
);
