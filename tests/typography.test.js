import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { renderBottlePage, renderUnavailablePage } from "../lib/bottle-page.js";
import { CONTENT_SECURITY_POLICY } from "../lib/http.js";

const ROOT = new URL("../", import.meta.url);
const BOTTLE_ID = "AbCdEfGhIjKlMnOpQrStUv";

async function readProjectFile(path) {
  return readFile(new URL(path, ROOT), "utf8");
}

test("Fraunces and Instrument Sans are self-hosted with OFL licenses", async () => {
  const fonts = [
    "fraunces-latin-roman.woff2",
    "fraunces-latin-italic.woff2",
    "fraunces-latin-ext-roman.woff2",
    "fraunces-latin-ext-italic.woff2",
    "instrument-sans-latin-roman.woff2",
    "instrument-sans-latin-ext-roman.woff2",
  ];
  for (const font of fonts) {
    const file = new URL(`public/assets/fonts/${font}`, ROOT);
    const info = await stat(file);
    assert.ok(info.size > 10_000, `${font} should be a non-trivial WOFF2 file`);
    const bytes = await readFile(file);
    assert.equal(bytes.subarray(0, 4).toString("ascii"), "wOF2");
  }
  assert.match(await readProjectFile("public/assets/fonts/Fraunces-OFL.txt"), /SIL Open Font License, Version 1\.1/);
  assert.match(await readProjectFile("public/assets/fonts/InstrumentSans-OFL.txt"), /SIL Open Font License, Version 1\.1/);
});

test("styles declare self-hosted font faces, unicode ranges, and new family tokens", async () => {
  const css = await readProjectFile("public/style.css");
  assert.match(css, /--font-display: "Fraunces"/);
  assert.match(css, /--font-body: "Instrument Sans"/);
  assert.doesNotMatch(css, /Cormorant|Manrope|fonts\.googleapis|fonts\.gstatic/);
  for (const font of [
    "fraunces-latin-roman.woff2",
    "fraunces-latin-italic.woff2",
    "fraunces-latin-ext-roman.woff2",
    "fraunces-latin-ext-italic.woff2",
    "instrument-sans-latin-roman.woff2",
    "instrument-sans-latin-ext-roman.woff2",
  ]) {
    assert.match(css, new RegExp(`url\\("/assets/fonts/${font.replace(/\./g, "\\.")}\\"\\)`));
  }
  assert.equal((css.match(/unicode-range:/g) ?? []).length, 6);
  assert.equal((css.match(/font-display: swap/g) ?? []).length, 6);
  assert.match(css, /@font-face[\s\S]*font-family: "Fraunces"[\s\S]*font-weight: 500 600/);
  assert.match(css, /@font-face[\s\S]*font-family: "Instrument Sans"[\s\S]*font-weight: 400 700/);
});

test("HTML shells preload local fonts and remove Google Fonts", async () => {
  const index = await readProjectFile("public/index.html");
  const bottle = renderBottlePage({ origin: "https://wavely.example", bottle: sampleBottle() });
  const unavailable = renderUnavailablePage({ status: 404, origin: "https://wavely.example" });
  for (const html of [index, bottle, unavailable]) {
    assert.match(html, /<link rel="preload" href="\/assets\/fonts\/fraunces-latin-roman\.woff2" as="font" type="font\/woff2" crossorigin>/);
    assert.match(html, /<link rel="preload" href="\/assets\/fonts\/fraunces-latin-italic\.woff2" as="font" type="font\/woff2" crossorigin>/);
    assert.match(html, /<link rel="preload" href="\/assets\/fonts\/instrument-sans-latin-roman\.woff2" as="font" type="font\/woff2" crossorigin>/);
    assert.doesNotMatch(html, /fonts\.googleapis|fonts\.gstatic|Cormorant|Manrope/);
  }
});

test("CSP restricts fonts and styles to the origin", () => {
  assert.match(CONTENT_SECURITY_POLICY, /style-src 'self' 'unsafe-inline'(?:;|$)/);
  assert.match(CONTENT_SECURITY_POLICY, /font-src 'self'(?:;|$)/);
  assert.equal(CONTENT_SECURITY_POLICY.includes("fonts.googleapis.com"), false);
  assert.equal(CONTENT_SECURITY_POLICY.includes("fonts.gstatic.com"), false);
});

test("story card Canvas and inline artwork use the new font families", async () => {
  const share = await readProjectFile("public/share.js");
  const art = await readProjectFile("public/art.js");
  assert.match(share, /'Instrument Sans', 'Segoe UI', sans-serif/);
  assert.match(share, /'Fraunces', Georgia, serif/);
  assert.doesNotMatch(share, /Cormorant|Manrope/);
  assert.doesNotMatch(art, /Manrope/);
  assert.match(art, /Instrument Sans/);
});

function sampleBottle() {
  return {
    id: BOTTLE_ID,
    ownerName: "Maya",
    title: "Wishes for 2027",
    note: "A private note.",
    appearance: {
      color: "ocean-blue",
      stopper: "golden-cap",
      decoration: "golden-stars",
      background: "midnight-ocean",
    },
    messageVisibility: "owner-only",
    acceptingMessages: true,
    messageCount: 0,
    createdAt: "2026-12-29T10:00:00.000Z",
    updatedAt: "2026-12-29T10:00:00.000Z",
  };
}
