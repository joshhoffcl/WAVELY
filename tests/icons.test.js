import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { renderBottlePage } from "../lib/bottle-page.js";
import { iconMarkup, refreshIcons } from "../public/icons.js";

const ROOT = new URL("../", import.meta.url);
const BOTTLE_ID = "AbCdEfGhIjKlMnOpQrStUv";

async function readProjectFile(path) {
  return readFile(new URL(path, ROOT), "utf8");
}

test("pinned Lucide bundle is vendored locally with its ISC license", async () => {
  const bundle = await readProjectFile("public/vendor/lucide-1.96.0.min.js");
  const license = await readProjectFile("public/vendor/lucide.LICENSE");
  assert.match(bundle.slice(0, 120), /@license lucide v1\.96\.0 - ISC/);
  assert.match(license, /ISC License/);
  assert.match(license, /Lucide Icons and Contributors/);
});

test("HTML shells load the self-hosted pinned Lucide script", async () => {
  const index = await readProjectFile("public/index.html");
  assert.match(index, /<script src="\/vendor\/lucide-1\.96\.0\.min\.js" defer><\/script>/);
  for (const html of [index, renderBottlePage({ origin: "https://wavely.example", bottle: sampleBottle() })]) {
    assert.match(html, /<script src="\/vendor\/lucide-1\.96\.0\.min\.js" defer><\/script>/);
    assert.doesNotMatch(html, /(?:unpkg|jsdelivr|cdnjs|cdn\.)/i);
  }
});

test("vendor assets are cached immutably and icons.js is syntax-checked", async () => {
  const vercel = JSON.parse(await readProjectFile("vercel.json"));
  const vendorRule = vercel.headers.find((rule) => rule.source === "/vendor/(.*)");
  assert.ok(vendorRule, "expected a /vendor/(.*) cache rule");
  const cache = vendorRule.headers.find((header) => header.key === "Cache-Control");
  assert.equal(cache?.value, "public, max-age=31536000, immutable");

  const pkg = JSON.parse(await readProjectFile("package.json"));
  assert.match(pkg.scripts.check, /node --check public\/icons\.js/);
  assert.deepEqual(pkg.dependencies ?? {}, {});
});

test("icon helper builds safe placeholders and no-ops without a DOM", () => {
  assert.equal(
    iconMarkup("arrow-right", "icon-arrow"),
    '<i data-lucide="arrow-right" class="icon icon-arrow" aria-hidden="true"></i>',
  );
  assert.equal(iconMarkup("", "icon"), "");
  assert.equal(
    iconMarkup('bad"name<script>', "icon"),
    '<i data-lucide="badnamescript" class="icon icon" aria-hidden="true"></i>',
  );
  assert.equal(refreshIcons(), 0);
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
