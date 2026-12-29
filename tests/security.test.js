import test from "node:test";
import assert from "node:assert/strict";
import {
  consumeRateLimit,
  extractBearerToken,
  generateBottleId,
  generateMessageId,
  generateOwnerKey,
  generateSecureId,
  getClientIdentifier,
  hashIdentifier,
  hashOwnerKey,
  isOwnerAuthorized,
  verifyOwnerKey,
} from "../lib/security.js";
import {
  StoreConfigError,
  StoreRequestError,
  bottleKey,
  bottleMessagesKey,
  getRedisConfig,
  isRedisConfigured,
  rateLimitKey,
  redisCommand,
  redisPipeline,
} from "../lib/store.js";

const TEST_ENV = Object.freeze({
  UPSTASH_REDIS_REST_URL: "https://example.upstash.io/",
  UPSTASH_REDIS_REST_TOKEN: "test-token",
});

function mockResponse(payload, { ok = true, status = 200 } = {}) {
  return {
    ok,
    status,
    async text() {
      return JSON.stringify(payload);
    },
  };
}

test("secure IDs are URL-safe, correctly sized, and non-sequential", () => {
  const bottleIds = new Set();
  const messageIds = new Set();

  for (let index = 0; index < 100; index += 1) {
    const bottleId = generateBottleId();
    const messageId = generateMessageId();
    assert.match(bottleId, /^[A-Za-z0-9_-]{16}$/);
    assert.match(messageId, /^[A-Za-z0-9_-]{16}$/);
    bottleIds.add(bottleId);
    messageIds.add(messageId);
  }

  assert.equal(bottleIds.size, 100);
  assert.equal(messageIds.size, 100);
  assert.throws(() => generateSecureId(4), RangeError);
  assert.throws(() => generateSecureId(65), RangeError);
  assert.throws(() => generateSecureId(12.5), RangeError);
});

test("owner keys are 256-bit URL-safe secrets", () => {
  const keys = new Set();

  for (let index = 0; index < 50; index += 1) {
    const key = generateOwnerKey();
    assert.match(key, /^[A-Za-z0-9_-]{43}$/);
    keys.add(key);
  }

  assert.equal(keys.size, 50);
});

test("owner keys are stored as SHA-256 hashes, never as raw values", () => {
  const ownerKey = generateOwnerKey();
  const hash = hashOwnerKey(ownerKey);

  assert.match(hash, /^[a-f0-9]{64}$/);
  assert.notEqual(hash, ownerKey);
  assert.equal(hashOwnerKey(ownerKey), hash);
  assert.notEqual(hashOwnerKey(generateOwnerKey()), hash);
  assert.throws(() => hashOwnerKey(""), TypeError);
  assert.throws(() => hashOwnerKey(null), TypeError);
});

test("verifyOwnerKey accepts only the matching key and a valid stored hash", () => {
  const ownerKey = generateOwnerKey();
  const hash = hashOwnerKey(ownerKey);

  assert.equal(verifyOwnerKey(ownerKey, hash), true);
  assert.equal(verifyOwnerKey(generateOwnerKey(), hash), false);
  assert.equal(verifyOwnerKey(ownerKey, "not-a-hash"), false);
  assert.equal(verifyOwnerKey(ownerKey, hash.toUpperCase()), false);
  assert.equal(verifyOwnerKey("", hash), false);
  assert.equal(verifyOwnerKey(null, hash), false);
  assert.equal(verifyOwnerKey(ownerKey, null), false);
});

test("bearer token extraction and owner authorization work with common header shapes", () => {
  const ownerKey = generateOwnerKey();
  const hash = hashOwnerKey(ownerKey);

  assert.equal(extractBearerToken({ headers: { authorization: `Bearer ${ownerKey}` } }), ownerKey);
  assert.equal(extractBearerToken({ headers: { Authorization: `bearer ${ownerKey}` } }), ownerKey);
  assert.equal(extractBearerToken({ headers: { authorization: [`Bearer ${ownerKey}`] } }), ownerKey);
  assert.equal(extractBearerToken({ headers: { authorization: "Basic abc" } }), null);
  assert.equal(extractBearerToken({ headers: {} }), null);
  assert.equal(extractBearerToken(null), null);

  assert.equal(isOwnerAuthorized({ headers: { authorization: `Bearer ${ownerKey}` } }, hash), true);
  assert.equal(isOwnerAuthorized({ headers: { authorization: `Bearer ${generateOwnerKey()}` } }, hash), false);
  assert.equal(isOwnerAuthorized({ headers: {} }, hash), false);
});

