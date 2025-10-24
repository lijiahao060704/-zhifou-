import { createClient } from "jsr:@supabase/supabase-js@2";
import { Base64 } from "npm:js-base64";

const supabaseUrl = Deno.env.get("SUPABASE_URL");
const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const supabase = createClient(supabaseUrl, supabaseKey);

const MERCHANT_ID = Deno.env.get("MERCHANT_ID");
const MERCHANT_APP_ID = Deno.env.get("MERCHANT_APP_ID");
const MCH_CERT_SERIAL_NO = Deno.env.get("MCH_CERT_SERIAL_NO");
const MCH_PRIVATE_KEY = Deno.env.get("MCH_PRIVATE_KEY");
const DEFAULT_NOTIFY_URL = Deno.env.get("SUPABASE_URL") + "/functions/v1/wechat_payment_callback";

const getYYMMDDhhmm = () => {
  const now = new Date();
  return now.getFullYear().toString().slice(-2) +
    (now.getMonth() + 1).toString().padStart(2, '0') +
    now.getDate().toString().padStart(2, '0') +
    now.getHours().toString().padStart(2, '0') +
    now.getMinutes().toString().padStart(2, '0');
};

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return new Response("Unauthorized", { status: 401 });

  const { data: { user }, error: authError } = await supabase.auth.getUser(authHeader.replace("Bearer ", ""));
  if (authError || !user) return new Response("Unauthorized", { status: 401 });

  const body = await req.json();
  const { sku_code, quantity } = body;
  if (!sku_code || !quantity) {
    return new Response("sku_code, quantity required", { status: 400 });
  }

  const { data: sku, error: stockErr } = await supabase.rpc("manage_sku_stock", {
    sku_code_in: sku_code,
    qty_in: quantity,
    action: "order"
  });
  if (stockErr) return new Response("Stock update failed", { status: 400 });
  if (!sku) return new Response("Insufficient stock", { status: 409 });

  const totalAmount = Number(sku.price) * quantity;
  const orderNo = "ORD-" + getYYMMDDhhmm() + "-" + Math.floor(Math.random() * 10000);

  const { error: orderErr } = await supabase.from("orders").insert({
    order_no: orderNo,
    user_id: user.id,
    total_amount: totalAmount,
    sku_code: sku_code,
    quantity: quantity,
    sku_snapshot: sku,
    status: "pending"
  });
  if (orderErr) return new Response("Failed to create order", { status: 500 });

  const payUrl = (!MERCHANT_ID || !MERCHANT_APP_ID || !MCH_CERT_SERIAL_NO || !MCH_PRIVATE_KEY)
    ? 'https://www.miaoda.cn/wechat/error/wechat-merchant-missing'
    : 'https://www.miaoda.cn/wechat/error/wechat-merchant-missing';
  
  const { data: updatedOrder, error: updateErr } = await supabase
    .from("orders")
    .update({
      wechat_pay_url: payUrl,
      updated_at: new Date().toISOString()
    })
    .eq("order_no", orderNo)
    .select("*")
    .maybeSingle();

  if (updateErr) {
    return new Response("Failed to update order", { status: 500 });
  }
  return Response.json({
    success: true,
    order_no: orderNo,
    order: updatedOrder,
    expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString()
  });
});
