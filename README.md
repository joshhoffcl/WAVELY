# WAVELY

WAVELY is a New Year 2027 personal bottle keepsake. Create a bottle, share one link, and let the people you love leave signed wishes for the year ahead. It is intentionally not a social network: there are no public profiles, discovery feeds, or follower counts.

## WAVELY 2027 incremental enhancements (main)

This incremental pass preserves the zero-dependency static/vanilla architecture, routes, design system, owner-key model, and existing notification/dialog system while adding:

- **Required sender identity:** every new wish requires a sender name, a valid Facebook profile link, a valid Instagram profile link, and explicit consent. Labels, placeholders, helper copy, privacy disclosure, checkbox copy, and validation messages are exact and mirrored between the client and server.
- **Strict Facebook profile URL validation:** HTTPS only, exact host allowlist (`facebook.com`, `www.facebook.com`, `m.facebook.com`, `web.facebook.com`), username, `profile.php?id=<digits>`, or `people/<name>/<digits>` paths only, no userinfo, non-443 ports, backslashes, whitespace, deceptive hosts, or tracking parameters. Posts, reels, videos, groups, events, watch, marketplace, pages, stories, sharing links, login pages, and other content routes are rejected with a non-profile message. Host/path are canonicalized before storage. WAVELY does not fetch or verify profile identity or existence.
- **Strict Instagram profile URL validation:** HTTPS only, exact host allowlist (`instagram.com`, `www.instagram.com`, `m.instagram.com`), single username profile paths only, no userinfo, non-443 ports, backslashes, whitespace, deceptive hosts, or tracking parameters. Posts, reels, stories, videos, direct messages, explore pages, hashtags, locations, sharing links, login pages, and other content routes are rejected with a non-profile message. Profile URLs are canonicalized before storage. WAVELY does not fetch or verify profile identity or existence and does not use Facebook or Instagram APIs or OAuth.
- **Legacy compatibility:** old stored messages without social profile links remain readable and display the exact fallbacks `Facebook profile not provided.` and `Instagram profile not provided.` No destructive Redis migration is performed. New records add `instagramUrl` to the existing message JSON alongside `facebookUrl`.
- **Owner inbox and viewer:** owner cards and the message viewer display clearly labeled `Facebook Profile` and `Instagram Profile` links opening in a new tab with `rel="noopener noreferrer"`, plus safe fallbacks for historical records. User-generated content remains plain text.
- **Comprehensive error handling:** client-side inline validation on blur, change, and submit; focus on the first invalid field; error clearing on correction; preserved inputs on failure; duplicate-submit prevention; backend field-error mapping; confirmed-save-only success animation; and safe global `error`/`unhandledrejection` toasts.
- **Mobile responsiveness:** on `<=980px` the live note preview moves inline inside the wish form (Name, Facebook profile link, Instagram profile link, Message, Category, Note appearance, Preview, Privacy disclosure, Consent, Send), with safe-area insets, `100dvh` fallbacks, 44px touch targets, 16px inputs, URL-friendly mobile keyboards, and refined 320/380/640/760px layouts. Verified no horizontal overflow from 320px to 1440px.
- **Polished motion:** shared duration/easing tokens, restrained hero/ocean/form/success/letter/count/tab animations, reduced particle counts on mobile, and full `prefers-reduced-motion` support. Existing layout and artwork are preserved.
- **Tests and QA:** automated coverage expanded to **163 tests**, including `tests/social-profiles.test.js` and `tests/enhancements.test.js`; local headless-Chrome QA against a mock Redis harness verified validation copy, blur validation, focus order, failure preservation, duplicate-submit blocking, saved-only success, both social links in owner/public views, privacy enforcement, legacy fallbacks, 320-1440px overflow, mobile form order, reduced motion, and zero console/page/log/network errors. Pushed directly to `main`; Vercel automatically deployed production and live API/browser smoke checks passed with disposable test data deleted.

## Phase 7 status — Production deployment and launch

Phase 7 prepared the completed Phase 1–6 application for a GitHub + Vercel + Upstash Redis production launch without changing the lightweight architecture, then deployed and verified production.

Shipped in the repository:

- **Production Vercel configuration** (`vercel.json`): static `public/` output, `cleanUrls`, `/b/:id` → `/api/page?id=:id` rewrite, no invented build or install command, security headers/CSP/HSTS/COOP, asset caching, and **Singapore `sin1`** as the single Hobby-compatible Function region to co-locate with the recommended Upstash primary region.
- **Deployment preflight** (`scripts/preflight.mjs`, `npm run preflight`): validates `vercel.json`, required project files, placeholder-only `.env.example`, and required/optional server-side environment variables without ever printing secret values. Use `npm run preflight -- --repo-only` for CI/config checks without credentials.
- **Production deployment documentation**: GitHub workflow, Vercel project settings, Upstash production database setup and region comparison, environment-variable matrix, preview/production separation, custom-domain preparation, monitoring/troubleshooting, maintenance, and a launch checklist with verified vs. owner-action items.
- **Deployment tests** (`tests/deployment.test.js`): validates Vercel config, `.env.example` placeholders, and preflight success/failure/secret-redaction behavior.
- **Vercel project prepared and deployed**: created `wavely` in team `projects-offcl` with Framework **Other**, Output Directory **public**, Node.js **24.x**, and `vercel.json` function region **`sin1`**. Production is live at **https://wavely-offcl.vercel.app**.
- **Upstash production database connected**: provisioned `wavely-production` (Upstash for Redis, **free plan**, primary region **`sin1`**) through the Vercel Marketplace and connected it to the project's **Production** environment. Marketplace-provided `KV_REST_API_URL` / `KV_REST_API_TOKEN` values were mapped to sensitive Vercel env vars `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` (values never printed or committed).
- **Live verification**: **43/43 live API smoke checks** and **25/25 live headless-Chrome UI checks** passed against `https://wavely-offcl.vercel.app`, including disposable bottle creation, owner key generation, Upstash persistence, wish submission, owner-only privacy (403/no leak), link-access privacy, owner recovery, customize/save, pause/resume, share dialog/story-card download, and permanent deletion; all disposable test bottles were deleted. Zero CSP/console/page/log errors on the live site.
- **Clean release commit**: repository changes committed as `Release: WAVELY 2027 production-ready` (`d4ed421`) on `main`, plus follow-up documentation/engines commits, all pushed fast-forward to `origin/main`; no force push, no rewritten history, no production Redis data changes.

Typography system (updated after launch):

- **Self-hosted variable fonts:** Fraunces (roman + italic, weights 500–600) for display/editorial headings and Instrument Sans (roman, weights 400–700) for body/UI, replacing Cormorant Garamond + Manrope. All WOFF2 assets live under `public/assets/fonts/` with Latin and Latin Extended subsets (`unicode-range` loads Latin Extended only on demand) and OFL license files alongside them.
- **Loading and CSP:** `public/index.html`, `lib/bottle-page.js` preload the 3 primary Latin files (`fraunces-latin-roman.woff2`, `fraunces-latin-italic.woff2`, `instrument-sans-latin-roman.woff2`); Google Fonts links/preconnects were removed and CSP tightened to `style-src 'self' 'unsafe-inline'; font-src 'self'`.
- **Type treatment:** refined editorial display scale (softer leading, `-0.02em` hero tracking, italic accents only on intentional words), tighter uppercase metadata labels (`0.14em`, weight 600), sentence-case buttons/nav, 16px body/input comfort pass, and matching Fraunces/Instrument Sans typography in the downloadable story card Canvas.

