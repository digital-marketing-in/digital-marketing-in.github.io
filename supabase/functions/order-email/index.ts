// Digital Marketing — Order Email Notification
// Supabase Database Webhook (orders table, INSERT) is function ko bulata hai,
// aur naye order ki puri detail owner ke Gmail par email ho jati hai.
//
// Supabase Edge Function secrets (Dashboard > Edge Functions > Secrets):
//   RESEND_API_KEY   — resend.com se mili API key (kabhi chat/code me mat dalo)
//   OWNER_EMAIL      — jahan order email jana hai (owner ka Gmail)
//   WEBHOOK_SECRET   — apna banaya hua lamba random secret
//   FROM_EMAIL       — optional; default onboarding@resend.dev
//                      (apna domain verify karne ke baad apna sender use karo)

function esc(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const secret = Deno.env.get("WEBHOOK_SECRET") || "";
  if (!secret || req.headers.get("x-webhook-secret") !== secret) {
    return new Response("Unauthorized", { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = await req.json();
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }

  // Database Webhook payload: { type: "INSERT", table: "orders", record: {...} }
  const order = (payload.record ?? payload) as Record<string, unknown>;
  if (!order || !order.customer_name) {
    return new Response("No order record", { status: 400 });
  }

  const apiKey = Deno.env.get("RESEND_API_KEY") || "";
  const ownerEmail = Deno.env.get("OWNER_EMAIL") || "";
  const fromEmail = Deno.env.get("FROM_EMAIL") || "Digital Marketing <onboarding@resend.dev>";
  if (!apiKey || !ownerEmail) {
    return new Response("Email secrets not configured", { status: 500 });
  }

  const subject = `New Order — ${order.service_name ?? "Service"} (${order.package_name ?? "-"})`;
  const rows: Array<[string, unknown]> = [
    ["Name", order.customer_name],
    ["Mobile", order.mobile],
    ["Customer Email", order.customer_email || "-"],
    ["Service", order.service_name],
    ["Package", order.package_name || "-"],
    ["Message", order.message || "-"],
    ["Order ID", order.id || "-"],
    ["Time", order.created_at || new Date().toISOString()],
  ];
  const text = rows.map(([k, v]) => `${k}: ${v}`).join("\n");
  const html =
    `<h2>New Order — Digital Marketing</h2><table cellpadding="6" cellspacing="0" border="1" style="border-collapse:collapse">` +
    rows.map(([k, v]) => `<tr><td><strong>${esc(k)}</strong></td><td>${esc(v)}</td></tr>`).join("") +
    `</table><p>Order admin panel me bhi save hai.</p>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [ownerEmail],
      reply_to: order.customer_email ? [String(order.customer_email)] : undefined,
      subject,
      text,
      html,
    }),
  });

  if (!res.ok) {
    const detail = await res.text();
    console.error("Resend error", res.status, detail);
    return new Response("Email send failed", { status: 502 });
  }
  return new Response(JSON.stringify({ ok: true }), {
    headers: { "Content-Type": "application/json" },
  });
});
