import test from "node:test";
import assert from "node:assert/strict";
import messagesHandler, { getMessageLimits } from "../api/messages.js";
import { createBottleRecord, getBottleRecord, updateBottleRecord } from "../lib/bottles.js";
import {
  createMessageRecord,
  getMessageRecords,
} from "../lib/messages.js";
import { bottleKey, bottleMessagesKey } from "../lib/store.js";
import { hashIdentifier, hashOwnerKey } from "../lib/security.js";
import {
  createMockRedis,
  createRequest,
  invoke,
  TEST_ENV,
} from "./helpers/mock-redis.js";

const BOTTLE_ID = "AbCdEfGhIjKlMnOp";
const OTHER_BOTTLE_ID = "OtherBottle12345";
const OWNER_KEY = "k".repeat(43);
const OTHER_OWNER_KEY = "o".repeat(43);
const FIXED_NOW = () => new Date("2026-12-29T10:00:00.000Z");

function validMessageBody(overrides = {}) {
  return {
    senderName: "Joshua",
    facebookUrl: "https://www.facebook.com/joshua.profile",
    instagramUrl: "https://www.instagram.com/joshua.profile/",
    content: "Wishing you happiness and success in 2027!",
    category: "new-beginnings",
    appearance: "champagne",
    consent: true,
    ...overrides,
  };
}

async function seedBottle(
  redis,
  overrides = {},
  { id = BOTTLE_ID, ownerKey = OWNER_KEY, messageCount } = {},
) {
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
      generateId: () => id,
      generateOwnerKey: () => ownerKey,
    },
  );
  if (overrides.messageVisibility || overrides.acceptingMessages !== undefined) {
    await updateBottleRecord(
      id,
      {
        ...(overrides.messageVisibility ? { messageVisibility: overrides.messageVisibility } : {}),
        ...(overrides.acceptingMessages !== undefined
          ? { acceptingMessages: overrides.acceptingMessages }
          : {}),
      },
      { env: TEST_ENV, fetchImpl: redis.fetchImpl, now: FIXED_NOW },
    );
  }
  if (messageCount !== undefined) {
    redis.hashes.get(bottleKey(id)).set("messageCount", String(messageCount));
  }
  redis.calls.length = 0;
}

function requestFor({
  method = "POST",
  bottleId = BOTTLE_ID,
  messageId,
  ownerKey,
  body,
  headers = {},
  contentType = "auto",
}) {
  const query = {};
  if (bottleId !== null && bottleId !== undefined) {
    query.bottle = bottleId;
  }
  if (messageId !== undefined) {
    query.id = messageId;
  }
  const finalHeaders = { ...headers };
  const resolvedContentType =
    contentType === "auto" ? (body !== undefined ? "application/json" : undefined) : contentType;
  if (resolvedContentType !== undefined && resolvedContentType !== null) {
    finalHeaders["content-type"] = resolvedContentType;
  }
  if (ownerKey !== undefined) {
    finalHeaders.authorization = `Bearer ${ownerKey}`;
  }
  const request = createRequest({
    method,
    query,
    headers: finalHeaders,
  });
  if (body !== undefined) {
    request.body = typeof body === "string" ? body : JSON.stringify(body);
  }
  return request;
}

function options(redis, env = TEST_ENV) {
  return { env, fetchImpl: redis.fetchImpl, now: FIXED_NOW };
}

test("getMessageLimits uses defaults and validates environment overrides", () => {
  assert.deepEqual(getMessageLimits({}), {
    capacity: 500,
    rateLimit: 20,
    rateWindowSeconds: 60,
  });
  assert.deepEqual(
    getMessageLimits({
      WAVELY_MESSAGE_LIMIT_PER_BOTTLE: "7",
      WAVELY_MESSAGE_RATE_LIMIT: "3",
      WAVELY_MESSAGE_RATE_WINDOW_SECONDS: "15",
    }),
    { capacity: 7, rateLimit: 3, rateWindowSeconds: 15 },
  );
  assert.deepEqual(
    getMessageLimits({
      WAVELY_MESSAGE_LIMIT_PER_BOTTLE: "0",
      WAVELY_MESSAGE_RATE_LIMIT: "bad",
      WAVELY_MESSAGE_RATE_WINDOW_SECONDS: "-1",
    }),
    { capacity: 500, rateLimit: 20, rateWindowSeconds: 60 },
  );
});

