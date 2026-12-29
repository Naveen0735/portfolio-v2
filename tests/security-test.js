/**
 * Security & static-quality verification suite.
 * Attempts to break /api/contact (method abuse, bad CORS origin, missing JSON,
 * oversized payload, XSS/CRLF inputs, honeypot spam, rate-limit flooding)
 * and checks static HTML/CSS/JS hygiene + secrets.
 */

const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const fs = require("node:fs");
const path = require("node:path");

const handler = require("../api/contact.js");

function invokeHandler({ method = "POST", headers = {}, body = null, ip = "198.51.100.10" }) {
  return new Promise((resolve) => {
    const req = new EventEmitter();
    req.method = method;
    req.headers = { "x-forwarded-for": ip, ...headers };
    req.socket = { remoteAddress: ip };
    req.destroy = () => {};

    const resHeaders = {};
    let payload = "";
    const res = {
      statusCode: 200,
      setHeader(k, v) {
        resHeaders[k.toLowerCase()] = v;
      },
      getHeader(k) {
        return resHeaders[k.toLowerCase()];
      },
      end(chunk) {
        if (chunk) payload += String(chunk);
        let json = null;
        try {
          json = payload ? JSON.parse(payload) : null;
        } catch {}
        resolve({ status: this.statusCode, headers: resHeaders, body: payload, json });
      },
    };

    handler(req, res).catch((err) => {
      resolve({ status: 500, headers: resHeaders, body: err.message, json: null });
    });

    process.nextTick(() => {
      if (body !== null) {
        const buf = Buffer.isBuffer(body)
          ? body
          : Buffer.from(typeof body === "string" ? body : JSON.stringify(body), "utf8");
        req.emit("data", buf);
      }
      req.emit("end");
    });
  });
}

