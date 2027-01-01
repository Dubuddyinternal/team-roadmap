// =====================================================================
// STAGE 29a — "push-send" Edge Function: phone alerts for the DU Buddy app
//
//   {}                 sends every 🔔 that's due and hasn't gone to phones yet.
//                      The database calls this when a 🔔 is added (stage29a_push.sql).
//                      It takes no instructions: what, and to whom, comes from push_claim(),
//                      once per 🔔, so calling it again sends nothing.
//   { action:"key" }   the public half of the key pair; the app needs it to turn alerts on
//   { action:"test" }  a test alert to the signed-in person's own devices
//
// The key pair is made on the first run and kept in push_keys (server only).
// DEPLOY: whole file, name exactly  push-send , "Verify JWT" OFF.
// =====================================================================
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const env = (k: string) => Deno.env.get(k) || "";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"));

type Keys = { public_key: string; private_key: string };
type Device = { endpoint: string; p256dh: string; auth: string };
async function keys(): Promise<Keys> {
  const read = async () => (await admin.from("push_keys").select("public_key, private_key").eq("id", 1).maybeSingle()).data as Keys | null;
  let k = await read();
  if (!k) {
    const n = webpush.generateVAPIDKeys();
    await admin.from("push_keys").insert({ id: 1, public_key: n.publicKey, private_key: n.privateKey });   // two at once: the first one wins
    k = await read();
  }
  if (!k) throw new Error("no push keys");
  return k;
}

// true = the phone maker's service took it
async function send(k: Keys, d: Device, payload: unknown): Promise<boolean> {
  try {
    const r = webpush.generateRequestDetails({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, JSON.stringify(payload), {
      vapidDetails: { subject: "https://tools.dubuddy.in", publicKey: k.public_key, privateKey: k.private_key },
      TTL: 86400, urgency: "high", contentEncoding: "aes128gcm",
    });
    const headers: Record<string, string> = {};
    for (const [h, v] of Object.entries(r.headers)) if (h.toLowerCase() !== "content-length") headers[h] = String(v);
    const res = await fetch(r.endpoint, { method: "POST", headers, body: r.body ? new Uint8Array(r.body) : undefined, redirect: "error", signal: AbortSignal.timeout(10000) });
    if (res.ok) return true;
    if (res.status === 404 || res.status === 410) await admin.from("push_subscriptions").delete().eq("endpoint", d.endpoint);   // app removed or alerts turned off
    else console.error("push refused", res.status, new URL(d.endpoint).host, (await res.text()).slice(0, 200));
  } catch (e) { console.error("push failed", (e as Error)?.message || e); }
  return false;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const body = await req.json().catch(() => ({}));
  try {
    const k = await keys();
    if (body?.action === "key") return json({ key: k.public_key });
    if (body?.action === "test") {
      const { data: who } = await admin.auth.getUser((req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, ""));
      if (!who?.user) return json({ error: "Sign in first." }, 401);
      const { data } = await admin.from("push_subscriptions").select("endpoint, p256dh, auth").eq("user_id", who.user.id);
      const ok = await Promise.all((data || []).map((d) => send(k, d as Device, { title: "✅ Alerts are on", body: "New work and 🔔 messages will reach this phone.", team: String(body.team || "").slice(0, 60) })));
      return json({ devices: ok.length, sent: ok.filter(Boolean).length });
    }
    const { data, error } = await admin.rpc("push_claim");
    if (error) throw new Error(error.message);
    const ok = await Promise.all((data || []).map((n: any) => send(k, n, { id: n.notification_id, team: n.team_slug, title: n.title, body: String(n.body || "").slice(0, 240) })));
    return json({ sent: ok.filter(Boolean).length, of: ok.length });
  } catch (e) { console.error(e); return json({ error: "couldn't send" }, 500); }
});
