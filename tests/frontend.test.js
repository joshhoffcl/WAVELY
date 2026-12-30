import test from "node:test";
import assert from "node:assert/strict";
import {
  ApiError,
  createBottle,
  deleteBottle,
  deleteMessage,
  describeApiError,
  describeMessageError,
  fetchBottle,
  fetchMessages,
  submitMessage,
  updateBottle,
  updateMessage,
} from "../public/api.js";
import {
  API_TO_BACKGROUND,
  API_TO_COLOR,
  API_TO_DECORATION,
  API_TO_STOPPER,
  BACKGROUND_TO_API,
  COLOR_TO_API,
  DECORATION_TO_API,
  STOPPER_TO_API,
  getApiVisibility,
  getVisibilityDescription,
  getVisibilityLabel,
  getVisibilityShortLabel,
  isValidBottleId,
  normalizeBottleFromApi,
  toApiAppearance,
} from "../public/bottle-model.js";
import {
  ATMOSPHERES,
  BOTTLE_COLORS,
  CATEGORIES,
  DECORATIONS,
  NOTE_STYLES,
  STOPPERS,
} from "../public/demo.js";
import {
  MESSAGE_APPEARANCES,
  MESSAGE_APPEARANCE_ALIASES,
  MESSAGE_CATEGORIES,
  MESSAGE_CONTENT_WARNING_THRESHOLD,
  MESSAGE_LIMITS,
  buildMessagePayload,
  countMessageContentCharacters,
  filterMessages,
  formatMessageCharacterCount,
  getMessageAppearanceName,
  getMessageCategoryName,
  getMessageCountState,
  getMessageStats,
  isAnonymousSenderName,
  isValidFacebookProfileUrl,
  isValidInstagramProfileUrl,
  isValidMessageId,
  normalizeFacebookProfileUrl,
  normalizeInstagramProfileUrl,
  normalizeMessageAppearance,
  normalizeMessageFromApi,
  normalizeMessagesFromApi,
  sanitizeMessageContent,
  sanitizeSenderName,
  validateFacebookProfileUrl,
  validateInstagramProfileUrl,
  validateMessageDraft,
} from "../public/message-model.js";
import { renderBottlePage } from "../lib/bottle-page.js";
import {
  OWNER_KEY_BACKUP_WARNING,
  buildOwnerKeyBackup,
  downloadOwnerKeyBackup,
  getOwnerKey,
  isValidOwnerKey,
  ownerKeyBackupFilename,
  ownerKeyStorageKey,
  removeOwnerKey,
  saveOwnerKey,
} from "../public/owner-key.js";

const BOTTLE_ID = "AbCdEfGhIjKlMnOp";
const OWNER_KEY = "k".repeat(43);

function createMockStorage() {
  const map = new Map();
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    },
    dump() {
      return Object.fromEntries(map.entries());
    },
  };
}

function mockResponse(payload, { status = 200, ok = status >= 200 && status < 300, headers = {} } = {}) {
  return {
    ok,
    status,
    headers: {
      get(name) {
        return headers[name.toLowerCase()] ?? headers[name] ?? null;
      },
    },
    async text() {
      return typeof payload === "string" ? payload : JSON.stringify(payload);
    },
  };
}

test("appearance mapping round-trips every Phase 2 option without dropping settings", () => {
  assert.equal(Object.keys(COLOR_TO_API).length, 5);
  assert.equal(Object.keys(STOPPER_TO_API).length, 3);
  assert.equal(Object.keys(DECORATION_TO_API).length, 5);
  assert.equal(Object.keys(BACKGROUND_TO_API).length, 4);

  for (const color of BOTTLE_COLORS) {
    const api = toApiAppearance({ color: color.id });
    assert.equal(COLOR_TO_API[color.id], api.color);
    assert.equal(API_TO_COLOR[api.color], color.id);
    const normalized = normalizeBottleFromApi({
      id: BOTTLE_ID,
      ownerName: "Maya",
      title: "Hello",
      appearance: api,
      messageVisibility: "owner-only",
      acceptingMessages: true,
      messageCount: 0,
    });
    assert.equal(normalized.color, color.id);
  }

  for (const stopper of STOPPERS) {
    assert.equal(API_TO_STOPPER[STOPPER_TO_API[stopper.id]], stopper.id);
  }
  for (const decoration of DECORATIONS) {
    assert.equal(API_TO_DECORATION[DECORATION_TO_API[decoration.id]], decoration.id);
  }
  for (const atmosphere of ATMOSPHERES) {
    assert.equal(API_TO_BACKGROUND[BACKGROUND_TO_API[atmosphere.id]], atmosphere.id);
  }

  assert.deepEqual(
    toApiAppearance({
      color: "champagne",
      stopper: "cork",
      decoration: "confetti",
      atmosphere: "golden",
    }),
    {
      color: "champagne-gold",
      stopper: "classic-cork",
      decoration: "new-year-confetti",
      background: "golden-celebration",
    },
  );
  assert.deepEqual(toApiAppearance({}), {
    color: "ocean-blue",
    stopper: "golden-cap",
    decoration: "golden-stars",
    background: "midnight-ocean",
  });
});