async function runTests() {
  const results = [];
  const check = async (name, fn) => {
    await fn();
    results.push(`PASS  ${name}`);
  };

  // 1. Reject non-POST methods
  await check("Rejects GET with 405", async () => {
    const res = await invokeHandler({ method: "GET", ip: "198.51.100.1" });
    assert.equal(res.status, 405);
    assert.equal(res.headers["x-content-type-options"], "nosniff");
    assert.equal(res.headers["x-frame-options"], "DENY");
  });

  // 2. Reject untrusted CORS origin
  await check("Rejects untrusted Origin with 403", async () => {
    const res = await invokeHandler({
      method: "POST",
      headers: { origin: "https://evil-site.example", "content-type": "application/json" },
      body: { name: "Alice", email: "alice@example.com", message: "Hello there testing CORS." },
      ip: "198.51.100.2",
    });
    assert.equal(res.status, 403);
    assert.equal(res.headers["access-control-allow-origin"], undefined);
  });

  // 3. Accept trusted CORS origin without wildcard
  await check("Allows configured Origin without wildcard", async () => {
    process.env.ALLOWED_ORIGINS = "https://portfolio-v2-theta-blush.vercel.app";
    const res = await invokeHandler({
      method: "OPTIONS",
      headers: { origin: "https://portfolio-v2-theta-blush.vercel.app" },
      ip: "198.51.100.3",
    });
    assert.equal(res.status, 204);
    assert.equal(res.headers["access-control-allow-origin"], "https://portfolio-v2-theta-blush.vercel.app");
    assert.notEqual(res.headers["access-control-allow-origin"], "*");
  });

  // 4. Reject non-JSON Content-Type
  await check("Rejects non-JSON Content-Type with 415", async () => {
    const res = await invokeHandler({
      method: "POST",
      headers: { "content-type": "text/plain" },
      body: "name=hack",
      ip: "198.51.100.4",
    });
    assert.equal(res.status, 415);
  });

  // 5. Reject malformed JSON
  await check("Rejects malformed JSON with 400", async () => {
    const res = await invokeHandler({
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{bad json",
      ip: "198.51.100.5",
    });
    assert.equal(res.status, 400);
  });

  // 6. Reject oversized payload (> 16 KB)
  await check("Rejects oversized body (>16KB) with 413", async () => {
    const res = await invokeHandler({
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Bob", email: "bob@example.com", message: "a".repeat(20000) }),
      ip: "198.51.100.6",
    });
    assert.equal(res.status, 413);
  });

  // 7. Reject invalid email / short message / CRLF injection attempt
  await check("Rejects CRLF/invalid email injection with 400", async () => {
    const res = await invokeHandler({
      method: "POST",
      headers: { "content-type": "application/json" },
      body: {
        name: "Mallory\r\nBcc: victim@example.com",
        email: "not-an-email",
        message: "Short",
      },
      ip: "198.51.100.7",
    });
    assert.equal(res.status, 400);
  });

  // 8. Honeypot bot trap returns 202 without sending email
  await check("Traps honeypot bot submission silently with 202", async () => {
    const res = await invokeHandler({
      method: "POST",
      headers: { "content-type": "application/json" },
      body: {
        name: "SpamBot",
        email: "spam@example.com",
        message: "Buy cheap links right now please!",
        website: "https://spam.example",
      },
      ip: "198.51.100.8",
    });
    assert.equal(res.status, 202);
  });

  // 9. Returns honest 503 when RESEND_API_KEY is not configured (does not fake success)
  await check("Returns 503 honestly when email env vars unset", async () => {
    delete process.env.RESEND_API_KEY;
    delete process.env.CONTACT_TO_EMAIL;
    delete process.env.RESEND_FROM_EMAIL;
    const res = await invokeHandler({
      method: "POST",
      headers: { "content-type": "application/json" },
      body: {
        name: "Recruiter",
        email: "recruiter@example.com",
        message: "Interested in discussing a cloud infrastructure role.",
      },
      ip: "198.51.100.9",
    });
    assert.equal(res.status, 503);
    assert.match(res.json.error, /not configured/i);
  });

  // 10. Rate limit triggers 429 on 6th request from same IP
  await check("Enforces rate limit (429 on 6th request)", async () => {
    const spamIp = "198.51.100.99";
    let lastStatus = 0;
    let retryAfter = null;
    for (let i = 0; i < 6; i++) {
      const res = await invokeHandler({
        method: "POST",
        headers: { "content-type": "application/json" },
        body: {
          name: "Flood Tester",
          email: "flood@example.com",
          message: "Testing rate limit protection repeatedly.",
        },
        ip: spamIp,
      });
      lastStatus = res.status;
      retryAfter = res.headers["retry-after"];
    }
    assert.equal(lastStatus, 429);
    assert.ok(Number(retryAfter) >= 1, "Retry-After header must be set");
  });

  // 11. XSS escaping test when provider receives malicious HTML payload
  await check("Escapes HTML/XSS payloads before email forwarding", async () => {
    process.env.RESEND_API_KEY = "re_test_dummy_key";
    process.env.CONTACT_TO_EMAIL = "owner@example.com";
    process.env.RESEND_FROM_EMAIL = "Portfolio <noreply@example.com>";

    let sentBody = null;
    const originalFetch = global.fetch;
    global.fetch = async (url, init) => {
      sentBody = JSON.parse(init.body);
      return { ok: true };
    };

    try {
      const res = await invokeHandler({
        method: "POST",
        headers: { "content-type": "application/json" },
        body: {
          name: "<script>alert(1)</script>",
          email: "attacker@example.com",
          message: "Hello <img src=x onerror=alert(2)> test message",
        },
        ip: "198.51.100.55",
      });
      assert.equal(res.status, 200);
      assert.ok(!sentBody.html.includes("<script>"), "Raw <script> tag must be escaped");
      assert.ok(sentBody.html.includes("&lt;script&gt;"));
      assert.ok(!sentBody.html.includes("<img "));
      assert.ok(sentBody.html.includes("&lt;img "));
    } finally {
      global.fetch = originalFetch;
      delete process.env.RESEND_API_KEY;
      delete process.env.CONTACT_TO_EMAIL;
      delete process.env.RESEND_FROM_EMAIL;
    }
  });

  // 12. Reject unexpected payload fields (prevents recipient tampering / mass assignment)
  await check("Rejects unexpected JSON keys (to/bcc) with 400", async () => {
    const res = await invokeHandler({
      method: "POST",
      headers: { "content-type": "application/json" },
      body: {
        name: "Mallory",
        email: "mallory@example.com",
        message: "Trying to inject a custom recipient address.",
        to: "victim@example.com",
      },
      ip: "198.51.100.60",
    });
    assert.equal(res.status, 400);
    assert.match(res.json.error, /unexpected field/i);
  });

  // 13. Reject cross-site Sec-Fetch-Site when Origin header is omitted
  await check("Rejects cross-site Sec-Fetch-Site with 403", async () => {
    const res = await invokeHandler({
      method: "POST",
      headers: { "content-type": "application/json", "sec-fetch-site": "cross-site" },
      body: {
        name: "CrossSite",
        email: "cross@example.com",
        message: "Attempting a cross-site request without Origin.",
      },
      ip: "198.51.100.61",
    });
    assert.equal(res.status, 403);
  });

  // 14. Fail-closed Turnstile verification when TURNSTILE_SECRET_KEY is set
  await check("Enforces Turnstile CAPTCHA when configured (403 missing, 200 valid)", async () => {
    process.env.TURNSTILE_SECRET_KEY = "test_turnstile_secret";
    process.env.RESEND_API_KEY = "re_test_dummy_key";
    process.env.CONTACT_TO_EMAIL = "owner@example.com";
    process.env.RESEND_FROM_EMAIL = "Portfolio <noreply@example.com>";

    const originalFetch = global.fetch;
    global.fetch = async (url) => {
      if (String(url).includes("challenges.cloudflare.com")) {
        return { ok: true, json: async () => ({ success: true }) };
      }
      return { ok: true };
    };

    try {
      const missing = await invokeHandler({
        method: "POST",
        headers: { "content-type": "application/json" },
        body: {
          name: "NoCaptcha",
          email: "nocaptcha@example.com",
          message: "Submitting without a Turnstile verification token.",
        },
        ip: "198.51.100.62",
      });
      assert.equal(missing.status, 403);

      const valid = await invokeHandler({
        method: "POST",
        headers: { "content-type": "application/json" },
        body: {
          name: "RealHuman",
          email: "human@example.com",
          message: "Submitting with a valid Turnstile token.",
          turnstileToken: "mock-valid-token",
        },
        ip: "198.51.100.63",
      });
      assert.equal(valid.status, 200);
    } finally {
      global.fetch = originalFetch;
      delete process.env.TURNSTILE_SECRET_KEY;
      delete process.env.RESEND_API_KEY;
      delete process.env.CONTACT_TO_EMAIL;
      delete process.env.RESEND_FROM_EMAIL;
    }
  });

  // 15. Static hygiene, secret scan, CSP report-only check, and removed live login demo check
  await check("Static HTML/CSS/JS hygiene, headers, demo safety, and secret scan", async () => {
    const root = path.resolve(__dirname, "..");
    const files = ["index.html", "privacy.html", "terms.html", "404.html", "styles.css", "theme.js", "main.js", "api/contact.js", "vercel.json"];
    const secretPattern = /(sk-[a-zA-Z0-9]{20,}|ghp_[a-zA-Z0-9]{20,}|AIza[0-9A-Za-z_-]{30,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----)/;

    for (const file of files) {
      const content = fs.readFileSync(path.join(root, file), "utf8");
      assert.ok(!secretPattern.test(content), `Potential secret found in ${file}`);
      assert.ok(!/(NEXT_PUBLIC_|VITE_)/.test(content), `Public env prefix found in ${file}`);
      assert.ok(!/console\.(log|debug|warn|error)\(/.test(content), `console.* call found in ${file}`);
      if (file.endsWith(".html")) {
        const blankLinks = [...content.matchAll(/<a\b[^>]*target="_blank"[^>]*>/gi)].map((m) => m[0]);
        for (const tag of blankLinks) {
          assert.ok(/rel="noopener noreferrer"/i.test(tag), `Missing rel="noopener noreferrer" in ${file}: ${tag}`);
        }
        assert.ok(!/\son(click|error|load|submit)=/i.test(content), `Inline event handler in ${file}`);
      }
      if (file.endsWith(".js") && !file.startsWith("api/")) {
        assert.ok(!/\.innerHTML\s*=/.test(content), `innerHTML sink found in ${file}`);
        assert.ok(!/\beval\(/.test(content), `eval() found in ${file}`);
      }
    }

    const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
    const js = fs.readFileSync(path.join(root, "main.js"), "utf8");
    const css = fs.readFileSync(path.join(root, "styles.css"), "utf8");
    const vercelCfg = fs.readFileSync(path.join(root, "vercel.json"), "utf8");

    assert.ok(!html.includes("facebook-clone-main.vercel.app"), "Live Facebook login clone URL must be removed from index.html");
    assert.ok(!js.includes("facebook-clone-main.vercel.app"), "Live Facebook login clone URL must be removed from main.js");
    assert.ok(vercelCfg.includes("Content-Security-Policy-Report-Only"), "Report-Only CSP staging header must exist");
    assert.ok(!/transition\s*:\s*all\b/.test(css), "Avoid transition: all in styles.css");
    assert.ok(!html.includes("\u2014") && !js.includes("\u2014"), "No em-dashes in copy");

    const refs = new Set([
      ...[...html.matchAll(/assets\/[a-z0-9._-]+/gi)].map((m) => m[0]),
      ...[...js.matchAll(/assets\/[a-z0-9._-]+/gi)].map((m) => m[0]),
    ]);
    for (const ref of refs) {
      assert.ok(fs.existsSync(path.join(root, ref)), `Missing asset: ${ref}`);
    }
  });

  console.log(results.join("\n"));
  console.log(`\nTotal: ${results.length} security & quality checks passed.`);
}

runTests().catch((err) => {
  console.error("FAIL:", err);
  process.exit(1);
});
