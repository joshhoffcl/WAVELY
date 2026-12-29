import test from "node:test";
import assert from "node:assert/strict";
import {
  BOTTLE_CREATE_MAX_ATTEMPTS,
  BottleCollisionError,
  createBottleRecord,
  deleteBottleRecord,
  getBottleRecord,
  normalizeStoredBottle,
  toOwnerBottle,
  toPublicBottle,
  updateBottleRecord,
} from "../lib/bottles.js";
import { StoreRequestError, bottleKey, bottleMessagesKey } from "../lib/store.js";
import { hashOwnerKey } from "../lib/security.js";
import { createMockRedis, TEST_ENV } from "./helpers/mock-redis.js";

const FIXED_NOW = () => new Date("2026-12-29T10:00:00.000Z");

function sampleInput(overrides = {}) {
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

test("createBottleRecord writes a complete Redis hash and returns the owner key once", async () => {
  const redis = createMockRedis();
  const fixedId = "AbCdEfGhIjKlMnOp";
  const fixedOwnerKey = "o".repeat(43);

  const result = await createBottleRecord(sampleInput(), {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
    now: FIXED_NOW,
    generateId: () => fixedId,
    generateOwnerKey: () => fixedOwnerKey,
  });

  assert.equal(result.record.id, fixedId);
  assert.equal(result.ownerKey, fixedOwnerKey);
  assert.equal(result.shareUrl, `/b/${fixedId}`);

  const stored = redis.getHash(`bottle:${fixedId}`);
  assert.ok(stored);
  assert.equal(stored.id, fixedId);
  assert.equal(stored.ownerName, "Maya");
  assert.equal(stored.title, "Wishes for 2027");
  assert.equal(stored.note, "A quiet note for the year ahead.");
  assert.deepEqual(JSON.parse(stored.appearance), {
    color: "champagne-gold",
    stopper: "classic-cork",
    decoration: "new-year-confetti",
    background: "golden-celebration",
  });
  assert.equal(stored.messageVisibility, "owner-only");
  assert.equal(stored.acceptingMessages, "1");
  assert.equal(stored.ownerKeyHash, hashOwnerKey(fixedOwnerKey));
  assert.notEqual(stored.ownerKeyHash, fixedOwnerKey);
  assert.equal(stored.messageCount, "0");
  assert.equal(stored.createdAt, "2026-12-29T10:00:00.000Z");
  assert.equal(stored.updatedAt, "2026-12-29T10:00:00.000Z");
  assert.equal(JSON.stringify(stored).includes(fixedOwnerKey), false);
  assert.equal(redis.hashes.has(`bottle:${fixedId}:messages`), false);
  assert.equal(redis.dump().strings[`ratelimit:bottle-create`], undefined);

  const commands = redis.calls.map((call) => call.body[0]);
  assert.deepEqual(commands, ["HSETNX", "HSET"]);
  assert.deepEqual(redis.calls[0].body, ["HSETNX", `bottle:${fixedId}`, "id", fixedId]);
  assert.equal(redis.calls[1].body[0], "HSET");
  assert.equal(redis.calls[1].body[1], `bottle:${fixedId}`);
  assert.ok(redis.calls[1].body.includes("ownerKeyHash"));
});

test("createBottleRecord retries ID collisions and never overwrites an existing bottle", async () => {
  const duplicateId = "DuplicateId12345";
  const freshId = "FreshId123456789";
  const redis = createMockRedis({
    initialHashes: {
      [`bottle:${duplicateId}`]: {
        id: duplicateId,
        ownerName: "Existing",
        title: "Existing bottle",
        note: "Keep me",
        appearance: "{}",
        messageVisibility: "owner-only",
        acceptingMessages: "1",
        ownerKeyHash: hashOwnerKey("existing-owner-key"),
        messageCount: "0",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    },
  });
  const ids = [duplicateId, freshId];
  let generated = 0;

  const result = await createBottleRecord(sampleInput(), {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
    now: FIXED_NOW,
    generateId: () => ids[generated++],
    generateOwnerKey: () => "k".repeat(43),
  });

  assert.equal(result.record.id, freshId);
  assert.equal(generated, 2);
  assert.equal(redis.calls[0].body[0], "HSETNX");
  assert.equal(redis.calls[1].body[0], "HSETNX");
  assert.equal(redis.calls[2].body[0], "HSET");
  assert.equal(redis.calls[2].body[1], `bottle:${freshId}`);
  assert.equal(redis.getHash(`bottle:${duplicateId}`).ownerName, "Existing");
  assert.equal(redis.getHash(`bottle:${duplicateId}`).title, "Existing bottle");
  assert.equal(redis.getHash(`bottle:${duplicateId}`).note, "Keep me");
});

test("createBottleRecord throws BottleCollisionError after exhausting attempts", async () => {
  const redis = createMockRedis({
    initialHashes: {
      "bottle:AlwaysTaken12345": { id: "AlwaysTaken12345" },
    },
  });

  await assert.rejects(
    () =>
      createBottleRecord(sampleInput(), {
        env: TEST_ENV,
        fetchImpl: redis.fetchImpl,
        now: FIXED_NOW,
        generateId: () => "AlwaysTaken12345",
        generateOwnerKey: () => "k".repeat(43),
      }),
    BottleCollisionError,
  );

  assert.equal(redis.calls.length, BOTTLE_CREATE_MAX_ATTEMPTS);
  assert.ok(redis.calls.every((call) => call.body[0] === "HSETNX"));
});

test("createBottleRecord cleans up the claimed key if the field write fails", async () => {
  const redis = createMockRedis();
  const id = "CleanupId1234567";
  let hsetCalls = 0;
  const fetchImpl = async (url, init) => {
    const body = JSON.parse(init.body);
    if (body[0] === "HSET") {
      hsetCalls += 1;
      throw new Error("simulated HSET network failure");
    }
    return redis.fetchImpl(url, init);
  };

  await assert.rejects(
    () =>
      createBottleRecord(sampleInput(), {
        env: TEST_ENV,
        fetchImpl,
        now: FIXED_NOW,
        generateId: () => id,
        generateOwnerKey: () => "k".repeat(43),
      }),
    (error) => {
      assert.ok(error instanceof StoreRequestError);
      assert.equal(error.cause?.message, "simulated HSET network failure");
      return true;
    },
  );

  assert.equal(hsetCalls, 1);
  assert.equal(redis.hashes.has(`bottle:${id}`), false);
  assert.deepEqual(redis.calls.map((call) => call.body[0]), ["HSETNX", "DEL"]);
});

test("createBottleRecord rejects invalid maxAttempts and applies defaults to missing settings", async () => {
  const redis = createMockRedis();
  await assert.rejects(
    () =>
      createBottleRecord(sampleInput(), {
        env: TEST_ENV,
        fetchImpl: redis.fetchImpl,
        maxAttempts: 0,
      }),
    TypeError,
  );

  const result = await createBottleRecord(
    { ownerName: "Sam", title: "Hello" },
    {
      env: TEST_ENV,
      fetchImpl: redis.fetchImpl,
      now: FIXED_NOW,
      generateId: () => "DefaultsId123456",
      generateOwnerKey: () => "k".repeat(43),
    },
  );

  assert.equal(result.record.note, "");
  assert.equal(result.record.messageVisibility, "owner-only");
  assert.deepEqual(result.record.appearance, {
    color: "ocean-blue",
    stopper: "golden-cap",
    decoration: "golden-stars",
    background: "midnight-ocean",
  });
  assert.equal(result.record.acceptingMessages, true);
});

test("normalizeStoredBottle handles REST array/object shapes and falls back safely", () => {
  assert.equal(normalizeStoredBottle(null), null);
  assert.equal(normalizeStoredBottle([]), null);
  assert.equal(normalizeStoredBottle({}), null);
  assert.equal(normalizeStoredBottle({ id: "OnlyId" }), null);
  assert.equal(normalizeStoredBottle({ ownerKeyHash: "onlyhash" }), null);

  const fromArray = normalizeStoredBottle([
    "id",
    "AbCdEfGhIjKlMnOp",
    "ownerName",
    "Maya",
    "title",
    "Hello",
    "note",
    "Private note",
    "appearance",
    JSON.stringify({
      color: "midnight-blue",
      stopper: "silver-cap",
      decoration: "floating-sparkles",
      background: "starlit-sky",
    }),
    "messageVisibility",
    "link-access",
    "acceptingMessages",
    "0",
    "ownerKeyHash",
    "a".repeat(64),
    "messageCount",
    "3",
    "createdAt",
    "2026-12-01T00:00:00.000Z",
    "updatedAt",
    "2026-12-02T00:00:00.000Z",
  ]);

  assert.deepEqual(fromArray, {
    id: "AbCdEfGhIjKlMnOp",
    ownerName: "Maya",
    title: "Hello",
    note: "Private note",
    appearance: {
      color: "midnight-blue",
      stopper: "silver-cap",
      decoration: "floating-sparkles",
      background: "starlit-sky",
    },
    messageVisibility: "link-access",
    acceptingMessages: false,
    ownerKeyHash: "a".repeat(64),
    messageCount: 3,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-02T00:00:00.000Z",
  });

  const fallback = normalizeStoredBottle({
    id: "AbCdEfGhIjKlMnOp",
    ownerKeyHash: "b".repeat(64),
    appearance: JSON.stringify({ color: "bogus" }),
    messageVisibility: "public",
    acceptingMessages: "nonsense",
    messageCount: "-5",
  });

  assert.deepEqual(fallback.appearance, {
    color: "ocean-blue",
    stopper: "golden-cap",
    decoration: "golden-stars",
    background: "midnight-ocean",
  });
  assert.equal(fallback.messageVisibility, "owner-only");
  assert.equal(fallback.acceptingMessages, true);
  assert.equal(fallback.messageCount, 0);
  assert.equal(fallback.ownerName, "");
  assert.equal(fallback.title, "");
  assert.equal(fallback.note, "");

  assert.throws(
    () =>
      normalizeStoredBottle({
        id: "AbCdEfGhIjKlMnOp",
        ownerKeyHash: "b".repeat(64),
        appearance: "not json",
      }),
    StoreRequestError,
  );
  assert.throws(
    () =>
      normalizeStoredBottle({
        id: "AbCdEfGhIjKlMnOp",
        ownerKeyHash: "b".repeat(64),
        appearance: "[]",
      }),
    StoreRequestError,
  );
});

test("public serialization hides the private note for owner-only bottles and never exposes the hash", () => {
  const record = {
    id: "AbCdEfGhIjKlMnOp",
    ownerName: "Maya",
    title: "Hello 2027",
    note: "This note is private.",
    appearance: {
      color: "ocean-blue",
      stopper: "golden-cap",
      decoration: "golden-stars",
      background: "midnight-ocean",
    },
    messageVisibility: "owner-only",
    acceptingMessages: true,
    ownerKeyHash: "a".repeat(64),
    messageCount: 0,
    createdAt: "2026-12-29T00:00:00.000Z",
    updatedAt: "2026-12-29T00:00:00.000Z",
  };

  const ownerOnlyPublic = toPublicBottle(record);
  assert.equal("note" in ownerOnlyPublic, false);
  assert.equal("ownerKeyHash" in ownerOnlyPublic, false);
  assert.equal(ownerOnlyPublic.messageCount, 0);
  assert.equal(JSON.stringify(ownerOnlyPublic).includes(record.ownerKeyHash), false);
  assert.equal(JSON.stringify(ownerOnlyPublic).includes(record.note), false);

  const linkAccessPublic = toPublicBottle({ ...record, messageVisibility: "link-access" });
  assert.equal(linkAccessPublic.note, "This note is private.");
  assert.equal("ownerKeyHash" in linkAccessPublic, false);
  assert.equal(linkAccessPublic.messageVisibility, "link-access");

  const ownerView = toOwnerBottle(record);
  assert.equal(ownerView.note, "This note is private.");
  assert.equal("ownerKeyHash" in ownerView, false);
  assert.equal(ownerView.messageCount, 0);

  assert.equal(toPublicBottle(null), null);
  assert.equal(toOwnerBottle(null), null);
  assert.notEqual(ownerView.appearance, record.appearance);
});

test("getBottleRecord reads and normalizes a stored bottle, or returns null when missing", async () => {
  const redis = createMockRedis();
  const created = await createBottleRecord(sampleInput(), {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
    now: FIXED_NOW,
    generateId: () => "ReadBottle123456",
    generateOwnerKey: () => "k".repeat(43),
  });

  const fetched = await getBottleRecord("ReadBottle123456", {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
  });
  assert.equal(fetched.id, created.record.id);
  assert.equal(fetched.ownerName, "Maya");
  assert.equal(fetched.note, "A quiet note for the year ahead.");
  assert.equal(fetched.messageVisibility, "owner-only");
  assert.equal(redis.calls.at(-1).body[0], "HGETALL");

  assert.equal(
    await getBottleRecord("MissingBottle123", { env: TEST_ENV, fetchImpl: redis.fetchImpl }),
    null,
  );
});

test("updateBottleRecord merges partial appearance and writes only changed fields plus updatedAt", async () => {
  const redis = createMockRedis();
  await createBottleRecord(sampleInput(), {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
    now: FIXED_NOW,
    generateId: () => "UpdateBottle1234",
    generateOwnerKey: () => "k".repeat(43),
  });
  redis.calls.length = 0;

  const updated = await updateBottleRecord(
    "UpdateBottle1234",
    {
      title: "A New Title",
      note: "Updated note",
      appearance: { color: "frosted-glass", decoration: "minimalist" },
      messageVisibility: "link-access",
      acceptingMessages: false,
    },
    {
      env: TEST_ENV,
      fetchImpl: redis.fetchImpl,
      now: () => new Date("2026-12-30T12:00:00.000Z"),
    },
  );

  assert.equal(updated.title, "A New Title");
  assert.equal(updated.note, "Updated note");
  assert.equal(updated.messageVisibility, "link-access");
  assert.equal(updated.acceptingMessages, false);
  assert.equal(updated.updatedAt, "2026-12-30T12:00:00.000Z");
  assert.equal(updated.createdAt, "2026-12-29T10:00:00.000Z");
  assert.deepEqual(updated.appearance, {
    color: "frosted-glass",
    stopper: "classic-cork",
    decoration: "minimalist",
    background: "golden-celebration",
  });

  const hsetCall = redis.calls.find((call) => call.body[0] === "HSET");
  assert.ok(hsetCall);
  const fields = hsetCall.body.slice(2).filter((_, index) => index % 2 === 0);
  assert.deepEqual(fields.sort(), [
    "acceptingMessages",
    "appearance",
    "messageVisibility",
    "note",
    "title",
    "updatedAt",
  ]);
  assert.equal(hsetCall.body.includes("ownerName"), false);
  assert.equal(hsetCall.body.includes("ownerKeyHash"), false);

  const stored = await getBottleRecord("UpdateBottle1234", {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
  });
  assert.equal(stored.acceptingMessages, false);
  assert.equal(stored.messageVisibility, "link-access");
  assert.deepEqual(stored.appearance, updated.appearance);

  assert.equal(
    await updateBottleRecord(
      "MissingBottle123",
      { title: "Nope" },
      { env: TEST_ENV, fetchImpl: redis.fetchImpl },
    ),
    null,
  );
});

test("deleteBottleRecord removes the bottle and its messages hash key", async () => {
  const redis = createMockRedis({
    initialHashes: {
      "bottle:DeleteBottle1234": { id: "DeleteBottle1234" },
    },
  });
  const first = await deleteBottleRecord("DeleteBottle1234", {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
  });
  assert.equal(first, true);
  assert.equal(redis.hashes.has("bottle:DeleteBottle1234"), false);
  assert.deepEqual(redis.calls.at(-1).body, [
    "DEL",
    "bottle:DeleteBottle1234",
    "bottle:DeleteBottle1234:messages",
  ]);
  assert.equal(bottleKey("DeleteBottle1234"), "bottle:DeleteBottle1234");
  assert.equal(bottleMessagesKey("DeleteBottle1234"), "bottle:DeleteBottle1234:messages");

  const second = await deleteBottleRecord("DeleteBottle1234", {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
  });
  assert.equal(second, false);
});
