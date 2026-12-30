import test from "node:test";
import assert from "node:assert/strict";
import bottlesHandler, { getBottleCreateRateLimit } from "../api/bottles.js";
import messagesHandler from "../api/messages.js";
import pageHandler from "../api/page.js";
import { createBottleRecord } from "../lib/bottles.js";
import { hashIdentifier, hashOwnerKey } from "../lib/security.js";
import { BOTTLE_CREATE_RATE_LIMIT } from "../lib/bottles.js";
import {
  createMockRedis,
  createRequest,
  invoke,
  TEST_ENV,
} from "./helpers/mock-redis.js";

const FIXED_NOW = () => new Date("2026-12-29T10:00:00.000Z");
const TEST_OPTIONS = (redis, env = TEST_ENV) => ({
  env,
  fetchImpl: redis.fetchImpl,
  now: FIXED_NOW,
});

function validBottleBody(overrides = {}) {
  return {
    ownerName: "Maya",
    title: "Wishes for 2027",
    note: "A quiet note for the year ahead.",
    appearance: {
      color: "champagne-gold",
      stopper: "classic-cork",
      decoration: "new-year-confetti",
      background: "golden-celebration",
    },
    messageVisibility: "owner-only",
    ...overrides,
  };
}

async function createBottle(redis, overrides = {}, { headers = {}, env = TEST_ENV } = {}) {
  const res = await invoke(
    bottlesHandler,
    createRequest({
      method: "POST",
      headers: { "x-forwarded-for": "203.0.113.10", ...headers },
      body: JSON.stringify(validBottleBody(overrides)),
    }),
    TEST_OPTIONS(redis, env),
  );
  assert.equal(res.statusCode, 201, res.body);
  return { res, payload: JSON.parse(res.body) };
}

test("getBottleCreateRateLimit uses defaults and validates optional environment overrides", () => {
  assert.deepEqual(getBottleCreateRateLimit({}), {
    limit: BOTTLE_CREATE_RATE_LIMIT.limit,
    windowSeconds: BOTTLE_CREATE_RATE_LIMIT.windowSeconds,
  });
  assert.deepEqual(
    getBottleCreateRateLimit({
      WAVELY_BOTTLE_CREATE_LIMIT: "3",
      WAVELY_BOTTLE_CREATE_WINDOW_SECONDS: "15",
    }),
    { limit: 3, windowSeconds: 15 },
  );
  assert.deepEqual(
    getBottleCreateRateLimit({
      WAVELY_BOTTLE_CREATE_LIMIT: "0",
      WAVELY_BOTTLE_CREATE_WINDOW_SECONDS: "not-a-number",
    }),
    {
      limit: BOTTLE_CREATE_RATE_LIMIT.limit,
      windowSeconds: BOTTLE_CREATE_RATE_LIMIT.windowSeconds,
    },
  );
});

test("bottles API rejects unsupported methods with 405 and Allow", async () => {
  const res = await invoke(bottlesHandler, createRequest({ method: "PUT" }));
  const payload = JSON.parse(res.body);

  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.allow, "GET, POST, PATCH, DELETE");
  assert.equal(payload.error, "method_not_allowed");
  assert.deepEqual(payload.allowed, ["GET", "POST", "PATCH", "DELETE"]);
});

test("messages API rejects unsupported methods with 405 and Allow", async () => {
  const res = await invoke(messagesHandler, createRequest({ method: "PUT" }));
  const payload = JSON.parse(res.body);

  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.allow, "GET, POST, PATCH, DELETE");
  assert.equal(payload.error, "method_not_allowed");
});

test("POST creates a bottle, returns the owner key once, and stores only its hash", async () => {
  const redis = createMockRedis();
  const { res, payload } = await createBottle(redis);

  assert.equal(res.statusCode, 201);
  assert.equal(res.headers["content-type"], "application/json; charset=utf-8");
  assert.equal(res.headers["cache-control"], "no-store");
  assert.equal(res.headers["x-content-type-options"], "nosniff");
  assert.equal(payload.success, true);
  assert.match(payload.ownerKey, /^[A-Za-z0-9_-]{43}$/);
  assert.match(payload.bottle.id, /^[A-Za-z0-9_-]{16}$/);
  assert.equal(payload.shareUrl, `/b/${payload.bottle.id}`);
  assert.equal(payload.bottle.ownerName, "Maya");
  assert.equal(payload.bottle.title, "Wishes for 2027");
  assert.equal(payload.bottle.note, "A quiet note for the year ahead.");
  assert.equal(payload.bottle.messageVisibility, "owner-only");
  assert.equal(payload.bottle.acceptingMessages, true);
  assert.equal(payload.bottle.messageCount, 0);
  assert.equal(payload.bottle.createdAt, "2026-12-29T10:00:00.000Z");
  assert.equal(payload.bottle.updatedAt, "2026-12-29T10:00:00.000Z");
  assert.equal("ownerKeyHash" in payload.bottle, false);
  assert.equal("ownerKeyHash" in payload, false);
  assert.equal(JSON.stringify(payload).includes(hashOwnerKey(payload.ownerKey)), false);
  assert.equal(JSON.stringify(payload).includes(payload.ownerKey), true);

  const stored = redis.getHash(`bottle:${payload.bottle.id}`);
  assert.equal(stored.ownerKeyHash, hashOwnerKey(payload.ownerKey));
  assert.equal(JSON.stringify(stored).includes(payload.ownerKey), false);
  assert.equal(stored.note, "A quiet note for the year ahead.");
  assert.equal(stored.messageVisibility, "owner-only");
  assert.equal(stored.acceptingMessages, "1");
  assert.equal(stored.messageCount, "0");
  assert.equal(redis.hashes.has(`bottle:${payload.bottle.id}:messages`), false);

  assert.equal(redis.calls.length, 4);
  assert.equal(redis.calls[0].url, "https://example.upstash.io/pipeline");
  assert.deepEqual(redis.calls[0].body[0], [
    "INCR",
    `ratelimit:bottle-create:${hashIdentifier("203.0.113.10")}`,
  ]);
  assert.deepEqual(redis.calls[0].body[1], [
    "TTL",
    `ratelimit:bottle-create:${hashIdentifier("203.0.113.10")}`,
  ]);
  assert.equal(redis.calls[0].body[0][1].includes("203.0.113.10"), false);
  assert.equal(redis.calls[1].body[0], "EXPIRE");
  assert.equal(redis.calls[1].body[2], "60");
  assert.deepEqual(redis.calls[2].body, [
    "HSETNX",
    `bottle:${payload.bottle.id}`,
    "id",
    payload.bottle.id,
  ]);
  assert.equal(redis.calls[3].body[0], "HSET");
  assert.equal(redis.calls[3].body[1], `bottle:${payload.bottle.id}`);
});

