# WAVELY

**Let your wishes find their way.**

WAVELY is a New Year 2027 keepsake: a small, personal message-bottle experience inspired by the simple ritual of writing a wish and sending it out to sea. Each person creates and customizes a bottle, shares one link with the people they choose, and receives signed, handwritten-style notes from the people they invite.

WAVELY is deliberately **not** a social network. There are no followers, public profiles, feeds, chat systems, AI features, or account requirements. Every bottle belongs to one owner, and there is no public discovery page.

---

## Phase 2 status — Frontend demo complete

This repository is at the end of **Phase 2 — Bottle Creation & Owner Controls (frontend)**.

The complete frontend experience is implemented and browser-verified using **frontend demo state only**:

- **Homepage** — new “A new year. A thousand wishes.” hero, centered bottle artwork, three-step explanation, personal-bottle principles, example wishes, CTA, legal dialogs, and refined footer.
- **Bottle Studio (`#/create`)** — create or edit a bottle with owner name, title, intro note, 5 bottle colors, 3 stoppers, 5 decorations, and 4 background atmospheres. Live SVG preview, validation, reset, and a “Preview Bottle” modal.
- **Owner view (`#/owner`)** — bottle stage, stats (total / unread / saved), share, customize, privacy settings, pause/resume, delete, filters, message viewer, and demo states.
- **Visitor view (`#/visitor`)** — personal bottle page with owner intro, bottle artwork, optional wish count, privacy note, and a “Leave a Wish” entry point.
- **Leave a Wish (`#/wish`)** — signed wish form with live note preview, character count, 7 categories, 5 note styles, validation, folding/flight animation, and a success state.
- **Share dialog** — share-card preview, copyable placeholder link, copy caption, and native device share when available.
- **Demo states** — empty, loading, unavailable, no-bottle, and paused views for design review.

### What is intentionally not implemented yet

- No backend persistence, Redis reads/writes, real bottle records, or real message submissions.
- No real link generation or `/b/:id` bottle pages. The share dialog uses the clearly labeled placeholder domain `https://wavely.example/b/WavelyDemo2027AA`.
- No owner-key authentication. Owner controls update in-memory demo state only.
- No accounts, public discovery, followers, profiles, or social features.

API routes in `api/` remain the Phase 1 scaffolds and still return `501`. Demo state resets whenever the page is refreshed. The UI labels this boundary throughout with “Frontend demo” badges and notes.

---

## Technology stack

| Layer | Choice | Notes |
| --- | --- | --- |
| Frontend | HTML5, CSS3, vanilla JavaScript (ES modules) | No framework, no build step, no bundler |
| Artwork | SVG generated in `public/art.js` | Dynamic bottles, notes, waves, fireworks, moon, particles, and option icons |
| Fonts | Google Fonts: Cormorant Garamond + Manrope | Loaded with system-font fallbacks |
| Demo state | In-memory module state in `public/demo.js` | Resets on refresh; no storage or network calls |
| Backend | Vercel Serverless Functions (Node.js ESM) | `api/*.js` remain Phase 1 scaffolds |
| Database | Upstash Redis via REST API | Planned for backend integration; not used by Phase 2 |
| Hosting | GitHub + Vercel | Static files from `public/`, functions from `api/` |
| Tests | Node.js built-in `node:test` and `node:assert/strict` | 36 backend/utility tests, plus local Chrome QA |

**Dependencies:** none. `package.json` has zero runtime and zero development dependencies. No packages were installed.

### Why this lightweight architecture?

- **No build pipeline:** every file can be edited in VS Code and previewed directly. There is no framework runtime, hydration step, or bundler configuration to maintain.
- **Small surface area:** fewer dependencies mean fewer security updates, faster cold starts, and less code to understand.
- **Serverless fit:** Upstash’s REST API works over ordinary HTTPS, so future Vercel functions will not need persistent database connections.
- **Vanilla JavaScript is enough:** the product is a small set of focused interactions — create a bottle, share a link, leave a note, manage a bottle.
- **Clear separation:** `public/` is presentation and browser behavior; `api/` is HTTP routing; `lib/` is validation, security, storage, and response helpers.