test("client identifiers are privacy-preserving hashes of the forwarded IP", () => {
  const forwarded = getClientIdentifier({
    headers: { "x-forwarded-for": "203.0.113.10, 10.0.0.1" },
    socket: { remoteAddress: "127.0.0.1" },
  });
  const realIp = getClientIdentifier({ headers: { "x-real-ip": "203.0.113.10" } });
  const socket = getClientIdentifier({ socket: { remoteAddress: "203.0.113.10" } });
  const unknown = getClientIdentifier({ headers: {} });

  assert.match(forwarded, /^[a-f0-9]{32}$/);
  assert.equal(forwarded, hashIdentifier("203.0.113.10"));
  assert.equal(forwarded, realIp);
  assert.equal(forwarded, socket);
  assert.notEqual(forwarded, "203.0.113.10");
  assert.equal(unknown, hashIdentifier("unknown"));
  assert.throws(() => hashIdentifier("   "), TypeError);
});

test("consumeRateLimit increments a scoped key, sets expiry, and reports the decision", async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push({ url, init, body });

    if (url.endsWith("/pipeline")) {
      return mockResponse([
        { result: 1 },
        { result: -1 },
      ]);
    }
    return mockResponse({ result: 1 });
  };

  const decision = await consumeRateLimit("message:client-a", {
    limit: 5,
    windowSeconds: 60,
    env: TEST_ENV,
    fetchImpl,
    now: () => 1_700_000_000_000,
  });

  assert.deepEqual(decision, {
    allowed: true,
    count: 1,
    limit: 5,
    remaining: 4,
    resetAt: 1_700_000_060_000,
  });
  assert.equal(calls.length, 2);
  assert.equal(calls[0].url, "https://example.upstash.io/pipeline");
  assert.deepEqual(calls[0].body, [
    ["INCR", "ratelimit:message:client-a"],
    ["TTL", "ratelimit:message:client-a"],
  ]);
  assert.equal(calls[0].init.headers.Authorization, "Bearer test-token");
  assert.equal(calls[0].init.headers["Content-Type"], "application/json");
  assert.equal(calls[1].url, "https://example.upstash.io");
  assert.deepEqual(calls[1].body, ["EXPIRE", "ratelimit:message:client-a", "60"]);
});

test("consumeRateLimit blocks requests over the limit and reuses an existing TTL", async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls += 1;
    return mockResponse([
      { result: 3 },
      { result: 42 },
    ]);
  };

  const decision = await consumeRateLimit("message:client-b", {
    limit: 2,
    windowSeconds: 60,
    env: TEST_ENV,
    fetchImpl,
    now: () => 1_700_000_000_000,
  });

  assert.deepEqual(decision, {
    allowed: false,
    count: 3,
    limit: 2,
    remaining: 0,
    resetAt: 1_700_000_042_000,
  });
  assert.equal(calls, 1);
});

test("consumeRateLimit validates its arguments", async () => {
  await assert.rejects(() => consumeRateLimit("", { limit: 5, windowSeconds: 60 }), TypeError);
  await assert.rejects(() => consumeRateLimit("client", { limit: 0, windowSeconds: 60 }), TypeError);
  await assert.rejects(() => consumeRateLimit("client", { limit: 5, windowSeconds: 0 }), TypeError);
  await assert.rejects(
    () => consumeRateLimit("client", { limit: 5, windowSeconds: 60, now: 123 }),
    TypeError,
  );
});

test("Redis configuration requires HTTPS URL and token without exposing the token", () => {
  assert.deepEqual(getRedisConfig(TEST_ENV), {
    url: "https://example.upstash.io",
    token: "test-token",
  });
  assert.equal(isRedisConfigured(TEST_ENV), true);
  assert.equal(isRedisConfigured({}), false);

  assert.throws(() => getRedisConfig({}), StoreConfigError);
  assert.throws(
    () => getRedisConfig({ UPSTASH_REDIS_REST_URL: "http://example.upstash.io", UPSTASH_REDIS_REST_TOKEN: "x" }),
    StoreConfigError,
  );
  assert.throws(
    () => getRedisConfig({ UPSTASH_REDIS_REST_URL: "not a url", UPSTASH_REDIS_REST_TOKEN: "x" }),
    StoreConfigError,
  );

  try {
    getRedisConfig({ UPSTASH_REDIS_REST_URL: "https://example.upstash.io" });
  } catch (error) {
    assert.equal(error.message.includes("test-token"), false);
  }
});

