// Sends a message (news, event invitation, promotion) to a website's mailing list.
// Called by the admin panel: Mailing list → Send a message.
// Uses the same two secrets as send-confirmation (Supabase → Edge Functions → Secrets):
//   BREVO_API_KEY  – API key from your free Brevo account
//   SENDER_EMAIL   – a sender address you verified in Brevo
// Optional: SENDER_NAME
// Free Brevo accounts can send about 300 emails a day.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string));
const MAX = 400; // most people one send can reach

// The owner may write the message as HTML. Remove what has no place in an email (scripts, frames, forms,
// inline event handlers, javascript: links) so a slip or a pasted snippet can never do harm.
const BAD = "script|iframe|object|embed|form|link|meta|base|applet|frame|frameset|noscript|template|svg|math";
const cleanHtml = (h: string) => {
  let x = String(h ?? "").slice(0, 100000).replace(/<!--[\s\S]*?-->/g, "");
  for (let i = 0; i < 5; i++) {
    const before = x;
    x = x.replace(new RegExp(`<\\s*(${BAD})\\b[\\s\\S]*?<\\s*\\/\\s*\\1\\s*>`, "gi"), "")
      .replace(new RegExp(`<\\s*\\/?\\s*(${BAD}|input|button|textarea|select)\\b[^>]*>`, "gi"), "")
      .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
    if (x === before) break;
  }
  x = x.replace(/\s(href|src|action|formaction|xlink:href|background)\s*=\s*(["']?)\s*(?:javascript|vbscript|data)\s*:[^"'\s>]*\2/gi, (_m, a) => ` ${a}="#"`);
  x = x.replace(/<\s*style[\s\S]*?<\s*\/\s*style\s*>/gi, (t) => t.replace(/@import[^;]*;?/gi, "").replace(/expression\s*\(/gi, "").replace(/javascript:/gi, ""));
  x = x.replace(/url\(\s*(['"]?)\s*(?:javascript|vbscript):[^)]*\)/gi, "none");
  return x;
};
const htmlToText = (h: string) =>
  h.replace(/<\s*(style|head)[\s\S]*?<\s*\/\s*\1\s*>/gi, "").replace(/<\s*br\s*\/?>|<\s*\/\s*(p|div|h[1-6]|li|tr)\s*>/gi, "\n")
    .replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const json = (o: unknown, status = 200) =>
    new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json" } });

  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    });
    const { data: ok } = await sb.rpc("is_manager");
    if (ok !== true) return json({ error: "Only the owner or a manager can send messages." }, 403);

    const key = Deno.env.get("BREVO_API_KEY");
    const from = Deno.env.get("SENDER_EMAIL");
    if (!key || !from) return json({ error: "Email is not set up yet: add the BREVO_API_KEY and SENDER_EMAIL secrets." }, 500);

    const input = await req.json();
    let c: any;           // the message
    let testTo = "";
    if (input.test_to) {  // a test goes only to the staff member who is logged in (never to a stranger)
      const { data: u } = await sb.auth.getUser();
      const mine = String(u?.user?.email || "").trim().toLowerCase();
      testTo = String(input.test_to).trim();
      if (!mine || testTo.toLowerCase() !== mine) return json({ error: "A test message can only be sent to your own email address." }, 400);
      c = { id: null, site: input.site, subject: input.subject, body: input.body, button_label: input.button_label || "", button_link: input.button_link || "", audience: "subscribers", is_html: input.is_html === true };
    } else {
      const { data } = await sb.from("campaigns").select("*").eq("id", input.id).maybeSingle();
      if (!data) return json({ error: "Message not found." }, 404);
      if (data.status === "sent") return json({ error: "This message was already sent." }, 400);
      c = data;
    }
    const site = c.site || "ember";
    const { data: st } = await sb.from("settings").select("data").eq("site", site).maybeSingle();
    const { data: si } = await sb.from("sites").select("name,url").eq("slug", site).maybeSingle();
    const S = (st?.data ?? {}) as Record<string, string>;
    const place = S.name || si?.name || "Our restaurant";
    const siteUrl = (si?.url || "").replace(/\/?$/, "/");

    // who gets it
    let people: { email: string; id?: number }[] = [];
    if (testTo) people = [{ email: testTo }];
    else {
      const { data: subs } = await sb.from("subscribers").select("id,email").eq("site", site).limit(MAX + 1);
      people = (subs ?? []).map((s: any) => ({ email: s.email, id: s.id }));
      if (c.audience === "all") {
        const { data: res } = await sb.from("reservations").select("email").eq("site", site).neq("email", "").limit(2000);
        for (const r of res ?? []) people.push({ email: r.email });
      }
      const seen = new Set<string>();
      people = people.filter((p) => { const k = p.email.trim().toLowerCase(); if (!k || seen.has(k)) return false; seen.add(k); return true; });
    }
    if (!people.length) return json({ error: "There is nobody to send this to yet." }, 400);
    if (people.length > MAX) return json({ error: `One send can reach ${MAX} people. Your list is bigger, please ask for a batch sender.` }, 400);

    if (!testTo) {
      // claim the message atomically: a second click (or a second tab) cannot send it twice
      const { data: claimed } = await sb.from("campaigns")
        .update({ status: "sending", recipients: people.length, error: "", started_at: new Date().toISOString() })
        .eq("id", c.id).is("started_at", null).neq("status", "sent").select("id");
      if (!claimed || !claimed.length) return json({ error: "This message is already being sent or was sent." }, 409);
    }

    const isHtml = c.is_html === true;
    const bodyText = isHtml ? htmlToText(cleanHtml(c.body)) : String(c.body || "");
    const paras = isHtml
      ? cleanHtml(c.body)
      : String(c.body || "").split(/\n\s*\n/).map((p: string) => `<p style="margin:0 0 16px;line-height:1.6">${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
    const safeLink = /^https?:\/\//i.test(c.button_link || "") ? c.button_link : "";
    const button = c.button_label && safeLink
      ? `<p style="margin:24px 0"><a href="${esc(safeLink)}" style="background:#5b1a2c;color:#fff;text-decoration:none;padding:13px 26px;border-radius:999px;font-weight:bold;display:inline-block">${esc(c.button_label)}</a></p>` : "";

    const build = (p: { email: string; id?: number }) => {
      const unsub = p.id && siteUrl ? `${siteUrl}?unsubscribe=${p.id}&e=${encodeURIComponent(p.email)}` : "";
      const foot = unsub
        ? `You are receiving this because you joined the mailing list of ${esc(place)}. <a href="${esc(unsub)}" style="color:#7a6a5f">Unsubscribe</a>`
        : `You are receiving this because you have contacted ${esc(place)}. Reply to this email to stop receiving news.`;
      const html = `<div style="font-family:Arial,Helvetica,sans-serif;max-width:${isHtml ? 640 : 560}px;margin:0 auto;color:#2b211d;font-size:16px">
        ${isHtml ? "" : `<h1 style="font-family:Georgia,serif;color:#5b1a2c;font-size:26px;margin:0 0 18px">${esc(c.subject)}</h1>`}
        ${paras}${button}
        <hr style="border:0;border-top:1px solid #e7ddd2;margin:28px 0 14px">
        <p style="color:#7a6a5f;font-size:13px;margin:0 0 6px"><b>${esc(place)}</b><br>${esc(S.address || "")} ${S.phone ? "· " + esc(S.phone) : ""}</p>
        <p style="color:#7a6a5f;font-size:12px;margin:0">${foot}</p></div>`;
      const text = `${c.subject}\n\n${bodyText}\n${safeLink && c.button_label ? `\n${c.button_label}: ${safeLink}\n` : ""}\n--\n${place}\n${unsub ? "Unsubscribe: " + unsub : "Reply to this email to stop receiving news."}`;
      return { html, text, unsub };
    };

    let sent = 0, failed = 0, lastErr = "";
    const send = async (p: { email: string; id?: number }) => {
      const m = build(p);
      const res = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": key, "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({
          sender: { name: Deno.env.get("SENDER_NAME") || place, email: from },
          to: [{ email: p.email }],
          replyTo: { email: S.email || from },
          subject: (testTo ? "[Test] " : "") + c.subject,
          htmlContent: m.html,
          textContent: m.text,
          ...(m.unsub ? { headers: { "List-Unsubscribe": `<${m.unsub}>` } } : {}),
        }),
      });
      if (res.ok) sent++; else { failed++; lastErr = (await res.text()).slice(0, 300); }
    };
    for (let i = 0; i < people.length; i += 8) await Promise.all(people.slice(i, i + 8).map((p) => send(p).catch((e) => { failed++; lastErr = String(e); })));

    if (!testTo) {
      await sb.from("campaigns").update({
        status: sent ? "sent" : "failed", sent, failed, error: failed ? lastErr : "", sent_at: new Date().toISOString(),
        ...(sent ? {} : { started_at: null }),   // nothing went out: allow trying again
      }).eq("id", c.id);
    }
    if (!sent) return json({ error: "The email service said: " + lastErr }, 502);
    return json({ ok: true, sent, failed, recipients: people.length });
  } catch (e) {
    return json({ error: String((e as Error)?.message || e) }, 500);
  }
});