---

## Project architecture

```text
WAVELY/
├── api/
│   ├── bottles.js          # Bottle create/read/update/pause/delete scaffold (501)
│   ├── messages.js         # Message submit/delete scaffold (501)
│   └── page.js             # Public bottle page + link-preview scaffold (501)
├── lib/
│   ├── http.js             # Shared JSON/HTML response helpers
│   ├── security.js         # Owner keys, hashing, authorization, rate limits
│   ├── store.js            # Upstash Redis REST client and key builders
│   └── validation.js       # Server-side validation, sanitization, escaping
├── public/
│   ├── index.html          # App shell, homepage, static dialogs, wish-flight overlay
│   ├── style.css           # Phase 2 design system, views, states, motion, responsive rules
│   ├── app.js              # Hash router, navigation, scroll spy, reveal, legal/share init
│   ├── bottle.js           # Coordinator: routes create/owner/visitor/wish views
│   ├── demo.js             # Option catalogs, sample data, in-memory demo store
│   ├── ui.js               # Escaping, dates, dialogs, confirm, toast, navigation helpers
│   ├── art.js              # Dynamic SVG bottle scenes, artwork, option icons
│   ├── creator.js          # Bottle Studio (create + edit)
│   ├── owner.js            # Owner dashboard, filters, message viewer, privacy/pause/delete
│   ├── visitor.js          # Visitor bottle, Leave a Wish form, flight overlay, success
│   ├── share.js            # Share URL helpers + share dialog (placeholder link)
│   └── assets/
│       ├── images/         # Reserved for future static images
│       ├── icons/
│       │   └── favicon.svg # WAVELY wave + star mark
│       └── audio/          # Reserved for optional future audio
├── tests/
│   ├── validation.test.js  # Validation, sanitization, escaping, ID checks
│   ├── security.test.js    # Keys, hashing, auth, rate limits, Redis client
│   ├── api.test.js         # API scaffold status codes and headers
│   └── share.test.js       # Frontend share URL helpers
├── .env.example
├── .gitignore
├── package.json            # ESM mode, zero dependencies, test/check scripts
├── README.md
└── vercel.json
```

### Folder responsibilities

- **`api/`** — Vercel serverless entry points. Each file exports a default `(req, res)` handler. Handlers still route methods and return explicit Phase 1 scaffold responses.
- **`lib/`** — Server-only code. `store.js` talks to Upstash Redis over REST; `validation.js` sanitizes and validates input; `security.js` handles owner keys, hashing, authorization, client identifiers, and rate limiting; `http.js` keeps response formatting consistent.
- **`public/`** — Static frontend served at the site root. `app.js` is the hash router; `bottle.js` coordinates views; `demo.js` owns demo data and state; `creator.js`, `owner.js`, and `visitor.js` render the app views; `art.js` generates all SVG artwork; `ui.js` and `share.js` provide shared interactions.
- **`tests/`** — Node built-in tests. No test framework dependency.
- **Root config** — `.env.example` documents required secrets; `.gitignore` keeps secrets and local artifacts out of Git; `vercel.json` configures static output, the `/b/:id` rewrite, security headers, and asset caching.

---

## Getting started

### Prerequisites

- Node.js 20 or newer (for `node --test`, `fetch`, and ESM).
- Optional: Python 3 for a zero-install static preview server.
- Optional: Vercel CLI (`npm install -g vercel` or `npx vercel`) for serverless preview and deployment.

### Run checks and tests

No install step is required.

```bash
npm test
npm run check
```

`npm test` runs all `tests/*.test.js` files with Node’s built-in test runner (36 tests). `npm run check` runs `node --check` on every JavaScript file, including the Phase 2 frontend modules.

### Preview the frontend locally

```bash
python -m http.server 4173 --directory public
```

Open `http://127.0.0.1:4173/`. This serves the static frontend only; API routes are not available through Python’s server. All Phase 2 screens work without a backend because they use frontend demo state.

### Demo routes

