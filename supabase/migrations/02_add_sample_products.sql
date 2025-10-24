/*
# 添加示例商品数据

插入各个分类的示例商品，包含热门推荐商品
*/

INSERT INTO sku (sku_code, name, description, price, category_id, is_featured, image_url)
SELECT 
  'SKU-KAOYAN-001',
  '考研数学一对一辅导',
  '资深导师提供考研数学全程辅导，包含高数、线代、概率论三大模块',
  299.00,
  (SELECT id FROM categories WHERE slug = 'kaoyan'),
  true,
  'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=800'
WHERE NOT EXISTS (SELECT 1 FROM sku WHERE sku_code = 'SKU-KAOYAN-001');

INSERT INTO sku (sku_code, name, description, price, category_id, is_featured, image_url)
SELECT 
  'SKU-RESEARCH-001',
  'SCI论文写作指导',
  '专业导师指导SCI论文写作，提供选题、实验设计、数据分析等全方位支持',
  599.00,
  (SELECT id FROM categories WHERE slug = 'research'),
  true,
  'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?w=800'
WHERE NOT EXISTS (SELECT 1 FROM sku WHERE sku_code = 'SKU-RESEARCH-001');

INSERT INTO sku (sku_code, name, description, price, category_id, is_featured, image_url)
SELECT 
  'SKU-INDUSTRY-001',
  '互联网产品经理入门课程',
  '从0到1学习产品经理必备技能，包含需求分析、原型设计、项目管理等',
  399.00,
  (SELECT id FROM categories WHERE slug = 'industry'),
  true,
  'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800'
WHERE NOT EXISTS (SELECT 1 FROM sku WHERE sku_code = 'SKU-INDUSTRY-001');

INSERT INTO sku (sku_code, name, description, price, category_id, is_featured, image_url)
SELECT 
  'SKU-PAINTING-001',
  '水彩画基础入门课程',
  '零基础学习水彩画，掌握基本技法和色彩搭配',
  199.00,
  (SELECT id FROM categories WHERE slug = 'painting'),
  true,
  'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=800'
WHERE NOT EXISTS (SELECT 1 FROM sku WHERE sku_code = 'SKU-PAINTING-001');

INSERT INTO sku (sku_code, name, description, price, category_id, is_featured, image_url)
SELECT 
  'SKU-PHOTO-001',
  '人像摄影技巧提升',
  '学习专业人像摄影技巧，包含构图、用光、后期处理',
  299.00,
  (SELECT id FROM categories WHERE slug = 'photography'),
  true,
  'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?w=800'
WHERE NOT EXISTS (SELECT 1 FROM sku WHERE sku_code = 'SKU-PHOTO-001');

INSERT INTO sku (sku_code, name, description, price, category_id, is_featured, image_url)
SELECT 
  'SKU-HEALTH-001',
  '中医养生调理咨询',
  '专业中医师提供个性化养生调理方案',
  399.00,
  (SELECT id FROM categories WHERE slug = 'health'),
  true,
  'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=800'
WHERE NOT EXISTS (SELECT 1 FROM sku WHERE sku_code = 'SKU-HEALTH-001');

INSERT INTO sku (sku_code, name, description, price, category_id, is_featured, image_url)
SELECT 
  'SKU-FASHION-001',
  '个人形象设计咨询',
  '专业形象顾问提供穿搭建议和形象设计方案',
  499.00,
  (SELECT id FROM categories WHERE slug = 'fashion'),
  true,
  'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800'
WHERE NOT EXISTS (SELECT 1 FROM sku WHERE sku_code = 'SKU-FASHION-001');