test("normalizeBottleFromApi maps canonical bottles and preserves privacy visibility", () => {
  const publicOwnerOnly = normalizeBottleFromApi({
    id: BOTTLE_ID,
    ownerName: "Maya",
    title: "2027 Hopes",
    appearance: {
      color: "frosted-glass",
      stopper: "silver-cap",
      decoration: "minimalist",
      background: "starlit-sky",
    },
    messageVisibility: "owner-only",
    acceptingMessages: true,
    messageCount: 0,
    createdAt: "2026-12-29T10:00:00.000Z",
    updatedAt: "2026-12-29T10:00:00.000Z",
  });

  assert.equal(publicOwnerOnly.color, "frosted");
  assert.equal(publicOwnerOnly.stopper, "silver");
  assert.equal(publicOwnerOnly.decoration, "minimal");
  assert.equal(publicOwnerOnly.atmosphere, "starlit");
  assert.equal(publicOwnerOnly.note, "");
  assert.equal(publicOwnerOnly.noteVisible, false);
  assert.equal(publicOwnerOnly.isReal, true);
  assert.equal(publicOwnerOnly.messageVisibility, "owner-only");

  const publicLinkAccess = normalizeBottleFromApi({
    id: BOTTLE_ID,
    ownerName: "Maya",
    title: "2027 Hopes",
    note: "A note anyone with the link can read.",
    appearance: {
      color: "crystal-clear",
      stopper: "classic-cork",
      decoration: "small-ribbons",
      background: "moonlit-waves",
    },
    messageVisibility: "link-access",
    acceptingMessages: false,
    messageCount: 3,
  });

  assert.equal(publicLinkAccess.note, "A note anyone with the link can read.");
  assert.equal(publicLinkAccess.noteVisible, true);
  assert.equal(publicLinkAccess.messageVisibility, "link-access");
  assert.equal(publicLinkAccess.acceptingMessages, false);
  assert.equal(publicLinkAccess.messageCount, 3);

  const fallback = normalizeBottleFromApi({
    id: BOTTLE_ID,
    appearance: { color: "unknown", stopper: "unknown", decoration: "unknown", background: "unknown" },
    messageVisibility: "unknown",
    messageCount: -4,
  });
  assert.equal(fallback.color, "ocean");
  assert.equal(fallback.stopper, "gold");
  assert.equal(fallback.decoration, "stars");
  assert.equal(fallback.atmosphere, "midnight");
  assert.equal(fallback.messageVisibility, "owner-only");
  assert.equal(fallback.acceptingMessages, true);
  assert.equal(fallback.messageCount, 0);
  assert.equal(normalizeBottleFromApi(null).isReal, true);
});

test("visibility helpers and bottle ID validation expose canonical UI semantics", () => {
  assert.equal(getVisibilityLabel("owner-only"), "Only Me");
  assert.equal(getVisibilityLabel("link-access"), "Anyone With the Link");
  assert.equal(getVisibilityShortLabel("owner-only"), "Private");
  assert.equal(getVisibilityShortLabel("link-access"), "Shared link");
  assert.equal(
    getVisibilityDescription("owner-only"),
    "Your received wishes are visible only to you.",
  );
  assert.equal(
    getVisibilityDescription("link-access"),
    "Anyone who has your bottle link can read its messages.",
  );
  assert.equal(getApiVisibility("link-access"), "link-access");
  assert.equal(getApiVisibility("anything-else"), "owner-only");
  assert.equal(isValidBottleId(BOTTLE_ID), true);
  assert.equal(isValidBottleId("short"), false);
  assert.equal(isValidBottleId("../admin"), false);
});

test("owner key storage validates shapes, stores per bottle, and falls back to memory", () => {
  const storage = createMockStorage();
  const previousStorage = globalThis.localStorage;
  Object.defineProperty(globalThis, "localStorage", {
    value: storage,
    configurable: true,
    writable: true,
  });

  try {
    assert.equal(isValidOwnerKey(OWNER_KEY), true);
    assert.equal(isValidOwnerKey("short"), false);
    assert.equal(isValidOwnerKey(null), false);
    assert.equal(ownerKeyStorageKey(BOTTLE_ID), `wavely:owner:${BOTTLE_ID}`);
    assert.throws(() => ownerKeyStorageKey("bad"), TypeError);
    assert.throws(() => saveOwnerKey("bad", OWNER_KEY), TypeError);
    assert.throws(() => saveOwnerKey(BOTTLE_ID, "bad"), TypeError);

    assert.equal(saveOwnerKey(BOTTLE_ID, OWNER_KEY), true);
    assert.equal(storage.getItem(`wavely:owner:${BOTTLE_ID}`), OWNER_KEY);
    assert.equal(getOwnerKey(BOTTLE_ID), OWNER_KEY);
    assert.equal(getOwnerKey("OtherBottle12345"), null);
    assert.equal(getOwnerKey("bad"), null);

    storage.setItem(`wavely:owner:${BOTTLE_ID}`, "corrupted");
    assert.equal(getOwnerKey(BOTTLE_ID), OWNER_KEY);
    assert.equal(storage.getItem(`wavely:owner:${BOTTLE_ID}`), null);

    removeOwnerKey(BOTTLE_ID);
    assert.equal(getOwnerKey(BOTTLE_ID), null);

    const blockedStorage = {
      getItem() {
        throw new Error("blocked");
      },
      setItem() {
        throw new Error("blocked");
      },
      removeItem() {
        throw new Error("blocked");
      },
    };
    Object.defineProperty(globalThis, "localStorage", {
      value: blockedStorage,
      configurable: true,
      writable: true,
    });
    assert.equal(saveOwnerKey(BOTTLE_ID, OWNER_KEY), false);
    assert.equal(getOwnerKey(BOTTLE_ID), OWNER_KEY);
    removeOwnerKey(BOTTLE_ID);
    assert.equal(getOwnerKey(BOTTLE_ID), null);
  } finally {
    if (previousStorage === undefined) {
      delete globalThis.localStorage;
    } else {
      Object.defineProperty(globalThis, "localStorage", {
        value: previousStorage,
        configurable: true,
        writable: true,
      });
    }
  }
});