test("POST validates JSON bodies and rejects malformed or oversized payloads before Redis", async () => {
  const redis = createMockRedis();
  const options = TEST_OPTIONS(redis);

  const missingFields = await invoke(
    bottlesHandler,
    createRequest({ method: "POST", body: JSON.stringify({ ownerName: " ", title: "x".repeat(71), extra: true }) }),
    options,
  );
  const missingPayload = JSON.parse(missingFields.body);
  assert.equal(missingFields.statusCode, 400);
  assert.equal(missingPayload.error, "validation_error");
  assert.ok(missingPayload.details.some((entry) => entry.field === "ownerName"));
  assert.ok(missingPayload.details.some((entry) => entry.field === "title"));
  assert.ok(missingPayload.details.some((entry) => entry.field === "extra"));
  assert.equal(redis.calls.length, 0);

  const invalidJson = await invoke(
    bottlesHandler,
    createRequest({ method: "POST", body: "{not json" }),
    options,
  );
  assert.equal(invalidJson.statusCode, 400);
  assert.equal(JSON.parse(invalidJson.body).error, "invalid_json");

  const emptyBody = await invoke(
    bottlesHandler,
    createRequest({ method: "POST", body: "   " }),
    options,
  );
  assert.equal(emptyBody.statusCode, 400);
  assert.equal(JSON.parse(emptyBody.body).error, "invalid_request");

  const nonObject = await invoke(
    bottlesHandler,
    createRequest({ method: "POST", body: JSON.stringify(["not", "an", "object"]) }),
    options,
  );
  assert.equal(nonObject.statusCode, 400);
  assert.equal(JSON.parse(nonObject.body).error, "validation_error");

  const oversized = await invoke(
    bottlesHandler,
    createRequest({ method: "POST", body: "x".repeat(16 * 1024 + 1) }),
    options,
  );
  assert.equal(oversized.statusCode, 413);
  assert.equal(JSON.parse(oversized.body).error, "payload_too_large");

  const oversizedBuffer = await invoke(
    bottlesHandler,
    createRequest({ method: "POST", body: Buffer.alloc(16 * 1024 + 1, 97) }),
    options,
  );
  assert.equal(oversizedBuffer.statusCode, 413);
  assert.equal(JSON.parse(oversizedBuffer.body).error, "payload_too_large");

  const oversizedHeader = await invoke(
    bottlesHandler,
    createRequest({
      method: "POST",
      headers: { "content-length": String(16 * 1024 + 1) },
      body: "",
    }),
    options,
  );
  assert.equal(oversizedHeader.statusCode, 413);
  assert.equal(JSON.parse(oversizedHeader.body).error, "payload_too_large");
  assert.equal(redis.calls.length, 0);
});

test("POST returns 429 with Retry-After once the client limit is exceeded", async () => {
  const redis = createMockRedis();
  const env = {
    ...TEST_ENV,
    WAVELY_BOTTLE_CREATE_LIMIT: "2",
    WAVELY_BOTTLE_CREATE_WINDOW_SECONDS: "60",
  };

  await createBottle(redis, {}, { env, headers: { "x-forwarded-for": "198.51.100.7" } });
  await createBottle(redis, {}, { env, headers: { "x-forwarded-for": "198.51.100.7" } });
  const before = redis.hashes.size;

  const limited = await invoke(
    bottlesHandler,
    createRequest({
      method: "POST",
      headers: { "x-forwarded-for": "198.51.100.7" },
      body: JSON.stringify(validBottleBody()),
    }),
    TEST_OPTIONS(redis, env),
  );
  const payload = JSON.parse(limited.body);

  assert.equal(limited.statusCode, 429);
  assert.equal(payload.error, "rate_limited");
  assert.match(payload.message, /Too many bottles/);
  assert.ok(Number.isInteger(payload.retryAfter) && payload.retryAfter >= 1 && payload.retryAfter <= 60);
  assert.equal(limited.headers["retry-after"], String(payload.retryAfter));
  assert.equal(redis.hashes.size, before);

  const otherClient = await createBottle(redis, {}, {
    env,
    headers: { "x-forwarded-for": "198.51.100.8" },
  });
  assert.equal(otherClient.res.statusCode, 201);
});

