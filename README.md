# Matta Naveen Portfolio

Personal portfolio for **Matta Naveen** (Analyst Trainee in Multi-Cloud Infrastructure at Cognizant and Web Developer), rebuilt from the original static HTML/CSS/JS repository and resume PDF with hardened Vercel serverless security headers and contact API.

## Structure

- `index.html`, `styles.css`, `main.js` — Main responsive portfolio (zero runtime dependencies, zero CDN scripts).
- `api/contact.js` — Vercel Serverless Function (`POST /api/contact`) with origin-locked CORS, strict Content-Type/size checks, honeypot spam trap, server-side validation, HTML escaping, and per-IP rate limiting.
- `privacy.html`, `terms.html` — Starter drafts marked for owner review before launch.
- `404.html` — Custom not-found page.
- `vercel.json` — Production security headers (`CSP`, `HSTS`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `COOP`, `CORP`) and asset cache rules.
- `sitemap.xml`, `robots.txt` — Search engine discovery files.
- `assets/` — Compressed project screenshots, portrait, favicon, Open Graph preview image, and custom Multi Cloud Infrastructure Lab visual.
- `tests/security-test.js` — Automated adversarial test suite for `/api/contact` and static security hygiene.
- `.env.example` — Environment variable placeholders only.

## Deploy on GitHub + Vercel

1. Push this repository to GitHub (`.env` files are ignored by `.gitignore`).
2. Import the repository into Vercel. No build command is needed; leave Output Directory empty.
3. Optional — to enable live email delivery from the contact form, add these **server-side** environment variables in Vercel Project Settings → Environment Variables:
   - `ALLOWED_ORIGINS=https://portfolio-v2-theta-blush.vercel.app` (replace with your actual Vercel URL if it changes)
   - `RESEND_API_KEY=<your-resend-api-key>`
   - `RESEND_FROM_EMAIL=Portfolio <verified-sender@yourdomain.com>`
   - `CONTACT_TO_EMAIL=kumarnaveen8901@gmail.com`
4. Until those variables are configured, `/api/contact` returns HTTP `503` honestly and directs visitors to email `kumarnaveen8901@gmail.com`.

## Rate Limiting Note

`api/contact.js` uses an in-memory sliding window (`5` requests per `15` minutes per IP). Because serverless instances do not share memory across cold starts or regions, swap in **Upstash Redis** or **Vercel KV** if you expect high traffic or sustained abuse.

## Local Verification

```bash
npm test
```

No `npm install` is required because this project has zero runtime or dev dependencies.
