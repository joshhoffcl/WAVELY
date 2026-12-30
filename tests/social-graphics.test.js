import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  DEFAULT_SITE_URL,
  SOCIAL_DESIGNS,
  SOCIAL_FORMATS,
  buildSocialGraphic,
  escapeXml,
  getSocialDesign,
  getSocialFormat,
  sanitizeSocialAppearance,
  sanitizeSocialText,
  sanitizeSocialUrl,
  socialGraphicFilename,
} from "../public/social-graphics.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOCIAL_DIR = path.join(ROOT, "public", "assets", "social");
const PNG_DIR = path.join(SOCIAL_DIR, "png");

const REQUIRED_DESIGNS = [
  ["introduction", "wavely-introduction"],
  ["new-year", "new-year-announcement"],
  ["how-it-works", "how-wavely-works"],
  ["message-invitation", "message-invitation"],
  ["personal-bottle", "personal-bottle-showcase"],
  ["call-to-action", "wavely-call-to-action"],
];

const REQUIRED_FORMATS = {
  portrait: { width: 1080, height: 1350, suffix: "instagram-feed-portrait-1080x1350" },
  story: { width: 1080, height: 1920, suffix: "instagram-story-1080x1920" },
  square: { width: 1080, height: 1080, suffix: "facebook-square-1080x1080" },
  landscape: { width: 1200, height: 630, suffix: "facebook-landscape-1200x630" },
};