test("POST creates a signed message, stores it in Redis, and returns only public message fields", async () => {
  const redis = createMockRedis();
  await seedBottle(redis);
  const res = await invoke(
    messagesHandler,
    requestFor({
      method: "POST",
      body: validMessageBody({ senderName: "  Joshua  " }),
      headers: { "x-forwarded-for": "203.0.113.10" },
    }),
    options(redis),
  );

  assert.equal(res.statusCode, 201, res.body);
  const payload = JSON.parse(res.body);
  assert.equal(payload.success, true);
  assert.match(payload.message.id, /^[A-Za-z0-9_-]{16}$/);
  assert.equal(payload.message.senderName, "Joshua");
  assert.equal(payload.message.facebookUrl, "https://www.facebook.com/joshua.profile");
  assert.equal(payload.message.instagramUrl, "https://www.instagram.com/joshua.profile/");
  assert.equal(payload.message.content, "Wishing you happiness and success in 2027!");
  assert.equal(payload.message.category, "new-beginnings");
  assert.equal(payload.message.appearance, "champagne");
  assert.equal(payload.message.createdAt, "2026-12-29T10:00:00.000Z");
  assert.equal("isRead" in payload.message, false);
  assert.equal("isSaved" in payload.message, false);
  assert.equal("consent" in payload.message, false);
  assert.equal("ownerKeyHash" in payload.message, false);
  assert.equal(JSON.stringify(payload).includes(OWNER_KEY), false);
  assert.equal(JSON.stringify(payload).includes(hashOwnerKey(OWNER_KEY)), false);

  const stored = redis.getHash(bottleMessagesKey(BOTTLE_ID));
  assert.equal(Object.keys(stored).length, 1);
  const storedMessage = JSON.parse(stored[payload.message.id]);
  assert.equal(storedMessage.id, payload.message.id);
  assert.equal(storedMessage.isRead, false);
  assert.equal(storedMessage.isSaved, false);
  assert.equal(storedMessage.senderName, "Joshua");
  assert.equal(storedMessage.facebookUrl, "https://www.facebook.com/joshua.profile");
  assert.equal(storedMessage.instagramUrl, "https://www.instagram.com/joshua.profile/");
  assert.equal(storedMessage.consent, true);
  assert.equal(JSON.stringify(storedMessage).includes(OWNER_KEY), false);

  const bottle = await getBottleRecord(BOTTLE_ID, { env: TEST_ENV, fetchImpl: redis.fetchImpl });
  assert.equal(bottle.messageCount, 1);
  assert.equal(bottle.updatedAt, "2026-12-29T10:00:00.000Z");

  assert.equal(redis.calls[0].body[0], "HGETALL");
  assert.equal(redis.calls[1].url, "https://example.upstash.io/pipeline");
  assert.deepEqual(redis.calls[1].body[0], [
    "INCR",
    `ratelimit:message-submit:${hashIdentifier("203.0.113.10")}`,
  ]);
  assert.equal(redis.calls[1].body[0][1].includes("203.0.113.10"), false);
  assert.equal(redis.calls[2].body[0], "EXPIRE");
  assert.equal(redis.calls[2].body[2], "60");
  assert.equal(redis.calls[3].body[0], "EVAL");
  assert.equal(redis.calls[3].body[1].includes("-- wavely:message-create"), true);
});

test("POST requires application/json content type", async () => {
  const redis = createMockRedis();
  await seedBottle(redis);

  for (const contentType of [null, "text/plain", "application/x-www-form-urlencoded"]) {
    const res = await invoke(
      messagesHandler,
      requestFor({ method: "POST", body: validMessageBody(), contentType }),
      options(redis),
    );
    assert.equal(res.statusCode, 415, String(contentType));
    assert.equal(JSON.parse(res.body).error, "unsupported_media_type");
  }
  assert.equal(redis.calls.length, 0);

  const withCharset = await invoke(
    messagesHandler,
    requestFor({
      method: "POST",
      body: validMessageBody(),
      contentType: "application/json; charset=utf-8",
    }),
    options(redis),
  );
  assert.equal(withCharset.statusCode, 201, withCharset.body);
});

test("POST rejects invalid message payloads with field details before touching Redis", async () => {
  const redis = createMockRedis();
  await seedBottle(redis);

  const cases = [
    [{ ...validMessageBody(), senderName: "Anonymous" }, "senderName"],
    [{ ...validMessageBody(), senderName: "   " }, "senderName"],
    [{ ...validMessageBody(), senderName: "x".repeat(41) }, "senderName"],
    [{ ...validMessageBody(), senderName: "\u200B\uFEFF" }, "senderName"],
    [{ ...validMessageBody(), facebookUrl: "" }, "facebookUrl"],
    [{ ...validMessageBody(), facebookUrl: "http://facebook.com/joshua" }, "facebookUrl"],
    [{ ...validMessageBody(), facebookUrl: "https://facebook.com.evil.example/joshua" }, "facebookUrl"],
    [{ ...validMessageBody(), facebookUrl: "javascript:alert(1)" }, "facebookUrl"],
    [{ ...validMessageBody(), facebookUrl: "https://www.facebook.com/groups/nope" }, "facebookUrl"],
    [{ ...validMessageBody(), instagramUrl: "" }, "instagramUrl"],
    [{ ...validMessageBody(), instagramUrl: "http://instagram.com/joshua" }, "instagramUrl"],
    [{ ...validMessageBody(), instagramUrl: "https://instagram.com.evil.example/joshua" }, "instagramUrl"],
    [{ ...validMessageBody(), instagramUrl: "javascript:alert(1)" }, "instagramUrl"],
    [{ ...validMessageBody(), instagramUrl: "https://www.instagram.com/p/nope/" }, "instagramUrl"],
    [{ ...validMessageBody(), instagramUrl: "https://www.instagram.com/direct/" }, "instagramUrl"],
    [{ ...validMessageBody(), content: "   " }, "content"],
    [{ ...validMessageBody(), content: "\u200B\u2060\uFEFF" }, "content"],
    [{ ...validMessageBody(), content: "x".repeat(2001) }, "content"],
    [{ ...validMessageBody(), content: " ".repeat(2001) + "x" }, "content"],
    [{ ...validMessageBody(), content: "x" + "\n".repeat(2001) }, "content"],
    [{ ...validMessageBody(), category: "unknown" }, "category"],
    [{ ...validMessageBody(), appearance: "neon" }, "appearance"],
    [{ ...validMessageBody(), consent: false }, "consent"],
    [{ ...validMessageBody(), consent: "true" }, "consent"],
    [{ ...validMessageBody(), extra: "nope" }, "extra"],
  ];

  for (const [body, expectedField] of cases) {
    const res = await invoke(
      messagesHandler,
      requestFor({ method: "POST", body }),
      options(redis),
    );
    assert.equal(res.statusCode, 400, JSON.stringify(body).slice(0, 80));
    const payload = JSON.parse(res.body);
    assert.equal(payload.error, "validation_error");
    assert.ok(
      payload.details.some((entry) => entry.field === expectedField),
      `${expectedField} missing from ${JSON.stringify(payload.details)}`,
    );
  }

  const missingBody = await invoke(
    messagesHandler,
    requestFor({ method: "POST", body: "" }),
    options(redis),
  );
  assert.equal(missingBody.statusCode, 400);
  assert.equal(JSON.parse(missingBody.body).error, "invalid_request");

  const invalidJson = await invoke(
    messagesHandler,
    requestFor({ method: "POST", body: "{oops" }),
    options(redis),
  );
  assert.equal(invalidJson.statusCode, 400);
  assert.equal(JSON.parse(invalidJson.body).error, "invalid_json");

  const oversized = await invoke(
    messagesHandler,
    requestFor({ method: "POST", body: JSON.stringify({ ...validMessageBody(), padding: "x".repeat(17000) }) }),
    options(redis),
  );
  assert.equal(oversized.statusCode, 413);
  assert.equal(JSON.parse(oversized.body).error, "payload_too_large");

  assert.equal(redis.calls.length, 0);
});