test("api client sends expected methods, JSON bodies, and bearer auth headers", async () => {
  const calls = [];
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init, body: init.body ? JSON.parse(init.body) : undefined });
    if (init.method === "DELETE") {
      return mockResponse(null, { status: 204 });
    }
    if (init.method === "POST") {
      return mockResponse(
        {
          success: true,
          bottle: { id: BOTTLE_ID, ownerName: "Maya", title: "Hello" },
          ownerKey: OWNER_KEY,
          shareUrl: `/b/${BOTTLE_ID}`,
        },
        { status: 201 },
      );
    }
    if (init.method === "PATCH") {
      return mockResponse({
        success: true,
        bottle: { id: BOTTLE_ID, ownerName: "Maya", title: "Updated" },
        shareUrl: `/b/${BOTTLE_ID}`,
      });
    }
    return mockResponse({
      success: true,
      authorized: Boolean(init.headers.Authorization),
      bottle: { id: BOTTLE_ID, ownerName: "Maya", title: "Hello" },
      shareUrl: `/b/${BOTTLE_ID}`,
    });
  };

  try {
    const created = await createBottle({ ownerName: "Maya", title: "Hello" });
    assert.equal(created.ownerKey, OWNER_KEY);
    assert.equal(calls[0].url, "/api/bottles");
    assert.equal(calls[0].init.method, "POST");
    assert.equal(calls[0].init.headers["Content-Type"], "application/json");
    assert.equal("Authorization" in calls[0].init.headers, false);
    assert.deepEqual(calls[0].body, { ownerName: "Maya", title: "Hello" });

    const publicBottle = await fetchBottle(BOTTLE_ID);
    assert.equal(publicBottle.authorized, false);
    assert.equal(calls[1].url, `/api/bottles?id=${BOTTLE_ID}`);
    assert.equal(calls[1].init.method, "GET");
    assert.equal("Authorization" in calls[1].init.headers, false);

    const ownerBottle = await fetchBottle(BOTTLE_ID, { ownerKey: OWNER_KEY });
    assert.equal(ownerBottle.authorized, true);
    assert.equal(calls[2].init.headers.Authorization, `Bearer ${OWNER_KEY}`);

    const updated = await updateBottle(BOTTLE_ID, OWNER_KEY, { title: "Updated" });
    assert.equal(updated.bottle.title, "Updated");
    assert.equal(calls[3].init.method, "PATCH");
    assert.equal(calls[3].init.headers.Authorization, `Bearer ${OWNER_KEY}`);
    assert.deepEqual(calls[3].body, { title: "Updated" });

    await deleteBottle(BOTTLE_ID, OWNER_KEY);
    assert.equal(calls[4].init.method, "DELETE");
    assert.equal(calls[4].init.headers.Authorization, `Bearer ${OWNER_KEY}`);
    assert.equal(calls[4].body, undefined);
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("api client rejects invalid input before fetch and maps server errors safely", async () => {
  const previousFetch = globalThis.fetch;
  let fetchCalls = 0;
  globalThis.fetch = async () => {
    fetchCalls += 1;
    return mockResponse({ error: "should_not_be_called" }, { status: 500 });
  };

  try {
    await assert.rejects(() => fetchBottle("bad"), (error) => error instanceof ApiError && error.status === 400);
    await assert.rejects(
      () => updateBottle("bad", OWNER_KEY, { title: "x" }),
      (error) => error instanceof ApiError && error.status === 400,
    );
    await assert.rejects(
      () => updateBottle(BOTTLE_ID, "", { title: "x" }),
      (error) => error instanceof ApiError && error.code === "unauthorized",
    );
    await assert.rejects(
      () => deleteBottle(BOTTLE_ID, null),
      (error) => error instanceof ApiError && error.code === "unauthorized",
    );
    assert.equal(fetchCalls, 0);
  } finally {
    globalThis.fetch = previousFetch;
  }

  globalThis.fetch = async () =>
    mockResponse(
      {
        error: "validation_error",
        message: "Bottle title must be 70 characters or fewer.",
        details: [{ field: "title", message: "Bottle title must be 70 characters or fewer." }],
      },
      { status: 400 },
    );
  try {
    await assert.rejects(
      () => createBottle({ title: "x".repeat(71) }),
      (error) => {
        assert.ok(error instanceof ApiError);
        assert.equal(error.code, "validation_error");
        assert.equal(error.status, 400);
        assert.equal(error.details[0].field, "title");
        assert.match(describeApiError(error), /70 characters/);
        return true;
      },
    );
  } finally {
    globalThis.fetch = previousFetch;
  }

  globalThis.fetch = async () =>
    mockResponse({ error: "rate_limited", message: "Too many bottles.", retryAfter: 42 }, { status: 429 });
  try {
    await assert.rejects(
      () => createBottle({}),
      (error) => {
        assert.ok(error instanceof ApiError);
        assert.equal(error.code, "rate_limited");
        assert.equal(error.retryAfter, 42);
        assert.match(describeApiError(error), /Too many bottles/);
        return true;
      },
    );
  } finally {
    globalThis.fetch = previousFetch;
  }

  globalThis.fetch = async () =>
    mockResponse({ error: "storage_unavailable", message: "Bottle storage is temporarily unavailable." }, { status: 503 });
  try {
    await assert.rejects(
      () => fetchBottle(BOTTLE_ID),
      (error) => {
        assert.ok(error instanceof ApiError);
        assert.equal(error.code, "storage_unavailable");
        assert.equal(error.status, 503);
        assert.match(describeApiError(error), /temporarily unavailable/);
        return true;
      },
    );
  } finally {
    globalThis.fetch = previousFetch;
  }

  globalThis.fetch = async () => {
    throw new Error("network down");
  };
  try {
    await assert.rejects(
      () => fetchBottle(BOTTLE_ID),
      (error) => {
        assert.ok(error instanceof ApiError);
        assert.equal(error.code, "network_error");
        assert.equal(error.status, 0);
        assert.match(describeApiError(error), /couldn’t reach WAVELY/);
        return true;
      },
    );
  } finally {
    globalThis.fetch = previousFetch;
  }

  globalThis.fetch = async () => mockResponse("not json");
  try {
    await assert.rejects(
      () => fetchBottle(BOTTLE_ID),
      (error) => error instanceof ApiError && error.code === "invalid_response",
    );
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("message model mirrors the Phase 2 categories and note styles exactly", () => {
  assert.deepEqual(MESSAGE_CATEGORIES, CATEGORIES.map((category) => category.id));
  assert.deepEqual(MESSAGE_APPEARANCES, NOTE_STYLES.map((style) => style.id));
  assert.equal(MESSAGE_CATEGORIES.length, 7);
  assert.equal(MESSAGE_APPEARANCES.length, 5);
  assert.deepEqual(MESSAGE_LIMITS, {
    senderName: 40,
    facebookUrl: 2048,
    instagramUrl: 2048,
    content: 2000,
  });
  assert.deepEqual(MESSAGE_APPEARANCE_ALIASES, {
    "classic-paper": "classic",
    "midnight-blue": "midnight",
    "champagne-gold": "champagne",
    "ocean-mist": "ocean",
  });
  for (const style of NOTE_STYLES) {
    assert.equal(normalizeMessageAppearance(style.id), style.id);
    assert.equal(getMessageAppearanceName(style.id), style.name);
  }
  assert.equal(normalizeMessageAppearance("champagne-gold"), "champagne");
  assert.equal(normalizeMessageAppearance("unknown"), "");
  for (const category of CATEGORIES) {
    assert.equal(getMessageCategoryName(category.id), category.name);
  }
  assert.equal(isValidMessageId("AbCdEfGhIjKlMnOp"), true);
  assert.equal(isValidMessageId("short"), false);
  assert.equal(isValidMessageId("../bad"), false);
  assert.equal(isAnonymousSenderName("Anonymous"), true);
  assert.equal(isAnonymousSenderName("anon user"), true);
  assert.equal(isAnonymousSenderName("Maya"), false);
});

test("client message validation mirrors server rules and sanitizes plain text", () => {
  const valid = {
    senderName: "  Joshua  ",
    facebookUrl: "  https://www.facebook.com/joshua.profile  ",
    instagramUrl: "  https://www.instagram.com/joshua.profile/  ",
    content: "  Wishing you a bright 2027!\r\n\r\n\r\nWith love.  ",
    category: "new-beginnings",
    noteStyle: "champagne",
    consent: true,
  };
  assert.deepEqual(validateMessageDraft(valid), {});
  assert.deepEqual(buildMessagePayload(valid), {
    senderName: "Joshua",
    facebookUrl: "https://www.facebook.com/joshua.profile",
    instagramUrl: "https://www.instagram.com/joshua.profile/",
    content: "Wishing you a bright 2027!\n\nWith love.",
    category: "new-beginnings",
    appearance: "champagne",
    consent: true,
  });

  assert.deepEqual(
    buildMessagePayload({ ...valid, appearance: "champagne-gold" }),
    {
      senderName: "Joshua",
      facebookUrl: "https://www.facebook.com/joshua.profile",
      instagramUrl: "https://www.instagram.com/joshua.profile/",
      content: "Wishing you a bright 2027!\n\nWith love.",
      category: "new-beginnings",
      appearance: "champagne",
      consent: true,
    },
  );

  const cases = [
    [{ ...valid, senderName: "" }, "senderName", /Please enter your name\./],
    [{ ...valid, senderName: "   " }, "senderName", /Please enter your name\./],
    [{ ...valid, senderName: "Anonymous" }, "senderName", /other than Anonymous/],
    [{ ...valid, senderName: "\u200B\uFEFF" }, "senderName", /Please enter your name\./],
    [{ ...valid, senderName: "x".repeat(41) }, "senderName", /40 characters/],
    [{ ...valid, facebookUrl: "" }, "facebookUrl", /Please enter your Facebook profile link\./],
    [{ ...valid, facebookUrl: "http://facebook.com/joshua" }, "facebookUrl", /valid Facebook profile URL/],
    [{ ...valid, facebookUrl: "https://facebook.com.evil.example/joshua" }, "facebookUrl", /valid Facebook profile URL/],
    [{ ...valid, facebookUrl: "javascript:alert(1)" }, "facebookUrl", /valid Facebook profile URL/],
    [{ ...valid, facebookUrl: "https://facebook.com/reel/example/" }, "facebookUrl", /not a post or video link/],
    [{ ...valid, instagramUrl: "" }, "instagramUrl", /Please enter your Instagram profile link\./],
    [{ ...valid, instagramUrl: "http://instagram.com/joshua" }, "instagramUrl", /valid Instagram profile URL/],
    [{ ...valid, instagramUrl: "https://instagram.com.evil.example/joshua" }, "instagramUrl", /valid Instagram profile URL/],
    [{ ...valid, instagramUrl: "https://www.instagram.com/p/example/" }, "instagramUrl", /not a post or video link/],
    [{ ...valid, content: "" }, "content", /Please write a message before sending\./],
    [{ ...valid, content: "   \n\n  " }, "content", /Please write a message before sending\./],
    [{ ...valid, content: "\u200B\u2060" }, "content", /Please write a message before sending\./],
    [{ ...valid, content: "x".repeat(2001) }, "content", /2,000 characters/],
    [{ ...valid, content: " ".repeat(2001) + "x" }, "content", /2,000 characters/],
    [{ ...valid, content: "x" + "\n".repeat(2001) }, "content", /2,000 characters/],
    [{ ...valid, category: "unknown" }, "category", /message category/],
    [{ ...valid, noteStyle: "neon" }, "appearance", /note appearance/],
    [{ ...valid, consent: false }, "consent", /Please acknowledge the privacy notice\./],
    [{ ...valid, consent: undefined }, "consent", /Please acknowledge the privacy notice\./],
  ];
  for (const [draft, field, pattern] of cases) {
    const errors = validateMessageDraft(draft);
    assert.match(errors[field] ?? "", pattern, `${field}: ${JSON.stringify(draft)}`);
  }

  assert.deepEqual(validateMessageDraft({ ...valid, content: "😀".repeat(2000) }), {});
  assert.match(validateMessageDraft({ ...valid, content: "😀".repeat(2001) }).content, /2,000/);
  assert.deepEqual(validateMessageDraft({ ...valid, content: "a".repeat(1999) + " " }), {});
  assert.match(validateMessageDraft({ ...valid, content: "a".repeat(1999) + "  " }).content, /2,000/);
  assert.deepEqual(validateMessageDraft({ ...valid, content: "a\n".repeat(1000) }), {});
  assert.match(validateMessageDraft({ ...valid, content: "a\n".repeat(1000) + "a" }).content, /2,000/);

  assert.equal(MESSAGE_CONTENT_WARNING_THRESHOLD, 1800);
  assert.equal(formatMessageCharacterCount(2000), "2,000");
  assert.equal(countMessageContentCharacters("a b\nc"), 5);
  assert.equal(countMessageContentCharacters("😀".repeat(1800)), 1800);
  assert.deepEqual(getMessageCountState(""), {
    count: 0,
    limit: 2000,
    overBy: 0,
    isNearLimit: false,
    isOverLimit: false,
    text: "0 / 2,000",
    warning: "",
  });
  const nearLimit = getMessageCountState("x".repeat(1800));
  assert.equal(nearLimit.text, "1,800 / 2,000");
  assert.equal(nearLimit.isNearLimit, true);
  assert.equal(nearLimit.isOverLimit, false);
  assert.match(nearLimit.warning, /approaching the 2,000-character limit/);
  const overLimit = getMessageCountState("x".repeat(2001));
  assert.equal(overLimit.text, "2,001 / 2,000");
  assert.equal(overLimit.isNearLimit, true);
  assert.equal(overLimit.isOverLimit, true);
  assert.match(overLimit.warning, /1 character over the 2,000-character limit/);

  assert.equal(sanitizeSenderName("  A\u200B  B  "), "A B");
  assert.equal(sanitizeMessageContent("Line 1  \r\n\r\n\r\nLine 2"), "Line 1\n\nLine 2");
  assert.equal(sanitizeMessageContent("<script>alert(1)</script>"), "<script>alert(1)</script>");
});

test("client Facebook profile URL validation matches the server allowlist", () => {
  const accepted = [
    ["https://facebook.com/jane.doe", "https://facebook.com/jane.doe"],
    ["https://www.facebook.com/your.profile", "https://www.facebook.com/your.profile"],
    ["https://m.facebook.com/jane.doe/", "https://m.facebook.com/jane.doe/"],
    ["https://web.facebook.com/jane.doe?mibextid=abc", "https://web.facebook.com/jane.doe"],
    [
      "https://www.facebook.com/profile.php?id=100012345678901",
      "https://www.facebook.com/profile.php?id=100012345678901",
    ],
    [
      "https://www.facebook.com/people/person-name/123456789",
      "https://www.facebook.com/people/person-name/123456789",
    ],
    [
      "https://www.facebook.com/people/Person-Name/123456789/",
      "https://www.facebook.com/people/Person-Name/123456789/",
    ],
  ];
  for (const [input, expected] of accepted) {
    assert.equal(normalizeFacebookProfileUrl(input), expected);
    assert.equal(isValidFacebookProfileUrl(input), true);
    assert.equal(validateFacebookProfileUrl(input).valid, true);
  }

  const missing = ["", "   ", undefined];
  for (const input of missing) {
    assert.equal(normalizeFacebookProfileUrl(input), "", JSON.stringify(input));
    assert.equal(isValidFacebookProfileUrl(input), false, JSON.stringify(input));
    assert.equal(validateFacebookProfileUrl(input).reason, "missing");
  }

  const nonProfile = [
    "https://facebook.com/groups/some-group",
    "https://facebook.com/jane.doe/posts/123",
    "https://www.facebook.com/reel/example/",
    "https://www.facebook.com/share/p/example/",
    "https://www.facebook.com/watch/",
    "https://www.facebook.com/marketplace/",
    "https://www.facebook.com/pages/example/",
  ];
  for (const input of nonProfile) {
    assert.equal(normalizeFacebookProfileUrl(input), "", input);
    assert.equal(isValidFacebookProfileUrl(input), false, input);
    assert.equal(validateFacebookProfileUrl(input).reason, "non_profile", input);
  }

  const rejected = [
    "http://facebook.com/jane.doe",
    "https://facebook.com.evil.example/jane.doe",
    "https://facebook.com@evil.example/jane.doe",
    "https://facebook.com:8443/jane.doe",
    "https://facebook.com./jane.doe",
    "https://facebook.com\\@evil.example/jane.doe",
    "https://fb.com/jane.doe",
    "https://www.fb.com/jane.doe",
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "https://facebook.com/",
    "https://facebook.com/jane%2Fdoe",
    "https://facebook.com/profile.php",
    "https://facebook.com/profile.php?id=abc",
    "https://facebook.com/profile.php?id=123&id=456",
    "https://facebook.com/people/person-name/abc",
    "https://facebook.com/" + "a".repeat(2030),
    null,
    123,
  ];
  for (const input of rejected) {
    assert.equal(normalizeFacebookProfileUrl(input), "", JSON.stringify(input));
    assert.equal(isValidFacebookProfileUrl(input), false, JSON.stringify(input));
  }
});

test("client Instagram profile URL validation matches the server allowlist", () => {
  const accepted = [
    ["https://www.instagram.com/username/", "https://www.instagram.com/username/"],
    ["https://instagram.com/username", "https://instagram.com/username"],
    ["https://m.instagram.com/username/", "https://m.instagram.com/username/"],
    ["https://www.instagram.com/your.username/?igsh=abc", "https://www.instagram.com/your.username/"],
    ["  HTTPS://WWW.INSTAGRAM.COM/Jane_Doe  ", "https://www.instagram.com/Jane_Doe"],
  ];
  for (const [input, expected] of accepted) {
    assert.equal(normalizeInstagramProfileUrl(input), expected);
    assert.equal(isValidInstagramProfileUrl(input), true);
    assert.equal(validateInstagramProfileUrl(input).valid, true);
  }

  const missing = ["", "   ", undefined];
  for (const input of missing) {
    assert.equal(normalizeInstagramProfileUrl(input), "", JSON.stringify(input));
    assert.equal(isValidInstagramProfileUrl(input), false, JSON.stringify(input));
    assert.equal(validateInstagramProfileUrl(input).reason, "missing");
  }

  const nonProfile = [
    "https://www.instagram.com/p/example/",
    "https://www.instagram.com/reel/example/",
    "https://www.instagram.com/stories/username/123456/",
    "https://www.instagram.com/explore/",
    "https://www.instagram.com/direct/",
    "https://www.instagram.com/hashtag/example/",
    "https://www.instagram.com/locations/example/",
    "https://www.instagram.com/share/example/",
  ];
  for (const input of nonProfile) {
    assert.equal(normalizeInstagramProfileUrl(input), "", input);
    assert.equal(isValidInstagramProfileUrl(input), false, input);
    assert.equal(validateInstagramProfileUrl(input).reason, "non_profile", input);
  }

  const rejected = [
    "http://www.instagram.com/username",
    "https://www.instagram.com.evil.example/username/",
    "https://instagram.com@evil.example/username",
    "https://instagram.com:8443/username",
    "https://instagram.com./username",
    "https://www.instagram.com\\@evil.example/username",
    "https://fb.com/username",
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "https://www.instagram.com/",
    "https://www.instagram.com/username/extra",
    "https://www.instagram.com/user%2Fname",
    "https://www.instagram.com/.username",
    "https://www.instagram.com/username.",
    "https://www.instagram.com/" + "a".repeat(2030),
    null,
    123,
  ];
  for (const input of rejected) {
    assert.equal(normalizeInstagramProfileUrl(input), "", JSON.stringify(input));
    assert.equal(isValidInstagramProfileUrl(input), false, JSON.stringify(input));
  }
});

test("message API normalization, stats, and filtering preserve privacy-safe status fields", () => {
  const apiMessage = {
    id: "AbCdEfGhIjKlMnOp",
    senderName: "Maya",
    facebookUrl: "https://www.facebook.com/maya.profile",
    instagramUrl: "https://www.instagram.com/maya.profile/",
    content: "A wish for 2027.",
    category: "dreams-wishes",
    appearance: "midnight-blue",
    createdAt: "2026-12-29T10:00:00.000Z",
    isRead: true,
    isSaved: true,
  };
  assert.deepEqual(normalizeMessageFromApi(apiMessage), {
    id: "AbCdEfGhIjKlMnOp",
    senderName: "Maya",
    facebookUrl: "https://www.facebook.com/maya.profile",
    instagramUrl: "https://www.instagram.com/maya.profile/",
    content: "A wish for 2027.",
    category: "dreams-wishes",
    appearance: "midnight",
    createdAt: "2026-12-29T10:00:00.000Z",
    isRead: true,
    isSaved: true,
  });

  const publicMessage = { ...apiMessage };
  delete publicMessage.isRead;
  delete publicMessage.isSaved;
  const normalizedPublic = normalizeMessageFromApi(publicMessage);
  assert.equal(normalizedPublic.isRead, false);
  assert.equal(normalizedPublic.isSaved, false);
  assert.equal(normalizedPublic.facebookUrl, "https://www.facebook.com/maya.profile");
  assert.equal(normalizedPublic.instagramUrl, "https://www.instagram.com/maya.profile/");

  assert.equal(normalizeMessageFromApi({ ...apiMessage, id: "bad" }), null);
  assert.equal(normalizeMessageFromApi(null), null);
  const fallback = normalizeMessageFromApi({
    ...apiMessage,
    category: "unknown",
    appearance: "unknown",
  });
  assert.equal(fallback.category, "new-beginnings");
  assert.equal(fallback.appearance, "classic");

  const legacy = normalizeMessageFromApi({
    id: "LegacyMsg1234567",
    senderName: "Legacy",
    content: "An older wish.",
    category: "new-beginnings",
    appearance: "classic",
    createdAt: "2026-12-29T10:00:00.000Z",
  });
  assert.equal(legacy.facebookUrl, "");
  assert.equal(legacy.instagramUrl, "");
  const unsafe = normalizeMessageFromApi({
    ...apiMessage,
    facebookUrl: "https://facebook.com.evil.example/maya",
    instagramUrl: "https://www.instagram.com/p/example/",
  });
  assert.equal(unsafe.facebookUrl, "");
  assert.equal(unsafe.instagramUrl, "");

  const list = normalizeMessagesFromApi({
    messages: [
      apiMessage,
      { ...publicMessage, id: "OtherMsg12345678", isRead: false, isSaved: false },
      { ...publicMessage, id: "bad" },
    ],
  });
  assert.equal(list.length, 2);
  assert.deepEqual(getMessageStats(list), { total: 2, unread: 1, saved: 1 });
  assert.equal(filterMessages(list, "unread").length, 1);
  assert.equal(filterMessages(list, "saved").length, 1);
  assert.equal(filterMessages(list, "all").length, 2);
  assert.deepEqual(normalizeMessagesFromApi({}), []);
});

test("message API client sends expected message endpoints, auth headers, and payloads", async () => {
  const calls = [];
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init, body: init.body ? JSON.parse(init.body) : undefined });
    if (init.method === "DELETE") {
      return mockResponse(null, { status: 204 });
    }
    if (init.method === "POST") {
      return mockResponse(
        {
          success: true,
          message: {
            id: "AbCdEfGhIjKlMnOp",
            senderName: "Maya",
            content: "A wish.",
            category: "new-beginnings",
            appearance: "classic",
            createdAt: "2026-12-29T10:00:00.000Z",
          },
        },
        { status: 201 },
      );
    }
    if (init.method === "PATCH") {
      return mockResponse({
        success: true,
        message: {
          id: "AbCdEfGhIjKlMnOp",
          senderName: "Maya",
          content: "A wish.",
          category: "new-beginnings",
          appearance: "classic",
          createdAt: "2026-12-29T10:00:00.000Z",
          isRead: true,
          isSaved: false,
        },
      });
    }
    return mockResponse({
      success: true,
      authorized: Boolean(init.headers.Authorization),
      bottleId: BOTTLE_ID,
      messages: [],
      count: 0,
    });
  };

  try {
    const payload = {
      senderName: "Maya",
      facebookUrl: "https://www.facebook.com/maya.profile",
      instagramUrl: "https://www.instagram.com/maya.profile/",
      content: "A wish.",
      category: "new-beginnings",
      appearance: "classic",
      consent: true,
    };
    const submitted = await submitMessage(BOTTLE_ID, payload);
    assert.equal(submitted.message.id, "AbCdEfGhIjKlMnOp");
    assert.equal(calls[0].url, `/api/messages?bottle=${BOTTLE_ID}`);
    assert.equal(calls[0].init.method, "POST");
    assert.equal(calls[0].init.headers["Content-Type"], "application/json");
    assert.equal("Authorization" in calls[0].init.headers, false);
    assert.deepEqual(calls[0].body, payload);

    await fetchMessages(BOTTLE_ID);
    assert.equal(calls[1].url, `/api/messages?bottle=${BOTTLE_ID}`);
    assert.equal(calls[1].init.method, "GET");
    assert.equal("Authorization" in calls[1].init.headers, false);

    await fetchMessages(BOTTLE_ID, { ownerKey: OWNER_KEY });
    assert.equal(calls[2].init.headers.Authorization, `Bearer ${OWNER_KEY}`);

    await updateMessage(BOTTLE_ID, OWNER_KEY, "AbCdEfGhIjKlMnOp", { isRead: true });
    assert.equal(
      calls[3].url,
      `/api/messages?bottle=${BOTTLE_ID}&id=AbCdEfGhIjKlMnOp`,
    );
    assert.equal(calls[3].init.method, "PATCH");
    assert.equal(calls[3].init.headers.Authorization, `Bearer ${OWNER_KEY}`);
    assert.deepEqual(calls[3].body, { isRead: true });

    await deleteMessage(BOTTLE_ID, OWNER_KEY, "AbCdEfGhIjKlMnOp");
    assert.equal(
      calls[4].url,
      `/api/messages?bottle=${BOTTLE_ID}&id=AbCdEfGhIjKlMnOp`,
    );
    assert.equal(calls[4].init.method, "DELETE");
    assert.equal(calls[4].init.headers.Authorization, `Bearer ${OWNER_KEY}`);
    assert.equal(calls[4].body, undefined);
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("message API client validates input before fetch and maps message errors", async () => {
  const previousFetch = globalThis.fetch;
  let fetchCalls = 0;
  globalThis.fetch = async () => {
    fetchCalls += 1;
    return mockResponse({ error: "should_not_be_called" }, { status: 500 });
  };

  try {
    const payload = {
      senderName: "Maya",
      facebookUrl: "https://www.facebook.com/maya.profile",
      instagramUrl: "https://www.instagram.com/maya.profile/",
      content: "A wish.",
      category: "new-beginnings",
      appearance: "classic",
      consent: true,
    };
    await assert.rejects(
      () => submitMessage("bad", payload),
      (error) => error instanceof ApiError && error.status === 400,
    );
    await assert.rejects(
      () => submitMessage(BOTTLE_ID, { senderName: "Maya" }),
      (error) => error instanceof ApiError && error.code === "validation_error",
    );
    await assert.rejects(
      () => submitMessage(BOTTLE_ID, { ...payload, consent: false }),
      (error) => error instanceof ApiError && error.code === "validation_error",
    );
    await assert.rejects(
      () => submitMessage(BOTTLE_ID, { ...payload, facebookUrl: "" }),
      (error) => error instanceof ApiError && error.code === "validation_error",
    );
    await assert.rejects(
      () => submitMessage(BOTTLE_ID, { ...payload, instagramUrl: "" }),
      (error) => error instanceof ApiError && error.code === "validation_error",
    );
    await assert.rejects(
      () => submitMessage(BOTTLE_ID, { ...payload, instagramUrl: "https://www.instagram.com/p/example/" }),
      (error) => error instanceof ApiError && error.code === "validation_error",
    );
    await assert.rejects(
      () => fetchMessages("bad"),
      (error) => error instanceof ApiError && error.status === 400,
    );
    await assert.rejects(
      () => updateMessage("bad", OWNER_KEY, "AbCdEfGhIjKlMnOp", { isRead: true }),
      (error) => error instanceof ApiError && error.status === 400,
    );
    await assert.rejects(
      () => updateMessage(BOTTLE_ID, "", "AbCdEfGhIjKlMnOp", { isRead: true }),
      (error) => error instanceof ApiError && error.code === "unauthorized",
    );
    await assert.rejects(
      () => updateMessage(BOTTLE_ID, OWNER_KEY, "bad", { isRead: true }),
      (error) => error instanceof ApiError && error.status === 400,
    );
    await assert.rejects(
      () => updateMessage(BOTTLE_ID, OWNER_KEY, "AbCdEfGhIjKlMnOp", {}),
      (error) => error instanceof ApiError && error.code === "validation_error",
    );
    await assert.rejects(
      () => updateMessage(BOTTLE_ID, OWNER_KEY, "AbCdEfGhIjKlMnOp", { content: "x" }),
      (error) => error instanceof ApiError && error.code === "validation_error",
    );
    await assert.rejects(
      () => updateMessage(BOTTLE_ID, OWNER_KEY, "AbCdEfGhIjKlMnOp", { isRead: "yes" }),
      (error) => error instanceof ApiError && error.code === "validation_error",
    );
    await assert.rejects(
      () => deleteMessage(BOTTLE_ID, OWNER_KEY, "bad"),
      (error) => error instanceof ApiError && error.status === 400,
    );
    await assert.rejects(
      () => deleteMessage(BOTTLE_ID, null, "AbCdEfGhIjKlMnOp"),
      (error) => error instanceof ApiError && error.code === "unauthorized",
    );
    assert.equal(fetchCalls, 0);
  } finally {
    globalThis.fetch = previousFetch;
  }

  const errorCases = [
    [{ error: "rate_limited", message: "slow down", retryAfter: 42 }, 429, /wait 42 seconds/],
    [{ error: "messages_paused", message: "paused" }, 403, /paused new wishes/],
    [{ error: "bottle_full", message: "full" }, 409, /message limit/],
    [{ error: "messages_private", message: "private" }, 403, /private to the owner/],
    [{ error: "storage_unavailable", message: "down" }, 503, /temporarily unavailable/],
    [{ error: "not_found", message: "gone" }, 404, /no longer available/],
    [{ error: "unauthorized", message: "bad key" }, 401, /owner key is invalid/],
    [{ error: "validation_error", message: "Check the wish." }, 400, /Check the wish/],
  ];

  for (const [body, status, pattern] of errorCases) {
    globalThis.fetch = async () => mockResponse(body, { status });
    try {
      await assert.rejects(
        () =>
          submitMessage(BOTTLE_ID, {
            senderName: "Maya",
            facebookUrl: "https://www.facebook.com/maya.profile",
            instagramUrl: "https://www.instagram.com/maya.profile/",
            content: "A wish.",
            category: "new-beginnings",
            appearance: "classic",
            consent: true,
          }),
        (error) => {
          assert.ok(error instanceof ApiError);
          assert.equal(error.status, status);
          assert.match(describeMessageError(error), pattern);
          return true;
        },
      );
    } finally {
      globalThis.fetch = previousFetch;
    }
  }

  globalThis.fetch = async () => mockResponse("not json");
  try {
    await assert.rejects(
      () => fetchMessages(BOTTLE_ID),
      (error) => error instanceof ApiError && error.code === "invalid_response",
    );
  } finally {
    globalThis.fetch = previousFetch;
  }
});

test("bottle page includes message viewer, read toggle, and wish flight markup without secrets", () => {
  const html = renderBottlePage({
    origin: "https://wavely.example",
    bottle: {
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
    },
  });
  for (const id of [
    "message-dialog",
    "message-read-toggle-button",
    "message-save-button",
    "message-remove-button",
    "wish-flight",
    "wish-success-bottle",
    "wish-success-another",
  ]) {
    assert.match(html, new RegExp(`id="${id}"`), `missing #${id}`);
  }
  assert.equal(html.includes("ownerKeyHash"), false);
  assert.equal(html.includes("A private note."), false);
});

test("owner key backup builds a private text backup and triggers a download", () => {
  assert.equal(
    ownerKeyBackupFilename(BOTTLE_ID),
    `wavely-owner-key-${BOTTLE_ID}.txt`,
  );
  assert.throws(() => ownerKeyBackupFilename("bad"), TypeError);
  assert.match(OWNER_KEY_BACKUP_WARNING, /cannot recover or reset/i);
  assert.match(OWNER_KEY_BACKUP_WARNING, /account-free/i);

  const content = buildOwnerKeyBackup({
    bottleId: BOTTLE_ID,
    ownerKey: OWNER_KEY,
    bottleTitle: "Wishes for 2027",
    ownerName: "Maya",
    link: `https://wavely.example/b/${BOTTLE_ID}`,
  });
  assert.match(content, /PRIVATE OWNER KEY BACKUP/);
  assert.match(content, new RegExp(`Bottle title: Wishes for 2027`));
  assert.match(content, new RegExp(`Owner display name: Maya`));
  assert.match(content, new RegExp(`Owner key: ${OWNER_KEY}`));
  assert.match(content, /Keep this file private/);
  assert.match(content, /cannot recover or reset/i);
  assert.equal(content.includes("ownerKeyHash"), false);

  const anchors = [];
  let revokedUrl = null;
  let createdBlob = null;
  const fakeDocument = {
    body: { appendChild() {} },
    createElement(tag) {
      assert.equal(tag, "a");
      const anchor = {
        style: {},
        click() {
          anchors.push({ href: anchor.href, download: anchor.download, rel: anchor.rel });
        },
        remove() {},
      };
      return anchor;
    },
  };
  const fakeUrl = {
    createObjectURL(blob) {
      createdBlob = blob;
      return "blob:wavely-owner-key";
    },
    revokeObjectURL(url) {
      revokedUrl = url;
    },
  };
  const result = downloadOwnerKeyBackup(
    {
      bottleId: BOTTLE_ID,
      ownerKey: OWNER_KEY,
      bottleTitle: "Wishes for 2027",
      ownerName: "Maya",
      link: `https://wavely.example/b/${BOTTLE_ID}`,
    },
    { documentRef: fakeDocument, urlRef: fakeUrl },
  );
  assert.equal(result.filename, `wavely-owner-key-${BOTTLE_ID}.txt`);
  assert.equal(result.content, content);
  assert.equal(createdBlob.type, "text/plain;charset=utf-8");
  assert.equal(anchors.length, 1);
  assert.equal(anchors[0].href, "blob:wavely-owner-key");
  assert.equal(anchors[0].download, `wavely-owner-key-${BOTTLE_ID}.txt`);
  assert.equal(anchors[0].rel, "noopener");
});

test("bottle page includes Phase 5 owner controls, privacy copy, share and story-card markup", () => {
  const html = renderBottlePage({
    origin: "https://wavely.example",
    bottle: {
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
    },
  });
  for (const id of [
    "share-dialog",
    "share-card-preview",
    "share-bottle-meta",
    "share-link-input",
    "share-copy-button",
    "share-native-button",
    "share-caption-button",
    "share-story-download",
    "share-story-regenerate",
    "privacy-dialog",
    "privacy-visibility-grid",
    "owner-key-dialog",
  ]) {
    assert.match(html, new RegExp(`id="${id}"`), `missing #${id}`);
  }
  assert.match(html, /Your received wishes are visible only to you\./);
  assert.match(html, /Anyone who has your bottle link can read its messages\./);
  assert.match(html, /Download the 1080 × 1920 story card/);
  assert.match(html, /Link sticker/);
  assert.match(html, /image itself is not clickable/i);
  assert.match(html, /cannot recover or reset it for you/i);
  assert.equal(html.includes("hidden>Share via device"), false);
  assert.equal(html.includes("A private note."), false);
});
