import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  COUNTDOWN_CELEBRATION_COPY,
  COUNTDOWN_CELEBRATION_TITLE,
  NEW_YEAR_2027_TARGET_ISO,
  NEW_YEAR_2027_TARGET_MS,
  NEW_YEAR_2027_TIMEZONE,
  formatCountdownAriaLabel,
  formatCountdownUnit,
  getCountdownState,
  initCountdown,
  renderCountdown,
} from "../public/countdown.js";
import { LEGAL_CONTENT, getLegalContent } from "../public/legal-content.js";
import { closeDialog, openDialog, wireDialog } from "../public/ui.js";
import { CONTENT_SECURITY_POLICY, sendHtml, sendJson, sendNoContent } from "../lib/http.js";
import { renderBottlePage, renderUnavailablePage } from "../lib/bottle-page.js";

const ROOT = new URL("../", import.meta.url);

function fakeCountdownRoot() {
  const make = (initial = "") => ({
    textContent: initial,
    hidden: false,
    attrs: {},
    setAttribute(name, value) {
      this.attrs[name] = String(value);
    },
  });
  const nodes = {
    "#countdown-title": make("Counting down to 2027"),
    "#countdown-subtitle": make(""),
    "#countdown-timer": make(),
    "#countdown-days": make("00"),
    "#countdown-hours": make("00"),
    "#countdown-minutes": make("00"),
    "#countdown-seconds": make("00"),
    "#countdown-celebration": make(),
  };
  nodes["#countdown-celebration"].hidden = true;
  return {
    root: {
      dataset: {},
      querySelector(selector) {
        return nodes[selector] ?? null;
      },
    },
    nodes,
  };
}

test("countdown target is New Year 2027 at midnight in Asia/Manila", () => {
  assert.equal(NEW_YEAR_2027_TARGET_ISO, "2027-01-01T00:00:00+08:00");
  assert.equal(NEW_YEAR_2027_TIMEZONE, "Asia/Manila");
  assert.equal(new Date(NEW_YEAR_2027_TARGET_MS).toISOString(), "2026-12-31T16:00:00.000Z");

  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Manila",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date(NEW_YEAR_2027_TARGET_MS))
      .map((part) => [part.type, part.value]),
  );
  assert.equal(parts.year, "2027");
  assert.equal(parts.month, "01");
  assert.equal(parts.day, "01");
  assert.equal(parts.hour, "00");
  assert.equal(parts.minute, "00");
});

test("getCountdownState computes non-negative units before, at, and after the target", () => {
  const before = getCountdownState(Date.parse("2026-12-29T12:34:56Z"));
  assert.equal(before.isCelebrating, false);
  assert.equal(before.days, 2);
  assert.equal(before.hours, 3);
  assert.equal(before.minutes, 25);
  assert.equal(before.seconds, 4);
  assert.equal(before.remainingMs, NEW_YEAR_2027_TARGET_MS - Date.parse("2026-12-29T12:34:56Z"));

  const oneSecondBefore = getCountdownState(NEW_YEAR_2027_TARGET_MS - 1000);
  assert.equal(oneSecondBefore.isCelebrating, false);
  assert.equal(oneSecondBefore.days, 0);
  assert.equal(oneSecondBefore.hours, 0);
  assert.equal(oneSecondBefore.minutes, 0);
  assert.equal(oneSecondBefore.seconds, 1);

  for (const now of [NEW_YEAR_2027_TARGET_MS, NEW_YEAR_2027_TARGET_MS + 86_400_000]) {
    const after = getCountdownState(now);
    assert.equal(after.isCelebrating, true);
    assert.equal(after.remainingMs, 0);
    assert.equal(after.days, 0);
    assert.equal(after.hours, 0);
    assert.equal(after.minutes, 0);
    assert.equal(after.seconds, 0);
  }

  assert.equal(formatCountdownUnit(0), "00");
  assert.equal(formatCountdownUnit(7), "07");
  assert.equal(formatCountdownUnit(123), "123");
  assert.match(formatCountdownAriaLabel(before), /Time remaining until New Year 2027 in Asia\/Manila/);
  assert.equal(
    formatCountdownAriaLabel(getCountdownState(NEW_YEAR_2027_TARGET_MS)),
    `${COUNTDOWN_CELEBRATION_TITLE}. ${COUNTDOWN_CELEBRATION_COPY}`,
  );
});