test("POST rejects invalid, missing, paused, and full bottles", async () => {
  const redis = createMockRedis();
  await seedBottle(redis);

  const invalidId = await invoke(
    messagesHandler,
    requestFor({ method: "POST", bottleId: "bad", body: validMessageBody() }),
    options(redis),
  );
  assert.equal(invalidId.statusCode, 400);
  assert.equal(JSON.parse(invalidId.body).error, "validation_error");
  assert.equal(JSON.parse(invalidId.body).details[0].field, "bottle");

  const missingQuery = await invoke(
    messagesHandler,
    requestFor({ method: "POST", bottleId: null, body: validMessageBody() }),
    options(redis),
  );
  assert.equal(missingQuery.statusCode, 400);
  assert.equal(JSON.parse(missingQuery.body).details[0].field, "bottle");

  const missing = await invoke(
    messagesHandler,
    requestFor({ method: "POST", bottleId: "MissingBottle123", body: validMessageBody() }),
    options(redis),
  );
  assert.equal(missing.statusCode, 404);
  assert.equal(JSON.parse(missing.body).error, "not_found");

  const pausedRedis = createMockRedis();
  await seedBottle(pausedRedis, { acceptingMessages: false });
  const paused = await invoke(
    messagesHandler,
    requestFor({ method: "POST", body: validMessageBody() }),
    options(pausedRedis),
  );
  assert.equal(paused.statusCode, 403);
  assert.equal(JSON.parse(paused.body).error, "messages_paused");
  assert.equal(pausedRedis.calls.filter((call) => call.body[0] === "EVAL").length, 0);

  const fullRedis = createMockRedis();
  await seedBottle(fullRedis, {}, { messageCount: 2 });
  const fullEnv = { ...TEST_ENV, WAVELY_MESSAGE_LIMIT_PER_BOTTLE: "2" };
  const full = await invoke(
    messagesHandler,
    requestFor({ method: "POST", body: validMessageBody() }),
    options(fullRedis, fullEnv),
  );
  assert.equal(full.statusCode, 409);
  assert.equal(JSON.parse(full.body).error, "bottle_full");
  assert.equal(fullRedis.calls.filter((call) => call.body[0] === "EVAL").length, 0);

  const staleRedis = createMockRedis();
  await seedBottle(staleRedis, {}, { messageCount: 0 });
  await createMessageRecord(BOTTLE_ID, validMessageBody({ senderName: "One" }), {
    env: TEST_ENV,
    fetchImpl: staleRedis.fetchImpl,
    generateId: () => "StaleMsgOne12345",
  });
  await createMessageRecord(BOTTLE_ID, validMessageBody({ senderName: "Two" }), {
    env: TEST_ENV,
    fetchImpl: staleRedis.fetchImpl,
    generateId: () => "StaleMsgTwo12345",
  });
  staleRedis.hashes.get(bottleKey(BOTTLE_ID)).set("messageCount", "0");
  staleRedis.calls.length = 0;
  const staleFull = await invoke(
    messagesHandler,
    requestFor({ method: "POST", body: validMessageBody() }),
    options(staleRedis, fullEnv),
  );
  assert.equal(staleFull.statusCode, 409);
  assert.equal(JSON.parse(staleFull.body).error, "bottle_full");
  assert.equal(
    (await getMessageRecords(BOTTLE_ID, { env: TEST_ENV, fetchImpl: staleRedis.fetchImpl })).length,
    2,
  );
});