function pngDimensions(buffer) {
  assert.equal(buffer.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.equal(buffer.subarray(12, 16).toString("ascii"), "IHDR");
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function extractIds(svg) {
  return [...svg.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
}

test("social formats expose the four required dimensions and file suffixes", () => {
  assert.equal(SOCIAL_FORMATS.length, 4);
  for (const [id, expected] of Object.entries(REQUIRED_FORMATS)) {
    const format = getSocialFormat(id);
    assert.equal(format.id, id);
    assert.equal(format.width, expected.width);
    assert.equal(format.height, expected.height);
    assert.equal(format.fileSuffix, expected.suffix);
    assert.ok(format.label.length > 0);
  }
  assert.equal(
    socialGraphicFilename("personal-bottle", "story", "png"),
    "personal-bottle-showcase-instagram-story-1080x1920.png",
  );
  assert.equal(
    socialGraphicFilename("call-to-action", "landscape", "svg"),
    "wavely-call-to-action-facebook-landscape-1200x630.svg",
  );
});

test("six required designs include complete social copy", () => {
  assert.equal(SOCIAL_DESIGNS.length, 6);
  assert.deepEqual(
    SOCIAL_DESIGNS.map((design) => [design.id, design.slug]),
    REQUIRED_DESIGNS,
  );
  for (const design of SOCIAL_DESIGNS) {
    assert.match(design.number, /^0[1-6]$/);
    assert.ok(design.title.length > 0);
    assert.ok(design.purpose.length > 0);
    assert.ok(Array.isArray(design.headlineLines) && design.headlineLines.length === 2);
    assert.ok(design.headlineLines.every((line) => line.length > 0));
    assert.ok(design.supporting.length > 0);
    assert.ok(design.tagline.length > 0);
    for (const key of ["facebook", "instagram", "cta", "hashtags"]) {
      assert.equal(typeof design.captions[key], "string", `${design.id} ${key}`);
      assert.ok(design.captions[key].length > 10, `${design.id} ${key}`);
      assert.doesNotMatch(design.captions[key], /[\u2013\u2014]/, `${design.id} ${key} dash`);
    }
    assert.match(design.captions.cta, new RegExp(DEFAULT_SITE_URL.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    assert.match(design.captions.hashtags, /#WAVELY/);
    assert.doesNotMatch(design.captions.facebook, /TODO|lorem ipsum|placeholder/i);
  }
  assert.equal(getSocialDesign("unknown").id, "introduction");
  assert.equal(getSocialFormat("unknown").id, "portrait");
});

test("all 24 design and format combinations produce valid self-contained SVGs", () => {
  let checked = 0;
  for (const design of SOCIAL_DESIGNS) {
    for (const format of SOCIAL_FORMATS) {
      const svg = buildSocialGraphic({ designId: design.id, formatId: format.id });
      assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
      assert.match(svg, new RegExp(`width="${format.width}" height="${format.height}"`));
      assert.match(svg, new RegExp(`viewBox="0 0 ${format.width} ${format.height}"`));
      assert.match(svg, /role="img"/);
      assert.match(svg, /<title /);
      assert.match(svg, /<desc /);
      assert.match(svg, /WAVELY/);
      assert.match(svg, /NEW YEAR 2027/);
      assert.ok(svg.includes(`social-${design.id}-${format.id}-title`));
      assert.ok(svg.includes(`social-${design.id}-${format.id}-desc`));
      assert.doesNotMatch(svg, /undefined|NaN|\bnull\b/);
      assert.doesNotMatch(svg, /<image\b|<script\b|href="https?:|xlink:href=/i);
      assert.doesNotMatch(svg, /text-anchor="center"/);
      assert.doesNotMatch(svg, /url\(#social-button-gold\)/);

      const ids = extractIds(svg);
      assert.equal(new Set(ids).size, ids.length, `${design.id}/${format.id} has duplicate IDs`);
      const refs = [...svg.matchAll(/url\(#([^)]+)\)/g)].map((match) => match[1]);
      for (const ref of new Set(refs)) {
        assert.ok(ids.includes(ref), `${design.id}/${format.id} missing definition ${ref}`);
      }
      checked += 1;
    }
  }
  assert.equal(checked, 24);
});

test("escaping and sanitizers protect text, URLs, and appearance values", () => {
  assert.equal(escapeXml(`<>&"'`), "&lt;&gt;&amp;&quot;&apos;");
  assert.equal(sanitizeSocialText("  Hello\u0000\nworld\t  "), "Hello world");
  assert.equal(sanitizeSocialText("abcdef", 3), "abc");
  assert.equal(sanitizeSocialText(null), "");

  assert.equal(sanitizeSocialUrl("", "https://fallback.example"), "https://fallback.example");
  assert.equal(sanitizeSocialUrl("https://example.com/path/#frag"), "https://example.com/path");
  assert.equal(sanitizeSocialUrl("https://example.com/"), "https://example.com");
  assert.equal(sanitizeSocialUrl("example.com/b/AbCdEfGhIjKlMnOp"), "https://example.com/b/AbCdEfGhIjKlMnOp");
  assert.equal(sanitizeSocialUrl("javascript:alert(1)", "https://fallback.example"), "https://fallback.example");
  assert.equal(sanitizeSocialUrl("data:text/html,hello", "https://fallback.example"), "https://fallback.example");
  assert.equal(sanitizeSocialUrl("file:///etc/passwd", "https://fallback.example"), "https://fallback.example");
  assert.equal(sanitizeSocialUrl(`https://example.com/${"a".repeat(220)}`, "https://fallback.example"), "https://fallback.example");
  assert.equal(sanitizeSocialUrl("https://user:pass@example.com/secret", "https://fallback.example"), "https://example.com/secret");

  assert.deepEqual(sanitizeSocialAppearance({ color: "ocean", stopper: "silver", decoration: "confetti", atmosphere: "golden" }), {
    color: "ocean",
    stopper: "silver",
    decoration: "confetti",
    atmosphere: "golden",
  });
  assert.deepEqual(sanitizeSocialAppearance({ color: "bad", stopper: "bad", decoration: "bad", atmosphere: "bad" }), {
    color: "midnight",
    stopper: "gold",
    decoration: "stars",
    atmosphere: "moonlit",
  });
});

test("malicious field values stay escaped across every design", () => {
  const malicious = {
    headline1: "<script>alert(1)</script>",
    headline2: `A & "B"`,
    supporting: "</text><img src=x onerror=alert(1)>",
    tagline: `<svg onload=alert(1)>`,
    ctaLabel: "<b>CTA</b>",
    siteUrl: "javascript:alert(1)",
  };
  const maliciousBottle = {
    title: "<script>alert('bottle')</script>",
    ownerName: `<img src=x onerror=alert(1)>`,
    bottleUrl: "javascript:alert(1)",
  };
  for (const design of SOCIAL_DESIGNS) {
    const svg = buildSocialGraphic({
      designId: design.id,
      formatId: "portrait",
      fields: malicious,
      bottle: maliciousBottle,
      appearance: { color: "ocean" },
    });
    assert.doesNotMatch(svg, /<script\b|<img\b|<svg onload|javascript:/i, design.id);
    assert.match(svg, /&lt;script&gt;|&lt;SCRIPT&gt;/, `${design.id} should still carry escaped text`);
    assert.ok(svg.includes("wavely-offcl.vercel.app"), `${design.id} should fall back to the site URL`);
  }
});

test("personal bottle showcase supports real bottle details and safe fallbacks", () => {
  const master = buildSocialGraphic({ designId: "personal-bottle", formatId: "portrait" });
  assert.match(master, /A year of little wishes/);
  assert.match(master, /CREATE YOUR OWN AT/);
  assert.match(master, /wavely-offcl\.vercel\.app/);
  assert.doesNotMatch(master, /OPEN MY BOTTLE/);
  assert.doesNotMatch(master, /From /);

  const ownerKey = "k".repeat(43);
  const personalized = buildSocialGraphic({
    designId: "personal-bottle",
    formatId: "portrait",
    fields: { headline1: "THE PERSON", headline2: "I'M BECOMING.", supporting: "Every little message becomes part of my journey.", tagline: "Let your wishes find their way." },
    bottle: {
      title: "Maya's 2027",
      ownerName: "Maya",
      bottleUrl: "https://wavely-offcl.vercel.app/b/AbCdEfGhIjKlMnOp",
      ownerKey,
      privateMessage: "PRIVATE-MESSAGE-DO-NOT-EXPORT",
    },
    appearance: { color: "champagne", stopper: "silver", decoration: "confetti", atmosphere: "golden" },
  });
  assert.match(personalized, /Maya&apos;s 2027/);
  assert.match(personalized, /From Maya/);
  assert.match(personalized, /OPEN MY BOTTLE/);
  assert.match(personalized, /wavely-offcl\.vercel\.app\/b\/AbCdEfGhIjKlMnOp/);
  assert.match(personalized, /Champagne Gold · New Year Confetti/);
  assert.ok(!personalized.includes(ownerKey));
  assert.ok(!personalized.includes("PRIVATE-MESSAGE-DO-NOT-EXPORT"));

  const normalized = buildSocialGraphic({
    designId: "personal-bottle",
    formatId: "square",
    bottle: { title: "A bottle without scheme", bottleUrl: "wavely-offcl.vercel.app/b/AbCdEfGhIjKlMnOp" },
  });
  assert.match(normalized, /OPEN MY BOTTLE/);
  assert.match(normalized, /wavely-offcl\.vercel\.app\/b\/AbCdEfGhIjKlMnOp/);

  const unsafe = buildSocialGraphic({
    designId: "personal-bottle",
    formatId: "landscape",
    bottle: { title: "Fallback bottle", ownerName: "", bottleUrl: "javascript:alert(1)" },
  });
  assert.match(unsafe, /Fallback bottle/);
  assert.match(unsafe, /CREATE YOUR OWN AT/);
  assert.match(unsafe, /wavely-offcl\.vercel\.app/);
  assert.doesNotMatch(unsafe, /OPEN MY BOTTLE|javascript:/);
  assert.doesNotMatch(unsafe, /From /);
});

test("generated master SVGs, 24 PNG exports, and captions are present and accurate", async () => {
  for (const [, slug] of REQUIRED_DESIGNS) {
    const svgPath = path.join(SOCIAL_DIR, `${slug}.svg`);
    const svg = await readFile(svgPath, "utf8");
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="1080" height="1350" viewBox="0 0 1080 1350"/);
    assert.match(svg, /@font-face/);
    assert.match(svg, /url\("\.\.\/fonts\/fraunces-latin-roman\.woff2"\)/);
    assert.match(svg, /url\("\.\.\/fonts\/fraunces-latin-italic\.woff2"\)/);
    assert.match(svg, /url\("\.\.\/fonts\/instrument-sans-latin-roman\.woff2"\)/);
    assert.doesNotMatch(svg, /data:font\/woff2/);
    assert.doesNotMatch(svg, /wavely:owner:/);
    assert.doesNotMatch(svg, /PRIVATE-MESSAGE/);
    assert.ok(!svg.includes("undefined") && !svg.includes("NaN"));
  }

  const masterPersonal = await readFile(path.join(SOCIAL_DIR, "personal-bottle-showcase.svg"), "utf8");
  assert.match(masterPersonal, /A year of little wishes/);
  assert.match(masterPersonal, /CREATE YOUR OWN AT/);
  assert.doesNotMatch(masterPersonal, /OPEN MY BOTTLE/);
  assert.doesNotMatch(masterPersonal, /\/b\/[A-Za-z0-9_-]{16}/);

  const expectedPngs = [];
  for (const design of SOCIAL_DESIGNS) {
    for (const format of SOCIAL_FORMATS) {
      const filename = socialGraphicFilename(design.id, format.id, "png");
      expectedPngs.push(filename);
      const filePath = path.join(PNG_DIR, filename);
      const buffer = await readFile(filePath);
      const dimensions = pngDimensions(buffer);
      assert.equal(dimensions.width, format.width, filename);
      assert.equal(dimensions.height, format.height, filename);
      assert.ok(buffer.length > 100_000, `${filename} is unexpectedly small`);
      const info = await stat(filePath);
      assert.ok(info.size > 100_000);
    }
  }
  assert.equal(expectedPngs.length, 24);
  const actualPngs = (await readdir(PNG_DIR)).filter((name) => name.endsWith(".png")).sort();
  assert.deepEqual(actualPngs, expectedPngs.sort());

  const captions = await readFile(path.join(SOCIAL_DIR, "captions.md"), "utf8");
  assert.match(captions, /# WAVELY 2027 Social Media Captions/);
  assert.match(captions, new RegExp(DEFAULT_SITE_URL.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.doesNotMatch(captions, /[\u2013\u2014]/);
  for (const design of SOCIAL_DESIGNS) {
    assert.ok(captions.includes(`## ${design.number}. ${design.title}`));
    assert.ok(captions.includes(`public/assets/social/${design.slug}.svg`));
    for (const format of SOCIAL_FORMATS) {
      assert.ok(captions.includes(`public/assets/social/png/${socialGraphicFilename(design.id, format.id, "png")}`));
    }
    assert.ok(captions.includes(design.captions.facebook));
    assert.ok(captions.includes(design.captions.instagram));
    assert.ok(captions.includes(design.captions.cta));
    assert.ok(captions.includes(design.captions.hashtags));
  }
  assert.doesNotMatch(captions, /private link/);
});
