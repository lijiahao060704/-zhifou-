import { createClient } from "jsr:@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const supabase = createClient(supabaseUrl, supabaseKey);

const MCH_API_V3_KEY = Deno.env.get("MCH_APIV3_KEY");
const WECHAT_PAY_PUBLIC_KEY = Deno.env.get("WECHAT_PAY_PUBLIC_KEY");

// 导入微信平台公钥
async function importWechatPlatformPublicKey(pem: string): Promise<CryptoKey> {
  const header = "-----BEGIN PUBLIC KEY-----";
  const footer = "-----END PUBLIC KEY-----";
  const b64 = pem.replace(/\r?\n/g, "\n").split(header).pop()?.split(footer)[0]?.replace(/\s+/g, "") ?? "";
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return crypto.subtle.importKey("spki", bytes, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
}

// v3 验签：RSASSA-PKCS1-v1_5 + SHA-256  over `${ts}\n${nonce}\n${body}\n`
async function verifyV3(ts: string, nonce: string, body: string, sigB64: string): Promise<boolean> {
  if (!WECHAT_PAY_PUBLIC_KEY) return false;
  const signStr = `${ts}\n${nonce}\n${body}\n`;
  const pubKey = await importWechatPlatformPublicKey(WECHAT_PAY_PUBLIC_KEY);
  const sigBin = atob(sigB64);
  const sig = new Uint8Array(sigBin.length);
  for (let i = 0; i < sigBin.length; i++) sig[i] = sigBin.charCodeAt(i);
  return await crypto.subtle.verify({ name: "RSASSA-PKCS1-v1_5" }, pubKey, sig, new TextEncoder().encode(signStr));
}

// 解密 resource（AES-256-GCM）
function b64decode(input: string): Uint8Array {
  const bin = atob(input);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function decryptResource(apiV3Key: string, aad: string, nonce: string, ciphertextB64: string): Promise<string> {
  if (!apiV3Key || apiV3Key.length !== 32) throw new Error("invalid api v3 key");
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(apiV3Key), { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
  // 兼容 UTF-8 或 base64 两种 nonce 表达
  let iv = enc.encode(nonce);
  if (iv.length !== 12 && iv.length !== 16) {
    try { iv = b64decode(nonce); } catch (_) {}
  }
  if (iv.length !== 12 && iv.length !== 16) throw new Error("invalid nonce length");
  const aadBytes = aad ? enc.encode(aad) : new Uint8Array();
  const cipher = b64decode(ciphertextB64);
  const plainBuf = await crypto.subtle.decrypt({ name: "AES-GCM", iv, additionalData: aadBytes }, key, cipher);
  return new TextDecoder().decode(plainBuf);
}

function jsonParse<T = any>(text: string): T | null {
  try {return JSON.parse(text) as T;} catch {return null;}
}

function ok(): Response {
  return new Response(JSON.stringify({code: "SUCCESS", message: "成功"}), {status: 200, headers: {"Content-Type": "application/json"}});
}

function fail(msg: string, code = 400): Response {
  return new Response(JSON.stringify({code: "FAIL", message: msg}), {status: code, headers: {"Content-Type": "application/json"}});
}

async function handleOrderUpdate(order_no: string, newStatus: string, fromStatus: string, action: string, logMsg: string) {
  const {data: orderData, error: orderError} = await supabase
    .from('orders')
    .update({
      status: newStatus,
      updated_at: new Date().toISOString(),
    })
    .eq('order_no', order_no)
    .eq('status', fromStatus)
    .select('id, order_no, status, sku_code, quantity')
    .maybeSingle();

  if (orderError) {
    console.error('更新订单状态失败:', orderError);
    return fail("更新订单状态失败", 500);
  }

  if (orderData) {
    const {data: sku, error: stockErr} = await supabase.rpc("manage_sku_stock", {
      sku_code_in: orderData.sku_code,
      qty_in: orderData.quantity,
      action: action
    });
    if (stockErr) {
      console.error('库存转换失败:', stockErr);
    }
    console.log(`订单 ${order_no} ${logMsg}`);
  } else {
    console.log(`订单 ${order_no} 未找到或不是${fromStatus}状态，跳过处理`);
  }

  return null;
}

Deno.serve(async (req) => {
  try {
    if (req.method !== "POST") return new Response("Method not allowed", {status: 405});
    const body = await req.text();
    const ts = req.headers.get("Wechatpay-Timestamp") || "";
    const nonce = req.headers.get("Wechatpay-Nonce") || "";
    const sig = req.headers.get("Wechatpay-Signature") || "";
    const verified = await verifyV3(ts, nonce, body, sig);
    if (!verified) return fail("验签失败", 400);
    const evt = jsonParse(body);
    if (!evt) return fail("解析失败", 400);
    let res = evt.resource;
    if (!res) return ok();
    if (res.ciphertext) {
      try {
        const plaintext = await decryptResource(MCH_API_V3_KEY, res.associated_data ?? "", res.nonce, res.ciphertext);
        res = JSON.parse(plaintext);
      } catch (_) {
        return fail("资源解密失败", 400);
      }
    }
    // 订单号规范化
    const order_no = String(res.out_trade_no ?? "").trim();
    const state = String(res.trade_state ?? "SUCCESS").toUpperCase();

    let errorResponse = null;

    if (state === "SUCCESS") {
      errorResponse = await handleOrderUpdate(order_no, 'paid', 'pending', 'pay_success', '支付成功处理完成');
    } else if (state === "REFUND") {
      errorResponse = await handleOrderUpdate(order_no, 'refunded', 'paid', 'refund', '退款处理完成');
    } else if (state === "CLOSED" || state === "REVOKED" || state === "PAYERROR") {
      errorResponse = await handleOrderUpdate(order_no, 'cancelled', 'pending', 'pay_cancel', '支付取消处理完成');
    } else if (state === "NOTPAY" || state === "USERPAYING") {
      console.log(`订单 ${order_no} 状态为 ${state}，无需处理`);
    }

    if (errorResponse) return errorResponse;

    return ok();

  } catch (e) {
    console.error('微信支付回调处理异常:', e);
    return fail("系统错误", 500);
  }
});