test("POST rate limits message submissions per hashed network identifier", async () => {
  const redis = createMockRedis();
  await seedBottle(redis);
  const env = {
    ...TEST_ENV,
    WAVELY_MESSAGE_RATE_LIMIT: "2",
    WAVELY_MESSAGE_RATE_WINDOW_SECONDS: "60",
  };

  const first = await invoke(
    messagesHandler,
    requestFor({
      method: "POST",
      body: validMessageBody({ senderName: "One" }),
      headers: { "x-forwarded-for": "198.51.100.7" },
    }),
    options(redis, env),
  );
  assert.equal(first.statusCode, 201, first.body);
  const second = await invoke(
    messagesHandler,
    requestFor({
      method: "POST",
      body: validMessageBody({ senderName: "Two" }),
      headers: { "x-forwarded-for": "198.51.100.7" },
    }),
    options(redis, env),
  );
  assert.equal(second.statusCode, 201, second.body);

  const third = await invoke(
    messagesHandler,
    requestFor({
      method: "POST",
      body: validMessageBody({ senderName: "Three" }),
      headers: { "x-forwarded-for": "198.51.100.7" },
    }),
    options(redis, env),
  );
  const limited = JSON.parse(third.body);
  assert.equal(third.statusCode, 429);
  assert.equal(limited.error, "rate_limited");
  assert.ok(Number.isInteger(limited.retryAfter) && limited.retryAfter >= 1 && limited.retryAfter <= 60);
  assert.equal(third.headers["retry-after"], String(limited.retryAfter));
  assert.match(limited.message, /several wishes/i);
  assert.equal(
    (await getMessageRecords(BOTTLE_ID, { env: TEST_ENV, fetchImpl: redis.fetchImpl })).length,
    2,
  );

  const otherClient = await invoke(
    messagesHandler,
    requestFor({
      method: "POST",
      body: validMessageBody({ senderName: "Four" }),
      headers: { "x-forwarded-for": "198.51.100.8" },
    }),
    options(redis, env),
  );
  assert.equal(otherClient.statusCode, 201, otherClient.body);
  const rateLimitKeys = [...redis.strings.keys()].filter((key) => key.startsWith("ratelimit:message-submit:"));
  assert.equal(rateLimitKeys.length, 2);
  assert.ok(rateLimitKeys.every((key) => !key.includes("198.51.100")));
});

test("POST maps missing storage and Redis failures to 503 without reporting success", async () => {
  const unconfigured = await invoke(
    messagesHandler,
    requestFor({ method: "POST", body: validMessageBody() }),
    { env: {}, fetchImpl: async () => { throw new Error("should not be called"); }, now: FIXED_NOW },
  );
  assert.equal(unconfigured.statusCode, 503);
  assert.equal(JSON.parse(unconfigured.body).error, "storage_unavailable");
  assert.equal(unconfigured.body.includes("UPSTASH"), false);

  const redis = createMockRedis();
  await seedBottle(redis);
  const networkFailure = await invoke(
    messagesHandler,
    requestFor({ method: "POST", body: validMessageBody() }),
    {
      env: TEST_ENV,
      fetchImpl: async () => {
        throw new Error("network down");
      },
      now: FIXED_NOW,
    },
  );
  assert.equal(networkFailure.statusCode, 503);
  assert.equal(JSON.parse(networkFailure.body).error, "storage_unavailable");

  let failedEval = false;
  const failingFetch = async (url, init) => {
    const body = JSON.parse(init.body);
    if (body[0] === "EVAL" && !failedEval) {
      failedEval = true;
      return {
        ok: false,
        status: 500,
        async text() {
          return JSON.stringify({ error: "simulated Redis EVAL failure" });
        },
      };
    }
    return redis.fetchImpl(url, init);
  };
  const writeFailure = await invoke(
    messagesHandler,
    requestFor({ method: "POST", body: validMessageBody() }),
    { env: TEST_ENV, fetchImpl: failingFetch, now: FIXED_NOW },
  );
  assert.equal(writeFailure.statusCode, 503);
  assert.equal(JSON.parse(writeFailure.body).error, "storage_unavailable");
  assert.equal(failedEval, true);
  assert.equal(redis.getHash(bottleMessagesKey(BOTTLE_ID)), null);
  assert.equal(
    (await getBottleRecord(BOTTLE_ID, { env: TEST_ENV, fetchImpl: redis.fetchImpl })).messageCount,
    0,
  );
});

