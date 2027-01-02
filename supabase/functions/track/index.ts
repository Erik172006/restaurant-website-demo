// Counts a visit for the admin Dashboard. Called by the public websites (assets/js/site.js).
// Privacy: no cookies and the IP address is NEVER stored. The IP is used for a moment only, to ask a free
// geolocation service which country it is in. We keep the country, the page, the referring website,
// the device type and a random id made in the visitor's browser.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse|pingdom|uptime|monitor|curl|wget|python|node-fetch|axios|go-http/i;

// Supabase does not pass the country header on to functions, so we look the country up from the IP.
const cache = new Map<string, string>();
async function countryOf(req: Request): Promise<string> {
  const h = req.headers.get("cf-connecting-ip") || (req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
  if (!h || !/^[0-9a-f:.]{3,45}$/i.test(h)) return "";
  if (cache.has(h)) return cache.get(h)!;
  const ask = async (url: string, pick: (j: any, t: string) => string) => {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(1800), headers: { accept: "application/json" } });
      if (!r.ok) return "";
      const t = await r.text(); let j: any = null; try { j = JSON.parse(t); } catch (_e) { /* plain text */ }
      const c = String(pick(j, t) || "").trim().toUpperCase();
      return /^[A-Z]{2}$/.test(c) ? c : "";
    } catch (_e) { return ""; }
  };
  const c = (await ask(`https://api.country.is/${encodeURIComponent(h)}`, (j) => j?.country))
    || (await ask(`https://get.geojs.io/v1/ip/country/${encodeURIComponent(h)}.json`, (j) => j?.country))
    || (await ask(`https://ipapi.co/${encodeURIComponent(h)}/country/`, (_j, t) => t));
  if (cache.size > 2000) cache.clear();
  if (c) cache.set(h, c);
  return c;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const done = (status = 204) => new Response(null, { status, headers: cors });
  try {
    if (req.method !== "POST") return done(405);
    if (BOT.test(req.headers.get("user-agent") || "")) return done();
    const b = await req.json();
    const country = req.headers.get("cf-ipcountry") || await countryOf(req);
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