| Route | Screen |
| --- | --- |
| `#/` | Homepage |
| `#/create` | Bottle Studio (create) |
| `#/create?mode=edit` | Bottle Studio (edit current demo bottle) |
| `#/owner` | Owner view with the demo bottle |
| `#/owner?state=empty` | Owner empty state (with “Load sample wishes”) |
| `#/owner?state=loading` | Owner loading skeleton |
| `#/owner?state=unavailable` | Owner unavailable state |
| `#/owner?state=no-bottle` | Owner no-bottle state |
| `#/visitor` | Visitor view for the demo bottle |
| `#/visitor?state=empty` | Visitor empty bottle state |
| `#/visitor?state=paused` | Visitor paused state (CTA disabled) |
| `#/visitor?state=loading` | Visitor loading state |
| `#/visitor?state=unavailable` | Visitor unavailable state |
| `#/wish` | Leave a Wish form |
| `#/wish?state=paused` | Wish paused state |
| `#/wish?state=loading` | Wish loading state |
| `#/wish?state=unavailable` | Wish unavailable state |

### Preview with Vercel serverless functions

```bash
npx vercel dev
```

`vercel dev` links the project, serves `public/`, and runs `api/*.js` locally. It requires the Upstash environment variables below. API routes still return `501` by design.

> **Windows note:** if `vercel dev` fails with `EPERM ... symlink` errors inside the Vercel CLI cache, enable Windows Developer Mode (or run the command from WSL) so the CLI can create its cache symlinks. The static preview and `npm test` are unaffected.

---

## Frontend demo behavior

### Demo state

- Default bottle: **Maya** · **“A Bottle of Little Hopes”** · Ocean Blue glass · Golden Cap · Golden Stars · Midnight Ocean atmosphere.
- Seven sample wishes (3 unread, 2 saved) are loaded for direct `#/owner` and `#/visitor` demos.
- Creating a new bottle through Bottle Studio starts with **zero wishes** and offers a “Load sample wishes” action.
- Filters: All / Unread / Saved. Opening a wish marks it read; Save toggles saved; Remove asks for confirmation.
- Privacy settings toggle whether visitors can see the wish count. Pause/resume disables new wishes in the visitor and wish views.
- Deleting a bottle moves to the no-bottle state. Creating a new bottle restores a fresh demo.
- Refreshing the page resets all state to the default demo bottle.

### Share dialog

- Uses the placeholder link `https://wavely.example/b/WavelyDemo2027AA` and clearly labels it as a demo placeholder.
- Copy Link, Copy caption, and native device share (when `navigator.share` exists) are wired.
- The share card is a visual preview only; WAVELY does not generate images or post to social networks.
- Existing `buildBottleUrl` and `buildSharePayload` exports remain compatible with `tests/share.test.js`.

### Security and rendering

- All user-entered names, titles, intros, and wishes are rendered as plain text using `textContent` or `escapeHtml`.
- Dynamic SVG is generated locally from fixed palettes and sanitized IDs; no user HTML is injected.
- The frontend makes no API calls, reads no environment variables, and contains no secrets.

---

## Environment variables

Copy `.env.example` to `.env.local` for local Vercel CLI use, and add the same values in the Vercel project settings for Production, Preview, and Development.

| Variable | Required | Purpose |
| --- | --- | --- |
| `UPSTASH_REDIS_REST_URL` | When backend integration begins | HTTPS REST endpoint of the Upstash Redis database |
| `UPSTASH_REDIS_REST_TOKEN` | When backend integration begins | Upstash Redis REST token |

Rules:

- Never commit real values. `.gitignore` excludes `.env`, `.env.local`, `.env.*.local`, and other `.env.*` files while keeping `.env.example`.
- Never expose these values in `public/` JavaScript. Do not use `NEXT_PUBLIC_`, `VITE_`, or any client-side prefix.
- `lib/store.js` reads them only on the server and never includes the token in error messages.
- `.env.example` contains placeholders only.

### Upstash Redis setup

