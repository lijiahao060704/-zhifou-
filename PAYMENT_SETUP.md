# 微信支付配置说明

本平台已集成微信支付功能。如需启用真实支付，请按以下步骤配置：

## 配置步骤

### 1. 获取微信支付商户信息

访问微信支付商户平台（https://pay.weixin.qq.com/），获取以下信息：
- 商户号（MERCHANT_ID）
- 应用ID（MERCHANT_APP_ID）
- 商户证书序列号（MCH_CERT_SERIAL_NO）
- 商户私钥（MCH_PRIVATE_KEY）

### 2. 配置环境变量

使用 Supabase 的 Edge Functions 环境变量功能，添加以下配置：

```bash
MERCHANT_ID=你的商户号
MERCHANT_APP_ID=你的应用ID
MCH_CERT_SERIAL_NO=你的证书序列号
MCH_PRIVATE_KEY=你的商户私钥（完整的PEM格式）
```

### 3. 当前状态

- Edge Function 已创建：`create_wechat_payment`
- 如果未配置上述环境变量，系统将返回占位符支付链接
- 配置完成后，用户将能够通过微信扫码完成真实支付

## 测试流程

1. 用户浏览商品并点击"立即购买"
2. 系统创建订单并生成支付二维码
3. 用户使用微信扫码支付
4. 支付完成后订单状态自动更新

## 注意事项

- 请妥善保管商户私钥，不要泄露
- 建议在生产环境中配置真实的支付回调地址
- 测试时可以使用微信支付的沙箱环境
