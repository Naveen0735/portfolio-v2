/**
 * Hardened contact form serverless endpoint for Vercel.
 *
 * Security controls:
 * - POST / OPTIONS only (405 on all other HTTP methods).
 * - Origin-locked CORS from ALLOWED_ORIGINS (no wildcard with credentials).
 * - Sec-Fetch-Site cross-site rejection (403).
 * - Strict Content-Type (application/json) and payload size limit (16 KB).
 * - Strict JSON field whitelist (rejects unexpected keys such as to/bcc/cc).
 * - Distributed rate limiting via optional Upstash Redis REST env vars, with
 *   per-IP in-memory sliding-window fallback (5 requests / 15 minutes).
 * - Honeypot anti-bot field ("website").
 * - Fail-closed Cloudflare Turnstile verification when TURNSTILE_SECRET_KEY is set.
 * - Server-side validation, control-character/CRLF stripping, and HTML escaping.
 * - Recipient strictly fixed via CONTACT_TO_EMAIL; visitor cannot choose it.
 * - Zero internal error leakage or secret logging.
 */

const MAX_BODY_BYTES = 16 * 1024;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_WINDOW_SEC = Math.floor(RATE_LIMIT_WINDOW_MS / 1000);
const RATE_LIMIT_MAX_REQUESTS = 5;
const ALLOWED_KEYS = new Set(["name", "email", "message", "website", "turnstileToken"]);

const ipBuckets = new Map();

function getAllowedOrigins() {
  const configured = (process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);

  if (configured.length > 0) {
    return configured;
  }

  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`];
  }

  return ["https://portfolio-v2-theta-blush.vercel.app"];
}

function setSecurityHeaders(res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
}

function applyCors(req, res) {
  const origin = req.headers.origin;
  if (!origin) {
    const fetchSite = String(req.headers["sec-fetch-site"] || "").toLowerCase();
    if (fetchSite === "cross-site") {
      return false;
    }
    return true;
  }

  const normalizedOrigin = origin.replace(/\/$/, "");
  const allowed = getAllowedOrigins();
  if (allowed.includes(normalizedOrigin)) {
    res.setHeader("Access-Control-Allow-Origin", normalizedOrigin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    return true;
  }

  return false;
}

function getClientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) {
    return forwarded.split(",")[0].trim().slice(0, 64);
  }
  return req.socket && req.socket.remoteAddress
    ? String(req.socket.remoteAddress).slice(0, 64)
    : "unknown";
}

async function checkUpstashRateLimit(ip) {
  const baseUrl = (process.env.UPSTASH_REDIS_REST_URL || "").replace(/\/$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || "";
  if (!baseUrl || !token) return null;

  const key = `rl:contact:${ip}`;
  const resp = await fetch(`${baseUrl}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      ["INCR", key],
      ["EXPIRE", key, RATE_LIMIT_WINDOW_SEC, "NX"],
      ["TTL", key],
    ]),
  });

  if (!resp.ok) return null;
  const data = await resp.json();
  const count = Number(data && data[0] && data[0].result);
  const ttl = Number(data && data[2] && data[2].result);
  if (!Number.isFinite(count)) return null;

  if (count > RATE_LIMIT_MAX_REQUESTS) {
    return { allowed: false, retryAfterSec: Math.max(1, ttl > 0 ? ttl : RATE_LIMIT_WINDOW_SEC) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

function checkMemoryRateLimit(ip, now = Date.now()) {
  const existing = ipBuckets.get(ip) || [];
  const fresh = existing.filter((timestamp) => now - timestamp < RATE_LIMIT_WINDOW_MS);

  if (fresh.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldest = fresh[0];
    const retryAfterSec = Math.max(1, Math.ceil((RATE_LIMIT_WINDOW_MS - (now - oldest)) / 1000));
    ipBuckets.set(ip, fresh);
    return { allowed: false, retryAfterSec };
  }

  fresh.push(now);
  ipBuckets.set(ip, fresh);

  if (ipBuckets.size > 2000) {
    for (const [key, timestamps] of ipBuckets.entries()) {
      const kept = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
      if (kept.length === 0) ipBuckets.delete(key);
      else ipBuckets.set(key, kept);
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}

async function checkRateLimit(ip) {
  try {
    const distributed = await checkUpstashRateLimit(ip);
    if (distributed) return distributed;
  } catch {
    // Fall back to in-memory limiter if distributed store is temporarily unreachable.
  }
  return checkMemoryRateLimit(ip);
}

function stripControlChars(value, { allowNewlines = false } = {}) {
  const pattern = allowNewlines ? /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g;
  return String(value || "").replace(pattern, "").trim();
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function validatePayload(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "Invalid request payload." };
  }

  // Strict field whitelist: reject unexpected keys (e.g. to, bcc, cc, recipient).
  for (const key of Object.keys(raw)) {
    if (!ALLOWED_KEYS.has(key)) {
      return { ok: false, error: "Unexpected field in request payload." };
    }
  }

  // Honeypot field: real users never fill this hidden input.
  if (typeof raw.website === "string" && raw.website.trim().length > 0) {
    return { ok: true, isBot: true };
  }

  if (typeof raw.name !== "string" || typeof raw.email !== "string" || typeof raw.message !== "string") {
    return { ok: false, error: "Name, email, and message must be text." };
  }

  if (/[\r\n]/.test(raw.name) || /[\r\n]/.test(raw.email)) {
    return { ok: false, error: "Invalid characters in name or email." };
  }

  const name = stripControlChars(raw.name, { allowNewlines: false });
  const email = stripControlChars(raw.email, { allowNewlines: false }).toLowerCase();
  const message = stripControlChars(raw.message, { allowNewlines: true });
  const turnstileToken = typeof raw.turnstileToken === "string" ? raw.turnstileToken.trim().slice(0, 2048) : "";

  if (name.length < 2 || name.length > 80) {
    return { ok: false, error: "Name must be between 2 and 80 characters." };
  }

  const emailRegex = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
  if (email.length > 254 || !emailRegex.test(email)) {
    return { ok: false, error: "Please provide a valid email address." };
  }

  if (message.length < 10 || message.length > 2000) {
    return { ok: false, error: "Message must be between 10 and 2000 characters." };
  }

  return {
    ok: true,
    isBot: false,
    data: { name, email, message, turnstileToken },
  };
}

async function verifyTurnstile(token, ip) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    return { required: false, ok: true };
  }

  if (!token) {
    return { required: true, ok: false };
  }

  const body = new URLSearchParams({
    secret,
    response: token,
    remoteip: ip,
  });

  const resp = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  if (!resp.ok) {
    return { required: true, ok: false };
  }

  const data = await resp.json();
  return { required: true, ok: Boolean(data && data.success) };
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") {
    const serialized = Buffer.byteLength(JSON.stringify(req.body), "utf8");
    if (serialized > MAX_BODY_BYTES) {
      return { ok: false, status: 413, error: "Request payload is too large." };
    }
    return { ok: true, body: req.body };
  }

  return new Promise((resolve) => {
    let total = 0;
    const chunks = [];
    let aborted = false;

    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        aborted = true;
        resolve({ ok: false, status: 413, error: "Request payload is too large." });
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on("end", () => {
      if (aborted) return;
      try {
        const text = Buffer.concat(chunks).toString("utf8");
        resolve({ ok: true, body: text ? JSON.parse(text) : {} });
      } catch {
        resolve({ ok: false, status: 400, error: "Malformed JSON body." });
      }
    });

    req.on("error", () => {
      if (!aborted) {
        resolve({ ok: false, status: 400, error: "Unable to read request body." });
      }
    });
  });
}