test("GET returns all messages and owner statuses only to a valid owner key", async () => {
  const redis = createMockRedis();
  await seedBottle(redis);
  await createMessageRecord(
    BOTTLE_ID,
    validMessageBody({ senderName: "Older", content: "An older private wish" }),
    { env: TEST_ENV, fetchImpl: redis.fetchImpl, now: () => new Date("2026-12-29T09:00:00.000Z"), generateId: () => "OwnerMsgOlder123" },
  );
  await createMessageRecord(
    BOTTLE_ID,
    validMessageBody({ senderName: "Newer", content: "A newer private wish" }),
    { env: TEST_ENV, fetchImpl: redis.fetchImpl, now: () => new Date("2026-12-29T10:00:00.000Z"), generateId: () => "OwnerMsgNewer123" },
  );
  redis.calls.length = 0;

  const owner = await invoke(
    messagesHandler,
    requestFor({ method: "GET", ownerKey: OWNER_KEY }),
    options(redis),
  );
  const ownerPayload = JSON.parse(owner.body);
  assert.equal(owner.statusCode, 200, owner.body);
  assert.equal(ownerPayload.success, true);
  assert.equal(ownerPayload.authorized, true);
  assert.equal(ownerPayload.bottleId, BOTTLE_ID);
  assert.equal(ownerPayload.count, 2);
  assert.deepEqual(ownerPayload.messages.map((entry) => entry.senderName), ["Newer", "Older"]);
  assert.equal(ownerPayload.messages[0].content, "A newer private wish");
  assert.equal(ownerPayload.messages[0].facebookUrl, "https://www.facebook.com/joshua.profile");
  assert.equal(ownerPayload.messages[0].instagramUrl, "https://www.instagram.com/joshua.profile/");
  assert.equal(ownerPayload.messages[0].isRead, false);
  assert.equal(ownerPayload.messages[0].isSaved, false);
  assert.equal("consent" in ownerPayload.messages[0], false);
  assert.equal("ownerKeyHash" in ownerPayload.messages[0], false);
  assert.equal(JSON.stringify(ownerPayload).includes(OWNER_KEY), false);
  assert.equal(JSON.stringify(ownerPayload).includes(hashOwnerKey(OWNER_KEY)), false);

  for (const authorization of [`Bearer ${"x".repeat(43)}`, "Basic abc", "Bearer "]) {
    const bad = await invoke(
      messagesHandler,
      requestFor({ method: "GET", headers: { authorization } }),
      options(redis),
    );
    assert.equal(bad.statusCode, 401, authorization);
    assert.equal(JSON.parse(bad.body).error, "unauthorized");
    assert.equal(bad.body.includes("private wish"), false);
  }
});

test("GET enforces owner-only privacy on the server and never leaks content", async () => {
  const redis = createMockRedis();
  await seedBottle(redis, { messageVisibility: "owner-only" });
  await createMessageRecord(
    BOTTLE_ID,
    validMessageBody({
      senderName: "Private",
      facebookUrl: "https://www.facebook.com/private.profile",
      instagramUrl: "https://www.instagram.com/private.profile/",
      content: "SECRET_PRIVATE_WISH",
    }),
    {
      env: TEST_ENV,
      fetchImpl: redis.fetchImpl,
      generateId: () => "PrivateMsg123456",
    },
  );
  redis.calls.length = 0;

  const publicAttempt = await invoke(
    messagesHandler,
    requestFor({ method: "GET" }),
    options(redis),
  );
  assert.equal(publicAttempt.statusCode, 403);
  const payload = JSON.parse(publicAttempt.body);
  assert.equal(payload.error, "messages_private");
  assert.equal("messages" in payload, false);
  assert.equal(publicAttempt.body.includes("SECRET_PRIVATE_WISH"), false);
  assert.equal(publicAttempt.body.includes("Private"), false);
  assert.equal(publicAttempt.body.includes("private.profile"), false);
  assert.equal(publicAttempt.body.includes("facebook.com"), false);
  assert.equal(publicAttempt.body.includes("instagram.com"), false);
  assert.equal(redis.calls.some((call) => call.body[0] === "HGETALL" && call.body[1] === bottleMessagesKey(BOTTLE_ID)), false);

  const invalidBottle = await invoke(
    messagesHandler,
    requestFor({ method: "GET", bottleId: "bad" }),
    options(redis),
  );
  assert.equal(invalidBottle.statusCode, 400);
  assert.equal(JSON.parse(invalidBottle.body).details[0].field, "bottle");

  const missingBottle = await invoke(
    messagesHandler,
    requestFor({ method: "GET", bottleId: "MissingBottle123" }),
    options(redis),
  );
  assert.equal(missingBottle.statusCode, 404);
  assert.equal(JSON.parse(missingBottle.body).error, "not_found");
});

test("GET keeps older stored messages compatible without a Facebook profile link", async () => {
  const redis = createMockRedis();
  await seedBottle(redis, { messageVisibility: "link-access" });
  const legacyId = "LegacyMsg1234567";
  const messagesKey = bottleMessagesKey(BOTTLE_ID);
  redis.hashes.set(
    messagesKey,
    new Map([
      [
        legacyId,
        JSON.stringify({
          id: legacyId,
          senderName: "Legacy Friend",
          content: "An older wish with no Facebook profile link.",
          category: "new-beginnings",
          appearance: "classic",
          createdAt: "2026-12-29T09:00:00.000Z",
          isRead: false,
          isSaved: false,
        }),
      ],
    ]),
  );
  redis.hashes.get(bottleKey(BOTTLE_ID)).set("messageCount", "1");

  const owner = await invoke(
    messagesHandler,
    requestFor({ method: "GET", ownerKey: OWNER_KEY }),
    options(redis),
  );
  assert.equal(owner.statusCode, 200, owner.body);
  const ownerMessage = JSON.parse(owner.body).messages[0];
  assert.equal(ownerMessage.id, legacyId);
  assert.equal(ownerMessage.facebookUrl, "");
  assert.equal(ownerMessage.instagramUrl, "");
  assert.equal("consent" in ownerMessage, false);

  const publicRes = await invoke(
    messagesHandler,
    requestFor({ method: "GET" }),
    options(redis),
  );
  assert.equal(publicRes.statusCode, 200, publicRes.body);
  const publicMessage = JSON.parse(publicRes.body).messages[0];
  assert.equal(publicMessage.id, legacyId);
  assert.equal(publicMessage.facebookUrl, "");
  assert.equal(publicMessage.instagramUrl, "");
  assert.equal("isRead" in publicMessage, false);
  assert.equal("consent" in publicMessage, false);
});