test("renderCountdown switches copy and hides the timer at New Year", () => {
  const { root, nodes } = fakeCountdownRoot();
  const before = getCountdownState(Date.parse("2026-12-31T15:59:58Z"));
  renderCountdown(root, before);
  assert.equal(root.dataset.state, "counting");
  assert.equal(nodes["#countdown-title"].textContent, "Counting down to 2027");
  assert.match(nodes["#countdown-subtitle"].textContent, /Asia\/Manila/);
  assert.equal(nodes["#countdown-days"].textContent, "00");
  assert.equal(nodes["#countdown-hours"].textContent, "00");
  assert.equal(nodes["#countdown-minutes"].textContent, "00");
  assert.equal(nodes["#countdown-seconds"].textContent, "02");
  assert.equal(nodes["#countdown-timer"].hidden, false);
  assert.equal(nodes["#countdown-celebration"].hidden, true);
  assert.match(nodes["#countdown-timer"].attrs["aria-label"], /2 seconds/);

  const after = getCountdownState(NEW_YEAR_2027_TARGET_MS);
  renderCountdown(root, after);
  assert.equal(root.dataset.state, "celebrating");
  assert.equal(nodes["#countdown-title"].textContent, "HAPPY NEW YEAR 2027");
  assert.equal(nodes["#countdown-subtitle"].textContent, "Here's to new beginnings and beautiful messages.");
  assert.equal(nodes["#countdown-timer"].hidden, true);
  assert.equal(nodes["#countdown-celebration"].hidden, false);
  assert.equal(nodes["#countdown-days"].textContent, "00");
  assert.equal(nodes["#countdown-seconds"].textContent, "00");
});

test("initCountdown ticks once per second and stops timers at target and on stop", () => {
  const { root, nodes } = fakeCountdownRoot();
  let now = NEW_YEAR_2027_TARGET_MS - 2000;
  let tick = null;
  let cleared = null;
  let scheduled = 0;

  const controller = initCountdown({
    root,
    now: () => now,
    setIntervalImpl: (callback, ms) => {
      scheduled += 1;
      assert.equal(ms, 1000);
      tick = callback;
      return "timer-1";
    },
    clearIntervalImpl: (id) => {
      cleared = id;
    },
  });

  controller.start();
  assert.equal(controller.isRunning(), true);
  assert.equal(scheduled, 1);
  assert.equal(nodes["#countdown-seconds"].textContent, "02");

  now = NEW_YEAR_2027_TARGET_MS - 1000;
  tick();
  assert.equal(nodes["#countdown-seconds"].textContent, "01");
  assert.equal(controller.isRunning(), true);

  now = NEW_YEAR_2027_TARGET_MS;
  tick();
  assert.equal(cleared, "timer-1");
  assert.equal(controller.isRunning(), false);
  assert.equal(nodes["#countdown-title"].textContent, "HAPPY NEW YEAR 2027");
  assert.equal(nodes["#countdown-subtitle"].textContent, "Here's to new beginnings and beautiful messages.");
  assert.equal(nodes["#countdown-timer"].hidden, true);
  assert.equal(nodes["#countdown-celebration"].hidden, false);

  const secondRoot = fakeCountdownRoot();
  let scheduledAfterTarget = 0;
  const afterController = initCountdown({
    root: secondRoot.root,
    now: () => NEW_YEAR_2027_TARGET_MS + 10_000,
    setIntervalImpl: () => {
      scheduledAfterTarget += 1;
      return "timer-2";
    },
    clearIntervalImpl: () => {},
  });
  afterController.start();
  assert.equal(scheduledAfterTarget, 0);
  assert.equal(afterController.isRunning(), false);
  assert.equal(secondRoot.nodes["#countdown-title"].textContent, "HAPPY NEW YEAR 2027");
});

