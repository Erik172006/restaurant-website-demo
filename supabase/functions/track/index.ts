// Counts a visit for the admin Dashboard. Called by the public websites (assets/js/site.js).
// Privacy: no cookies and no IP address is stored. Only the country (read from the network header),
// the page, the referring website, the device type and a random id made in the visitor's browser.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse|pingdom|uptime|monitor|curl|wget|python|node-fetch|axios|go-http/i;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const done = (status = 204) => new Response(null, { status, headers: cors });
  try {
    if (req.method !== "POST") return done(405);
    if (BOT.test(req.headers.get("user-agent") || "")) return done();
    const b = await req.json();
    const country = req.headers.get("cf-ipcountry") || req.headers.get("x-vercel-ip-country") || req.headers.get("x-country") || "";
    const s = (v: unknown, n: number) => String(v ?? "").slice(0, n);
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!);
    await sb.rpc("track_view", {
      p_site: s(b.site, 40), p_path: s(b.path, 200), p_ref: s(b.ref, 120).replace(/^www\./, ""),
      p_country: country, p_device: s(b.device, 10), p_visitor: s(b.vid, 64),
    });
    return done();
  } catch (_e) {
    return done();   // never bother the visitor
  }
});