test("message storage and APIs preserve 2,000-character wishes and legacy 600-character wishes", async () => {
  const redis = createMockRedis();
  await seedBottle(redis);
  const longContent = "🌊".repeat(2000);

  const created = await invoke(
    messagesHandler,
    requestFor({ method: "POST", body: validMessageBody({ content: longContent }) }),
    options(redis),
  );
  assert.equal(created.statusCode, 201, created.body);
  const createdPayload = JSON.parse(created.body);
  assert.equal(createdPayload.message.content, longContent);
  assert.equal([...createdPayload.message.content].length, 2000);

  const stored = JSON.parse(redis.getHash(bottleMessagesKey(BOTTLE_ID))[createdPayload.message.id]);
  assert.equal(stored.content, longContent);

  await createMessageRecord(
    BOTTLE_ID,
    validMessageBody({ senderName: "Legacy", content: "L".repeat(600) }),
    {
      env: TEST_ENV,
      fetchImpl: redis.fetchImpl,
      now: () => new Date("2026-12-29T09:00:00.000Z"),
      generateId: () => "Legacy600Msg1234",
    },
  );

  const owner = await invoke(
    messagesHandler,
    requestFor({ method: "GET", ownerKey: OWNER_KEY }),
    options(redis),
  );
  assert.equal(owner.statusCode, 200, owner.body);
  const ownerMessages = JSON.parse(owner.body).messages;
  assert.equal(ownerMessages.length, 2);
  assert.equal(ownerMessages.find((message) => message.id === createdPayload.message.id).content, longContent);
  assert.equal(ownerMessages.find((message) => message.id === "Legacy600Msg1234").content, "L".repeat(600));

  const tooLong = await invoke(
    messagesHandler,
    requestFor({ method: "POST", body: validMessageBody({ content: "x".repeat(2001) }) }),
    options(redis),
  );
  assert.equal(tooLong.statusCode, 400);
  const tooLongPayload = JSON.parse(tooLong.body);
  assert.equal(tooLongPayload.error, "validation_error");
  const contentError = tooLongPayload.details.find((entry) => entry.field === "content");
  assert.ok(contentError);
  assert.match(contentError.message, /2,000 characters or fewer/);
  assert.equal(Object.keys(redis.getHash(bottleMessagesKey(BOTTLE_ID))).length, 2);
});

test("GET exposes public messages on link-access bottles without owner status fields", async () => {
  const redis = createMockRedis();
  await seedBottle(redis, { messageVisibility: "link-access" });
  const created = await createMessageRecord(
    BOTTLE_ID,
    validMessageBody({ senderName: "Public Friend", content: "A wish for everyone with the link." }),
    { env: TEST_ENV, fetchImpl: redis.fetchImpl, now: FIXED_NOW, generateId: () => "PublicMsg1234567" },
  );
  await invoke(
    messagesHandler,
    requestFor({
      method: "PATCH",
      messageId: created.id,
      ownerKey: OWNER_KEY,
      body: { isRead: true, isSaved: true },
    }),
    options(redis),
  );

  const publicRes = await invoke(
    messagesHandler,
    requestFor({ method: "GET" }),
    options(redis),
  );
  const payload = JSON.parse(publicRes.body);
  assert.equal(publicRes.statusCode, 200, publicRes.body);
  assert.equal(payload.success, true);
  assert.equal(payload.authorized, false);
  assert.equal(payload.count, 1);
  assert.deepEqual(payload.messages, [
    {
      id: created.id,
      senderName: "Public Friend",
      facebookUrl: "https://www.facebook.com/joshua.profile",
      instagramUrl: "https://www.instagram.com/joshua.profile/",
      content: "A wish for everyone with the link.",
      category: "new-beginnings",
      appearance: "champagne",
      createdAt: "2026-12-29T10:00:00.000Z",
    },
  ]);
  assert.equal("isRead" in payload.messages[0], false);
  assert.equal("isSaved" in payload.messages[0], false);
  assert.equal("consent" in payload.messages[0], false);
  assert.equal(JSON.stringify(payload).includes("ownerKeyHash"), false);

  const wrongOwner = await invoke(
    messagesHandler,
    requestFor({ method: "GET", ownerKey: "x".repeat(43) }),
    options(redis),
  );
  assert.equal(wrongOwner.statusCode, 401);
  assert.equal(wrongOwner.body.includes("A wish for everyone"), false);
});

