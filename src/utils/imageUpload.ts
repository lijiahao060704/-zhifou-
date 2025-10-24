import { supabase } from "@/db/supabase";

const BUCKET_NAME = "app-72yuxjhsd2wx_product_images";
const MAX_FILE_SIZE = 1 * 1024 * 1024; // 1MB

/**
 * 压缩图片到指定大小以下
 */
async function compressImage(file: File, maxSize: number = MAX_FILE_SIZE): Promise<File> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (e) => {
      const img = new Image();
      img.src = e.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        // 限制最大分辨率为1080p
        const maxDimension = 1920;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = (height / width) * maxDimension;
            width = maxDimension;
          } else {
            width = (width / height) * maxDimension;
            height = maxDimension;
          }
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('无法创建canvas上下文'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        // 尝试不同的质量级别直到文件大小满足要求
        let quality = 0.8;
        const tryCompress = () => {
          canvas.toBlob(
            (blob) => {
              if (!blob) {
                reject(new Error('图片压缩失败'));
                return;
              }

              if (blob.size <= maxSize || quality <= 0.1) {
                // 生成安全的文件名（只包含英文和数字）
                const timestamp = Date.now();
                const randomStr = Math.random().toString(36).substring(2, 8);
                const safeFileName = `product_${timestamp}_${randomStr}.webp`;
                
                const compressedFile = new File([blob], safeFileName, {
                  type: 'image/webp',
                  lastModified: Date.now(),
                });
                resolve(compressedFile);
              } else {
                quality -= 0.1;
                tryCompress();
              }
            },
            'image/webp',
            quality
          );
        };

        tryCompress();
      };
      img.onerror = () => reject(new Error('图片加载失败'));
    };
    reader.onerror = () => reject(new Error('文件读取失败'));
  });
}

/**
 * 验证文件名是否安全（只包含英文字母和数字）
 */
function sanitizeFileName(fileName: string): string {
  const ext = fileName.split('.').pop() || 'jpg';
  const timestamp = Date.now();
  const randomStr = Math.random().toString(36).substring(2, 8);
  return `product_${timestamp}_${randomStr}.${ext}`;
}

/**
 * 上传图片到Supabase Storage
 */
export async function uploadProductImage(
  file: File,
  onProgress?: (progress: number) => void
): Promise<{ url: string; size: number; compressed: boolean }> {
  try {
    // 验证文件类型
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/avif'];
    if (!allowedTypes.includes(file.type)) {
      throw new Error('不支持的图片格式，请上传 JPEG、PNG、GIF、WEBP 或 AVIF 格式的图片');
    }

    let uploadFile = file;
    let compressed = false;

    // 如果文件超过1MB，自动压缩
    if (file.size > MAX_FILE_SIZE) {
      if (onProgress) onProgress(10);
      uploadFile = await compressImage(file);
      compressed = true;
      if (onProgress) onProgress(50);
    } else {
      // 即使文件小于1MB，也要确保文件名安全
      const safeFileName = sanitizeFileName(file.name);
      uploadFile = new File([file], safeFileName, { type: file.type });
      if (onProgress) onProgress(30);
    }

    // 上传到Supabase Storage
    const filePath = `${Date.now()}_${uploadFile.name}`;
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(filePath, uploadFile, {
        cacheControl: '3600',
        upsert: false
      });

    if (error) {
      throw new Error(`上传失败: ${error.message}`);
    }

    if (onProgress) onProgress(90);

    // 获取公开URL
    const { data: urlData } = supabase.storage
      .from(BUCKET_NAME)
      .getPublicUrl(data.path);

    if (onProgress) onProgress(100);

    return {
      url: urlData.publicUrl,
      size: uploadFile.size,
      compressed
    };
  } catch (error) {
    console.error('图片上传错误:', error);
    throw error;
  }
}

/**
 * 删除图片
 */
export async function deleteProductImage(url: string): Promise<void> {
  try {
    const path = url.split(`${BUCKET_NAME}/`)[1];
    if (!path) return;

    const { error } = await supabase.storage
      .from(BUCKET_NAME)
      .remove([path]);

    if (error) {
      console.error('删除图片失败:', error);
    }
  } catch (error) {
    console.error('删除图片错误:', error);
  }
}