test("POST maps missing storage configuration and Redis failures to 503 storage_unavailable", async () => {
  const unconfigured = await invoke(
    bottlesHandler,
    createRequest({ method: "POST", body: JSON.stringify(validBottleBody()) }),
    { env: {}, fetchImpl: async () => { throw new Error("should not be called"); }, now: FIXED_NOW },
  );
  assert.equal(unconfigured.statusCode, 503);
  assert.equal(JSON.parse(unconfigured.body).error, "storage_unavailable");
  assert.equal(unconfigured.body.includes("UPSTASH"), false);

  const redis = createMockRedis();
  const networkFailure = await invoke(
    bottlesHandler,
    createRequest({ method: "POST", body: JSON.stringify(validBottleBody()) }),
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

  let failedHset = false;
  const failingFetch = async (url, init) => {
    const body = JSON.parse(init.body);
    if (body[0] === "HSET" && !failedHset) {
      failedHset = true;
      return {
        ok: false,
        status: 500,
        async text() {
          return JSON.stringify({ error: "simulated Redis write failure" });
        },
      };
    }
    return redis.fetchImpl(url, init);
  };
  const writeFailure = await invoke(
    bottlesHandler,
    createRequest({ method: "POST", body: JSON.stringify(validBottleBody()) }),
    { env: TEST_ENV, fetchImpl: failingFetch, now: FIXED_NOW },
  );
  assert.equal(writeFailure.statusCode, 503);
  assert.equal(JSON.parse(writeFailure.body).error, "storage_unavailable");
  assert.equal(failedHset, true);
  assert.equal(redis.hashes.size, 0);
});

test("GET returns public bottles without private notes or owner hashes", async () => {
  const redis = createMockRedis();
  const { payload: created } = await createBottle(redis);
  const id = created.bottle.id;

  const publicOwnerOnly = await invoke(
    bottlesHandler,
    createRequest({ method: "GET", query: { id } }),
    TEST_OPTIONS(redis),
  );
  const publicPayload = JSON.parse(publicOwnerOnly.body);

  assert.equal(publicOwnerOnly.statusCode, 200);
  assert.equal(publicPayload.success, true);
  assert.equal(publicPayload.authorized, false);
  assert.equal(publicPayload.shareUrl, `/b/${id}`);
  assert.equal(publicPayload.bottle.id, id);
  assert.equal(publicPayload.bottle.ownerName, "Maya");
  assert.equal(publicPayload.bottle.title, "Wishes for 2027");
  assert.equal("note" in publicPayload.bottle, false);
  assert.equal("ownerKeyHash" in publicPayload.bottle, false);
  assert.equal(JSON.stringify(publicPayload).includes("ownerKeyHash"), false);
  assert.equal(JSON.stringify(publicPayload).includes("A quiet note"), false);
  assert.equal(publicPayload.bottle.messageCount, 0);

  const patchRes = await invoke(
    bottlesHandler,
    createRequest({
      method: "PATCH",
      query: { id },
      headers: { authorization: `Bearer ${created.ownerKey}` },
      body: JSON.stringify({ messageVisibility: "link-access" }),
    }),
    TEST_OPTIONS(redis),
  );
  assert.equal(patchRes.statusCode, 200, patchRes.body);

  const publicLinkAccess = await invoke(
    bottlesHandler,
    createRequest({ method: "GET", query: { id } }),
    TEST_OPTIONS(redis),
  );
  const linkPayload = JSON.parse(publicLinkAccess.body);
  assert.equal(publicLinkAccess.statusCode, 200);
  assert.equal(linkPayload.authorized, false);
  assert.equal(linkPayload.bottle.messageVisibility, "link-access");
  assert.equal(linkPayload.bottle.note, "A quiet note for the year ahead.");
  assert.equal(JSON.stringify(linkPayload).includes("ownerKeyHash"), false);
});

test("GET with an owner key returns the owner view and rejects invalid keys", async () => {
  const redis = createMockRedis();
  const { payload: created } = await createBottle(redis);
  const id = created.bottle.id;

  const ownerRes = await invoke(
    bottlesHandler,
    createRequest({
      method: "GET",
      query: { id },
      headers: { authorization: `Bearer ${created.ownerKey}` },
    }),
    TEST_OPTIONS(redis),
  );
  const ownerPayload = JSON.parse(ownerRes.body);
  assert.equal(ownerRes.statusCode, 200);
  assert.equal(ownerPayload.authorized, true);
  assert.equal(ownerPayload.bottle.note, "A quiet note for the year ahead.");
  assert.equal(ownerPayload.shareUrl, `/b/${id}`);
  assert.equal("ownerKeyHash" in ownerPayload.bottle, false);
  assert.equal(JSON.stringify(ownerPayload).includes("ownerKeyHash"), false);

  for (const authorization of [
    `Bearer ${"x".repeat(43)}`,
    "Bearer not-valid",
    "Basic abc",
    "Bearer ",
  ]) {
    const badRes = await invoke(
      bottlesHandler,
      createRequest({
        method: "GET",
        query: { id },
        headers: { authorization },
      }),
      TEST_OPTIONS(redis),
    );
    assert.equal(badRes.statusCode, 401, authorization);
    assert.equal(JSON.parse(badRes.body).error, "unauthorized");
    assert.equal(badRes.body.includes(created.ownerKey), false);
  }
});

test("GET handles invalid IDs, missing bottles, and storage failures", async () => {
  const redis = createMockRedis();
  const options = TEST_OPTIONS(redis);

  const invalid = await invoke(
    bottlesHandler,
    createRequest({ method: "GET", query: { id: "short" } }),
    options,
  );
  assert.equal(invalid.statusCode, 400);
  assert.equal(JSON.parse(invalid.body).error, "validation_error");

  const missingId = await invoke(bottlesHandler, createRequest({ method: "GET" }), options);
  assert.equal(missingId.statusCode, 400);
  assert.equal(JSON.parse(missingId.body).error, "validation_error");

  const missing = await invoke(
    bottlesHandler,
    createRequest({ method: "GET", query: { id: "MissingBottle123" } }),
    options,
  );
  assert.equal(missing.statusCode, 404);
  assert.equal(JSON.parse(missing.body).error, "not_found");

  const unconfigured = await invoke(
    bottlesHandler,
    createRequest({ method: "GET", query: { id: "AbCdEfGhIjKlMnOp" } }),
    { env: {}, fetchImpl: async () => { throw new Error("should not be called"); } },
  );
  assert.equal(unconfigured.statusCode, 503);
  assert.equal(JSON.parse(unconfigured.body).error, "storage_unavailable");

  const redisFailure = await invoke(
    bottlesHandler,
    createRequest({ method: "GET", query: { id: "AbCdEfGhIjKlMnOp" } }),
    {
      env: TEST_ENV,
      fetchImpl: async () => {
        throw new Error("network down");
      },
    },
  );
  assert.equal(redisFailure.statusCode, 503);
  assert.equal(JSON.parse(redisFailure.body).error, "storage_unavailable");
});

test("PATCH updates owner metadata, merges appearance, and enforces owner authorization", async () => {
  const redis = createMockRedis();
  const { payload: created } = await createBottle(redis);
  const id = created.bottle.id;
  const options = TEST_OPTIONS(redis);
  const updateBody = {
    ownerName: "Maya Chen",
    title: "A Brighter 2027",
    note: "An updated note.",
    appearance: { color: "crystal-clear", decoration: "minimalist" },
    messageVisibility: "link-access",
    acceptingMessages: false,
  };

  const noAuth = await invoke(
    bottlesHandler,
    createRequest({ method: "PATCH", query: { id }, body: JSON.stringify(updateBody) }),
    options,
  );
  assert.equal(noAuth.statusCode, 401);
  assert.equal(JSON.parse(noAuth.body).error, "unauthorized");

  const wrongKey = await invoke(
    bottlesHandler,
    createRequest({
      method: "PATCH",
      query: { id },
      headers: { authorization: `Bearer ${"x".repeat(43)}` },
      body: JSON.stringify(updateBody),
    }),
    options,
  );
  assert.equal(wrongKey.statusCode, 401);
  assert.equal(JSON.parse(wrongKey.body).error, "unauthorized");
  assert.equal(redis.getHash(`bottle:${id}`).title, "Wishes for 2027");

  const updated = await invoke(
    bottlesHandler,
    createRequest({
      method: "PATCH",
      query: { id },
      headers: { authorization: `Bearer ${created.ownerKey}` },
      body: JSON.stringify(updateBody),
    }),
    options,
  );
  const payload = JSON.parse(updated.body);
  assert.equal(updated.statusCode, 200, updated.body);
  assert.equal(payload.success, true);
  assert.equal(payload.shareUrl, `/b/${id}`);
  assert.equal(payload.bottle.ownerName, "Maya Chen");
  assert.equal(payload.bottle.title, "A Brighter 2027");
  assert.equal(payload.bottle.note, "An updated note.");
  assert.equal(payload.bottle.messageVisibility, "link-access");
  assert.equal(payload.bottle.acceptingMessages, false);
  assert.deepEqual(payload.bottle.appearance, {
    color: "crystal-clear",
    stopper: "classic-cork",
    decoration: "minimalist",
    background: "golden-celebration",
  });
  assert.equal("ownerKeyHash" in payload.bottle, false);
  assert.equal(JSON.stringify(payload).includes("ownerKeyHash"), false);

  const stored = redis.getHash(`bottle:${id}`);
  assert.equal(stored.title, "A Brighter 2027");
  assert.equal(stored.note, "An updated note.");
  assert.equal(stored.acceptingMessages, "0");
  assert.equal(stored.messageVisibility, "link-access");
  assert.deepEqual(JSON.parse(stored.appearance), payload.bottle.appearance);
  assert.equal(stored.ownerKeyHash, hashOwnerKey(created.ownerKey));

  const emptyUpdate = await invoke(
    bottlesHandler,
    createRequest({
      method: "PATCH",
      query: { id },
      headers: { authorization: `Bearer ${created.ownerKey}` },
      body: JSON.stringify({}),
    }),
    options,
  );
  assert.equal(emptyUpdate.statusCode, 400);
  assert.equal(JSON.parse(emptyUpdate.body).error, "validation_error");

  const unknownField = await invoke(
    bottlesHandler,
    createRequest({
      method: "PATCH",
      query: { id },
      headers: { authorization: `Bearer ${created.ownerKey}` },
      body: JSON.stringify({ ownerKeyHash: "nope" }),
    }),
    options,
  );
  assert.equal(unknownField.statusCode, 400);
  assert.equal(JSON.parse(unknownField.body).error, "validation_error");

  const missing = await invoke(
    bottlesHandler,
    createRequest({
      method: "PATCH",
      query: { id: "MissingBottle123" },
      headers: { authorization: `Bearer ${created.ownerKey}` },
      body: JSON.stringify({ title: "Hello" }),
    }),
    options,
  );
  assert.equal(missing.statusCode, 404);
  assert.equal(JSON.parse(missing.body).error, "not_found");

  const invalidId = await invoke(
    bottlesHandler,
    createRequest({
      method: "PATCH",
      query: { id: "bad" },
      headers: { authorization: `Bearer ${created.ownerKey}` },
      body: JSON.stringify({ title: "Hello" }),
    }),
    options,
  );
  assert.equal(invalidId.statusCode, 400);
  assert.equal(JSON.parse(invalidId.body).error, "validation_error");
});

test("DELETE requires the owner key, returns 204, and removes the bottle", async () => {
  const redis = createMockRedis();
  const { payload: created } = await createBottle(redis);
  const id = created.bottle.id;
  const options = TEST_OPTIONS(redis);

  const noAuth = await invoke(
    bottlesHandler,
    createRequest({ method: "DELETE", query: { id } }),
    options,
  );
  assert.equal(noAuth.statusCode, 401);

  const wrongKey = await invoke(
    bottlesHandler,
    createRequest({
      method: "DELETE",
      query: { id },
      headers: { authorization: `Bearer ${"x".repeat(43)}` },
    }),
    options,
  );
  assert.equal(wrongKey.statusCode, 401);
  assert.ok(redis.hashes.has(`bottle:${id}`));

  const deleted = await invoke(
    bottlesHandler,
    createRequest({
      method: "DELETE",
      query: { id },
      headers: { authorization: `Bearer ${created.ownerKey}` },
    }),
    options,
  );
  assert.equal(deleted.statusCode, 204);
  assert.equal(deleted.body, "");
  assert.equal(deleted.headers["cache-control"], "no-store");
  assert.equal(deleted.headers["x-content-type-options"], "nosniff");
  assert.equal(redis.hashes.has(`bottle:${id}`), false);
  assert.deepEqual(redis.calls.at(-1).body, ["DEL", `bottle:${id}`, `bottle:${id}:messages`]);

  const secondDelete = await invoke(
    bottlesHandler,
    createRequest({
      method: "DELETE",
      query: { id },
      headers: { authorization: `Bearer ${created.ownerKey}` },
    }),
    options,
  );
  assert.equal(secondDelete.statusCode, 404);
  assert.equal(JSON.parse(secondDelete.body).error, "not_found");

  const missingNoAuth = await invoke(
    bottlesHandler,
    createRequest({ method: "DELETE", query: { id: "MissingBottle123" } }),
    options,
  );
  assert.equal(missingNoAuth.statusCode, 401);

  const invalidId = await invoke(
    bottlesHandler,
    createRequest({
      method: "DELETE",
      query: { id: "bad" },
      headers: { authorization: `Bearer ${created.ownerKey}` },
    }),
    options,
  );
  assert.equal(invalidId.statusCode, 400);
});

test("DELETE maps Redis failures to 503 storage_unavailable", async () => {
  const redis = createMockRedis();
  const { payload: created } = await createBottle(redis);
  const id = created.bottle.id;
  const failingFetch = async (url, init) => {
    const body = JSON.parse(init.body);
    if (body[0] === "DEL") {
      return {
        ok: false,
        status: 500,
        async text() {
          return JSON.stringify({ error: "simulated Redis delete failure" });
        },
      };
    }
    return redis.fetchImpl(url, init);
  };
  const res = await invoke(
    bottlesHandler,
    createRequest({
      method: "DELETE",
      query: { id },
      headers: { authorization: `Bearer ${created.ownerKey}` },
    }),
    { env: TEST_ENV, fetchImpl: failingFetch, now: FIXED_NOW },
  );
  assert.equal(res.statusCode, 503);
  assert.equal(JSON.parse(res.body).error, "storage_unavailable");
  assert.ok(redis.hashes.has(`bottle:${id}`));
});

async function seedBottle(redis, overrides = {}, { id = "AbCdEfGhIjKlMnOp", ownerKey = "k".repeat(43) } = {}) {
  return createBottleRecord(
    {
      ownerName: "Maya",
      title: "Wishes for 2027",
      note: "Private note for the owner.",
      appearance: {
        color: "ocean-blue",
        stopper: "golden-cap",
        decoration: "golden-stars",
        background: "midnight-ocean",
      },
      messageVisibility: "owner-only",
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
}

test("page API renders a dynamic bottle page with escaped metadata and no private data", async () => {
  const redis = createMockRedis();
  const id = "AbCdEfGhIjKlMnOp";
  const ownerKey = "k".repeat(43);
  const { record } = await seedBottle(
    redis,
    {
      ownerName: 'Maya & "Co" <x>',
      title: "<script>alert(1)</script> & 2027",
      note: "PRIVATE_NOTE_SHOULD_NOT_APPEAR",
      messageVisibility: "owner-only",
    },
    { id, ownerKey },
  );

  const res = await invoke(
    pageHandler,
    createRequest({
      method: "GET",
      query: { id },
      headers: { host: "wavely.example", "x-forwarded-proto": "https" },
    }),
    { env: TEST_ENV, fetchImpl: redis.fetchImpl },
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.headers["content-type"], "text/html; charset=utf-8");
  assert.equal(res.headers["cache-control"], "no-store");
  assert.equal(res.headers["x-content-type-options"], "nosniff");
  assert.equal(res.headers["x-robots-tag"], undefined);

  const html = res.body;
  assert.match(html, /<title>Maya &amp; &quot;Co&quot; &lt;x&gt;&#39;s New Year 2027 Bottle \| WAVELY<\/title>/);
  assert.match(html, /<meta property="og:title" content="Maya &amp; &quot;Co&quot; &lt;x&gt;&#39;s New Year 2027 Bottle \| WAVELY">/);
  assert.match(html, /<meta name="description" content="&quot;&lt;script&gt;alert\(1\)&lt;\/script&gt; &amp; 2027&quot; - Leave a little wish inside Maya &amp; &quot;Co&quot; &lt;x&gt;&#39;s New Year 2027 bottle\.">/);
  assert.match(html, /<meta property="og:description"/);
  assert.match(html, /<meta name="twitter:card" content="summary_large_image">/);
  assert.match(html, /<link rel="canonical" href="https:\/\/wavely\.example\/b\/AbCdEfGhIjKlMnOp">/);
  assert.match(html, /<meta property="og:url" content="https:\/\/wavely\.example\/b\/AbCdEfGhIjKlMnOp">/);
  assert.match(html, /<meta property="og:image" content="https:\/\/wavely\.example\/assets\/images\/og-wavely\.png">/);
  assert.match(html, /<meta property="og:image:width" content="1200">/);
  assert.match(html, /<meta property="og:image:height" content="630">/);
  assert.match(html, /<body data-view="bottle" data-bottle-id="AbCdEfGhIjKlMnOp">/);
  assert.match(html, /<section class="view" id="view-bottle" data-view="bottle"/);
  assert.match(html, /<link rel="stylesheet" href="\/style\.css">/);
  assert.match(html, /<script type="module" src="\/app\.js"><\/script>/);
  assert.match(html, /id="share-dialog"/);
  assert.match(html, /id="privacy-dialog"/);
  assert.match(html, /id="preview-dialog"/);
  assert.match(html, /id="owner-key-dialog"/);
  assert.match(html, /id="confirm-dialog"/);
  assert.match(html, /id="share-link-note"/);
  assert.match(html, /id="owner-key-form"/);

  assert.equal(html.includes("PRIVATE_NOTE_SHOULD_NOT_APPEAR"), false);
  assert.equal(html.includes("<script>alert(1)</script>"), false);
  assert.equal(html.includes("ownerKeyHash"), false);
  assert.equal(html.includes(record.ownerKeyHash), false);
  assert.equal(html.includes(ownerKey), false);
});

test("page API never server-renders a link-access note into the HTML shell", async () => {
  const redis = createMockRedis();
  const id = "LinkAccess123456";
  await seedBottle(
    redis,
    {
      note: "PUBLIC_NOTE_STILL_NOT_IN_HTML",
      messageVisibility: "link-access",
    },
    { id },
  );

  const res = await invoke(
    pageHandler,
    createRequest({
      method: "GET",
      query: { id },
      headers: { host: "wavely.example" },
    }),
    { env: TEST_ENV, fetchImpl: redis.fetchImpl },
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.includes("PUBLIC_NOTE_STILL_NOT_IN_HTML"), false);
  assert.match(res.body, /data-bottle-id="LinkAccess123456"/);
});

test("page API accepts the bottle id from the request URL query string", async () => {
  const redis = createMockRedis();
  const id = "UrlQueryBottle12";
  await seedBottle(redis, {}, { id });

  const res = await invoke(
    pageHandler,
    createRequest({
      method: "GET",
      url: `/api/page?id=${id}`,
      headers: { host: "wavely.example", "x-forwarded-proto": "https" },
    }),
    { env: TEST_ENV, fetchImpl: redis.fetchImpl },
  );

  assert.equal(res.statusCode, 200);
  assert.match(res.body, /data-bottle-id="UrlQueryBottle12"/);
});

test("page API returns 404 unavailable HTML for invalid, missing, or unsafe bottle IDs", async () => {
  const redis = createMockRedis();
  const options = { env: TEST_ENV, fetchImpl: redis.fetchImpl };

  for (const query of [{}, { id: "short" }, { id: "AbCdEfGhIjKlMnOp!" }, { id: "../admin" }]) {
    const res = await invoke(
      pageHandler,
      createRequest({ method: "GET", query, headers: { host: "wavely.example" } }),
      options,
    );
    assert.equal(res.statusCode, 404, JSON.stringify(query));
    assert.equal(res.headers["content-type"], "text/html; charset=utf-8");
    assert.equal(res.headers["x-robots-tag"], "noindex");
    assert.match(res.body, /<meta name="robots" content="noindex">/);
    assert.match(res.body, /This bottle has drifted out of reach\./);
    assert.match(res.body, /href="\/"/);
    assert.match(res.body, /href="\/#\/create"/);
    assert.doesNotMatch(res.body, /<script/i);
  }
  assert.equal(redis.calls.length, 0);

  const missing = await invoke(
    pageHandler,
    createRequest({
      method: "GET",
      query: { id: "MissingBottle123" },
      headers: { host: "wavely.example" },
    }),
    options,
  );
  assert.equal(missing.statusCode, 404);
  assert.equal(missing.headers["x-robots-tag"], "noindex");
  assert.match(missing.body, /This bottle has drifted out of reach\./);
  assert.equal(redis.calls.length, 1);
});

test("page API returns 503 unavailable HTML when storage is unconfigured or fails", async () => {
  const unconfigured = await invoke(
    pageHandler,
    createRequest({
      method: "GET",
      query: { id: "AbCdEfGhIjKlMnOp" },
      headers: { host: "wavely.example" },
    }),
    { env: {}, fetchImpl: async () => { throw new Error("should not be called"); } },
  );
  assert.equal(unconfigured.statusCode, 503);
  assert.equal(unconfigured.headers["x-robots-tag"], "noindex");
  assert.equal(unconfigured.headers["retry-after"], "30");
  assert.match(unconfigured.body, /The tide is out for a moment\./);
  assert.match(unconfigured.body, /<meta name="robots" content="noindex">/);
  assert.doesNotMatch(unconfigured.body, /<script/i);
  assert.equal(unconfigured.body.includes("UPSTASH"), false);

  const failing = await invoke(
    pageHandler,
    createRequest({
      method: "GET",
      query: { id: "AbCdEfGhIjKlMnOp" },
      headers: { host: "wavely.example" },
    }),
    {
      env: TEST_ENV,
      fetchImpl: async () => {
        throw new Error("network down");
      },
    },
  );
  assert.equal(failing.statusCode, 503);
  assert.equal(failing.headers["x-robots-tag"], "noindex");
  assert.match(failing.body, /The tide is out for a moment\./);
  assert.equal(failing.body.includes("network down"), false);
});

test("page API rejects non-GET methods", async () => {
  for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
    const res = await invoke(pageHandler, createRequest({ method }));
    const payload = JSON.parse(res.body);
    assert.equal(res.statusCode, 405);
    assert.equal(res.headers.allow, "GET");
    assert.equal(payload.error, "method_not_allowed");
  }
});

test("Phase 5 owner editing preserves protected data and enforces privacy, pause, and atomic deletion", async () => {
  const redis = createMockRedis();
  const { payload: created } = await createBottle(redis);
  const id = created.bottle.id;
  const ownerKey = created.ownerKey;
  const options = TEST_OPTIONS(redis);
  const messagesKey = `bottle:${id}:messages`;

  const createMessage = (content, ip = "203.0.113.11") =>
    invoke(
      messagesHandler,
      createRequest({
        method: "POST",
        query: { bottle: id },
        headers: { "content-type": "application/json", "x-forwarded-for": ip },
        body: JSON.stringify({
          senderName: "Maya",
          facebookUrl: "https://www.facebook.com/maya.profile",
          instagramUrl: "https://www.instagram.com/maya.profile/",
          content,
          category: "new-beginnings",
          appearance: "classic",
          consent: true,
        }),
      }),
      options,
    );

  const firstMessage = await createMessage("A wish to keep.");
  assert.equal(firstMessage.statusCode, 201, firstMessage.body);
  const message = JSON.parse(firstMessage.body).message;
  const initialHash = redis.getHash(`bottle:${id}`);
  const initialMessages = redis.getHash(messagesKey);

  const edited = await invoke(
    bottlesHandler,
    createRequest({
      method: "PATCH",
      query: { id },
      headers: { authorization: `Bearer ${ownerKey}` },
      body: JSON.stringify({
        ownerName: "Maya Chen",
        title: "Edited 2027",
        note: "Updated note for visitors.",
        appearance: {
          color: "champagne-gold",
          stopper: "silver-cap",
          decoration: "small-ribbons",
          background: "moonlit-waves",
        },
      }),
    }),
    options,
  );
  assert.equal(edited.statusCode, 200, edited.body);
  const editedBottle = JSON.parse(edited.body).bottle;
  assert.equal(editedBottle.id, id);
  assert.equal(editedBottle.ownerName, "Maya Chen");
  assert.equal(editedBottle.title, "Edited 2027");
  assert.equal(editedBottle.note, "Updated note for visitors.");
  assert.equal(editedBottle.createdAt, initialHash.createdAt);
  assert.equal(editedBottle.messageCount, 1);
  assert.equal("ownerKeyHash" in editedBottle, false);

  const afterEdit = redis.getHash(`bottle:${id}`);
  assert.equal(afterEdit.ownerKeyHash, initialHash.ownerKeyHash);
  assert.equal(afterEdit.createdAt, initialHash.createdAt);
  assert.equal(afterEdit.messageCount, "1");
  assert.deepEqual(redis.getHash(messagesKey), initialMessages);

  const protectedUpdate = await invoke(
    bottlesHandler,
    createRequest({
      method: "PATCH",
      query: { id },
      headers: { authorization: `Bearer ${ownerKey}` },
      body: JSON.stringify({
        id: "OtherBottle12345",
        ownerKeyHash: "replaced",
        createdAt: "2020-01-01T00:00:00.000Z",
        messageCount: 99,
        messages: "overwrite",
      }),
    }),
    options,
  );
  assert.equal(protectedUpdate.statusCode, 400);
  const unchanged = redis.getHash(`bottle:${id}`);
  assert.equal(unchanged.id, id);
  assert.equal(unchanged.ownerKeyHash, initialHash.ownerKeyHash);
  assert.equal(unchanged.createdAt, initialHash.createdAt);
  assert.equal(unchanged.messageCount, "1");
  assert.deepEqual(redis.getHash(messagesKey), initialMessages);

  const privateMessages = await invoke(
    messagesHandler,
    createRequest({ method: "GET", query: { bottle: id } }),
    options,
  );
  assert.equal(privateMessages.statusCode, 403);
  assert.equal(JSON.parse(privateMessages.body).error, "messages_private");
  assert.equal(privateMessages.body.includes("A wish to keep."), false);

  const makeLinkAccess = await invoke(
    bottlesHandler,
    createRequest({
      method: "PATCH",
      query: { id },
      headers: { authorization: `Bearer ${ownerKey}` },
      body: JSON.stringify({ messageVisibility: "link-access" }),
    }),
    options,
  );
  assert.equal(makeLinkAccess.statusCode, 200, makeLinkAccess.body);
  assert.equal(JSON.parse(makeLinkAccess.body).bottle.messageVisibility, "link-access");

  const publicMessages = await invoke(
    messagesHandler,
    createRequest({ method: "GET", query: { bottle: id } }),
    options,
  );
  assert.equal(publicMessages.statusCode, 200, publicMessages.body);
  assert.equal(publicMessages.headers["cache-control"], "no-store");
  assert.match(publicMessages.headers.vary ?? "", /Authorization/);
  const publicPayload = JSON.parse(publicMessages.body);
  assert.equal(publicPayload.authorized, false);
  assert.equal(publicPayload.messages.length, 1);
  assert.equal(publicPayload.messages[0].id, message.id);
  assert.equal(publicPayload.messages[0].content, "A wish to keep.");
  assert.equal(publicPayload.messages[0].facebookUrl, "https://www.facebook.com/maya.profile");
  assert.equal(publicPayload.messages[0].instagramUrl, "https://www.instagram.com/maya.profile/");
  assert.equal("isRead" in publicPayload.messages[0], false);
  assert.equal("isSaved" in publicPayload.messages[0], false);

  const pause = await invoke(
    bottlesHandler,
    createRequest({
      method: "PATCH",
      query: { id },
      headers: { authorization: `Bearer ${ownerKey}` },
      body: JSON.stringify({ acceptingMessages: false }),
    }),
    options,
  );
  assert.equal(pause.statusCode, 200, pause.body);
  assert.equal(JSON.parse(pause.body).bottle.acceptingMessages, false);

  const pausedPost = await createMessage("Should be rejected.", "203.0.113.12");
  assert.equal(pausedPost.statusCode, 403);
  assert.equal(JSON.parse(pausedPost.body).error, "messages_paused");
  assert.equal(redis.getHash(`bottle:${id}`).messageCount, "1");
  assert.equal(Object.keys(redis.getHash(messagesKey)).length, 1);

  const resume = await invoke(
    bottlesHandler,
    createRequest({
      method: "PATCH",
      query: { id },
      headers: { authorization: `Bearer ${ownerKey}` },
      body: JSON.stringify({ acceptingMessages: true }),
    }),
    options,
  );
  assert.equal(resume.statusCode, 200, resume.body);
  assert.equal(JSON.parse(resume.body).bottle.acceptingMessages, true);

  const resumedPost = await createMessage("A second wish after resuming.", "203.0.113.13");
  assert.equal(resumedPost.statusCode, 201, resumedPost.body);
  assert.equal(redis.getHash(`bottle:${id}`).messageCount, "2");

  const failedDelete = await invoke(
    bottlesHandler,
    createRequest({
      method: "DELETE",
      query: { id },
      headers: { authorization: `Bearer ${"x".repeat(43)}` },
    }),
    options,
  );
  assert.equal(failedDelete.statusCode, 401);
  assert.ok(redis.hashes.has(`bottle:${id}`));
  assert.ok(redis.hashes.has(messagesKey));
  assert.equal(Object.keys(redis.getHash(messagesKey)).length, 2);

  const deleted = await invoke(
    bottlesHandler,
    createRequest({
      method: "DELETE",
      query: { id },
      headers: { authorization: `Bearer ${ownerKey}` },
    }),
    options,
  );
  assert.equal(deleted.statusCode, 204);
  assert.equal(redis.hashes.has(`bottle:${id}`), false);
  assert.equal(redis.hashes.has(messagesKey), false);
  assert.deepEqual(redis.calls.at(-1).body, ["DEL", `bottle:${id}`, messagesKey]);

  const missingBottle = await invoke(
    bottlesHandler,
    createRequest({ method: "GET", query: { id } }),
    options,
  );
  assert.equal(missingBottle.statusCode, 404);
  const missingMessages = await invoke(
    messagesHandler,
    createRequest({ method: "GET", query: { bottle: id } }),
    options,
  );
  assert.equal(missingMessages.statusCode, 404);
});