test("PATCH updates message status only for the owner and preserves all other fields", async () => {
  const redis = createMockRedis();
  await seedBottle(redis);
  await seedBottle(redis, {}, { id: OTHER_BOTTLE_ID, ownerKey: OTHER_OWNER_KEY });
  const created = await createMessageRecord(
    BOTTLE_ID,
    validMessageBody({ senderName: "Maya", content: "Preserve every field." }),
    { env: TEST_ENV, fetchImpl: redis.fetchImpl, generateId: () => "PatchMsg12345678" },
  );
  await createMessageRecord(
    OTHER_BOTTLE_ID,
    validMessageBody({ senderName: "Other", content: "Other bottle message" }),
    { env: TEST_ENV, fetchImpl: redis.fetchImpl, generateId: () => "OtherMsg12345678" },
  );

  const noAuth = await invoke(
    messagesHandler,
    requestFor({ method: "PATCH", messageId: created.id, body: { isRead: true } }),
    options(redis),
  );
  assert.equal(noAuth.statusCode, 401);
  assert.equal(JSON.parse(noAuth.body).error, "unauthorized");

  const wrongAuth = await invoke(
    messagesHandler,
    requestFor({
      method: "PATCH",
      messageId: created.id,
      ownerKey: "x".repeat(43),
      body: { isRead: true },
    }),
    options(redis),
  );
  assert.equal(wrongAuth.statusCode, 401);

  const otherBottleOwner = await invoke(
    messagesHandler,
    requestFor({
      method: "PATCH",
      messageId: created.id,
      ownerKey: OTHER_OWNER_KEY,
      body: { isRead: true },
    }),
    options(redis),
  );
  assert.equal(otherBottleOwner.statusCode, 401);

  const readRes = await invoke(
    messagesHandler,
    requestFor({
      method: "PATCH",
      messageId: created.id,
      ownerKey: OWNER_KEY,
      body: { isRead: true },
    }),
    options(redis),
  );
  const readPayload = JSON.parse(readRes.body);
  assert.equal(readRes.statusCode, 200, readRes.body);
  assert.equal(readPayload.success, true);
  const { consent: _consent, ...createdOwnerMessage } = created;
  assert.deepEqual(readPayload.message, { ...createdOwnerMessage, isRead: true });
  assert.equal("consent" in readPayload.message, false);

  const savedRes = await invoke(
    messagesHandler,
    requestFor({
      method: "PATCH",
      messageId: created.id,
      ownerKey: OWNER_KEY,
      body: { isSaved: true },
    }),
    options(redis),
  );
  const savedPayload = JSON.parse(savedRes.body);
  assert.equal(savedRes.statusCode, 200, savedRes.body);
  assert.equal(savedPayload.message.isRead, true);
  assert.equal(savedPayload.message.isSaved, true);
  assert.equal(savedPayload.message.senderName, "Maya");
  assert.equal(savedPayload.message.content, "Preserve every field.");
  assert.equal("ownerKeyHash" in savedPayload.message, false);

  const unreadRes = await invoke(
    messagesHandler,
    requestFor({
      method: "PATCH",
      messageId: created.id,
      ownerKey: OWNER_KEY,
      body: { isRead: false },
    }),
    options(redis),
  );
  assert.equal(unreadRes.statusCode, 200);
  assert.equal(JSON.parse(unreadRes.body).message.isRead, false);
  assert.equal(JSON.parse(unreadRes.body).message.isSaved, true);

  const emptyBody = await invoke(
    messagesHandler,
    requestFor({ method: "PATCH", messageId: created.id, ownerKey: OWNER_KEY, body: {} }),
    options(redis),
  );
  assert.equal(emptyBody.statusCode, 400);
  assert.equal(JSON.parse(emptyBody.body).error, "validation_error");

  const unknownField = await invoke(
    messagesHandler,
    requestFor({
      method: "PATCH",
      messageId: created.id,
      ownerKey: OWNER_KEY,
      body: { content: "changed" },
    }),
    options(redis),
  );
  assert.equal(unknownField.statusCode, 400);
  assert.equal(JSON.parse(unknownField.body).error, "validation_error");

  const invalidBool = await invoke(
    messagesHandler,
    requestFor({
      method: "PATCH",
      messageId: created.id,
      ownerKey: OWNER_KEY,
      body: { isRead: "yes" },
    }),
    options(redis),
  );
  assert.equal(invalidBool.statusCode, 400);

  const missingMessage = await invoke(
    messagesHandler,
    requestFor({
      method: "PATCH",
      messageId: "MissingMessage12",
      ownerKey: OWNER_KEY,
      body: { isRead: true },
    }),
    options(redis),
  );
  assert.equal(missingMessage.statusCode, 404);
  assert.equal(JSON.parse(missingMessage.body).error, "not_found");

  const otherBottleMessage = await invoke(
    messagesHandler,
    requestFor({
      method: "PATCH",
      messageId: "OtherMsg12345678",
      ownerKey: OWNER_KEY,
      body: { isRead: true },
    }),
    options(redis),
  );
  assert.equal(otherBottleMessage.statusCode, 404);
  const otherRecords = await getMessageRecords(OTHER_BOTTLE_ID, {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
  });
  assert.equal(otherRecords[0].isRead, false);

  const invalidMessageId = await invoke(
    messagesHandler,
    requestFor({ method: "PATCH", messageId: "bad", ownerKey: OWNER_KEY, body: { isRead: true } }),
    options(redis),
  );
  assert.equal(invalidMessageId.statusCode, 400);
  assert.equal(JSON.parse(invalidMessageId.body).details[0].field, "id");

  const missingContentType = await invoke(
    messagesHandler,
    requestFor({
      method: "PATCH",
      messageId: created.id,
      ownerKey: OWNER_KEY,
      body: { isRead: true },
      contentType: null,
    }),
    options(redis),
  );
  assert.equal(missingContentType.statusCode, 415);
});