Still requiring owner action / follow-up (see [Production launch checklist](#production-launch-checklist-phase-7)):

- Configure a separate staging database and `UPSTASH_*` env vars for **Preview** deployments (a second free Upstash database was not available through the Marketplace; only paid plans were offered, so Preview was not pointed at production data).
- Optional custom domain/DNS configuration and real social-platform preview checks; real-device Safari/Chrome and screen-reader spot-check.

## Phase 6 status — Full audit, final polish & production readiness

Phase 6 is a targeted audit and final-polish pass over the completed Phase 1–5 application. It preserves the existing static architecture, routes, API contracts, Redis data design, owner-key model, and demo routes while finishing the public experience and production-readiness documentation.

Implemented in Phase 6:

- **Timezone-aware New Year countdown** (`public/countdown.js`):
  - Counts down to **January 1, 2027 at 12:00 AM Asia/Manila (UTC+8)** using the fixed ISO target `2027-01-01T00:00:00+08:00` (UTC `2026-12-31T16:00:00Z`), independent of the visitor’s local timezone.
  - Displays days, hours, minutes, and seconds with tabular numerals and an accessible `role="timer"` label; updates automatically once per second while the home view is visible.
  - Stops the interval when the target is reached, when leaving the home view, or when the tab becomes hidden; resumes on return without duplicate timers.
  - Clamps all values at zero and switches at/after the target to exactly **HAPPY NEW YEAR 2027** and **Here's to new beginnings and beautiful messages.** while keeping the rest of the site fully usable.
- **Current privacy notice and terms** (`public/legal-content.js`):
  - Rewrote the homepage Legal dialog and added the same dialog and footer **Privacy** / **Terms** controls to every real `/b/{ID}` bottle page.
  - Covers collected bottle/wish data, hashed owner keys, localStorage/backup behavior, visibility semantics (**Only Me** vs **Anyone With the Link**), signed display names, deletion of wishes and bottles, operator access to stored data, readable (non-end-to-end-encrypted) storage, provider backups/logs, and the explicit statement that WAVELY does not provide complete anonymity.
  - Removed the stale “Message submission is not available yet” Phase 3 copy.
- **SEO and social metadata**:
  - Homepage now has canonical, `og:url`, `og:locale`, `og:image` (1200×630 PNG, type, width, height, alt), `og:title`, `og:description`, `twitter:card=summary_large_image`, `twitter:title`, `twitter:description`, `twitter:image`, and `twitter:image:alt`; `app.js` resolves canonical/OG/Twitter image URLs to the absolute origin at runtime.
  - Bottle pages keep their escaped, server-rendered absolute metadata with added image type, locale, and Twitter image alt; unavailable/error pages now include default description, canonical, Open Graph, Twitter, and `noindex` metadata.
- **Security headers & CSP**:
  - `vercel.json` adds `Strict-Transport-Security`, `Cross-Origin-Opener-Policy`, and a scoped `Content-Security-Policy` allowing only same-origin scripts/connections/fonts, inline styles required by existing SVG/JS styling, and self/data/blob images (Google Fonts is no longer used).
  - `lib/http.js` now applies baseline security headers to JSON, HTML, and 204 responses and sets the same CSP on server-rendered HTML; `Vary: Authorization` and `Cache-Control: no-store` are preserved.
  - Browser QA against a local harness applying the `vercel.json` headers recorded **zero CSP violations, zero console errors, zero uncaught page errors, and zero unexpected log errors**.
- **Accessibility polish**:
  - Dialog helpers now capture the opener element, restore focus once after close/Escape (with a main-content fallback only if the opener is gone), and wire the confirm dialog consistently.
  - Wish-form category and appearance fieldsets reference their validation errors via `aria-describedby`; wish, creator, and customize forms expose `aria-busy` while saving.
  - Countdown heading changes use a polite live region; timer updates are `aria-live="off"` to avoid per-second announcements; reduced-motion mode disables artwork/celebration animation.
- **Performance & visual polish**:
  - Owner **Customize Appearance** live preview now updates text and `aria-label` without regenerating the bottle SVG on every keystroke; SVG artwork is regenerated only when an appearance option changes.
  - Added subtle glass rim highlights and wave glints to SVG artwork, plus a restrained countdown panel and celebration state that match the existing navy/champagne design system.
  - Demo paused copy now matches the real paused-bottle copy exactly.
  - Measured locally in headless Chrome against the Node QA harness (mock Redis): homepage DOMContentLoaded ~60–66 ms, load ~66–74 ms, 23 resources, 1,023 DOM nodes, ~1.78 MB JS heap; 30 consecutive customize title input events completed in ~0.8–1.1 ms without SVG replacement. These are local harness measurements, not production Lighthouse scores.
- **Mobile & responsive**:
  - Verified 320, 360, 375, 390, 430, 768, 1024, and 1440 px with no horizontal overflow and no clipped countdown units/labels; homepage, legal dialog, bottle pages, and shared/link-access visitor pages were screenshotted and visually inspected.
- **Sound**:
  - No licensed audio asset is present in the repository. The optional sound feature is intentionally **not enabled** rather than shipping unlicensed or placeholder audio; `public/assets/audio/` remains an empty placeholder. No autoplay or audio controls are rendered.
- **Error states**:
  - Verified temporary bottle load failure shows “The tide is out for a moment.” with **Try Again**, retry succeeds after the simulated 503, and invalid/missing bottle URLs return the 404 unavailable page with default metadata.
- **Production readiness docs**:
  - Added the deployment checklist below, updated testing evidence, architecture file list, limitations, and final deployment steps.

Intentionally **not** added in Phase 6:

- New dependencies, frameworks, bundlers, build steps, accounts, analytics, AI features, feeds, payments, service workers, or backend architecture changes.
- Audio playback without a licensed asset.
- Live Upstash/Vercel deployment or real social-platform preview verification (no credentials configured here).

### Production readiness checklist

- [x] `npm test` — 131 tests passed, 0 failed (including Phase 6 countdown/legal/metadata/header/focus tests).
- [x] `npm run check` — syntax checks pass for every backend/frontend module, including `public/countdown.js` and `public/legal-content.js`.
- [x] Browser QA — 68/68 checks passed in headless Chrome at 320–1440 px with zero CSP/console/page/log errors.
- [x] Homepage, bottle page, and unavailable page metadata present; user content escaped in metadata and HTML.
- [x] Security headers configured in `vercel.json` and verified locally with the same headers applied to HTML/static/API responses.
- [x] Privacy/terms content current and reachable from homepage and bottle page footers; focus restoration and Escape behavior verified.
- [x] Countdown target, timezone, non-negative clamping, celebration copy, timer stop on target/leaving home, and reduced-motion behavior verified.
- [x] No secrets, owner keys, hashes, or private messages exposed in metadata, share cards, DOM, or logs.
- [x] No unlicensed audio shipped; sound feature remains disabled and documented.
- [ ] Live Upstash Redis integration run against real credentials (blocked: `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` not configured here).
- [ ] Vercel production/preview deployment and live header/rewrite smoke test (blocked: no Vercel access/credentials here; verify HSTS/CSP as served by Vercel).
- [ ] Real social-platform Open Graph/Twitter card preview refresh (blocked: requires deployed public URL).
- [ ] Real-device mobile Safari/Chrome and screen-reader manual pass (blocked: no physical device/screen reader in this environment).
- [ ] Licensed audio asset decision (optional; blocked on asset/licensing).

> **Live integration note:** Upstash Redis and Vercel deployment checks were not run in this environment because `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` were not configured. Backend behavior is covered by automated tests against a mocked Upstash REST implementation, and the frontend was browser-tested against a local Node harness using the same API handlers, an in-memory Redis mock, and the `vercel.json` security headers. The Lua `EVAL` scripts assume standard Redis-compatible `EVAL` and `cjson` support; verify them once against your live Upstash database, then confirm Vercel serves the configured CSP/HSTS headers and `/b/:id` rewrite. See [Testing](#testing) and [Phase 6 limitations & remaining issues](#phase-6-limitations--remaining-issues).

## Phase 5 baseline — Owner dashboard, customization, sharing & permanent deletion

Phase 5 completed owner management on top of the Phase 1 foundation, Phase 2 design system, Phase 3 real bottles, and Phase 4 messages/inbox/privacy enforcement.

Implemented in Phase 5:

- **Complete owner dashboard** on `/b/{ID}` when the browser has the bottle’s owner key:
  - Bottle overview card with absolute bottle URL, created date, current message status, and privacy label.
  - Owner inbox stats, filters, refresh, message viewer, and all existing Phase 4 management controls preserved.
  - Action buttons for **Share My Bottle**, **Edit Bottle**, **Customize Appearance**, **Manage Privacy**, **Pause Messages / Resume Messages**, and **Delete Bottle**.
  - Private owner-key backup panel with copy and **Download Key Backup** controls plus an explicit warning that WAVELY stores only a hash and cannot recover or reset the key.
- **Bottle editing & live customization**:
  - Edit display name, bottle title, and introductory note; customize color, stopper, decoration, and background atmosphere.
  - Live draft preview beside the form updates immediately as text or appearance options change, using the real bottle artwork.
  - Saving persists through `PATCH /api/bottles` and updates the owner dashboard, public bottle page, and API immediately; refreshing restores saved values.
  - Client validation mirrors server limits, and server `validation_error` field details map back to the relevant form fields without discarding the draft.
- **Privacy confirmation**:
  - Privacy dialog shows exact copy: **Only Me** — “Your received wishes are visible only to you.”; **Anyone With the Link** — “Anyone who has your bottle link can read its messages.”
  - Changing visibility opens a custom confirmation dialog; Cancel restores the previous radio selection without sending a request.
  - Confirming updates Redis and the owner UI immediately, with public message retrieval enforced server-side on the next request. Failed updates show an inline error and restore the previous selection.
- **Pause / resume confirmation and visitor experience**:
  - Pausing opens a custom confirmation dialog; canceling leaves the bottle active. Resuming applies directly.
  - Paused visitor and visitor-preview pages show “This bottle is taking a little rest.” and “New wishes are temporarily paused. Please come back later.” with a disabled wish CTA; the composer cannot open and the backend rejects `POST /api/messages` with `403 messages_paused` until resumed.
- **Enhanced sharing & downloadable Instagram Story card**:
  - Share dialog shows bottle title/owner metadata, absolute bottle link, Copy Link, visible Share via Device (native `navigator.share` with graceful cancel and clipboard fallback), and Copy Caption.
  - Suggested caption copy: `I created my own WAVELY bottle for 2027! Leave me a little wish, message, or something you want me to remember. Every message means something. 🌊` followed by the bottle link.
  - 1080 × 1920 Instagram Story card rendered locally with Canvas 2D (navy/champagne design with bottle artwork, public title, owner name, and readable public link), live preview in the share dialog, Refresh Preview, and PNG download via `toBlob` + anchor download.
  - Story card and share dialog never include owner keys, hashes, private messages, saved statuses, or internal secrets. Instructions explain the image itself is not clickable and the owner must attach the link manually using Instagram’s Link sticker; WAVELY never posts to Instagram.
- **Owner-key backup UX**:
  - Creation success screen and owner dashboard offer **Download Key Backup**, producing a private `wavely-owner-key-{ID}.txt` file with the bottle link, owner key, and key-loss warning.
  - Owner-key dialog, creation success screen, and dashboard display warnings that the key is private, only a hash is stored server-side, and ownership cannot be recovered through WAVELY’s account-free system if the key and saved copy are lost.
  - Local owner key is preserved on failed deletion (including `401` and `503`) and cleared only after a confirmed successful `204` deletion.
- **Permanent atomic bottle deletion**:
  - Confirmation explains permanent removal, deletion of all associated messages, that the unique bottle link stops working, and that deletion cannot be undone; confirm button reads **Delete Bottle Permanently** and cancel keeps everything.
  - Backend verifies the owner key before issuing a single atomic `DEL bottle:{ID} bottle:{ID}:messages`; after success the bottle link and messages APIs return `404`, the completion state makes **Return Home** primary, and Redis contains neither key.
- **Security/API hardening**:
  - JSON APIs send `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, and `Vary: Authorization`.
  - `PATCH /api/bottles` preserves protected fields (`id`, `ownerKeyHash`, `createdAt`, `messageCount`, `messages`) and rejects unknown/protected fields; only editable metadata, appearance, visibility, and pause state are updated.
- **Tests, browser QA, and responsive checks**:
  - 121 unit/API/frontend tests pass and 89 browser QA checks pass across 360, 390, 430, 768, 1024, and 1440 px widths with zero console/page errors.

Intentionally **not** implemented in Phase 5:

- New frameworks, dependencies, bundlers, build steps, accounts/login, email recovery, analytics, AI features, moderation tools, replies/reactions, chat, global feeds, or notifications.
- Owner key rotation or account-based recovery; the account-free system cannot recover a lost key.
- Server-side image generation or Instagram API posting; the Story card is rendered in the browser and Instagram sharing is manual via the Link sticker.
- Real-time message push/websockets; new wishes still appear on refresh, after returning from the composer, or via Refresh.
- Owner key backup/export beyond the browser-generated text backup, copy controls, and local storage; no encrypted cloud key vault.

> **Live integration note:** Upstash Redis and Vercel deployment checks were not run in this environment because `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` were not configured. Backend behavior is covered by automated tests against a mocked Upstash REST implementation, and the frontend was browser-tested against a local Node harness using the same API handlers and an in-memory Redis mock. The Lua `EVAL` scripts assume standard Redis-compatible `EVAL` and `cjson` support; verify them once against your live Upstash database. See [Testing](#testing) and [Phase 5 limitations](#phase-5-limitations).

## Technology stack

- **Runtime:** Node.js `24.x` (pinned in `package.json` and Vercel project; supports `>=20` features), native ESM.
- **Frontend:** Static HTML, CSS, and vanilla ES modules in `public/` (no framework, bundler, or build step).
- **Backend:** Vercel serverless functions in `api/` with shared modules in `lib/`.
- **Storage:** Upstash Redis via its HTTPS REST API (no `@upstash/redis` dependency).
- **Tests:** Node’s built-in `node:test` runner and `node:assert/strict`.
- **Deployment config:** `vercel.json` serves `public/`, rewrites `/b/:id` to `/api/page?id=:id`, pins functions to `sin1` (Singapore), and applies baseline security headers plus HSTS, COOP, and a scoped Content Security Policy.

## Project architecture

```text
WAVELY/
├── api/
│   ├── bottles.js          # POST/GET/PATCH/DELETE /api/bottles
│   ├── messages.js         # POST/GET/PATCH/DELETE /api/messages
│   └── page.js             # GET /b/:id HTML page (dynamic metadata)
├── lib/
│   ├── bottle-page.js      # Escaped dynamic bottle/unavailable HTML templates + dialogs/flight markup
│   ├── bottles.js          # Bottle service: persistence, serializers, owner auth helpers
│   ├── http.js             # JSON/HTML/204/405/501 response helpers
│   ├── messages.js         # Message service: validation-agnostic persistence, Lua atomic scripts, serializers
│   ├── request.js          # Query/origin parsing and bounded JSON body reader
│   ├── security.js         # IDs, owner keys, hashing, bearer auth, rate limiting
│   ├── store.js            # Upstash Redis REST client and key builders
│   └── validation.js       # Canonical enums, limits, bottle/message validators
├── public/
│   ├── index.html          # App shell, countdown, demo routes, metadata, legal dialog
│   ├── app.js              # Home/demo router, countdown lifecycle, metadata, legal wiring, real bottle bootstrap
│   ├── api.js              # Browser API client (bottles + messages) and error mapping
│   ├── countdown.js        # Asia/Manila New Year 2027 countdown state, rendering, and timer controller
│   ├── legal-content.js    # Shared privacy notice and terms HTML content
│   ├── bottle-model.js     # Canonical API ↔ Phase 2 internal bottle option mapping
│   ├── message-model.js    # Message categories/styles, validation, normalization, stats/filtering
│   ├── owner-key.js        # Per-bottle local owner-key storage, backup builder/download
│   ├── creator.js          # Bottle Studio (real creation + demo edit)
│   ├── creation-success.js # One-time link/owner-key success screen with backup download
│   ├── real-bottle.js      # Real /b/:id owner dashboard, live customization, privacy/pause/delete, inbox controller
│   ├── real-wish.js        # Real visitor wish composer, live preview, flight/success animation
│   ├── share.js            # Share dialog, clipboard, caption, Canvas 2D 1080×1920 story card
│   ├── art.js              # SVG bottle/atmosphere artwork
│   ├── bottle.js           # Demo route dispatcher
│   ├── demo.js             # Phase 2 demo state, option lists, sample wishes
│   ├── owner.js            # Demo owner view
│   ├── visitor.js          # Demo visitor + wish views
│   ├── ui.js               # Dialogs, toast, escaping, dates, helpers
│   ├── style.css           # Full design system + Phase 3–6 additions
│   └── assets/
│       ├── icons/favicon.svg
│       └── images/og-wavely.png
├── tests/
│   ├── helpers/mock-redis.js
│   ├── api.test.js
│   ├── bottles.test.js
│   ├── frontend.test.js
│   ├── messages-api.test.js
│   ├── messages.test.js
│   ├── request.test.js
│   ├── security.test.js
│   ├── share.test.js
│   ├── phase6.test.js      # Countdown, legal content, metadata, security headers, focus restoration
│   ├── deployment.test.js  # Vercel config, env placeholders, preflight secret redaction
│   └── validation.test.js
├── scripts/
│   └── preflight.mjs       # Deployment/env/config preflight without printing secrets
├── .env.example
├── package.json
├── vercel.json
└── README.md
```

## Getting started

### Prerequisites

- Node.js 20 or newer.
- An Upstash Redis database (REST URL and token) for real bottle/message persistence.
- Optional: Vercel CLI for running the serverless functions locally with `vercel dev`.

### Run checks and tests

```bash
npm test
npm run check
```

`npm test` runs all unit/API/service/page/frontend-module tests using Node’s test runner and a mocked Upstash REST client. `npm run check` syntax-checks every backend and frontend JavaScript module.

### Environment variables

Copy `.env.example` to `.env` for local development, or configure variables in Vercel **Project Settings → Environment Variables** for Production, Preview, and Development separately. The complete set used by the code is:

| Variable | Required | Scope | Configure in | Purpose |
| --- | --- | --- | --- | --- |
| `UPSTASH_REDIS_REST_URL` | Yes | Server-only | Vercel Production/Preview/Development; local `.env` | HTTPS REST URL of the Upstash Redis database. Must use `https://`. |
| `UPSTASH_REDIS_REST_TOKEN` | Yes | Server-only | Vercel Production/Preview/Development; local `.env` | Upstash REST bearer token. Never exposed to `public/`. |
| `WAVELY_BOTTLE_CREATE_LIMIT` | No | Server-only | Vercel env or local `.env` | Bottles allowed per client per window. Default `10`. |
| `WAVELY_BOTTLE_CREATE_WINDOW_SECONDS` | No | Server-only | Vercel env or local `.env` | Bottle-creation rate-limit window in seconds. Default `60`. |
| `WAVELY_MESSAGE_RATE_LIMIT` | No | Server-only | Vercel env or local `.env` | Message submissions allowed per hashed client per window. Default `20`. |
| `WAVELY_MESSAGE_RATE_WINDOW_SECONDS` | No | Server-only | Vercel env or local `.env` | Message rate-limit window in seconds. Default `60`. |
| `WAVELY_MESSAGE_LIMIT_PER_BOTTLE` | No | Server-only | Vercel env or local `.env` | Maximum messages stored per bottle. Default `500`. |

- **Public vs. server-only:** every variable above is server-only. There are no public build-time variables, no `NEXT_PUBLIC_`/`VITE_` variables, and no frontend configuration secrets.
- **Production vs. Preview:** use a dedicated production Upstash database for Production and a separate staging database for Preview deployments. Preview deployments should never point at production data. Configure Production and Preview values independently in Vercel; do not promote a preview database to production by copying data.
- **Validation:** run `npm run preflight` with the target environment loaded to check required variables, HTTPS URL shape, optional positive-integer overrides, and `vercel.json`. The command never prints token values. Use `npm run preflight -- --repo-only` for repository/config checks without credentials.
- Never expose `UPSTASH_REDIS_REST_URL` or `UPSTASH_REDIS_REST_TOKEN` in `public/`, never prefix them with `NEXT_PUBLIC_` or `VITE_`, and never commit real values. If Redis is not configured, APIs and `/b/:id` return safe `503` responses without leaking configuration details.

### Preview the frontend locally

A plain static server can preview the homepage and Phase 2 demo routes, but real creation, messages, and `/b/:id` need the API and Redis configuration:

```bash
# Static preview only (Phase 2 demo routes and homepage)
python -m http.server 4173 --directory public

# Full local preview with serverless functions + configured Upstash env
npx vercel dev
```

With `vercel dev` (or any local server that routes `/api/*` and rewrites `/b/:id` to `/api/page?id=:id`), open `http://localhost:3000/` and use `#/create` to create a real bottle, or open `/b/{ID}` directly.

### Routes

| Route | Behavior |
| --- | --- |
| `/` | Homepage (Phase 2 design). |
| `/#/create` | Bottle Studio. **Creates a real Redis-backed bottle** and shows the one-time owner key + share link. |
| `/b/{ID}` | Real shareable bottle page. Owner view with inbox when this browser has the bottle’s saved owner key; otherwise visitor view with real wish composer and link-access public wishes. |
| `/#/owner` | Phase 2 demo owner view with sample wishes (frontend-only). |
| `/#/visitor` | Phase 2 demo visitor view (frontend-only). |
| `/#/wish` | Phase 2 demo wish form (frontend-only; never calls the real message API; 2,000-character limit updated). |
| `/#/create?mode=edit` | Phase 2 demo edit flow (frontend-only). |

## API endpoints

All JSON endpoints use `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `Vary: Authorization`, and `Content-Type: application/json; charset=utf-8`. JSON request bodies are limited to 16 KiB. Unknown request fields are rejected.

### `POST /api/bottles` — Create a bottle

Request body:

```json
{
  "ownerName": "Maya",
  "title": "A Bottle of Little Hopes",
  "note": "A short note for visitors.",
  "appearance": {
    "color": "ocean-blue",
    "stopper": "golden-cap",
    "decoration": "golden-stars",
    "background": "midnight-ocean"
  },
  "messageVisibility": "owner-only"
}
```

- Required: `ownerName` (≤40 code points), `title` (≤70), `appearance` values from the canonical lists. `note` is optional (≤250, multiline plain text). `messageVisibility` defaults to `owner-only`.
- Rate-limited per hashed client identifier (`bottle-create:{hashedIp}`): default 10 creations per 60 seconds. Over limit returns `429` with `Retry-After` and `retryAfter`.
- Success `201` returns `{ success: true, bottle, ownerKey, shareUrl }`. The response never includes `ownerKeyHash`; `ownerKey` is returned only once.

### `GET /api/bottles?id={ID}` — Fetch a bottle

- Without `Authorization`: public view, `authorized: false`. `note` is omitted for `owner-only` bottles and included for `link-access` bottles. `messageCount` is returned as a count only; never message contents.
- With `Authorization: Bearer {ownerKey}`: verifies the key. Valid → `authorized: true` and the owner view including `note`. Invalid/malformed bearer → `401 unauthorized`.
- Invalid ID shape → `400 validation_error`. Missing bottle → `404 not_found`. Redis missing/failing → `503 storage_unavailable`.

### `PATCH /api/bottles?id={ID}` — Update bottle metadata (owner)

Requires `Authorization: Bearer {ownerKey}`. Accepts any non-empty subset of `ownerName`, `title`, `note`, `appearance` (partial appearance objects are merged with existing values), `messageVisibility` (`owner-only` | `link-access`), and `acceptingMessages` (boolean). Returns `200` with `{ success: true, bottle, shareUrl }`. Protected fields (`id`, `ownerKeyHash`, `createdAt`, `messageCount`, `messages`) are never writable through this endpoint; unknown or protected fields → `400 validation_error`. Updates preserve existing messages, message count, creation timestamp, and owner key hash, and only write changed bottle fields plus `updatedAt`. Empty/unknown/invalid bodies → `400 validation_error`; wrong key → `401 unauthorized`; missing bottle → `404 not_found`. Privacy and pause changes are persisted immediately and enforced by subsequent bottle/message requests.

### `DELETE /api/bottles?id={ID}` — Delete a bottle (owner)

Requires `Authorization: Bearer {ownerKey}`. Verifies ownership, then atomically deletes `bottle:{ID}` and `bottle:{ID}:messages` with a single Redis `DEL` command, returning `204` with no body. After success, the bottle link and messages APIs return `404` and all associated wishes are gone. Wrong/missing key → `401`; missing bottle → `404`; Redis failure → `503` and stored data remains untouched.

### `POST /api/messages?bottle={ID}` — Submit a wish

Requires `Content-Type: application/json` (`415 unsupported_media_type` otherwise). Request body:

```json
{
  "senderName": "Joshua",
  "facebookUrl": "https://www.facebook.com/your.profile",
  "instagramUrl": "https://www.instagram.com/your.username/",
  "content": "Wishing you a bright and peaceful 2027!",
  "category": "new-beginnings",
  "appearance": "champagne",
  "consent": true
}
```

- `senderName`: required, 1–40 Unicode code points, single-line plain text. Must contain a visible letter or number. Anonymous aliases (`Anonymous`, `anon`, `guest`, `unknown`, `stranger`, `someone`, `no name`, etc.) and invisible-only names are rejected. Missing/blank → `Please enter your name.`
- `facebookUrl`: required, max 2048 characters, strict HTTPS Facebook profile URL validation using the host/path allowlist above. Missing → `Please enter your Facebook profile link.` Invalid → `Please provide a valid Facebook profile URL.` Content routes → `Please enter your personal profile link, not a post or video link.` Canonicalized before storage; WAVELY never fetches or verifies the link.
- `instagramUrl`: required, max 2048 characters, strict HTTPS Instagram profile URL validation using the host/path allowlist above. Missing → `Please enter your Instagram profile link.` Invalid → `Please provide a valid Instagram profile URL.` Content routes → `Please enter your personal profile link, not a post or video link.` Canonicalized before storage; WAVELY never fetches or verifies the link.
- `content`: required, 1–2,000 Unicode code points, multiline plain text. Spaces and line breaks count toward the limit. Blank/invisible-only content is rejected. Stored as plain text, never HTML. Missing/blank → `Please write a message before sending.`
- `consent`: required literal `true`. Missing or false → `Please acknowledge the privacy notice.` Stored internally with the message but omitted from every API response.
- `category`: required, one of the seven categories: `new-beginnings`, `thank-you-2026`, `dreams-wishes`, `love-friendship`, `encouragement`, `dear-stranger`, `random-thoughts`.
- `appearance`: required, one of the five note appearances matching the Phase 2 frontend IDs: `classic`, `midnight`, `champagne`, `starlight`, `ocean`. For compatibility, the server also accepts and normalizes display-derived aliases: `classic-paper` → `classic`, `midnight-blue` → `midnight`, `champagne-gold` → `champagne`, `ocean-mist` → `ocean`. Responses and stored records always use the canonical frontend IDs.
- Server-side checks before writing: valid JSON body, valid bottle ID, bottle exists, `acceptingMessages` is true, capacity (`messageCount` precheck; Lua `HLEN` is the final authority), and rate limit.
- Rate limit: default 20 submissions per 60 seconds per hashed network identifier, using key `message-submit:{hashedClientId}` → Redis `ratelimit:message-submit:{hash}`. The bucket is shared across bottles for the same network identifier. Over limit returns `429 rate_limited` with `Retry-After` and `retryAfter`.
- Success `201`:

```json
{
  "success": true,
  "message": {
    "id": "AbCdEfGhIjKlMnOp",
    "senderName": "Joshua",
    "facebookUrl": "https://www.facebook.com/your.profile",
    "instagramUrl": "https://www.instagram.com/your.username/",
    "content": "Wishing you a bright and peaceful 2027!",
    "category": "new-beginnings",
    "appearance": "champagne",
    "createdAt": "2026-12-29T10:00:00.000Z"
  }
}
```

The public response omits `isRead`/`isSaved` and `consent`, and never contains owner keys or hashes. Error responses: `400 validation_error` (with field details), `400 invalid_json`/`invalid_request`, `403 messages_paused`, `404 not_found`, `409 bottle_full`, `413 payload_too_large`, `415 unsupported_media_type`, `429 rate_limited`, `500 message_creation_failed`/`server_error`, `503 storage_unavailable`.

### `GET /api/messages?bottle={ID}` — Retrieve wishes

- **Valid owner bearer** (`Authorization: Bearer {ownerKey}`): `200` with `{ success: true, authorized: true, bottleId, messages, count }`. Each message includes `id`, `senderName`, `facebookUrl`, `instagramUrl`, `content`, `category`, `appearance`, `createdAt`, `isRead`, `isSaved`. `consent` is never returned.
- **Authorization header present but invalid/malformed**: `401 unauthorized`; no messages are read or returned.
- **No authorization + `owner-only` bottle**: `403 messages_private`. The handler returns before calling `HGETALL` on the messages hash, so no private content is read or leaked.
- **No authorization + `link-access` bottle**: `200` with `{ success: true, authorized: false, bottleId, messages, count }`. Public messages include only `id`, `senderName`, `facebookUrl`, `instagramUrl`, `content`, `category`, `appearance`, `createdAt`; `isRead`, `isSaved`, and `consent` are never included.
- Messages are returned newest first (`createdAt` descending, then `id` descending). Invalid bottle ID → `400`; missing bottle → `404`; storage failure → `503`.

### `PATCH /api/messages?bottle={ID}&id={messageId}` — Update owner status

Requires `Content-Type: application/json` and `Authorization: Bearer {ownerKey}`. Accepts a non-empty subset of `{ "isRead": true|false, "isSaved": true|false }`. Unknown fields, nulls, non-booleans, or empty bodies → `400 validation_error`. The Lua update script checks bottle/message existence, decodes the stored JSON, changes only the provided boolean fields, and re-encodes it so message content and metadata are preserved. Returns `200` with `{ success: true, message }` including owner status fields. Wrong/missing key → `401`; missing bottle/message → `404`; cross-bottle message ID → `404`; Redis failure → `503`.

### `DELETE /api/messages?bottle={ID}&id={messageId}` — Delete a wish (owner)

Requires `Authorization: Bearer {ownerKey}`. The Lua delete script checks bottle/message existence, removes the field with `HDEL`, syncs `bottle.messageCount` to the resulting `HLEN`, updates `updatedAt`, and returns `204` with no body. Missing/invalid IDs → `400`/`404`; wrong key → `401`; cross-bottle message ID → `404`; Redis failure → `503`.

Other methods on `/api/messages` return `405` with `Allow: GET, POST, PATCH, DELETE`.

### `GET /b/{ID}` — Shareable bottle page

`vercel.json` rewrites `/b/:id` to `/api/page?id=:id`. `api/page.js` only accepts `GET` (other methods return `405` with `Allow: GET`).

- Valid existing bottle → `200` full HTML shell with dynamic escaped title/description/canonical/Open Graph/Twitter metadata, `<body data-view="bottle" data-bottle-id="{ID}">`, `#view-bottle` loading state, Phase 5 share dialog (`#share-card-preview`, `#share-bottle-meta`, story-card controls), privacy confirmation dialog copy, owner-key backup dialog, message viewer dialog, wish-flight overlay, `/style.css`, and `/app.js`.
- **Never** server-renders the private note, owner key, owner key hash, or message contents into the HTML.
- Invalid ID or missing bottle → `404` safe unavailable HTML with `meta robots noindex`, `X-Robots-Tag: noindex`, and no app script.
- Redis unconfigured/failing → `503` safe unavailable HTML with `noindex` and `Retry-After: 30`.

### Validation limits and canonical enums

- `ownerName`: required, 1–40 Unicode code points, single-line sanitized plain text.
- `title`: required, 1–70 code points, single-line sanitized plain text.
- `note`: optional, 0–250 code points, multiline plain text (control characters stripped; line endings normalized).
- Message `senderName`: required, 1–40 code points, single-line, meaningful visible letter/number, not anonymous.
- Message `content`: required, 1–2,000 code points, multiline, not blank/invisible-only.
- Canonical bottle appearance values:
  - Colors: `crystal-clear`, `ocean-blue`, `midnight-blue`, `champagne-gold`, `frosted-glass`
  - Stoppers: `classic-cork`, `golden-cap`, `silver-cap`
  - Decorations: `golden-stars`, `small-ribbons`, `floating-sparkles`, `new-year-confetti`, `minimalist`
  - Backgrounds: `midnight-ocean`, `starlit-sky`, `golden-celebration`, `moonlit-waves`
- Message categories: `new-beginnings`, `thank-you-2026`, `dreams-wishes`, `love-friendship`, `encouragement`, `dear-stranger`, `random-thoughts`.
- Message appearances (canonical frontend IDs): `classic`, `midnight`, `champagne`, `starlight`, `ocean`; accepted aliases normalize as described above.
- Visibilities: `owner-only`, `link-access`.
- IDs: exactly 16 URL-safe characters (`[A-Za-z0-9_-]`).
- Owner keys: exactly 43 URL-safe characters (32 random bytes, base64url).

### `messageVisibility` semantics

- **`owner-only` (Only Me)**: the introductory `note` is private. Public `GET /api/bottles` omits it; the SSR page never contains it; public `GET /api/messages` returns `403 messages_private` without reading messages; the visitor view does not call the messages API, does not render message content, and renders no note-style art from real messages. The owner-authorized response includes the note and all messages with statuses.
- **`link-access` (Anyone With the Link)**: the introductory `note` is included in public `GET /api/bottles` and shown on the visitor view; public `GET /api/messages` returns public message fields only. The visitor view displays read-only public wishes and uses their note appearances in bottle artwork. Owner statuses (`isRead`/`isSaved`) remain visible only to the owner. The owner key is never shared.

## Redis data design

### `bottle:{ID}` hash

| Field | Stored value |
| --- | --- |
| `id` | 16-character URL-safe bottle ID |
| `ownerName` | Sanitized plain text |
| `title` | Sanitized plain text |
| `note` | Sanitized plain text (returned publicly only for `link-access`) |
| `appearance` | JSON string of canonical `{ color, stopper, decoration, background }` |
| `messageVisibility` | `owner-only` or `link-access` |
| `acceptingMessages` | `"1"` or `"0"` |
| `ownerKeyHash` | 64-character lowercase SHA-256 hex digest of the raw owner key |
| `messageCount` | Actual stored message count, kept in sync with `HLEN bottle:{ID}:messages` on create/delete |
| `createdAt` | ISO-8601 timestamp |
| `updatedAt` | ISO-8601 timestamp; updated on bottle edits and message create/delete |

### `bottle:{ID}:messages` hash

Created lazily on the first message write. Each field is a message ID; each value is a JSON string:

```json
{
  "id": "AbCdEfGhIjKlMnOp",
  "senderName": "Joshua",
  "facebookUrl": "https://www.facebook.com/your.profile",
  "content": "Wishing you a bright and peaceful 2027!",
  "category": "new-beginnings",
  "appearance": "champagne",
  "createdAt": "2026-12-29T10:00:00.000Z",
  "isRead": false,
  "isSaved": false,
  "consent": true
}
```

- Legacy message records created before this enhancement are read safely with `facebookUrl: ""`, `instagramUrl: ""`, and `consent: false`; they are not destructively migrated. UI displays `Facebook profile not provided.` and `Instagram profile not provided.` for missing legacy links.
- `facebookUrl` is canonicalized and validated before storage; `consent` is stored internally as `true` and never returned by the API.
- No owner key, owner key hash, or owner-only secret is ever stored in message JSON.
- Redis removes the hash key automatically when its last field is deleted; the mock Redis mirrors this.
- Deleting a bottle atomically deletes both `bottle:{ID}` and `bottle:{ID}:messages` in one `DEL` command; no message hash or orphaned bottle key remains.

### Rate-limit keys

- `ratelimit:bottle-create:{hashedClientId}` — integer counter with TTL used by the bottle-creation rate limiter.
- `ratelimit:message-submit:{hashedClientId}` — integer counter with TTL used by the message-submission rate limiter. The client identifier is a truncated SHA-256 hash of the forwarded/real client IP, never the raw IP; the bucket is global across bottles for that network identifier.

### Write operations and atomicity

1. **Bottle creation:** `HSETNX bottle:{ID} id {ID}` atomically claims the ID; retries up to 5 times on collision. `HSET bottle:{ID}` writes all fields. A failed `HSET` triggers best-effort `DEL bottle:{ID}` and `503`.
2. **Message creation:** a single `EVAL` Lua script (`-- wavely:message-create`) checks bottle existence, `acceptingMessages == "1"`, `HLEN messagesKey < capacity`, and `HEXISTS messagesKey messageId`. It writes the message JSON via `HSET`, reads the new `HLEN`, and writes `bottle.messageCount` plus `updatedAt`. Capacity and collision checks are atomic, so concurrent submissions cannot exceed the configured per-bottle capacity. The service retries generated message IDs up to 5 times on collision.
3. **Message status update:** a single `EVAL` Lua script (`-- wavely:message-update`) checks bottle/message existence, decodes the stored JSON with `cjson.decode`, updates only provided `isRead`/`isSaved`, re-encodes with `cjson.encode`, and writes the field back. Other fields are preserved.
4. **Message delete:** a single `EVAL` Lua script (`-- wavely:message-delete`) checks bottle/message existence, `HDEL`s the field, reads the new `HLEN`, and writes `bottle.messageCount` plus `updatedAt`.
5. **Bottle updates (Phase 5 editing, privacy, pause):** read `HGETALL`, merge provided fields (including partial appearance), write only changed fields plus `updatedAt` via `HSET`. Protected fields (`id`, `ownerKeyHash`, `createdAt`, `messageCount`, message hash contents) are preserved and cannot be overwritten by the update API.
6. **Bottle deletes:** a single atomic `DEL bottle:{ID} bottle:{ID}:messages` after owner verification. If Redis fails, `503` is returned and no partial deletion is attempted.

## Owner-key security and privacy

- **Generation:** 32 cryptographically random bytes from `node:crypto.randomBytes`, base64url-encoded to 43 characters (256-bit entropy). Bottle IDs use 12 random bytes → 16 URL-safe characters; message IDs use 12 random bytes → 16 URL-safe characters.
- **Storage:** only `ownerKeyHash = SHA-256(ownerKey)` is stored in Redis. The raw key is never persisted server-side, logged, or returned by any endpoint other than the initial `POST /api/bottles` response. Message JSON never contains owner secrets.
- **Verification:** `verifyOwnerKey` validates the 64-hex hash shape, recomputes the SHA-256 digest, and compares with `crypto.timingSafeEqual`.
- **Transport:** owner operations use `Authorization: Bearer {ownerKey}` only. The key is never placed in a query string, share link, page HTML, metadata, or response body for GET/PATCH/DELETE. Requests with any malformed Authorization header on a message GET are rejected `401` rather than treated as public.
- **Browser storage & backup UX:** after creation, the frontend stores the key in `localStorage` under `wavely:owner:{ID}` (with an in-memory fallback if storage is unavailable) and never includes it in URLs or logs. The creation success screen and owner dashboard show copy and **Download Key Backup** controls, generating a private `wavely-owner-key-{ID}.txt` file with the bottle link and key-loss warning. The UI warns that the key is private, only a hash is stored server-side, and ownership cannot be recovered through WAVELY’s account-free system if the key and saved copy are lost. A visitor can open the owner-key dialog to enter a saved key; wrong keys are rejected by the server and never stored. Invalid stored keys on page load are removed with a visible notice and fall back to visitor view. Failed deletion (including `401` and `503`) preserves the local key and owner view; the key is cleared only after a confirmed successful `204` deletion.
- **Message privacy:** owner-only public GET returns `403` before reading messages; public serializers omit `isRead`/`isSaved`/`consent`; sender name, Facebook profile link, and Instagram profile link follow the bottle's existing visibility (owner responses always include them; link-access public messages include them; owner-only public messages return 403 with no sender/content leak). Link-access public cards/viewer show no owner statuses or management controls; owner-only visitor views never call the messages API; preview-as-visitor follows the same public rules. The consent checkbox discloses that name, Facebook profile link, Instagram profile link, and message are shared according to the bottle's privacy settings. WAVELY does not fetch or verify Facebook or Instagram profiles and does not use Facebook or Instagram APIs or OAuth. Privacy changes require confirmation in the UI and are enforced server-side immediately on the next request.
- **Share/story privacy:** share links, captions, native share payloads, and the Canvas story card include only the public bottle URL, public title, and owner display name. Owner keys, hashes, private messages, saved flags, and internal secrets never appear in share dialog DOM, story card text, filenames, or downloaded backups beyond the explicit private owner-key backup file.
- **Input/output safety:** user text is sanitized as plain text and escaped with `escapeHtml` in dynamic page metadata and DOM templates; the live note preview uses `textContent`. Tests cover script-tag payloads, invisible/bidi characters, anonymous names, and code-point limits.
- **Rate limiting:** bottle creation and message submission are limited per hashed IP identifier; Redis failures map to safe `503` responses. Optional environment overrides exist for tests/deployments.
- **Secret hygiene:** no Upstash credentials or owner keys are present in `public/`; `.env.example` contains empty placeholders only; tests and browser QA scan stored messages, HTML, DOM, share dialogs, story cards, downloads, and Redis dumps for raw keys, hashes, and private content.

## Frontend integration

The existing Phase 2 visual system, artwork, dialogs, responsive layouts, and demo routes were preserved. Phase 4 adds:

- **`public/message-model.js`** — imports the exact Phase 2 category and note-style lists from `public/demo.js`; exposes message limits, appearance aliases, sanitization, anonymous/invisible-name detection, client validation mirroring the server, payload building, API message normalization, ID validation, stats, and filters.
- **`public/api.js`** — message client functions (`submitMessage`, `fetchMessages`, `updateMessage`, `deleteMessage`) with pre-fetch input validation, bearer auth headers, 204 handling, safe response validation, and message-specific error mapping (`describeMessageError`), while retaining bottle API behavior.
- **`public/real-wish.js`** — real visitor wish composer rendered into `/b/{ID}`: 40/2,000 limits, seven category chips, five note styles, live plain-text preview, live character counter with near/over-limit warnings, privacy notice explaining visibility, client validation with field errors, API failure feedback that preserves the form, and a flight/success overlay that starts only after `POST /api/messages` resolves. Supports reduced-motion fallback and reset/write-another.
- **`public/real-bottle.js`** — real page controller extended with message loading modes (`owner`, `public`, `none`), owner inbox stats/cards/filters/refresh/error-retry, viewer open auto-read, manual read/unread, save/unsave, delete with confirmation, public link-access read-only list/viewer, preview-as-visitor public rules, owner-key recovery inbox loading, and bottle count synchronization.
- **`public/api.js` + `public/real-bottle.js`** — owner-only visitor views make no `/api/messages` request; link-access visitor views fetch public messages without the owner key.
- **`lib/bottle-page.js`** — adds the `#message-dialog` markup (with `#message-read-toggle-button`, save/remove buttons) and `#wish-flight` overlay/success markup to `/b/{ID}`.
- **`public/visitor.js`** — Phase 2 demo wish form updated to the 2,000-character limit to match the real wish composer; demo routes remain frontend-only.
- **`public/style.css`** — styles for public message card content, inbox toolbar/refresh, form error banner, button-style back links, and mobile inbox toolbar wrapping.
- **`api/messages.js` / `lib/messages.js` / `lib/validation.js`** — complete message API, service, Lua atomic scripts, and validation.

Phase 5 frontend additions:

- **`public/real-bottle.js`** — owner dashboard overview (absolute URL, created date, status, privacy), **Edit Bottle** / **Customize Appearance** live preview panel with draft updates and server field-error mapping, privacy confirmation flow, pause confirmation and paused visitor copy/disabled CTA, owner-key backup download and warning, permanent delete confirmation with local-key preservation on failure, completion state with **Return Home** primary, and share dialog opening with explicit absolute link.
- **`public/share.js`** — preserves Phase 1–4 URL/payload/copy/share functions and adds `STORY_CARD_WIDTH`/`HEIGHT` (1080×1920), `SHARE_CAPTION_TEXT`, `buildShareCaption`, `storyCardFilename`, `buildStoryCardModel`, `renderStoryCardCanvas` (Canvas 2D navy/champagne card with bottle artwork, public title/owner/readable URL), and `downloadStoryCardPng` (PNG blob download). Native share falls back to clipboard copy; cancellation is handled without error; the share dialog populates `#share-bottle-meta`, live canvas preview, caption, Refresh Preview, and Download Story Card. A DOM `.share-card` fallback is used only if Canvas 2D is unavailable.
- **`public/owner-key.js`** — adds `OWNER_KEY_BACKUP_WARNING`, `ownerKeyBackupFilename`, `buildOwnerKeyBackup`, and `downloadOwnerKeyBackup` for private text backups, while retaining per-bottle storage and memory fallback.
- **`public/creation-success.js`** — adds **Download Key Backup** and the explicit key-loss warning to the one-time success screen while preserving copy link/key and share actions.
- **`lib/bottle-page.js` / `public/index.html`** — share dialog markup updated with `#share-bottle-meta`, visible `#share-native-button`, `#share-story-download`, `#share-story-regenerate`, 1080×1920 story-card instructions, exact privacy descriptions, and owner-key loss warning copy.
- **`public/style.css`** — Phase 5 styles for owner overview, key backup panel, live customization layout/preview, story-card canvas frame, creation backup controls, and responsive behavior down to 360 px.
- **`lib/http.js`** — adds `Vary: Authorization` to JSON and 204 responses alongside existing `Cache-Control: no-store`.

## GitHub workflow

- **Repository:** `https://github.com/joshhoffcl/WAVELY.git` (verified `origin` fetch/push URL). `main` tracks `origin/main` and is the stable production branch.
- **History:** existing history is preserved; the production release is a normal fast-forward commit, never a force push or rewritten history. If `git fetch origin` shows remote changes that conflict with local work, stop and reconcile before pushing.
- **Branching:** keep `main` stable for production; use feature/release branches (for example `release/wavely-2027`) for development and Vercel preview deployments. Preview deployments should be reviewed before merging/promoting to `main`.
- **Before committing:** run `npm run check`, `npm test`, `npm run preflight -- --repo-only`, and confirm `git status` includes only intended files. Never commit `.env`, `.vercel/`, credentials, owner keys, or test data.
- **Production commit message used:** `Release: WAVELY 2027 production-ready`.
- **Secrets:** `.gitignore` excludes `.env`, `.env.*` (except `.env.example`), `.vercel/`, key files, logs, and local tool state. `.env.example` contains empty placeholders only. Push is fast-forward only (`git push origin main`); never `--force` or `--force-with-lease` without explicit owner authorization.

## Vercel deployment

WAVELY is a static frontend in `public/` plus Node.js serverless functions in `api/`. It needs **no framework, bundler, or build step**.

### Project settings

| Setting | Value | Notes |
| --- | --- | --- |
| Framework Preset | **Other** | No framework detection needed. |
| Root Directory | `.` | Repository root. |
| Build Command | *(none / empty)* | Do not add a build command; static files are already in `public/`. |
| Output Directory | `public` | Also set in `vercel.json` (`outputDirectory`). |
| Install Command | default (`npm install`) | No dependencies; install is a no-op. No `package-lock.json` is required. |
| Node.js Version | `24.x` | Set in Vercel project settings and pinned in `package.json` `engines.node`. |
| Function Region | `sin1` (Singapore) | Set in `vercel.json` `"regions": ["sin1"]`; Hobby supports one region. Co-locate with Upstash `sin1`. |
| Production Branch | `main` | Preview deployments come from other branches. |
| Git Repository | `joshhoffcl/WAVELY` | Connect in Vercel dashboard or `vercel git connect`. |

`vercel.json` also configures `cleanUrls`, the `/b/:id` → `/api/page?id=:id` rewrite, asset caching, and security headers (CSP, HSTS, COOP, frame/referrer/permissions/nosniff). No environment variables are needed at build time; Upstash credentials are runtime-only server variables.

### Deploying with Vercel CLI

The Vercel CLI is authenticated in this workspace as `joshhoffcl-8299` on team `projects-offcl`. Phase 7 created and linked the project **`projects-offcl/wavely`** with Framework **Other**, Output Directory **public**, Node.js **24.x**, and function region **`sin1`**. The project is deployed to production at **https://wavely-offcl.vercel.app** (attached to the project as a production domain; each `vercel deploy` also produces a unique immutable deployment URL). The repository is connected to Vercel, and production pushes to `main` automatically create production deployments (verified on the incremental Facebook/Instagram release).

```bash
# From the repository root
vercel login
vercel link --scope projects-offcl --project wavely   # or create the project in the dashboard
# Configure server-only env vars for Production, Preview, and Development:
vercel env add UPSTASH_REDIS_REST_URL production
vercel env add UPSTASH_REDIS_REST_TOKEN production
vercel env add UPSTASH_REDIS_REST_URL preview
vercel env add UPSTASH_REDIS_REST_TOKEN preview
# Preview deployment (safe validation; not production):
vercel deploy --verify
# Production deployment ONLY after preview verification and owner approval:
vercel deploy --prod --verify
```

Alternatively, import the GitHub repository in the Vercel dashboard: set the settings above, add Production and Preview environment variables, and let Vercel build preview deployments for branches and production deployments from `main`. **Configure environment variables before connecting Git or promoting**, otherwise the first deployment will serve safe `503` responses until env vars are added and the project is redeployed.

### Safe caching and routing

- Static assets under `/assets/*` are cached for 24 hours (`public, max-age=86400`) via `vercel.json`; HTML and API responses use `Cache-Control: no-store`.
- `/api/bottles`, `/api/messages`, and `/api/page` are serverless functions; `/b/{ID}` is rewritten to `/api/page?id={ID}`.
- Dynamic bottle pages render absolute canonical/Open Graph/Twitter URLs from the request origin; no hardcoded localhost or preview hostnames exist in application code.
- If Vercel reports a config error, run `vercel deploy --dry --json` to inspect detected settings without deploying, and confirm `vercel.json` is valid JSON.

## Upstash Redis production configuration

WAVELY uses Upstash Redis over HTTPS REST; no Upstash SDK dependency is installed. Create a **dedicated production database** (not the test/staging database) and a separate staging database for Preview deployments.

### Region comparison and selection

Actual Upstash for Redis primary-region options exposed by the Vercel Marketplace CLI:

`sfo1`, `iad1`, `pdx1`, `cle1`, `fra1`, `dub1`, `lhr1`, `bom1`, `hnd1`, `sin1`, `syd1`, `gru1`, `cpt1`, `yul1`.

For WAVELY’s New Year 2027 audience (countdown explicitly targets **Asia/Manila**, Philippines), **`sin1` (Singapore)** is the recommended primary region: it is the closest available Upstash/Vercel region to the Philippines and matches `vercel.json` `"regions": ["sin1"]`, minimizing function-to-Redis latency. Alternatives if the audience shifts: `hnd1` (Tokyo), `syd1` (Sydney), or `bom1` (Mumbai). Free-plan databases are single-region; read regions/Prod Pack/multi-zone features require a paid plan and are optional for launch.

### Provisioning steps

1. In Vercel **Storage** or the Upstash console, create **Upstash for Redis** (Vercel Marketplace slug `upstash/upstash-kv`) named for WAVELY production, primary region **`sin1`**, free plan unless the owner chooses a paid plan. **Completed in Phase 7:** resource **`wavely-production`** was provisioned on the free plan in `sin1` and connected to **Production**.
2. Copy the database’s **REST URL** and **REST token** from the Upstash REST API/Connect section. The Vercel Marketplace integration injects `KV_REST_API_URL`, `KV_REST_API_TOKEN`, `KV_REST_API_READ_ONLY_TOKEN`, `KV_URL`, and `REDIS_URL`; WAVELY reads `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
3. **Completed for Production:** `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` were added to Vercel **Production** as **Secret** env vars using the Marketplace-provided REST URL/token values (values never printed or committed). Optionally add rate-limit/capacity overrides from the table above.
4. **Preview environment remains owner action:** a second free Upstash database was not available via the Marketplace (only paid plans were offered). Preview env vars are intentionally not pointed at production; create a separate staging database (paid plan or Upstash console) and add staging `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN` to **Preview** before creating preview deployments that exercise Redis.
5. Redeploy after changing environment variables; Vercel env changes do not apply to existing deployments until redeployed.
6. Run `npm run preflight` in the target environment (or locally with the same variables) to confirm HTTPS URL shape and configuration without printing secrets.
7. Verify connectivity using a **disposable test bottle** only: create via UI/API, submit a test wish, test owner privacy/pause, then delete the test bottle. Do not reset, flush, or bulk-delete production keys. Phase 7 live API smoke tests created and deleted their disposable test bottle and verified deletion returns 404.

### Data and operations notes

- Existing Redis key design is preserved: `bottle:{ID}` hash, `bottle:{ID}:messages` hash, `ratelimit:{identifier}` string counters. Message capacity/status updates/deletes use the existing Lua `EVAL` scripts; verify they work against the live Upstash database before launch.
- Upstash failures/timeouts map to safe `503 storage_unavailable` responses with `Retry-After` on pages; no stack traces or credentials are returned. Requests time out after 8 seconds.
- Keep production and preview data separate. Never point preview deployments at production Redis; never delete or reset existing production data during testing. Use only disposable bottles created for the smoke test and delete them afterward.
- If the token is exposed or rotated, rotate it in Upstash and update Vercel Production/Preview env vars, then redeploy. Existing data remains in the database.

## Custom domain preparation

- **Current production URL:** **https://wavely-offcl.vercel.app** (primary production domain used in smoke tests; the earlier `wavely-neon.vercel.app` alias is no longer the documented URL). No custom domain is configured yet (`vercel domains ls` showed 0 custom domains in team `projects-offcl`). Add an optional custom domain in Vercel **Project Settings → Domains**; configure DNS records exactly as Vercel instructs (do not change DNS without owner authorization) and let Vercel issue HTTPS automatically.
- **Origin handling:** `api/page.js` builds canonical/Open Graph/Twitter URLs from `getRequestOrigin(req)` (forwarded proto/host). Production requests to the custom domain automatically emit that absolute origin; share links in `public/share.js` use `window.location.origin`. No localhost or temporary preview domains are hardcoded. Preview deployments intentionally use their preview host; verify sharing on the production domain before launch.
- **Homepage metadata caveat:** `public/index.html` has relative canonical/OG/Twitter URL fallbacks because the production origin is not known at build time; `public/app.js` resolves them to the absolute origin at runtime for browsers. If crawler-visible absolute homepage metadata is required, set the production origin at deploy time (for example via a tiny server-rendered homepage or build-time substitution) — do not hardcode a preview or localhost URL. Bottle pages already server-render absolute metadata from the request origin.
- **HTTPS:** Vercel serves HTTPS automatically for `*.vercel.app` and configured custom domains; HSTS is set by `vercel.json` and `lib/http.js`. Verify `https://` redirects and certificate status after deployment.

## Monitoring, logging & troubleshooting

- **Where to look:** Vercel dashboard → Project → Deployments (build logs) and Logs/Observability (Function runtime logs, status codes, durations); Upstash console → database metrics/command counts for Redis errors, limits, and latency.
- **Phase 7 live log review:** Vercel CDN request logs (last hour at audit, 344 records) showed expected `200/201/204/304` traffic plus deliberate smoke-test `400/403/404/405` responses, one pre-configuration `503` on the first deployment before Upstash env vars were added (subsequent 404 check returned correctly), and benign `/favicon.ico` + `/favicon.png` fallback probes (the declared SVG favicon loads 200). No runtime function errors were recorded; the app does not log request bodies, owner keys, or Redis tokens.
- **What is safe:** API handlers return generic error codes/messages and safe `503`/`500` responses; no stack traces, Redis tokens, owner keys, hashes, or private message contents are returned to users. Do not enable logging that prints request bodies, Authorization headers, or secrets.
- **Expected status codes:** `201` create/submit, `200` fetch/update, `204` delete, `400` validation, `401` owner auth, `403` private/paused, `404` missing, `405` method, `409` full, `413` body too large, `415` content type, `429` rate limit with `Retry-After`, `503` storage unavailable.

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| APIs/pages return `503 storage_unavailable` / “tide is out” | Missing or wrong-scope Upstash env vars, invalid token, or Upstash unreachable | Run `npm run preflight` with target env; confirm Production vs Preview values in Vercel; check Upstash status; redeploy. |
| `/b/{ID}` returns `404` or Vercel 404 | Bottle ID missing/deleted, or rewrite not applied | Verify bottle exists via API; confirm `vercel.json` rewrite `/b/:id` → `/api/page?id=:id`; check deployment uses repo root. |
| Owner actions return `401` | Wrong/lost owner key or malformed Authorization header | Use saved owner key/backup; WAVELY cannot recover a lost key. Do not put keys in query strings. |
| `429 rate_limited` during tests | Rate limit hit (defaults 10 creates / 20 messages per 60s per hashed IP) | Wait for `Retry-After`; use optional env overrides only deliberately; do not disable limits in production. |
| Browser CSP errors after frontend change | New script/style/font/image origin not allowed by CSP | Update CSP consistently in `lib/http.js` and `vercel.json`, update Phase 6 test, and rerun browser QA. |
| Self-hosted fonts fail/fallback fonts appear | Missing `/assets/fonts/*.woff2` asset or wrong CSP | Confirm `font-src 'self'` and that `/assets/fonts/` returns `200`; fallback stack remains usable. |
| Share links use a preview URL | Link generated while on preview host | Test/generate on production domain; preview host behavior is expected. |
| Slow API responses | Vercel function region differs from Upstash region | Confirm `vercel.json` `"regions": ["sin1"]` and Upstash primary region `sin1`; check deployment summary. |
| Env var change has no effect | Existing deployment not redeployed | Redeploy after editing Vercel env vars. |

## Production maintenance

- Monitor Upstash command counts/limits and Vercel function errors/429/503 rates after launch; scale Upstash plan only if usage requires it.
- Rotate Upstash REST tokens periodically or immediately after suspected exposure; update Vercel env vars and redeploy.
- Keep the zero-dependency, no-build architecture; review new dependencies only if truly necessary.
- Keep legal/privacy content current when data flows or retention change; keep owner-key recovery limitations explicit.
- Review Vercel Node runtime and deployment logs after each release; keep `main` production-only and use preview branches for experiments.
- Never run destructive production tests, reset/flush Redis, delete production deployments, or change DNS without explicit owner authorization.

## Production launch checklist (Phase 7)

| Requirement | Status | Evidence / next action |
| --- | --- | --- |
| GitHub repository is correct | **Verified** | `origin` is `https://github.com/joshhoffcl/WAVELY.git`; fetch/push dry-run and push succeeded. |
| Production branch is correct | **Verified** | `main` tracks `origin/main`; release commit `d4ed421` pushed fast-forward (no force). |
| No secrets committed | **Verified** | `.env.example` placeholders only; `.env*`/`.vercel` ignored; secret scan of tracked files; Vercel env values never printed; no real credentials in Git. |
| Vercel project is configured | **Verified** | Project `projects-offcl/wavely` live; Framework Other, Output `public`, Node 24.x, region `sin1`. Git repo connected to Vercel; automatic production deployment from `main` verified on the incremental Facebook/Instagram release. |
| Upstash production database is connected | **Verified** (Production) / **Requires owner action** (Preview staging) | `wavely-production` Upstash for Redis free plan, `sin1`, connected to Production; live CRUD/persistence passed. Separate staging DB unavailable on free Marketplace plan; configure paid/separate staging DB for Preview and never point Preview at production. |
| Environment variables are configured | **Verified** (Production) / **Requires owner action** (Preview) | `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN` added as Secrets to Production (mapped from Marketplace `KV_REST_API_URL`/`KV_REST_API_TOKEN`); Preview env intentionally unset until staging DB exists. |
| Dynamic bottle routing works | **Verified** live | Live `/b/{ID}` 200 with absolute production metadata; deleted/missing bottle 404 unavailable page with noindex. |
| API routes work | **Verified** live | 163 automated tests on `main` (including Facebook/Instagram profile coverage); 43/43 live API smoke checks against production Upstash at Phase 7. |
| HTTPS works | **Verified** | `https://wavely-offcl.vercel.app` 200; HSTS/CSP/COOP/security headers verified live; Vercel-managed certificate. |
| Bottle creation works | **Verified** live | UI and API creation returned 201/unique 16-char ID/owner key/absolute share link; persisted in Upstash. |
| Message submission works | **Verified** live | UI and API wish submission persisted in Upstash and appeared in owner inbox; 403 while paused. |
| Privacy protection works | **Verified** live | Owner-only public message read returned 403 with no content leak; link-access returned public fields only; switching back restored 403. |
| Owner controls work | **Verified** live | Owner key recovery, edit/customize, appearance persistence, pause/resume, message read/saved, delete wish, and permanent bottle delete tested live. |
| Sharing links work | **Verified** live | Creation/share dialog showed absolute production URL, 1080×1920 story card, PNG download, no owner key; bottle metadata escaped and absolute. |
| Mobile experience works | **Verified live (390px)** / **Not tested on real device** | Live 1440px and 390px browser checks passed with no overflow; real mobile Safari/Chrome spot-check remains. |
| Production smoke tests pass | **Verified** | 43/43 live API checks + 25/25 live browser UI checks passed; disposable bottles deleted and 404 confirmed; zero CSP/console/page/log errors. |
| README is updated | **Verified** | Phase 7 deployment, env, Upstash, domain, monitoring, maintenance, live results, and checklist documentation added. |

## Testing

Run:

```bash
npm test
npm run check
npm run preflight -- --repo-only
```

Latest verified results in this workspace (`main`, incremental Facebook/Instagram profile enhancements on top of Phase 7):

- **`npm test`: 163 tests passed, 0 failed** across:
  - `tests/validation.test.js` — bottle schema/limits, message schema (7 categories, 5 appearances + aliases), required sender/content/Facebook URL/Instagram URL/consent, strict Facebook and Instagram profile URL allowlists/canonicalization/content-route rejection, anonymous/invisible rejection, 2,000-code-point limit (including spaces and line breaks), plain-text/XSS handling, status update validation, ID validators.
  - `tests/security.test.js` — IDs, owner keys, SHA-256 hashing, timing-safe verify, bearer parsing, client identifier hashing, rate limit pipeline, Redis config/commands/errors.
  - `tests/request.test.js` — query parsing, origin forwarding/fallbacks, bounded JSON body reader.
  - `tests/bottles.test.js` — bottle persistence, collision retry/cleanup, normalization, serializers, update merge, delete, timestamps, hashed owner key.
  - `tests/messages.test.js` — message service: Redis hash/count writes, both social profile URLs persisted, missing/paused/full bottles, stale counter `HLEN` authority, collision retry/exhaustion, concurrent capacity atomicity, Redis failure propagation, sorting/normalization, public vs owner serializers, legacy fallbacks, status update field preservation, delete count accuracy/cross-bottle protection.
  - `tests/messages-api.test.js` — full message HTTP API: POST validation/content-type/201/public response, paused/full/stale-full, hashed rate-limit 429/Retry-After, 503 mapping; owner GET statuses, owner-only 403 no leak/no message fetch, link-access public fields; PATCH auth/validation/field preservation; DELETE auth/204/count/cross-bottle; 405 Allow.
  - `tests/api.test.js` — bottle API lifecycle/auth/privacy/503/page SSR/404/405, plus Phase 5 owner-edit preservation test: protected fields rejected, messages/count/createdAt/ownerKeyHash preserved, privacy changes enforced immediately, paused POST rejected `403 messages_paused`, resume works, unauthorized delete leaves data, successful delete atomically removes bottle + messages keys and returns 404 afterward, and `Vary: Authorization`/`Cache-Control: no-store` headers verified.
  - `tests/frontend.test.js` — bottle mapping/normalization/owner-key/API client, Phase 4 message model/API tests, Phase 5 owner-key backup build/download test, exact visibility description assertions, and bottle page markup checks for share/story/privacy/key-loss copy and no private-note/secrets leakage.
  - `tests/share.test.js` — real bottle URL validation, share payloads, exact Phase 5 caption/story model/filename, Canvas story card drawing with public content only (1080×1920, no owner key/private messages), PNG export download + Link sticker messaging, clipboard fallback, native share success/cancel/fallback behavior.
  - `tests/phase6.test.js` — Asia/Manila target timezone math, countdown state before/at/after target, zero-clamping, celebration copy, timer stop behavior, privacy/terms content coverage and stale-copy absence, homepage/bottle/unavailable metadata, Vercel CSP/HSTS/COOP headers, HTTP helper headers, and dialog focus restoration after close/Escape-style events.
  - `tests/deployment.test.js` — `vercel.json` static output/rewrite/Singapore region/no invented build command, placeholder-only `.env.example`, and `scripts/preflight.mjs` success/failure/secret-redaction behavior.
  - `tests/typography.test.js` — self-hosted Fraunces/Instrument Sans WOFF2 assets and OFL licenses, Latin/Latin-ext `@font-face` unicode ranges, local preloads, removal of Google Fonts, tightened self-only CSP, and story card/inline artwork font wiring.
  - `tests/enhancements.test.js` — required sender/Facebook/Instagram/consent contract, exact validation messages, strict URL rejection cases, canonicalization, legacy message compatibility and fallback copy, owner/public visibility rules (including no consent leakage), frontend form labels/order/disclosure/checkbox copy, Instagram link rendering and mobile wrapping/touch CSS, mobile preview relocation and safe-area/reduced-motion CSS, and global error-handling hooks.
  - `tests/social-profiles.test.js` — server/client validator parity across Facebook and Instagram URL matrices; exact missing, invalid, and non-profile messages; POST persistence and owner/public privacy; legacy compatibility; owner/viewer/static markup fallbacks and CSS; form copy, field order, blur validation, mobile attributes; privacy/legal copy.
- **`npm run check`: passed** for `scripts/preflight.mjs` and all backend and frontend modules, including `public/countdown.js`, `public/legal-content.js`, `public/share.js`, `public/owner-key.js`, `public/real-bottle.js`, and `lib/bottle-page.js`.
- **`npm run preflight -- --repo-only`: passed (33/33 checks)** for Vercel config, required files, placeholder env example, and zero runtime dependencies.
- **Incremental social-profile browser QA (local Node harness + mock Redis + `vercel.json` headers, headless Chrome via CDP): passed (0 issues)** with zero console/page/log/network errors: exact labels, placeholders, helper text, privacy notice, consent copy, and validation strings; blur validation for name, both profile links, message, and consent; empty-submit focus on first invalid field; non-profile and invalid URL errors clearing on correction; failed 503 preserves fields/consent with no success overlay; duplicate click sends one POST; success overlay only after backend save; both normalized links stored with `consent: true`; legacy records show both fallbacks with no fake links; owner and public cards/viewers render both labeled links with safe new-tab attributes; owner-only public GET returns 403 with no profile URL leak; link-access public API includes both links without owner fields; mobile 320-430px no overflow, 44px touch targets, 16px inputs, URL keyboard attributes, inline preview before privacy disclosure; desktop 1440px and demo wish flow regression passed; screenshots visually inspected.
- **Phase 7 live production smoke tests (production URL https://wavely-offcl.vercel.app, live Upstash `wavely-production`):**
  - **Live API smoke: 43/43 passed** — homepage/assets/headers/CSP/HSTS/COOP; 404 unavailable page; disposable bottle create/persist/shareUrl/owner key; absolute escaped bottle metadata; owner-only privacy 403/no leak; owner inbox; link-access visibility and switch-back; edit/appearance; read/saved; pause/resume; delete wish; permanent bottle delete and 404 afterward; 405/400 safe errors.
  - **Live browser UI smoke: 25/25 passed** — live homepage countdown/artwork/legal/focus/metadata/fonts; mobile 390px; UI creation with production link/owner key/backup; share dialog/story card/PNG download; visitor wish submission; owner-only reload privacy; owner-key recovery and inbox; customize edit persistence; delete confirmation/completion; deleted page 404; zero CSP/console/page/log errors.
  - **Live performance measurements (headless Chrome, latest run after typography refresh):** DOMContentLoaded ~1.39 s, load ~1.39 s, LCP ~1.45 s, CLS 0, 24 resources, ~699 KB decoded transfer including the vendored Lucide bundle and 3 loaded self-hosted font faces, 1,062 DOM nodes, ~4.04 MB JS heap. Earlier Phase 7 runs measured DCL/LCP ~1.9–3.5 s before the typography refresh. These are real measurements, not Lighthouse scores (Lighthouse CLI was not installed).
  - **Live log review:** 344 CDN request records reviewed; expected smoke-test 4xx responses plus one pre-env 503 and benign favicon fallback probes; no runtime errors or leaked secrets.
- **Phase 7 deployment audit:** Git remote/branch verified (`origin` `joshhoffcl/WAVELY`, `main`); Vercel CLI authenticated as `joshhoffcl-8299` on team `projects-offcl`; project `wavely` created/linked, Upstash production resource connected, production env mapped, production deployed and verified. Git-triggered production deployment from `main` is now connected and verified; Preview staging database/env and custom domain remain owner actions.
- **Phase 6 browser QA (local Node harness + mocked Upstash Redis + `vercel.json` headers, headless Chrome via CDP): 68/68 checks passed**, covering:
  - Homepage countdown values against the real clock, one 1-second interval, pause when leaving home, resume on return, exact celebration copy and stopped interval with a fake post-target clock, and reduced-motion animation disabling.
  - Privacy and Terms dialogs on homepage and bottle pages, current content, Escape and Done closing, and focus restoration to the opener.
  - Homepage absolute canonical/OG/Twitter metadata; bottle page absolute escaped metadata; unavailable page default metadata and `noindex`.
  - Responsive sweep at **320, 360, 375, 390, 430, 768, 1024, and 1440 px** with no horizontal overflow or clipped countdown units/labels; screenshots visually inspected.
  - Real bottle owner-only privacy, link-access shared wishes, paused-bottle copy consistency with demo paused route, temporary 503 load error + retry, invalid bottle 404 page, owner customize live preview SVG node identity/performance, Phase 5 share dialog story card regression, creator flow regression, and real wish submission persistence.
  - **Zero CSP violations, zero console errors, zero uncaught page errors, and zero unexpected log errors.**
  - Local performance measurements: homepage DOMContentLoaded ~60–66 ms, load ~66–74 ms, 23 resources, 1,023 DOM nodes, ~1.78 MB JS heap; 30 customize title input events in ~0.8–1.1 ms without SVG regeneration.
- **Phase 5 browser QA (retained baseline evidence): 89/89 checks passed**, covering:
  - Phase 1–4 demo route regression (owner, visitor, wish 2,000 limit, edit route), demo share dialog with Canvas story card, demo privacy dialog; real creation success backup download/share; visitor wish submission; owner inbox viewer/read/save/filter regression.
  - Owner dashboard overview (absolute URL, created date, status, privacy), all Phase 5 controls, key warning, copy key, key backup download with filename/content verification, no owner key in DOM.
  - Edit/customize live preview updates for text and all appearance options before save, server validation field mapping, save persistence through API, refresh restoration, and **Customize Appearance** focus behavior.
  - Privacy exact descriptions, confirmation cancel/restore, confirm link-access immediate public API update, simulated 503 failure restoring previous setting, confirm owner-only immediate `403` public enforcement, visitor view no private content.
  - Pause confirmation cancel/confirm, owner status/banner update, backend `403 messages_paused`, exact paused visitor and preview copy with disabled CTA/no composer, direct resume and successful backend submission.
  - Share dialog metadata, absolute link, visible native button, exact suggested caption copy, Copy Link, Refresh Preview, Canvas preview and downloaded PNG verified as `image/png` 1080×1920 with no secrets/private messages; native share fallback copy, supported share payload, and cancellation with no error.
  - Owner-key dialog re-entry after local key loss; delete confirmation copy/labels, cancel preservation, simulated `401` and `503` delete failures preserving local key/owner view/data, successful permanent deletion clearing key only after `204`, completion state with **Return Home** primary, Redis cleanup and link/API `404`.
  - Responsive checks at **360, 390, 430, 768, 1024, and 1440 px** for owner dashboard, live customization preview, share dialog/story card, and visitor view with no horizontal overflow; screenshots saved and visually inspected.
  - Zero console errors, zero uncaught page errors, no unexpected log errors; Redis dump/HTML/DOM/secret scans pass; story card PNG visually inspected for layout/readability (fixed quote alignment and bottle silhouette during QA).
- **Not run:** `vercel dev`, real Open Graph previews from social platforms, real-device/screen-reader manual testing, Lighthouse scoring (CLI not installed; CDP metrics measured instead), Preview deployment against a separate staging database (second free Upstash DB not available via Marketplace; Preview env intentionally unset), custom-domain/DNS verification (no domain configured), or actual Instagram upload/Link sticker interaction (Instagram posting is intentionally manual).

## Phase 6 limitations & remaining issues

- **Live production verification completed for core flows (Phase 7):** production is deployed with Upstash Redis; live API and browser smoke tests passed, including the `/b/:id` rewrite, headers/CSP/HSTS/COOP, CRUD/persistence, privacy/pause, owner controls, sharing/story card, and deletion. Still outstanding: real social-platform preview checks, a separate staging database/Preview deployment, custom domain (if desired), and real-device/screen-reader checks.
- **Countdown timezone:** the countdown intentionally targets Asia/Manila New Year (`2027-01-01T00:00:00+08:00`). Visitors in other timezones see the same instant; the UI labels the timezone explicitly rather than using the device’s local timezone.
- **Sound remains disabled:** no licensed audio asset is included. No audio element or playback is shipped; enabling sound later requires a properly licensed asset, user-gesture-only playback, accessible controls, and updated tests.
- **Homepage static metadata fallback:** `public/index.html` contains relative canonical/OG/Twitter URLs because no production domain is known at build time; `public/app.js` resolves them to absolute URLs from `window.location.origin` at runtime. Crawlers that do not execute JavaScript rely on the relative fallback; if you need strict crawler-visible absolute homepage metadata, set the production origin at deploy time (for example via a small server-rendered homepage or build-time substitution).
- **CSP allows inline styles:** `style-src 'unsafe-inline'` is required by existing SVG style attributes and dynamic inline styles; scripts remain same-origin only (`script-src 'self'`). Revisit nonce/hash-based style CSP only if the frontend stops using inline SVG/JS style attributes.
- **Bottle page indexing:** bottle pages are unlisted and never included in a feed, but they are accessible to anyone with the link and are not authentication-protected; the page itself is not marked `noindex` (unavailable/error pages are). Do not share bottle links publicly if the title/owner display name should not be discoverable.
- **Legal content is a plain-language notice:** it describes this deployment’s actual data flows and limitations and does not claim formal certification, a company entity, or jurisdiction-specific compliance. Review with a qualified adviser before commercial use.
- **OG image weight:** `public/assets/images/og-wavely.png` is a 1200×630 PNG (~474 KB) used for social cards, not loaded by the page itself; no image optimization tool was available in this environment.
- **Browser/device coverage:** automated QA ran in headless Chrome via CDP. Real-device mobile Safari/Chrome, screen readers, and social-platform crawlers should be manually spot-checked after deployment.
- **No real-time message push, accounts, key recovery, moderation tools, analytics, or sound** by design; existing Phase 5 limitations below still apply.

## Phase 5 limitations

- Live Upstash/Vercel verification was completed in Phase 7 (production CRUD/persistence, rewrite, headers, privacy/pause/delete smoke tests); continue to monitor live Upstash `EVAL`/`cjson` behavior, latency, and rate-limit/capacity under real traffic.
- The message API does not push updates in real time; new messages appear on page reload, after returning from the composer, or via the owner Refresh button.
- Rate limiting is a fixed-window counter per hashed network identifier and is shared across bottles for that identifier; forwarded IP headers are suitable behind Vercel but spoofable in untrusted proxies.
- Owner keys are shown only once; there is no account/email recovery or key rotation. The browser-generated `wavely-owner-key-{ID}.txt` backup is an explicit local export; if both the key and all saved copies are lost, the bottle and its messages cannot be managed or deleted (though link-access bottles can still be viewed via their link).
- Browser storage is per-bottle `localStorage` with an in-memory fallback. If a browser blocks storage, the key must be entered manually on later visits.
- Privacy and pause confirmations are frontend UX safeguards; the backend enforces the resulting stored visibility and pause state on every request, so bypassing the UI still cannot read owner-only messages or submit wishes while paused.
- The Instagram Story card is rendered client-side with Canvas 2D and downloaded as a PNG via `toBlob` + anchor download. Very old browsers without Canvas 2D fall back to a DOM share card without PNG export; download behavior may vary with browser privacy settings. Font rendering uses locally available fonts with fallbacks. The downloaded image is not clickable — owners must attach the link manually with Instagram’s Link sticker, and WAVELY never posts to Instagram.
- The story card intentionally contains only public bottle content (title, owner display name, public URL); private messages, saved statuses, owner keys, and hashes are never drawn or included in filenames.
- `messageCount` is still returned publicly as a count by the bottle API even for `owner-only` bottles, though the visitor UI hides count details and messages for `owner-only`.
- Message appearance aliases are accepted for compatibility, but responses/stored records always use the canonical frontend IDs (for example, submitting `champagne-gold` returns and stores `champagne`).
- Demo routes remain frontend-only and do not persist to Redis; only `#/create` (without `mode=edit`), `/b/{ID}`, and the APIs use the real backend.
- No replies, reactions, moderation, notifications, global feeds, or accounts are implemented by design.

## Post-launch / owner follow-ups

Completed in Phase 7: production Upstash database provisioned and connected, production env vars mapped, production deployed, headers/routing/CRUD/privacy/owner controls/sharing/delete smoke-tested, and disposable test bottles removed.

Remaining owner actions:

1. **Connect GitHub to Vercel:** run `vercel git connect https://github.com/joshhoffcl/WAVELY.git` or use the Vercel dashboard, set Production Branch `main`, and confirm the first Git-triggered production deployment matches `d4ed421` or later.
2. **Configure Preview staging:** create a separate Upstash staging database (second free DB was not available via Marketplace) and add staging `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN` to Vercel **Preview**; never point Preview at production data. Deploy a preview branch and verify the preview URL before future production promotions.
3. **Optional custom domain:** add the domain in Vercel Domains, configure DNS as instructed (only with authorization), verify HTTPS/HSTS, and re-check bottle canonical/Open Graph/share links on the custom domain.
4. **Real-world checks:** refresh Open Graph/Twitter previews with the live production URL (and custom domain if added), spot-check mobile Safari/Chrome and a screen reader, and optionally run Lighthouse against the live URL if a score is required.
5. **Monitoring:** review Vercel logs/Upstash metrics after traffic; rotate the Upstash token if needed and redeploy; keep the sound feature disabled until a licensed asset is approved.