async function sendViaResend({ name, email, message }) {
  const apiKey = process.env.RESEND_API_KEY;
  const toEmail = process.env.CONTACT_TO_EMAIL;
  const fromEmail = process.env.RESEND_FROM_EMAIL;

  if (!apiKey || !toEmail || !fromEmail) {
    return { configured: false };
  }

  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeMessage = escapeHtml(message).replace(/\n/g, "<br>");

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [toEmail],
      reply_to: email,
      subject: `Portfolio inquiry from ${name}`,
      html: `<p><strong>Name:</strong> ${safeName}</p><p><strong>Email:</strong> ${safeEmail}</p><p><strong>Message:</strong></p><p>${safeMessage}</p>`,
      text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
    }),
  });

  if (!response.ok) {
    throw new Error("Email delivery provider rejected the request.");
  }

  return { configured: true, sent: true };
}

async function handler(req, res) {
  setSecurityHeaders(res);

  const corsAllowed = applyCors(req, res);
  if (!corsAllowed) {
    res.statusCode = 403;
    res.end(JSON.stringify({ ok: false, error: "Origin not allowed." }));
    return;
  }

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    res.statusCode = 405;
    res.end(JSON.stringify({ ok: false, error: "Method not allowed." }));
    return;
  }

  const contentType = String(req.headers["content-type"] || "").toLowerCase();
  if (!contentType.includes("application/json")) {
    res.statusCode = 415;
    res.end(JSON.stringify({ ok: false, error: "Content-Type must be application/json." }));
    return;
  }

  const ip = getClientIp(req);
  const limit = await checkRateLimit(ip);
  if (!limit.allowed) {
    res.setHeader("Retry-After", String(limit.retryAfterSec));
    res.statusCode = 429;
    res.end(JSON.stringify({ ok: false, error: "Too many submissions. Please try again later." }));
    return;
  }

  const parsed = await readJsonBody(req);
  if (!parsed.ok) {
    res.statusCode = parsed.status;
    res.end(JSON.stringify({ ok: false, error: parsed.error }));
    return;
  }

  const validation = validatePayload(parsed.body);
  if (!validation.ok) {
    res.statusCode = 400;
    res.end(JSON.stringify({ ok: false, error: validation.error }));
    return;
  }

  if (validation.isBot) {
    res.statusCode = 202;
    res.end(JSON.stringify({ ok: true, message: "Thank you. Your message has been received." }));
    return;
  }

  try {
    const captcha = await verifyTurnstile(validation.data.turnstileToken, ip);
    if (!captcha.ok) {
      res.statusCode = 403;
      res.end(JSON.stringify({ ok: false, error: "Verification failed. Please complete the security check and retry." }));
      return;
    }
  } catch {
    res.statusCode = 502;
    res.end(JSON.stringify({ ok: false, error: "Verification service unavailable. Please try again later." }));
    return;
  }

  try {
    const result = await sendViaResend(validation.data);
    if (!result.configured) {
      res.statusCode = 503;
      res.end(
        JSON.stringify({
          ok: false,
          error: "Direct email delivery is not configured yet. Please email kumarnaveen8901@gmail.com directly.",
        })
      );
      return;
    }

    res.statusCode = 200;
    res.end(JSON.stringify({ ok: true, message: "Message sent. Thank you for reaching out." }));
  } catch {
    res.statusCode = 502;
    res.end(
      JSON.stringify({
        ok: false,
        error: "Unable to send your message right now. Please email kumarnaveen8901@gmail.com directly.",
      })
    );
  }
}

module.exports = handler;
