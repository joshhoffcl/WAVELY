import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import messagesHandler from "../api/messages.js";
import { createBottleRecord, updateBottleRecord } from "../lib/bottles.js";
import {
  LIMITS,
  ValidationError,
  normalizeFacebookProfileUrl,
  normalizeInstagramProfileUrl,
  validateFacebookProfileUrl,
  validateInstagramProfileUrl,
  validateMessageInput,
} from "../lib/validation.js";
import {
  MESSAGE_LIMITS,
  buildMessagePayload,
  normalizeFacebookProfileUrl as clientNormalizeFacebook,
  normalizeInstagramProfileUrl as clientNormalizeInstagram,
  validateFacebookProfileUrl as clientValidateFacebook,
  validateInstagramProfileUrl as clientValidateInstagram,
  validateMessageDraft,
} from "../public/message-model.js";
import { bottleMessagesKey } from "../lib/store.js";
import { hashOwnerKey } from "../lib/security.js";
import { createMockRedis, createRequest, invoke, TEST_ENV } from "./helpers/mock-redis.js";

const ROOT = new URL("../", import.meta.url);
const BOTTLE_ID = "AbCdEfGhIjKlMnOp";
const OWNER_KEY = "k".repeat(43);
const FIXED_NOW = () => new Date("2026-12-30T08:00:00.000Z");

async function readProjectFile(path) {
  return readFile(new URL(path, ROOT), "utf8");
}

function validBody(overrides = {}) {
  return {
    senderName: "Joshua",
    facebookUrl: "https://www.facebook.com/joshua.profile",
    instagramUrl: "https://www.instagram.com/joshua.profile/",
    content: "Wishing you a bright 2027!",
    category: "new-beginnings",
    appearance: "champagne",
    consent: true,
    ...overrides,
  };
}

function requestFor({
  method = "POST",
  bottleId = BOTTLE_ID,
  messageId,
  ownerKey,
  body,
}) {
  const query = { bottle: bottleId };
  if (messageId !== undefined) query.id = messageId;
  const headers = {};
  if (body !== undefined) headers["content-type"] = "application/json";
  if (ownerKey !== undefined) headers.authorization = `Bearer ${ownerKey}`;
  const request = createRequest({ method, query, headers });
  if (body !== undefined) {
    request.body = typeof body === "string" ? body : JSON.stringify(body);
  }
  return request;
}

async function seedBottle(redis, overrides = {}) {
  await createBottleRecord(
    {
      ownerName: "Maya",
      title: "Wishes for 2027",
      note: "A private note for visitors.",
      appearance: {
        color: "ocean-blue",
        stopper: "golden-cap",
        decoration: "golden-stars",
        background: "midnight-ocean",
      },
      messageVisibility: "owner-only",
      acceptingMessages: true,
      ...overrides,
    },
    {
      env: TEST_ENV,
      fetchImpl: redis.fetchImpl,
      now: FIXED_NOW,
      generateId: () => BOTTLE_ID,
      generateOwnerKey: () => OWNER_KEY,
    },
  );
  redis.calls.length = 0;
}

function options(redis) {
  return { env: TEST_ENV, fetchImpl: redis.fetchImpl, now: FIXED_NOW };
}