test("Redis key builders follow the documented key strategy", () => {
  assert.equal(bottleKey("AbCdEfGhIjKlMnOp"), "bottle:AbCdEfGhIjKlMnOp");
  assert.equal(bottleMessagesKey("AbCdEfGhIjKlMnOp"), "bottle:AbCdEfGhIjKlMnOp:messages");
  assert.equal(rateLimitKey("message:client-a"), "ratelimit:message:client-a");
  assert.throws(() => bottleKey(""), TypeError);
  assert.throws(() => bottleMessagesKey("   "), TypeError);
  assert.throws(() => rateLimitKey(null), TypeError);
});

test("redisCommand sends a single command and returns its result", async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return mockResponse({ result: "OK" });
  };

  const result = await redisCommand(["SET", "bottle:test", "value"], {
    env: TEST_ENV,
    fetchImpl,
  });

  assert.equal(result, "OK");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://example.upstash.io");
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.headers.Authorization, "Bearer test-token");
  assert.equal(calls[0].init.body, '["SET","bottle:test","value"]');
});

test("redisCommand surfaces Upstash errors and network failures safely", async () => {
  await assert.rejects(
    () =>
      redisCommand(["GET", "missing"], {
        env: TEST_ENV,
        fetchImpl: async () => mockResponse({ error: "ERR redis failure" }),
      }),
    (error) => {
      assert.ok(error instanceof StoreRequestError);
      assert.equal(error.message, "ERR redis failure");
      return true;
    },
  );

  await assert.rejects(
    () =>
      redisCommand(["GET", "missing"], {
        env: TEST_ENV,
        fetchImpl: async () => mockResponse({ error: "Unauthorized" }, { ok: false, status: 401 }),
      }),
    (error) => {
      assert.ok(error instanceof StoreRequestError);
      assert.equal(error.status, 401);
      assert.equal(error.message, "Unauthorized");
      return true;
    },
  );

  await assert.rejects(
    () =>
      redisCommand(["GET", "missing"], {
        env: TEST_ENV,
        fetchImpl: async () => {
          throw new Error("network down");
        },
      }),
    (error) => {
      assert.ok(error instanceof StoreRequestError);
      assert.equal(error.message, "Unable to reach Upstash Redis.");
      return true;
    },
  );

  await assert.rejects(
    () =>
      redisCommand(["GET", "missing"], {
        env: TEST_ENV,
        fetchImpl: async () => ({
          ok: true,
          status: 200,
          async text() {
            return "not json";
          },
        }),
      }),
    StoreRequestError,
  );

  await assert.rejects(() => redisCommand([], { env: TEST_ENV, fetchImpl: async () => mockResponse({}) }), TypeError);
  await assert.rejects(
    () => redisCommand(["GET", { bad: true }], { env: TEST_ENV, fetchImpl: async () => mockResponse({}) }),
    TypeError,
  );
});

test("redisPipeline sends multiple commands and surfaces entry errors", async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return mockResponse([{ result: "OK" }, { result: 2 }]);
  };

  const results = await redisPipeline(
    [
      ["SET", "key", "value"],
      ["INCR", "counter"],
    ],
    { env: TEST_ENV, fetchImpl },
  );

  assert.deepEqual(results, ["OK", 2]);
  assert.equal(calls[0].url, "https://example.upstash.io/pipeline");
  assert.equal(calls[0].init.body, '[["SET","key","value"],["INCR","counter"]]');

  await assert.rejects(
    () =>
      redisPipeline([["GET", "key"]], {
        env: TEST_ENV,
        fetchImpl: async () => mockResponse([{ error: "ERR pipeline failure" }]),
      }),
    StoreRequestError,
  );

  await assert.rejects(
    () => redisPipeline([], { env: TEST_ENV, fetchImpl }),
    TypeError,
  );
});