test("legal content covers privacy, visibility, access, and deletion without stale copy", () => {
  assert.equal(LEGAL_CONTENT.privacy.title, "Privacy");
  assert.equal(LEGAL_CONTENT.terms.title, "Terms");
  assert.equal(getLegalContent("missing"), null);

  const privacy = LEGAL_CONTENT.privacy.body;
  assert.match(privacy, /does not provide complete anonymity/);
  assert.match(privacy, /SHA-256 hash/);
  assert.match(privacy, /local storage/);
  assert.match(privacy, /Only Me \(owner-only\)/);
  assert.match(privacy, /Anyone With the Link \(link-access\)/);
  assert.match(privacy, /delete individual wishes/);
  assert.match(privacy, /delete the whole bottle/);
  assert.match(privacy, /person operating this WAVELY deployment may access stored/);
  assert.match(privacy, /not end-to-end encrypted/);
  assert.match(privacy, /does not use analytics/);
  assert.match(privacy, /Display names and social profile links are not verified/);
  assert.match(privacy, /Facebook profile link/);
  assert.match(privacy, /Instagram profile link/);
  assert.match(privacy, /does not fetch or verify Facebook or Instagram profiles/);
  assert.match(privacy, /does not use Facebook or Instagram APIs or OAuth/);

  const terms = LEGAL_CONTENT.terms.body;
  assert.match(terms, /does not provide complete anonymity/);
  assert.match(terms, /as is/);
  assert.match(terms, /not a backup service/);

  for (const body of [privacy, terms]) {
    assert.equal(/not available yet|later phase/i.test(body), false);
  }
});

test("homepage markup includes countdown, complete social metadata, and legal controls", async () => {
  const html = await readFile(new URL("public/index.html", ROOT), "utf8");
  assert.match(html, /id="new-year-countdown"/);
  assert.match(html, /data-target="2027-01-01T00:00:00\+08:00"/);
  assert.match(html, /data-timezone="Asia\/Manila"/);
  assert.match(html, /id="countdown-days"/);
  assert.match(html, /id="countdown-hours"/);
  assert.match(html, /id="countdown-minutes"/);
  assert.match(html, /id="countdown-seconds"/);
  assert.match(html, /id="countdown-celebration"/);
  assert.match(html, /id="countdown-title"/);
  assert.match(html, /id="countdown-subtitle"/);
  assert.match(html, /New Year begins January 1, 2027 at 12:00 AM in Asia\/Manila \(UTC\+8\)\./);

  assert.match(html, /<link rel="canonical" href="\/">/);
  assert.match(html, /<meta property="og:url" content="\/">/);
  assert.match(html, /<meta property="og:image" content="\/assets\/images\/og-wavely\.png">/);
  assert.match(html, /<meta property="og:image:width" content="1200">/);
  assert.match(html, /<meta property="og:image:height" content="630">/);
  assert.match(html, /<meta property="og:image:alt"/);
  assert.match(html, /<meta name="twitter:card" content="summary_large_image">/);
  assert.match(html, /<meta name="twitter:title"/);
  assert.match(html, /<meta name="twitter:description"/);
  assert.match(html, /<meta name="twitter:image" content="\/assets\/images\/og-wavely\.png">/);
  assert.match(html, /<meta name="twitter:image:alt"/);

  assert.match(html, /id="legal-dialog"/);
  assert.match(html, /data-legal="privacy"/);
  assert.match(html, /data-legal="terms"/);
  assert.equal(html.includes("not available yet"), false);
});