test("server and client profile URL validators stay in parity and classify every pattern", () => {
  assert.equal(LIMITS.facebookUrl, 2048);
  assert.equal(LIMITS.instagramUrl, 2048);
  assert.equal(MESSAGE_LIMITS.facebookUrl, 2048);
  assert.equal(MESSAGE_LIMITS.instagramUrl, 2048);

  const facebookCases = [
    ["https://www.facebook.com/username", "valid", "https://www.facebook.com/username"],
    ["https://facebook.com/username", "valid", "https://facebook.com/username"],
    ["https://m.facebook.com/username", "valid", "https://m.facebook.com/username"],
    ["https://web.facebook.com/username/", "valid", "https://web.facebook.com/username/"],
    ["https://www.facebook.com/username?mibextid=abc", "valid", "https://www.facebook.com/username"],
    [
      "https://www.facebook.com/profile.php?id=123456789",
      "valid",
      "https://www.facebook.com/profile.php?id=123456789",
    ],
    [
      "https://m.facebook.com/profile.php?id=12345&mibextid=abc#fragment",
      "valid",
      "https://m.facebook.com/profile.php?id=12345",
    ],
    [
      "https://www.facebook.com/people/person-name/123456789",
      "valid",
      "https://www.facebook.com/people/person-name/123456789",
    ],
    [
      "https://www.facebook.com/people/Person-Name/123456789/",
      "valid",
      "https://www.facebook.com/people/Person-Name/123456789/",
    ],
    ["  HTTPS://WWW.FACEBOOK.COM/Jane.Doe  ", "valid", "https://www.facebook.com/Jane.Doe"],
    [undefined, "missing", ""],
    ["", "missing", ""],
    ["   ", "missing", ""],
    ["https://www.facebook.com/share/p/example/", "non_profile", ""],
    ["https://www.facebook.com/reel/example/", "non_profile", ""],
    ["https://www.facebook.com/groups/example/", "non_profile", ""],
    ["https://www.facebook.com/watch/", "non_profile", ""],
    ["https://www.facebook.com/marketplace/", "non_profile", ""],
    ["https://www.facebook.com/pages/example/", "non_profile", ""],
    ["https://www.facebook.com/jane.doe/posts/123", "non_profile", ""],
    ["https://www.facebook.com/photo.php?fbid=123", "non_profile", ""],
    ["http://www.facebook.com/username", "invalid", ""],
    ["https://facebook.com.evil.example/username", "invalid", ""],
    ["https://facebook.com@evil.example/username", "invalid", ""],
    ["https://evil.example@facebook.com/username", "invalid", ""],
    ["https://facebook.com:8443/username", "invalid", ""],
    ["https://facebook.com./username", "invalid", ""],
    ["https://www.facebook.com\\@evil.example/username", "invalid", ""],
    ["https://fb.com/username", "invalid", ""],
    ["https://www.fb.com/username", "invalid", ""],
    ["javascript:alert(1)", "invalid", ""],
    ["data:text/html,<script>alert(1)</script>", "invalid", ""],
    ["not a url", "invalid", ""],
    ["https://facebook.com/", "invalid", ""],
    ["https://facebook.com/profile.php", "invalid", ""],
    ["https://facebook.com/profile.php?id=abc", "invalid", ""],
    ["https://facebook.com/profile.php?id=123&id=456", "invalid", ""],
    ["https://facebook.com/people/person-name/abc", "invalid", ""],
    ["https://facebook.com/jane%2Fdoe", "invalid", ""],
    ["https://facebook.com/" + "a".repeat(2030), "invalid", ""],
    [null, "invalid", ""],
    [12345, "invalid", ""],
    [{}, "invalid", ""],
  ];

  for (const [input, reason, normalized] of facebookCases) {
    const server = validateFacebookProfileUrl(input);
    const client = clientValidateFacebook(input);
    assert.deepEqual(client, server, `parity: ${JSON.stringify(input)}`);
    assert.equal(server.valid, reason === "valid", JSON.stringify(input));
    assert.equal(server.reason, reason === "valid" ? "" : reason, JSON.stringify(input));
    assert.equal(server.normalized, normalized, JSON.stringify(input));
    assert.equal(normalizeFacebookProfileUrl(input), normalized, JSON.stringify(input));
    assert.equal(clientNormalizeFacebook(input), normalized, JSON.stringify(input));
    assert.equal(/["'<>]/.test(server.normalized), false);
  }

  const instagramCases = [
    ["https://www.instagram.com/username/", "valid", "https://www.instagram.com/username/"],
    ["https://instagram.com/username", "valid", "https://instagram.com/username"],
    ["https://m.instagram.com/username/", "valid", "https://m.instagram.com/username/"],
    ["https://www.instagram.com/username?igsh=abc", "valid", "https://www.instagram.com/username"],
    ["https://www.instagram.com/your.username/?igsh=abc", "valid", "https://www.instagram.com/your.username/"],
    ["  HTTPS://WWW.INSTAGRAM.COM/Jane_Doe  ", "valid", "https://www.instagram.com/Jane_Doe"],
    [undefined, "missing", ""],
    ["", "missing", ""],
    ["   ", "missing", ""],
    ["https://www.instagram.com/p/example/", "non_profile", ""],
    ["https://www.instagram.com/reel/example/", "non_profile", ""],
    ["https://www.instagram.com/stories/username/123456/", "non_profile", ""],
    ["https://www.instagram.com/explore/", "non_profile", ""],
    ["https://www.instagram.com/direct/", "non_profile", ""],
    ["https://www.instagram.com/hashtag/example/", "non_profile", ""],
    ["https://www.instagram.com/locations/example/", "non_profile", ""],
    ["https://www.instagram.com/share/example/", "non_profile", ""],
    ["https://www.instagram.com/accounts/login/", "non_profile", ""],
    ["http://www.instagram.com/username", "invalid", ""],
    ["https://www.instagram.com.evil.example/username/", "invalid", ""],
    ["https://instagram.com@evil.example/username", "invalid", ""],
    ["https://evil.example@instagram.com/username", "invalid", ""],
    ["https://instagram.com:8443/username", "invalid", ""],
    ["https://instagram.com./username", "invalid", ""],
    ["https://www.instagram.com\\@evil.example/username", "invalid", ""],
    ["https://fb.com/username", "invalid", ""],
    ["javascript:alert(1)", "invalid", ""],
    ["data:text/html,<script>alert(1)</script>", "invalid", ""],
    ["not a url", "invalid", ""],
    ["https://www.instagram.com/", "invalid", ""],
    ["https://www.instagram.com/username/extra", "invalid", ""],
    ["https://www.instagram.com/user%2Fname", "invalid", ""],
    ["https://www.instagram.com/.username", "invalid", ""],
    ["https://www.instagram.com/username.", "invalid", ""],
    ["https://www.instagram.com/username name", "invalid", ""],
    ["https://www.instagram.com/" + "a".repeat(2030), "invalid", ""],
    [null, "invalid", ""],
    [12345, "invalid", ""],
    [{}, "invalid", ""],
  ];

  for (const [input, reason, normalized] of instagramCases) {
    const server = validateInstagramProfileUrl(input);
    const client = clientValidateInstagram(input);
    assert.deepEqual(client, server, `parity: ${JSON.stringify(input)}`);
    assert.equal(server.valid, reason === "valid", JSON.stringify(input));
    assert.equal(server.reason, reason === "valid" ? "" : reason, JSON.stringify(input));
    assert.equal(server.normalized, normalized, JSON.stringify(input));
    assert.equal(normalizeInstagramProfileUrl(input), normalized, JSON.stringify(input));
    assert.equal(clientNormalizeInstagram(input), normalized, JSON.stringify(input));
    assert.equal(/["'<>]/.test(server.normalized), false);
  }
});

test("message validation requires both social links with exact field-specific messages", () => {
  const valid = validateMessageInput(validBody());
  assert.equal(valid.facebookUrl, "https://www.facebook.com/joshua.profile");
  assert.equal(valid.instagramUrl, "https://www.instagram.com/joshua.profile/");

  const cases = [
    [{ senderName: undefined }, "senderName", "Please enter your name."],
    [{ facebookUrl: undefined }, "facebookUrl", "Please enter your Facebook profile link."],
    [{ facebookUrl: "" }, "facebookUrl", "Please enter your Facebook profile link."],
    [{ instagramUrl: undefined }, "instagramUrl", "Please enter your Instagram profile link."],
    [{ instagramUrl: "   " }, "instagramUrl", "Please enter your Instagram profile link."],
    [{ facebookUrl: "http://facebook.com/joshua" }, "facebookUrl", "Please provide a valid Facebook profile URL."],
    [{ facebookUrl: "https://facebook.com.evil.example/joshua" }, "facebookUrl", "Please provide a valid Facebook profile URL."],
    [{ instagramUrl: "http://instagram.com/joshua" }, "instagramUrl", "Please provide a valid Instagram profile URL."],
    [{ instagramUrl: "https://instagram.com.evil.example/joshua" }, "instagramUrl", "Please provide a valid Instagram profile URL."],
    [{ facebookUrl: "https://www.facebook.com/reel/example/" }, "facebookUrl", "Please enter your personal profile link, not a post or video link."],
    [{ facebookUrl: "https://www.facebook.com/joshua/posts/123" }, "facebookUrl", "Please enter your personal profile link, not a post or video link."],
    [{ instagramUrl: "https://www.instagram.com/p/example/" }, "instagramUrl", "Please enter your personal profile link, not a post or video link."],
    [{ instagramUrl: "https://www.instagram.com/stories/joshua/123/" }, "instagramUrl", "Please enter your personal profile link, not a post or video link."],
    [{ content: "   " }, "content", "Please write a message before sending."],
    [{ consent: false }, "consent", "Please acknowledge the privacy notice."],
  ];

  for (const [override, field, message] of cases) {
    const body = validBody();
    for (const [key, value] of Object.entries(override)) {
      if (value === undefined) delete body[key];
      else body[key] = value;
    }
    assert.throws(
      () => validateMessageInput(body),
      (error) => {
        assert.ok(error instanceof ValidationError);
        const entry = error.errors.find((item) => item.field === field);
        assert.ok(entry, `${field} missing for ${JSON.stringify(override)}`);
        assert.equal(entry.message, message, JSON.stringify(override));
        return true;
      },
      JSON.stringify(override),
    );

    const clientErrors = validateMessageDraft({
      ...body,
      noteStyle: body.appearance,
    });
    assert.equal(clientErrors[field], message, `client: ${JSON.stringify(override)}`);
  }

  assert.deepEqual(buildMessagePayload({
    senderName: "  Joshua  ",
    facebookUrl: "https://www.facebook.com/joshua.profile?mibextid=abc",
    instagramUrl: "https://www.instagram.com/joshua.profile/?igsh=abc",
    content: "  Hello  ",
    category: "new-beginnings",
    noteStyle: "champagne",
    consent: true,
  }), {
    senderName: "Joshua",
    facebookUrl: "https://www.facebook.com/joshua.profile",
    instagramUrl: "https://www.instagram.com/joshua.profile/",
    content: "Hello",
    category: "new-beginnings",
    appearance: "champagne",
    consent: true,
  });
});

test("POST persists both social links and owner/public APIs enforce privacy and legacy compatibility", async () => {
  const redis = createMockRedis();
  await seedBottle(redis);

  const createdRes = await invoke(
    messagesHandler,
    requestFor({
      method: "POST",
      body: validBody({
        facebookUrl: "https://www.facebook.com/joshua.profile?mibextid=abc",
        instagramUrl: "https://www.instagram.com/joshua.profile/?igsh=abc",
        senderName: "  Joshua  ",
      }),
    }),
    options(redis),
  );
  assert.equal(createdRes.statusCode, 201, createdRes.body);
  const createdPayload = JSON.parse(createdRes.body);
  assert.equal(createdPayload.message.senderName, "Joshua");
  assert.equal(createdPayload.message.facebookUrl, "https://www.facebook.com/joshua.profile");
  assert.equal(createdPayload.message.instagramUrl, "https://www.instagram.com/joshua.profile/");
  assert.equal("consent" in createdPayload.message, false);
  assert.equal("ownerKeyHash" in createdPayload.message, false);
  assert.equal(JSON.stringify(createdPayload).includes(OWNER_KEY), false);
  assert.equal(JSON.stringify(createdPayload).includes(hashOwnerKey(OWNER_KEY)), false);

  const stored = redis.getHash(bottleMessagesKey(BOTTLE_ID));
  const storedRecord = JSON.parse(stored[createdPayload.message.id]);
  assert.equal(storedRecord.facebookUrl, "https://www.facebook.com/joshua.profile");
  assert.equal(storedRecord.instagramUrl, "https://www.instagram.com/joshua.profile/");
  assert.equal(storedRecord.consent, true);
  assert.equal(JSON.stringify(storedRecord).includes("mibextid"), false);
  assert.equal(JSON.stringify(storedRecord).includes("igsh"), false);

  const ownerRes = await invoke(
    messagesHandler,
    requestFor({ method: "GET", ownerKey: OWNER_KEY }),
    options(redis),
  );
  assert.equal(ownerRes.statusCode, 200, ownerRes.body);
  const ownerMessage = JSON.parse(ownerRes.body).messages[0];
  assert.equal(ownerMessage.facebookUrl, "https://www.facebook.com/joshua.profile");
  assert.equal(ownerMessage.instagramUrl, "https://www.instagram.com/joshua.profile/");
  assert.equal(ownerMessage.isRead, false);
  assert.equal(ownerMessage.isSaved, false);

  const wrongOwner = await invoke(
    messagesHandler,
    requestFor({ method: "GET", ownerKey: "x".repeat(43) }),
    options(redis),
  );
  assert.equal(wrongOwner.statusCode, 401);
  assert.equal(wrongOwner.body.includes("joshua.profile"), false);
  assert.equal(wrongOwner.body.includes("instagram.com"), false);

  const privatePublic = await invoke(
    messagesHandler,
    requestFor({ method: "GET" }),
    options(redis),
  );
  assert.equal(privatePublic.statusCode, 403);
  assert.equal(privatePublic.body.includes("joshua.profile"), false);
  assert.equal(privatePublic.body.includes("facebook.com"), false);
  assert.equal(privatePublic.body.includes("instagram.com"), false);

  const patched = await invoke(
    messagesHandler,
    requestFor({
      method: "PATCH",
      messageId: createdPayload.message.id,
      ownerKey: OWNER_KEY,
      body: { isRead: true, isSaved: true },
    }),
    options(redis),
  );
  assert.equal(patched.statusCode, 200, patched.body);
  const patchedMessage = JSON.parse(patched.body).message;
  assert.equal(patchedMessage.facebookUrl, "https://www.facebook.com/joshua.profile");
  assert.equal(patchedMessage.instagramUrl, "https://www.instagram.com/joshua.profile/");
  assert.equal(patchedMessage.isRead, true);
  assert.equal(patchedMessage.isSaved, true);

  await updateBottleRecord(
    BOTTLE_ID,
    { messageVisibility: "link-access" },
    { env: TEST_ENV, fetchImpl: redis.fetchImpl, now: FIXED_NOW },
  );

  const publicRes = await invoke(
    messagesHandler,
    requestFor({ method: "GET" }),
    options(redis),
  );
  assert.equal(publicRes.statusCode, 200, publicRes.body);
  const publicMessage = JSON.parse(publicRes.body).messages[0];
  assert.equal(publicMessage.facebookUrl, "https://www.facebook.com/joshua.profile");
  assert.equal(publicMessage.instagramUrl, "https://www.instagram.com/joshua.profile/");
  assert.equal("isRead" in publicMessage, false);
  assert.equal("isSaved" in publicMessage, false);
  assert.equal("consent" in publicMessage, false);

  const legacyId = "LegacySocialMsg1";
  redis.hashes.get(bottleMessagesKey(BOTTLE_ID)).set(
    legacyId,
    JSON.stringify({
      id: legacyId,
      senderName: "Legacy Friend",
      content: "An older wish without social profile links.",
      category: "new-beginnings",
      appearance: "classic",
      createdAt: "2026-12-29T09:00:00.000Z",
      isRead: false,
      isSaved: false,
    }),
  );

  const legacyOwner = await invoke(
    messagesHandler,
    requestFor({ method: "GET", ownerKey: OWNER_KEY }),
    options(redis),
  );
  const legacyOwnerMessage = JSON.parse(legacyOwner.body).messages.find((entry) => entry.id === legacyId);
  assert.equal(legacyOwnerMessage.facebookUrl, "");
  assert.equal(legacyOwnerMessage.instagramUrl, "");
  assert.equal(legacyOwnerMessage.content, "An older wish without social profile links.");

  const legacyPublic = await invoke(
    messagesHandler,
    requestFor({ method: "GET" }),
    options(redis),
  );
  const legacyPublicMessage = JSON.parse(legacyPublic.body).messages.find((entry) => entry.id === legacyId);
  assert.equal(legacyPublicMessage.facebookUrl, "");
  assert.equal(legacyPublicMessage.instagramUrl, "");
  assert.equal(legacyPublicMessage.content, "An older wish without social profile links.");
});

test("owner inbox and viewer markup renders both labeled profile links with safe fallbacks", async () => {
  const realBottle = await readProjectFile("public/real-bottle.js");
  assert.equal(realBottle.includes("Facebook profile not provided."), true);
  assert.equal(realBottle.includes("Instagram profile not provided."), true);
  assert.equal(realBottle.includes('target="_blank" rel="noopener noreferrer"'), true);
  assert.equal(realBottle.includes('href="${escapeHtml(url)}"'), true);
  assert.equal(realBottle.includes("renderFacebookProfileLink(message)"), true);
  assert.equal(realBottle.includes("renderInstagramProfileLink(message)"), true);
  assert.equal(realBottle.includes("wish-card__facebook-row"), true);
  assert.equal(realBottle.includes("wish-card__instagram-row"), true);
  assert.equal(realBottle.includes('className: "message-letter__facebook"'), true);
  assert.equal(realBottle.includes('className: "message-letter__instagram"'), true);
  assert.equal(realBottle.includes("isValidInstagramProfileUrl"), true);
  assert.equal(realBottle.includes("normalizeInstagramProfileUrl"), true);
  assert.match(realBottle, /wish-card__facebook-row[\s\S]*renderFacebookProfileLink\(message\)[\s\S]*wish-card__instagram-row[\s\S]*renderInstagramProfileLink\(message\)/);

  const bottlePage = await readProjectFile("lib/bottle-page.js");
  assert.match(bottlePage, /id="message-facebook"/);
  assert.match(bottlePage, /id="message-instagram"/);
  assert.match(
    bottlePage,
    /id="message-sender"[\s\S]*id="message-facebook"[\s\S]*id="message-instagram"[\s\S]*id="message-date"/,
  );

  const index = await readProjectFile("public/index.html");
  assert.match(index, /id="message-facebook"/);
  assert.match(index, /id="message-instagram"/);

  const owner = await readProjectFile("public/owner.js");
  assert.equal(owner.includes("Facebook profile not provided."), true);
  assert.equal(owner.includes("Instagram profile not provided."), true);
  assert.equal(owner.includes("renderProfileLink(message, \"facebook\")"), true);
  assert.equal(owner.includes("renderProfileLink(message, \"instagram\")"), true);

  const css = await readProjectFile("public/style.css");
  for (const selector of [
    ".wish-card__facebook-row",
    ".wish-card__instagram-row",
    ".wish-card__facebook",
    ".wish-card__instagram",
    ".message-letter__facebook",
    ".message-letter__instagram",
  ]) {
    assert.ok(css.includes(selector), `missing CSS selector ${selector}`);
  }
  assert.match(css, /@media \(max-width: 640px\)[\s\S]*?min-height: 44px/);
  assert.match(css, /overflow-wrap: anywhere/);
});

test("Leave a Wish form includes Instagram, exact copy, blur validation, and mobile-friendly URL fields", async () => {
  for (const file of ["public/real-wish.js", "public/visitor.js"]) {
    const source = await readProjectFile(file);
    for (const copy of [
      "Your Name ",
      "Facebook Profile Link ",
      "Instagram Profile Link ",
      "Your Message ",
      "Enter your personal Facebook profile link.",
      "Enter your personal Instagram profile link.",
      "https://www.facebook.com/your.profile",
      "https://www.instagram.com/your.username/",
      "Your name, Facebook profile link, Instagram profile link, and message will be shared according to this bottle's privacy settings.",
      "I understand how my personal information and message will be shared.",
      "Send Your Wish",
    ]) {
      assert.equal(source.includes(copy), true, `${file} missing copy: ${copy}`);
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
      assert.ok(positions[index] >= 0, `${file} missing ${order[index]}`);
      if (index > 0) {
        assert.ok(positions[index] > positions[index - 1], `${file}: ${order[index]} out of order`);
      }
    }

    assert.match(source, /id="wish-instagram" name="instagramUrl" type="url" inputmode="url" autocomplete="url" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="\$\{MESSAGE_LIMITS\.instagramUrl\}"/);
    assert.match(source, /maxlength="\$\{MESSAGE_LIMITS\.facebookUrl\}"/);
    assert.equal(source.includes("wish-instagramUrl-error"), true);
    assert.equal(source.includes("wish-instagramUrl-hint"), true);
    assert.equal(source.includes('addEventListener("blur"'), true);
    assert.equal(source.includes("validateField(\"instagramUrl\")"), true);
    assert.equal(source.includes("instagramUrl"), true);
    assert.equal(source.includes("alert("), false);
  }

  const realWish = await readProjectFile("public/real-wish.js");
  assert.equal(realWish.includes('instagramUrl: ""'), true);
  assert.equal(realWish.includes('if (instagramInput) instagramInput.value = "";'), true);
  assert.equal(realWish.includes('instagramInput?.focus()'), true);
  assert.match(realWish, /\["senderName", "facebookUrl", "instagramUrl", "content", "category", "appearance", "consent"\]/);
  assert.match(realWish, /form\.insertBefore\(previewPanel, privacyDisclosure\)/);

  const visitor = await readProjectFile("public/visitor.js");
  assert.equal(visitor.includes("validateMessageDraft"), true);
  assert.equal(visitor.includes("normalizeInstagramProfileUrl"), true);
  assert.equal(visitor.includes('instagramInput.value = "";'), true);
  assert.equal(visitor.includes('instagramInput.value'), true);

  const api = await readProjectFile("public/api.js");
  assert.equal(api.includes("isValidInstagramProfileUrl"), true);
  assert.match(api, /typeof input\.instagramUrl !== "string"/);

  const demo = await readProjectFile("public/demo.js");
  assert.equal(demo.includes("instagramUrl"), true);

  const css = await readProjectFile("public/style.css");
  assert.match(css, /\.field__input,\s*\.field__textarea\s*\{\s*font-size: 1rem;/);
  assert.match(css, /\.field__input--url\s*\{[\s\S]*?overflow-wrap: anywhere;/);
  assert.match(css, /@media \(max-width: 640px\)[\s\S]*?\.field__hint\s*\{\s*font-size: 0\.8rem;/);
});

test("privacy and legal copy disclose both profile links without claiming identity verification", async () => {
  const legal = await readProjectFile("public/legal-content.js");
  assert.match(legal, /Facebook profile link/);
  assert.match(legal, /Instagram profile link/);
  assert.match(legal, /Display names and social profile links are not verified/);
  assert.match(legal, /does not fetch or verify Facebook or Instagram profiles/);
  assert.match(legal, /does not use Facebook or Instagram APIs or OAuth/);
  assert.match(legal, /does not provide complete anonymity/);
  assert.equal(legal.includes("verifies identities"), false);
  assert.equal(legal.includes("verifies your identity"), false);
  assert.equal(legal.includes("\u2014"), false);

  const realBottle = await readProjectFile("public/real-bottle.js");
  assert.match(realBottle, /Your name, Facebook profile link, Instagram profile link, and message/);
  assert.match(realBottle, /Add your name, Facebook and Instagram links, and a wish/);
  assert.equal(realBottle.includes("verifies identities"), false);

  const visitor = await readProjectFile("public/visitor.js");
  assert.match(visitor, /Your name, Facebook profile link, Instagram profile link, and message/);
  assert.match(visitor, /Add your name, Facebook and Instagram links, and a wish/);

  const realWish = await readProjectFile("public/real-wish.js");
  assert.equal(
    realWish.includes(
      "Your name, Facebook profile link, Instagram profile link, and message will be shared according to this bottle's privacy settings.",
    ),
    true,
  );
});
