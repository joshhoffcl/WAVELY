import { sendHtml, sendMethodNotAllowed } from "../lib/http.js";

// Phase 1 scaffold. Planned contract:
// GET /b/:id (rewritten to /api/page?id=:id) -> public bottle page with
// dynamic link-preview metadata, built in Phase 3. Until then this route
// returns a safe, static placeholder page with HTTP 501.

const ALLOWED_METHODS = ["GET"];

const PLACEHOLDER_PAGE = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Bottle pages are on their way — WAVELY</title>
  <meta name="description" content="Public WAVELY bottle pages and dynamic link previews are planned for Phase 3.">
  <meta name="robots" content="noindex">
  <meta name="theme-color" content="#071A33">
  <link rel="icon" href="/assets/icons/favicon.svg" type="image/svg+xml">
  <style>
    :root { color-scheme: dark; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
      font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
      color: #EAF2F8;
      background:
        radial-gradient(ellipse 80% 60% at 75% 0%, rgba(23, 72, 103, 0.55), transparent 60%),
        radial-gradient(ellipse 60% 50% at 10% 20%, rgba(16, 43, 70, 0.8), transparent 65%),
        #071A33;
    }
    main {
      width: min(100%, 520px);
      padding: 40px 32px;
      text-align: center;
      border: 1px solid rgba(217, 180, 106, 0.24);
      border-radius: 28px;
      background: rgba(16, 43, 70, 0.72);
      box-shadow: 0 32px 90px rgba(0, 0, 0, 0.35);
    }
    .mark {
      width: 64px;
      height: 64px;
      margin: 0 auto 20px;
      display: grid;
      place-items: center;
      border: 1px solid rgba(217, 180, 106, 0.35);
      border-radius: 50%;
      color: #D9B46A;
      font-size: 28px;
    }
    .eyebrow {
      margin: 0 0 12px;
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.22em;
      text-transform: uppercase;
      color: #D9B46A;
    }
    h1 {
      margin: 0 0 14px;
      font-family: Georgia, "Times New Roman", serif;
      font-size: clamp(2.2rem, 7vw, 3rem);
      font-weight: 500;
      line-height: 1.04;
    }
    p {
      margin: 0 auto 24px;
      max-width: 38ch;
      color: #B9CBD9;
      font-size: 0.95rem;
      line-height: 1.7;
    }
    a {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 48px;
      padding: 0 24px;
      border-radius: 999px;
      background: #D9B46A;
      color: #071A33;
      font-weight: 700;
      font-size: 0.9rem;
      text-decoration: none;
    }
    a:focus-visible { outline: 2px solid #EAF2F8; outline-offset: 3px; }
  </style>
</head>
<body>
  <main>
    <div class="mark" aria-hidden="true">✦</div>
    <p class="eyebrow">Phase 1 Foundation</p>
    <h1>Bottle pages are on their way.</h1>
    <p>Public bottle pages and dynamic link previews are planned for Phase 3. This link is reserved for a WAVELY bottle.</p>
    <a href="/">Back to WAVELY</a>
  </main>
</body>
</html>`;

export default async function handler(req, res) {
  const method = String(req?.method ?? "GET").toUpperCase();

  if (!ALLOWED_METHODS.includes(method)) {
    sendMethodNotAllowed(res, ALLOWED_METHODS);
    return;
  }

  sendHtml(res, 501, PLACEHOLDER_PAGE, { "X-Robots-Tag": "noindex" });
}
