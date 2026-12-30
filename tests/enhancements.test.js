import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const ROOT = new URL("../", import.meta.url);

async function readProjectFile(path) {
  return readFile(new URL(path, ROOT), "utf8");
}

test("wish composer renders the required sender fields, disclosure, consent, and exact copy in order", async () => {
  const source = await readProjectFile("public/real-wish.js");
  const requiredStrings = [
    "Your Name ",
    "Facebook Profile Link ",
    "Instagram Profile Link ",
    "Enter your name",
    "https://www.facebook.com/your.profile",
    "https://www.instagram.com/your.username/",
    "Enter your personal Facebook profile link.",
    "Enter your personal Instagram profile link.",
    "Your name, Facebook profile link, Instagram profile link, and message will be shared according to this bottle's privacy settings.",
    "I understand how my personal information and message will be shared.",
    "Send Your Wish",
  ];
  for (const value of requiredStrings) {
    assert.equal(source.includes(value), true, `missing copy: ${value}`);
  }

  const order = [
    'id="wish-name"',
    'id="wish-facebook"',
    'id="wish-instagram"',
    'id="wish-message"',
    'id="wish-category-grid"',
    'id="wish-note-style-grid"',
    'id="wish-privacy-disclosure"',
    'id="wish-consent"',
    'id="wish-submit"',
  ];
  const positions = order.map((needle) => source.indexOf(needle));
  for (let index = 0; index < positions.length; index += 1) {
    assert.ok(positions[index] >= 0, `missing element: ${order[index]}`);
    if (index > 0) {
      assert.ok(
        positions[index] > positions[index - 1],
        `${order[index]} should follow ${order[index - 1]} in the form markup`,
      );
    }
  }

  assert.match(source, /form\.insertBefore\(previewPanel, privacyDisclosure\)/);
  assert.match(source, /autocomplete="url"/);
  assert.match(source, /inputmode="url"/);
  assert.match(source, /autocapitalize="none"/);
  assert.match(source, /autocorrect="off"/);
  assert.match(source, /spellcheck="false"/);
  assert.match(source, /maxlength="\$\{MESSAGE_LIMITS\.facebookUrl\}"/);
  assert.match(source, /maxlength="\$\{MESSAGE_LIMITS\.instagramUrl\}"/);
  assert.equal(source.includes("alert("), false);
});

test("wish forms show the 2,000-character counter and warning without UTF-16 maxlength truncation", async () => {
  for (const file of ["public/real-wish.js", "public/visitor.js"]) {
    const source = await readProjectFile(file);
    assert.match(
      source,
      /id="wish-message-count">0 \/ \$\{formatMessageCharacterCount\(MESSAGE_LIMITS\.content\)\}/,
      `${file} counter`,
    );
    assert.match(source, /id="wish-message-warning" role="status" hidden/, `${file} warning`);
    assert.match(source, /getMessageCountState\(draft\.content\)/, `${file} count state`);
    assert.equal(source.includes('maxlength="${MESSAGE_LIMITS.content}"'), false, `${file} maxlength`);
    assert.equal(/\b600\b/.test(source), false, `${file} old limit`);
  }
});

test("client validation surfaces the exact required field messages", async () => {
  const source = await readProjectFile("public/message-model.js");
  for (const message of [
    "Please enter your name.",
    "Please enter your Facebook profile link.",
    "Please provide a valid Facebook profile URL.",
    "Please enter your Instagram profile link.",
    "Please provide a valid Instagram profile URL.",
    "Please enter your personal profile link, not a post or video link.",
    "Please write a message before sending.",
    "Please acknowledge the privacy notice.",
  ]) {
    assert.equal(source.includes(message), true, `missing validation message: ${message}`);
  }
  assert.equal(source.includes("normalizeFacebookProfileUrl"), true);
  assert.equal(source.includes("normalizeInstagramProfileUrl"), true);
  assert.equal(source.includes("FACEBOOK_PROFILE_HOSTNAMES"), true);
  assert.equal(source.includes("INSTAGRAM_PROFILE_HOSTNAMES"), true);
  assert.equal(source.includes("https:"), true);
});

test("owner and public message views include Facebook and Instagram profile links with legacy fallbacks", async () => {
  const realBottle = await readProjectFile("public/real-bottle.js");
  assert.equal(realBottle.includes("Facebook profile not provided."), true);
  assert.equal(realBottle.includes("Instagram profile not provided."), true);
  assert.equal(realBottle.includes('target="_blank" rel="noopener noreferrer"'), true);
  assert.equal(realBottle.includes("renderFacebookProfileLink(message)"), true);
  assert.equal(realBottle.includes("renderInstagramProfileLink(message)"), true);
  assert.equal(realBottle.includes('className: "message-letter__facebook"'), true);
  assert.equal(realBottle.includes('className: "message-letter__instagram"'), true);

  const page = await readProjectFile("lib/bottle-page.js");
  assert.match(page, /id="message-facebook"/);
  assert.match(page, /id="message-instagram"/);
  assert.match(
    page,
    /id="message-sender"[\s\S]*id="message-facebook"[\s\S]*id="message-instagram"[\s\S]*id="message-date"/,
  );

  const index = await readProjectFile("public/index.html");
  assert.match(index, /id="message-facebook"/);
  assert.match(index, /id="message-instagram"/);
});

test("styles include reusable motion tokens, mobile safe-area handling, and reduced-motion support", async () => {
  const css = await readProjectFile("public/style.css");
  for (const token of [
    "--duration-instant:",
    "--duration-enter:",
    "--duration-exit:",
    "--duration-reveal:",
    "--motion-stagger:",
    "--ease-spring:",
    "--ease-in-out:",
  ]) {
    assert.equal(css.includes(token), true, `missing motion token: ${token}`);
  }
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /prefers-reduced-motion: no-preference/);
  assert.match(css, /env\(safe-area-inset-top\)/);
  assert.match(css, /env\(safe-area-inset-bottom\)/);
  assert.match(css, /env\(safe-area-inset-left\)/);
  assert.match(css, /env\(safe-area-inset-right\)/);
  assert.match(css, /@media \(max-width: 380px\)/);
  assert.match(css, /\.consent-check/);
  assert.match(css, /\.wish-card__facebook/);
  assert.match(css, /\.wish-card__instagram/);
  assert.match(css, /\.message-letter__facebook/);
  assert.match(css, /\.message-letter__instagram/);
  assert.match(css, /\.wish-preview--inline/);
  assert.match(css, /100dvh/);
  assert.match(css, /\.art-particles \.particle:nth-child\(n \+ 5\)/);
});

test("new sender and privacy copy uses plain hyphens instead of em dashes", async () => {
  const files = [
    "public/real-wish.js",
    "public/visitor.js",
    "public/real-bottle.js",
    "public/message-model.js",
    "lib/validation.js",
    "lib/messages.js",
    "public/legal-content.js",
  ];
  for (const file of files) {
    const content = await readProjectFile(file);
    assert.equal(content.includes("\u2014"), false, `${file} contains an em dash`);
  }
});