1. Create an account at [console.upstash.com](https://console.upstash.com) and create a Redis database in the region closest to your Vercel deployment.
2. Open the database and find the **REST API** / **Connect** section.
3. Copy the REST URL (`https://...upstash.io`) and the REST token.
4. Add them as `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` in `.env.local` and in Vercel.
5. No schema migration is required. Keys will be created on demand when backend integration is implemented.
6. The Upstash free tier is sufficient for small personal bottles; monitor request counts as usage grows.

---

## Vercel deployment preparation

1. Push the project to a GitHub repository with the project root at the repository root.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Use the **Other** framework preset (no framework/build step), root directory `./`, no build command, and output directory `public` (already set in `vercel.json`).
4. Add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` in Project Settings → Environment Variables when backend integration begins.
5. Deploy. Vercel automatically detects `api/*.js` as Node.js serverless functions. `package.json` sets `"type": "module"`, so the API files use ESM.
6. `vercel.json` configures:
   - `outputDirectory: "public"` and `cleanUrls: true`.
   - A rewrite from `/b/:id` to `/api/page?id=:id` for future public bottle pages.
   - Security headers: `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, and `Permissions-Policy`.
   - A one-day cache header for `/assets/*`.
7. Phase 2 is safe to deploy as a frontend demo: all hash-routed screens work, while API routes return explicit `501` responses. Add a custom domain later in Vercel → Domains.

### GitHub integration

- Vercel’s GitHub integration creates a preview deployment for every pull request and a production deployment from the production branch.
- Recommended workflow: protect `main`, work on feature branches, open pull requests, and let Vercel previews verify changes.
- No GitHub Actions workflow is required yet. Add CI later only if you want tests to run independently of Vercel.
- `.gitignore` excludes environment files, `node_modules/`, `.vercel/`, logs, and temporary files.

---

## Planned backend contracts (not yet implemented)

API routes remain Phase 1 scaffolds. Allowed methods return `501` with:

```json
{
  "error": "not_implemented",
  "message": "Bottle creation is planned for Phase 2 and is not available in this Phase 1 scaffold.",
  "method": "POST",
  "endpoint": "/api/bottles",
  "plannedPhase": "Phase 2"
}
```

Unsupported methods return `405` with an `Allow` header. `api/page.js` returns a safe HTML placeholder page with `501` for `GET`.

> **Scope note:** Phase 2 delivered the complete frontend demo first. The scaffold messages still say “planned for Phase 2” because that was the original roadmap label; backend integration is the next implementation phase and will reconcile the richer frontend demo model with the server schema below.

### Bottles — `api/bottles.js`

| Method & path | Planned behavior | Authorization |
| --- | --- | --- |
| `POST /api/bottles` | Validate body with `validateBottleCreate`; generate bottle ID and owner key; store only `hashOwnerKey(ownerKey)`; return `201` with public bottle data and the raw owner key **once** | Public |
| `GET /api/bottles?id=` | Validate ID; return public bottle fields; omit `ownerKeyHash`; `404` if missing | Public |
| `PATCH /api/bottles?id=` | Validate partial update with `validateBottleUpdate`; update permitted settings; pause/resume via `paused`; return updated public bottle | Owner: `Authorization: Bearer <ownerKey>` |
| `DELETE /api/bottles?id=` | Delete `bottle:{id}` and `bottle:{id}:messages`; return `204` | Owner: `Authorization: Bearer <ownerKey>` |

### Messages — `api/messages.js`

| Method & path | Planned behavior | Authorization |
| --- | --- | --- |
| `POST /api/messages?bottle=` | Validate bottle ID and body with `validateMessageInput`; reject nonexistent (`404`), paused (`423`), or full (`409`) bottles; apply rate limit; store message; return `201` | Public |
| `DELETE /api/messages?bottle=&id=` | Validate IDs; remove one message from the bottle’s message hash; return `204` | Owner: `Authorization: Bearer <ownerKey>` |

### Public bottle page — `api/page.js`

| Method & path | Planned behavior | Authorization |
| --- | --- | --- |
| `GET /b/:id` → `/api/page?id=:id` | Fetch the bottle; return public bottle HTML with dynamic `<title>`, description, Open Graph, and Twitter metadata escaped with `escapeHtml`; `404` page if missing; never expose owner data | Public |

### Shared API conventions

- **Owner authorization:** `Authorization: Bearer <ownerKey>`. The raw key is returned only at bottle creation, stored client-side (planned: `localStorage` under a WAVELY-specific key), and sent only over HTTPS. The server stores only its SHA-256 hash. No accounts, cookies, or Supabase.
- **Error shape:** `{ "error": "machine_code", "message": "Human-readable message", "details": [...]? }`. Validation failures use `400` with `details` from `ValidationError.errors`.
- **Rate limits (planned defaults):** message submissions `10` per `10` minutes per hashed client; bottle creation `5` per hour per hashed client. `consumeRateLimit` returns `{ allowed, count, limit, remaining, resetAt }`; routes should return `429` with `Retry-After` when `allowed` is false.
- **Privacy:** bottles are personal and link-only by design. There is no public discovery page or global feed. The Phase 1 validation scaffold still accepts a legacy `public` privacy value; backend integration will remove discovery semantics and keep every bottle reachable only by its direct link and owner key.
- **Plain text:** visitor messages and names are stored as plain text. The frontend renders them with `textContent` (never `innerHTML`). `escapeHtml` is for HTML metadata and any future server-rendered HTML.
- **Schema reconciliation:** the Phase 1 `lib/validation.js` enums (`appearance`, `decoration`, `noteAppearance`, etc.) are the original scaffold contract. The Phase 2 frontend demo uses richer fields (`stopper`, `decoration` stars/ribbons/sparkles/confetti/minimal, `atmosphere`, `noteStyle` classic/midnight/champagne/starlight/ocean, `category`, `intro`). Backend integration must update validation, storage, and tests together rather than silently dropping these fields.

---

## Redis data design (planned)

The planned key strategy is intentionally small. `lib/store.js` provides key builders and low-level `redisCommand` / `redisPipeline` helpers; higher-level bottle/message operations are not implemented yet.

| Key | Redis type | Purpose |
| --- | --- | --- |
| `bottle:{ID}` | Hash | Bottle metadata and settings |
| `bottle:{ID}:messages` | Hash | Messages for one bottle, keyed by message ID |
| `ratelimit:{IDENTIFIER}` | String (integer counter + TTL) | Fixed-window rate-limit counter |

### `bottle:{ID}` fields (Phase 1 scaffold contract)

| Field | Example | Notes |
| --- | --- | --- |
| `id` | `AbCdEfGhIjKlMnOp` | 16-character base64url ID from `generateBottleId()` |
| `ownerName` | `Joshua` | 1–40 characters, plain text |
| `title` | `Wishes for 2027` | 1–60 characters, plain text |
| `description` | `A little note...` | 0–280 characters, multiline plain text |
| `appearance` | `classic` | `classic`, `tall`, or `round` (to be reconciled with frontend bottle options) |
| `color` | `#174867` | One of the approved bottle palette colors |
| `decoration` | `stars` | `none`, `stars`, `fireworks`, or `waves` (to be reconciled with frontend options) |
| `privacy` | `link-only` | Legacy scaffold includes `public`; WAVELY has no discovery, so link-only is the product direction |
| `paused` | `0` | `"0"` accepting messages, `"1"` paused |
| `messageLimit` | `100` | Integer from `10` to `500` |
| `ownerKeyHash` | 64 hex chars | SHA-256 of the owner key; never returned publicly |
| `createdAt` | ISO 8601 timestamp | Set at creation |

### `bottle:{ID}:messages` entries

- Hash field: message ID (16-character base64url from `generateMessageId()`).
- Hash value: JSON string:

```json
{
  "id": "QrStUvWxYz012345",
  "content": "May the new year bring you quiet joy.",
  "senderName": "Sam",
  "noteAppearance": "classic",
  "noteColor": "#EAF2F8",
  "createdAt": "2027-01-01T00:00:00.000Z"
}
```

A Hash is used instead of a List so individual messages can be deleted in O(1) with `HDEL`, and the message count is available with `HLEN`. Messages are sorted by `createdAt` when read.

### Planned Redis operations

| Operation | Commands |
| --- | --- |
| Create bottle | `HSET bottle:{id} id ... ownerKeyHash ... createdAt ...` |
| Read bottle | `HGETALL bottle:{id}` |
| Update bottle | `HSET bottle:{id} field value ...` |
| Pause / resume | `HSET bottle:{id} paused 1` or `0` |
| Delete bottle | `DEL bottle:{id} bottle:{id}:messages` |
| Add message | `HLEN bottle:{id}:messages` for capacity, then `HSET bottle:{id}:messages {messageId} {json}` |
| List messages | `HVALS bottle:{id}:messages`, parse JSON, sort newest first |
| Delete message | `HDEL bottle:{id}:messages {messageId}` |
| Rate limit | `INCR ratelimit:{identifier}`, `TTL`, and `EXPIRE` on first use (wrapped by `consumeRateLimit`) |

Notes:

- Bottles and messages have no TTL by default; deletion is explicit. Optional expiry can be added later if needed.
- `redisPipeline` is available for multi-command operations. The capacity check (`HLEN` then `HSET`) is not atomic; for small personal bottles this is acceptable, and a Lua script or transaction can tighten it later if strict capacity is required.
- `getClientIdentifier(req)` hashes the forwarded client IP and truncates it to 32 hex characters, so raw IP addresses are not stored in Redis.

---

## Security foundation

- **Owner keys:** `generateOwnerKey()` creates 32 random bytes encoded as 43 URL-safe base64url characters (256-bit). The raw key is returned once at creation and never stored. `hashOwnerKey()` stores a SHA-256 hex digest; `verifyOwnerKey()` compares digests with `timingSafeEqual`.
- **Owner authorization:** `extractBearerToken(req)` and `isOwnerAuthorized(req, expectedHash)` implement account-free `Authorization: Bearer <ownerKey>` checks.
- **Secure IDs:** `generateBottleId()` and `generateMessageId()` use 12 random bytes (96-bit) encoded as 16 base64url characters. No sequential IDs.
- **Validation:** `lib/validation.js` whitelists fields, rejects unknown fields, enforces lengths/enums/palettes, strips control characters, normalizes whitespace, and counts length in Unicode code points. `validateBottleCreate`, `validateBottleUpdate`, `validateMessageInput`, `validateBottleId`, and `validateMessageId` throw `ValidationError` with field-level errors.
- **Injection prevention:** visitor content is treated as plain text. `sanitizePlainText` never interprets markup; `escapeHtml` escapes `& < > " '` for HTML metadata; the frontend uses `textContent` for dynamic text and only injects static, locally generated SVG markup.
- **Rate limiting:** `consumeRateLimit(identifier, { limit, windowSeconds })` uses Redis `INCR` + `TTL` + `EXPIRE` and returns a decision object. `getClientIdentifier` keeps raw IPs out of Redis.
- **Secrets:** environment variables are server-only. `.env.example` has placeholders; `.gitignore` excludes real env files; `public/` contains no environment references.
- **Headers:** `vercel.json` sets `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, and a restrictive `Permissions-Policy`. API responses set `Cache-Control: no-store` and `X-Content-Type-Options: nosniff`.
- **Error handling:** `StoreConfigError` and `StoreRequestError` distinguish configuration and request failures without leaking tokens. API routes should return generic `5xx` messages when implemented.
- **Future hardening:** a Content Security Policy, abuse monitoring, and legal review are planned for Phase 5.

---

## Frontend design system

### Brand colors

| Token | Hex | Use |
| --- | --- | --- |
| Midnight Navy | `#071A33` | Page background, primary dark |
| Deep Ocean | `#102B46` | Surfaces, cards, waves |
| Ocean Blue | `#174867` | Glows, secondary surfaces, bottle glass |
| Champagne Gold | `#D9B46A` | Primary actions, accents, highlights |
| Moonlight | `#EAF2F8` | Headings, primary text, stars |
| Muted Blue | `#91A9BD` | Secondary text, borders, subtle details |
| Coral | `#E08B7A` | Validation errors and destructive actions |

### Typography

- **Display:** Cormorant Garamond (500/600, italic 500) for the wordmark, hero heading, section titles, bottle captions, and paper notes.
- **Body/UI:** Manrope (400–700) for navigation, buttons, body copy, and labels.
- Loaded from Google Fonts with `display=swap` and local serif/sans fallbacks. Fluid `clamp()` scales keep the layout readable from small phones to wide desktops.

### Visual direction

Midnight ocean atmosphere, golden fireworks, a floating glass bottle with glowing notes, moonlight reflections, subtle animated waves, restrained glass surfaces, and generous spacing. Each wish can use one of five paper styles (Classic, Midnight Blue, Champagne Gold, Starlight, Ocean Mist). Motion is limited to gentle floating, twinkling, wave drift, reveal transitions, letter unfolding, and the wish-folding flight; all motion is disabled under `prefers-reduced-motion`.

### Frontend files

- `index.html` — app shell, homepage, static dialogs (preview, share, message, privacy, legal, confirm), wish-flight overlay, toast.
- `style.css` — design tokens, layout, header/nav, homepage, bottle stage, note styles, Bottle Studio, owner, visitor, wish form, states, dialogs, flight animation, toast, SVG motion, responsive breakpoints, reduced motion.
- `app.js` — hash router (`#/`, `#/create`, `#/owner`, `#/visitor`, `#/wish`), mobile navigation, scroll spy, reveal observer, artwork initialization, dialog wiring, legal dialogs, share init.
- `bottle.js` — coordinator that routes views to `creator.js`, `owner.js`, and `visitor.js`.
- `demo.js` — option catalogs (colors, stoppers, decorations, atmospheres, note styles, categories), sample bottle/wishes, and in-memory state/actions.
- `ui.js` — `escapeHtml`, date formatting, truncation, initial helper, navigation, toast, dialog open/close/wire, and promise-based confirmation.
- `art.js` — dynamic `createBottleArtwork()` plus hero scene, backdrop, step art, bottle mark, and option icons.
- `creator.js` — Bottle Studio fields, option cards, live SVG preview, validation, reset, preview modal, create/edit submit.
- `owner.js` — owner header, bottle stage, stats, actions, filters, message cards, message viewer, privacy, pause/resume, delete, empty/loading/unavailable/no-bottle states.
- `visitor.js` — visitor view, paused/loading/unavailable states, Leave a Wish form with live preview, validation, flight overlay, and success state.
- `share.js` — `buildBottleUrl`, `buildSharePayload`, `copyText`, `shareLink`, `initShare`, `getDemoBottleLink`, and `openShareDialog`.

### Accessibility

- Semantic `header`, `nav`, `main`, `section`, `article`, `aside`, `footer`, and `dialog` elements.
- Skip link, visible `:focus-visible` outlines, `aria-expanded`/`aria-controls` on the mobile menu toggle, and `aria-current="page"` on active navigation.
- Native `<dialog>` with `showModal()` for focus trapping, Escape-to-close, backdrop-to-close, and focus return to the trigger.
- Form errors use `aria-invalid` and `role="alert"`; stats and toast use `aria-live="polite"`; icon-only buttons have labels.
- Decorative artwork is hidden from assistive technology; bottle SVGs carry descriptive labels where meaningful.
- Reduced-motion support: reveals are immediately visible and the wish flight resolves directly to the success state.
- Mobile touch targets: navigation toggle and primary actions are 44–52px; compact controls are enlarged at small breakpoints.

### Phase 2 demo boundary

- The homepage, Bottle Studio, owner view, visitor view, wish form, share dialog, and all demo states are functional in the browser.
- Share links use the placeholder domain `wavely.example`; no real URL is minted.
- No backend requests are made. Creating, editing, saving, pausing, deleting, and sending wishes only mutate in-memory state.
- Privacy and Terms dialogs explain the product approach and clearly state that this preview is not persisted yet.

---

## Development workflow

1. Open the project folder in VS Code. There is no build step or watcher to run.
2. Edit files in `public/` for frontend changes, `api/` for route handlers, and `lib/` for shared server logic.
3. Run `npm run check` and `npm test` after changes.
4. Preview the static frontend with `python -m http.server 4173 --directory public`, or run `npx vercel dev` for serverless routes.
5. Work on a feature branch, open a pull request, and use the Vercel preview deployment for review.
6. When implementing a phase, keep the API contracts and Redis key strategy in this README in sync, and add tests alongside the code.

Guidelines for future phases:

- Never return `ownerKeyHash` from a public endpoint.
- Never store raw owner keys in Redis or logs.
- Render visitor content with `textContent`; never pass it to `innerHTML`.
- Validate every request body and query parameter on the server, even if the frontend already validates it.
- Keep `public/` free of secrets and server-only imports.
- Keep WAVELY personal: no public feed, discovery page, followers, or profiles.
- Prefer small, named functions and explicit error handling over new abstractions or dependencies.

---

## Development phases

| Phase | Scope | Status |
| --- | --- | --- |
| **1 — Project Foundation** | Architecture, design system, homepage, SVG artwork, validation/security/store utilities, API scaffolds, tests, documentation | Complete |
| **2 — Frontend Experience (Demo State)** | Homepage refresh; Bottle Studio; dynamic bottle artwork; owner dashboard; visitor view; Leave a Wish form + flight; share dialog; demo states; responsive/accessibility QA | Complete (frontend only) |
| **3 — Backend Integration** | Implement `/api/bottles`, `/api/messages`, `/api/page`; reconcile server validation/schema with the richer Phase 2 options; owner-key storage; real share links; `/b/:id` page; persistence | Next |
| **4 — Polish & Accessibility** | Share-sheet polish, performance pass, cross-browser verification, final copy, empty/error edge cases with real data | Planned |
| **5 — Hardening & Launch** | Final privacy/terms, CSP, monitoring, abuse/load testing, custom domain, launch checklist | Planned |

Phase boundaries are intentional: no authentication system, public profiles, followers, feeds, chat, AI features, public discovery, or admin dashboard are planned.

---

## Testing

```bash
npm test
```

The Node built-in test suite covers:

- **`tests/validation.test.js`** — text sanitization, bottle/message validation, defaults, unknown fields, palette/enum checks, Unicode length, plain-text handling, HTML escaping, and ID validation.
- **`tests/security.test.js`** — secure ID/key generation, SHA-256 hashing, timing-safe verification, bearer authorization, privacy-preserving client identifiers, rate-limit decisions, Redis configuration, key builders, and Redis REST command/pipeline behavior with mocked `fetch`.
- **`tests/api.test.js`** — API scaffold status codes, JSON/HTML headers, `Allow` headers, and placeholder page safety.
- **`tests/share.test.js`** — bottle URL construction and share payload defaults.

`npm run check` verifies syntax for every JavaScript file, including all Phase 2 frontend modules.

Phase 2 was also verified in local headless Chrome:

- **Functional QA:** 88 checks covering homepage, navigation, legal dialogs, Bottle Studio create/edit/preview/reset/validation, owner filters/message viewer/save/remove/privacy/pause/resume/share/delete, visitor and wish flows, flight/success, all demo states, plain-text safety, and mobile menu. All passed with zero console or page errors.
- **Responsive QA:** 360, 390, 430, 768, 1024, and 1440px widths across all routes and demo states; no horizontal page overflow, dialogs and forms remain within the viewport, and touch targets were checked at 390px.
- **Accessibility checks:** Escape and backdrop close dialogs, focus returns to the trigger, `aria-expanded` toggles, form errors are announced, and reduced-motion resolves reveals and wish flight immediately.

---

## Phase 2 limitations

- Demo state is in-memory only; refreshing resets the bottle and wishes.
- Share links are placeholders on `wavely.example`; no real link generation, image export, or social posting exists.
- API routes intentionally return `501`; no Redis reads or writes happen yet.
- No real owner-key authentication or multi-bottle persistence exists yet.
- Privacy and Terms copy are product summaries, not final legal documents.
- The Phase 1 backend validation enums do not yet match all Phase 2 frontend options; reconciliation is part of backend integration.
- A Content Security Policy is not configured yet; it is planned for Phase 5.
- The project directory is not initialized as a Git repository by this phase; connect it to GitHub when ready to deploy.