test("DELETE removes a message only for the owner, updates the count, and prevents cross-bottle deletion", async () => {
  const redis = createMockRedis();
  await seedBottle(redis);
  await seedBottle(redis, {}, { id: OTHER_BOTTLE_ID, ownerKey: OTHER_OWNER_KEY });
  const first = await createMessageRecord(BOTTLE_ID, validMessageBody({ senderName: "One" }), {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
    generateId: () => "DeleteApiOne1234",
  });
  await createMessageRecord(BOTTLE_ID, validMessageBody({ senderName: "Two" }), {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
    generateId: () => "DeleteApiTwo1234",
  });
  await createMessageRecord(OTHER_BOTTLE_ID, validMessageBody({ senderName: "Other" }), {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
    generateId: () => "OtherApiMsg12345",
  });

  const noAuth = await invoke(
    messagesHandler,
    requestFor({ method: "DELETE", messageId: first.id }),
    options(redis),
  );
  assert.equal(noAuth.statusCode, 401);

  const wrongKey = await invoke(
    messagesHandler,
    requestFor({ method: "DELETE", messageId: first.id, ownerKey: "x".repeat(43) }),
    options(redis),
  );
  assert.equal(wrongKey.statusCode, 401);
  assert.ok(redis.getHash(bottleMessagesKey(BOTTLE_ID))[first.id]);

  const otherBottleMessage = await invoke(
    messagesHandler,
    requestFor({ method: "DELETE", messageId: "OtherApiMsg12345", ownerKey: OWNER_KEY }),
    options(redis),
  );
  assert.equal(otherBottleMessage.statusCode, 404);
  assert.ok(redis.getHash(bottleMessagesKey(OTHER_BOTTLE_ID))["OtherApiMsg12345"]);

  const invalidId = await invoke(
    messagesHandler,
    requestFor({ method: "DELETE", messageId: "bad", ownerKey: OWNER_KEY }),
    options(redis),
  );
  assert.equal(invalidId.statusCode, 400);

  const deleted = await invoke(
    messagesHandler,
    requestFor({ method: "DELETE", messageId: first.id, ownerKey: OWNER_KEY }),
    options(redis),
  );
  assert.equal(deleted.statusCode, 204);
  assert.equal(deleted.body, "");
  assert.equal(deleted.headers["cache-control"], "no-store");
  assert.equal(deleted.headers["x-content-type-options"], "nosniff");
  assert.equal(redis.getHash(bottleMessagesKey(BOTTLE_ID))[first.id], undefined);
  assert.equal(Object.keys(redis.getHash(bottleMessagesKey(BOTTLE_ID))).length, 1);
  assert.equal(
    (await getBottleRecord(BOTTLE_ID, { env: TEST_ENV, fetchImpl: redis.fetchImpl })).messageCount,
    1,
  );
  assert.equal(
    (await getBottleRecord(OTHER_BOTTLE_ID, { env: TEST_ENV, fetchImpl: redis.fetchImpl })).messageCount,
    1,
  );

  const secondDelete = await invoke(
    messagesHandler,
    requestFor({ method: "DELETE", messageId: first.id, ownerKey: OWNER_KEY }),
    options(redis),
  );
  assert.equal(secondDelete.statusCode, 404);

  const missingBottle = await invoke(
    messagesHandler,
    requestFor({ method: "DELETE", bottleId: "MissingBottle123", messageId: "DeleteApiTwo1234", ownerKey: OWNER_KEY }),
    options(redis),
  );
  assert.equal(missingBottle.statusCode, 404);
});

test("PATCH and DELETE map Redis failures to 503 without mutating data", async () => {
  const redis = createMockRedis();
  await seedBottle(redis);
  const created = await createMessageRecord(BOTTLE_ID, validMessageBody(), {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
    generateId: () => "StorageFailMsg12",
  });
  const failingFetch = async (url, init) => {
    const body = JSON.parse(init.body);
    if (body[0] === "EVAL") {
      return {
        ok: false,
        status: 500,
        async text() {
          return JSON.stringify({ error: "simulated Redis failure" });
        },
      };
    }
    return redis.fetchImpl(url, init);
  };

  const patch = await invoke(
    messagesHandler,
    requestFor({
      method: "PATCH",
      messageId: created.id,
      ownerKey: OWNER_KEY,
      body: { isSaved: true },
    }),
    { env: TEST_ENV, fetchImpl: failingFetch, now: FIXED_NOW },
  );
  assert.equal(patch.statusCode, 503);
  assert.equal(JSON.parse(patch.body).error, "storage_unavailable");

  const del = await invoke(
    messagesHandler,
    requestFor({
      method: "DELETE",
      messageId: created.id,
      ownerKey: OWNER_KEY,
    }),
    { env: TEST_ENV, fetchImpl: failingFetch, now: FIXED_NOW },
  );
  assert.equal(del.statusCode, 503);
  assert.equal(JSON.parse(del.body).error, "storage_unavailable");

  const stored = await getMessageRecords(BOTTLE_ID, { env: TEST_ENV, fetchImpl: redis.fetchImpl });
  assert.equal(stored.length, 1);
  assert.equal(stored[0].isSaved, false);
});

test("GET maps Redis failures to 503 storage_unavailable", async () => {
  const redis = createMockRedis();
  await seedBottle(redis);
  const failingFetch = async () => ({
    ok: false,
    status: 500,
    async text() {
      return JSON.stringify({ error: "simulated Redis failure" });
    },
  });
  const res = await invoke(
    messagesHandler,
    requestFor({ method: "GET", ownerKey: OWNER_KEY }),
    { env: TEST_ENV, fetchImpl: failingFetch, now: FIXED_NOW },
  );
  assert.equal(res.statusCode, 503);
  assert.equal(JSON.parse(res.body).error, "storage_unavailable");
  assert.equal(res.body.includes("simulated Redis"), false);
});
