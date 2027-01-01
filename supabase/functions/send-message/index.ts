import nodemailer from "nodemailer";
import { createClient } from "@supabase/supabase-js";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

// Strip CR/LF so a name or subject can't inject extra email headers.
const clean = (value: unknown) => String(value ?? "").replace(/[\r\n]+/g, " ").trim();

// Sends one message through the same Gmail SMTP the delivery worker uses.
// Only a signed-in dashboard user can call it: the request must carry that
// user's Supabase access token.
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } } },
  );
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return json({ error: "Sign in to the dashboard first." }, 401);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON." }, 400);
  }

  const to = clean(body.to);
  const subject = clean(body.subject);
  const fromName = clean(body.fromName);
  const html = String(body.html ?? "");

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return json({ error: "Enter a valid recipient email." }, 400);
  }
  if (!subject || !html.trim()) {
    return json({ error: "Subject and message are required." }, 400);
  }

  const smtpUser = Deno.env.get("SMTP_USER");
  const pass = Deno.env.get("SMTP_PASS")?.replace(/\s/g, "");
  const fromAddress = Deno.env.get("EMAIL_FROM") || smtpUser;
  if (!smtpUser || !pass) return json({ error: "SMTP is not configured." }, 500);

  const from = fromName ? `${fromName} <${fromAddress}>` : fromAddress;

  const mailer = nodemailer.createTransport({
    host: Deno.env.get("SMTP_HOST") || "smtp.gmail.com",
    port: Number(Deno.env.get("SMTP_PORT") || 465),
    secure: Deno.env.get("SMTP_SECURE") !== "false",
    auth: { user: smtpUser, pass },
    connectionTimeout: 20_000,
    greetingTimeout: 20_000,
    socketTimeout: 30_000,
  });

  try {
    const result = await mailer.sendMail({ from, to, subject, html });
    return json({ sent: true, messageId: result.messageId ?? null });
  } catch (error) {
    console.error("send-message failed:", (error as Error).message);
    return json({ error: "Send failed: " + (error as Error).message }, 502);
  } finally {
    mailer.close();
  }
});