test("bottle page template includes legal dialog, footer legal links, and complete metadata", () => {
  const bottle = {
    id: "AbCdEfGhIjKlMnOp",
    ownerName: "Maya & Co",
    title: "A Bottle of Little Hopes",
    appearance: { color: "ocean", stopper: "gold", decoration: "stars", atmosphere: "moonlit" },
    messageVisibility: "owner-only",
    acceptingMessages: true,
    messageCount: 2,
    createdAt: "2026-12-29T00:00:00.000Z",
    updatedAt: "2026-12-29T00:00:00.000Z",
  };
  const html = renderBottlePage({ bottle, origin: "https://wavely.example" });
  assert.match(html, /id="legal-dialog"/);
  assert.match(html, /data-legal="privacy"/);
  assert.match(html, /data-legal="terms"/);
  assert.match(html, /<meta property="og:image:type" content="image\/png">/);
  assert.match(html, /<meta property="og:locale" content="en_US">/);
  assert.match(html, /<meta name="twitter:image:alt"/);
  assert.match(html, /<meta property="og:image" content="https:\/\/wavely\.example\/assets\/images\/og-wavely\.png">/);
});

test("unavailable page includes default description and social metadata with escaped origin", () => {
  const html = renderUnavailablePage({ status: 404, origin: "https://wavely.example" });
  assert.match(html, /<title>Bottle unavailable - WAVELY<\/title>/);
  assert.match(html, /<meta name="description" content="The link may be incomplete/);
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.match(html, /<link rel="canonical" href="https:\/\/wavely\.example\/">/);
  assert.match(html, /<meta property="og:title" content="Bottle unavailable - WAVELY">/);
  assert.match(html, /<meta property="og:description"/);
  assert.match(html, /<meta property="og:url" content="https:\/\/wavely\.example\/">/);
  assert.match(html, /<meta property="og:image" content="https:\/\/wavely\.example\/assets\/images\/og-wavely\.png">/);
  assert.match(html, /<meta property="og:image:width" content="1200">/);
  assert.match(html, /<meta name="twitter:card" content="summary_large_image">/);
  assert.match(html, /<meta name="twitter:title" content="Bottle unavailable - WAVELY">/);
  assert.match(html, /<meta name="twitter:image"/);

  const temporary = renderUnavailablePage({ status: 503, origin: "https://wavely.example" });
  assert.match(temporary, /<title>The tide is out for a moment - WAVELY<\/title>/);
  assert.match(temporary, /<meta name="description" content="We couldn’t load this bottle right now/);

  const escaped = renderUnavailablePage({ status: 404, origin: 'https://wavely.example"><script>' });
  assert.equal(escaped.includes('"><script>'), false);
  assert.match(escaped, /&quot;&gt;&lt;script&gt;/);
});

test("vercel headers and HTTP helpers ship CSP, HSTS, and baseline security headers", async () => {
  const config = JSON.parse(await readFile(new URL("vercel.json", ROOT), "utf8"));
  const allHeaders = Object.fromEntries(
    config.headers
      .filter((entry) => entry.source === "/(.*)")
      .flatMap((entry) => entry.headers.map((header) => [header.key, header.value])),
  );

  assert.equal(allHeaders["X-Content-Type-Options"], "nosniff");
  assert.equal(allHeaders["X-Frame-Options"], "DENY");
  assert.equal(allHeaders["Referrer-Policy"], "strict-origin-when-cross-origin");
  assert.equal(allHeaders["Permissions-Policy"], "camera=(), microphone=(), geolocation=()");
  assert.equal(allHeaders["Strict-Transport-Security"], "max-age=63072000; includeSubDomains");
  assert.equal(allHeaders["Cross-Origin-Opener-Policy"], "same-origin");
  assert.equal(allHeaders["Content-Security-Policy"], CONTENT_SECURITY_POLICY);

  const csp = allHeaders["Content-Security-Policy"];
  assert.match(csp, /default-src 'self'/);
  assert.match(csp, /script-src 'self'/);
  assert.match(csp, /style-src 'self' 'unsafe-inline'(?:;|$)/);
  assert.match(csp, /font-src 'self'(?:;|$)/);
  assert.equal(csp.includes("fonts.googleapis.com"), false);
  assert.equal(csp.includes("fonts.gstatic.com"), false);
  assert.match(csp, /img-src 'self' data: blob:/);
  assert.match(csp, /connect-src 'self'/);
  assert.match(csp, /object-src 'none'/);
  assert.match(csp, /base-uri 'self'/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /form-action 'self'/);
  assert.equal(csp.includes("*"), false);

  function mockResponse() {
    const headers = {};
    return {
      statusCode: 0,
      headers,
      body: "",
      setHeader(name, value) {
        headers[name.toLowerCase()] = value;
      },
      end(body = "") {
        this.body = body;
      },
    };
  }

  const htmlRes = mockResponse();
  sendHtml(htmlRes, 200, "<!doctype html>");
  assert.equal(htmlRes.headers["content-security-policy"], CONTENT_SECURITY_POLICY);
  assert.equal(htmlRes.headers["x-content-type-options"], "nosniff");
  assert.equal(htmlRes.headers["x-frame-options"], "DENY");
  assert.equal(htmlRes.headers["referrer-policy"], "strict-origin-when-cross-origin");
  assert.equal(htmlRes.headers["permissions-policy"], "camera=(), microphone=(), geolocation=()");

  const jsonRes = mockResponse();
  sendJson(jsonRes, 200, { ok: true });
  assert.equal(jsonRes.headers["x-content-type-options"], "nosniff");
  assert.equal(jsonRes.headers["referrer-policy"], "strict-origin-when-cross-origin");
  assert.equal(jsonRes.headers["x-frame-options"], "DENY");
  assert.equal(jsonRes.headers["vary"], "Authorization");

  const noContentRes = mockResponse();
  sendNoContent(noContentRes, {});
  assert.equal(noContentRes.headers["x-content-type-options"], "nosniff");
  assert.equal(noContentRes.headers["permissions-policy"], "camera=(), microphone=(), geolocation=()");
});

test("dialog helpers restore focus once after close and support Escape-style close events", async () => {
  const toggles = [];
  const opener = {
    isConnected: true,
    focusCalls: 0,
    focus() {
      this.focusCalls += 1;
    },
  };
  const main = {
    focusCalls: 0,
    focus() {
      this.focusCalls += 1;
    },
  };
  const previousDocument = globalThis.document;
  let activeDialog = null;

  try {
    globalThis.document = {
      activeElement: opener,
      body: {},
      querySelector: () => (activeDialog?.open ? activeDialog : null),
      getElementById: (id) => (id === "main" ? main : null),
      documentElement: {
        classList: {
          toggle(name, force) {
            toggles.push([name, force]);
          },
        },
      },
    };

    class FakeDialog extends EventTarget {
      constructor() {
        super();
        this.open = false;
        this.dataset = {};
      }
      showModal() {
        this.open = true;
      }
      close() {
        this.open = false;
        this.dispatchEvent(new Event("close"));
      }
      contains() {
        return false;
      }
      hasAttribute() {
        return this.open;
      }
    }

    const dialog = new FakeDialog();
    activeDialog = dialog;
    wireDialog(dialog);
    wireDialog(dialog);
    openDialog(dialog);
    assert.equal(dialog.open, true);
    assert.equal(dialog._wavelyReturnFocus, opener);

    globalThis.document.activeElement = dialog;
    closeDialog(dialog);
    await Promise.resolve();
    assert.equal(dialog.open, false);
    assert.equal(opener.focusCalls, 1);
    assert.equal(main.focusCalls, 0);
    assert.ok(toggles.some(([name, force]) => name === "modal-open" && force === true));
    assert.ok(toggles.some(([name, force]) => name === "modal-open" && force === false));

    globalThis.document.activeElement = opener;
    openDialog(dialog);
    globalThis.document.activeElement = dialog;
    dialog.dispatchEvent(new Event("cancel"));
    dialog.close();
    await Promise.resolve();
    assert.equal(opener.focusCalls, 2);
    assert.equal(main.focusCalls, 0);
  } finally {
    globalThis.document = previousDocument;
  }
});
