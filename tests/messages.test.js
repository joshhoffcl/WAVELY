import test from "node:test";
import assert from "node:assert/strict";
import { createBottleRecord, getBottleRecord, updateBottleRecord } from "../lib/bottles.js";
import {
  MESSAGE_CAPACITY,
  MessageBottleNotFoundError,
  MessageBottlePausedError,
  MessageCapacityError,
  MessageCollisionError,
  MessageNotFoundError,
  createMessageRecord,
  deleteMessageRecord,
  getMessageRecord,
  getMessageRecords,
  normalizeStoredMessage,
  toOwnerMessage,
  toPublicMessage,
  updateMessageRecord,
} from "../lib/messages.js";
import { StoreConfigError, StoreRequestError, bottleKey, bottleMessagesKey } from "../lib/store.js";
import { hashOwnerKey } from "../lib/security.js";
import { createMockRedis, TEST_ENV } from "./helpers/mock-redis.js";

const BOTTLE_ID = "AbCdEfGhIjKlMnOp";
const OWNER_KEY = "k".repeat(43);
const FIXED_NOW = () => new Date("2026-12-29T10:00:00.000Z");

function validMessageInput(overrides = {}) {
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

async function seedBottle(redis, overrides = {}, { id = BOTTLE_ID, ownerKey = OWNER_KEY } = {}) {
  const { record } = await createBottleRecord(
    {
      ownerName: "Maya",
      title: "Wishes for 2027",
      note: "A note for visitors.",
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
  if (overrides.acceptingMessages !== undefined || overrides.messageVisibility !== undefined) {
    await updateBottleRecord(
      id,
      {
        ...(overrides.acceptingMessages !== undefined
          ? { acceptingMessages: overrides.acceptingMessages }
          : {}),
        ...(overrides.messageVisibility !== undefined
          ? { messageVisibility: overrides.messageVisibility }
          : {}),
      },
      { env: TEST_ENV, fetchImpl: redis.fetchImpl, now: FIXED_NOW },
    );
  }
  redis.calls.length = 0;
  return record;
}

test("createMessageRecord stores a complete message in the bottle messages hash and updates the count", async () => {
  const redis = createMockRedis();
  await seedBottle(redis);
  const messageId = "MsgId12345678901";

  const record = await createMessageRecord(
    BOTTLE_ID,
    validMessageInput(),
    {
      env: TEST_ENV,
      fetchImpl: redis.fetchImpl,
      now: FIXED_NOW,
      generateId: () => messageId,
    },
  );

  assert.deepEqual(record, {
    id: messageId,
    senderName: "Joshua",
    facebookUrl: "https://www.facebook.com/joshua.profile",
    instagramUrl: "https://www.instagram.com/joshua.profile/",
    content: "Wishing you happiness and success in 2027!",
    category: "new-beginnings",
    appearance: "champagne",
    createdAt: "2026-12-29T10:00:00.000Z",
    isRead: false,
    isSaved: false,
    consent: true,
  });

  const stored = redis.getHash(bottleMessagesKey(BOTTLE_ID));
  assert.ok(stored);
  assert.deepEqual(Object.keys(stored), [messageId]);
  const storedMessage = JSON.parse(stored[messageId]);
  assert.deepEqual(storedMessage, record);
  assert.equal(JSON.stringify(storedMessage).includes("ownerKeyHash"), false);
  assert.equal(JSON.stringify(storedMessage).includes(OWNER_KEY), false);

  assert.equal(redis.calls.length, 1);
  assert.equal(redis.calls[0].body[0], "EVAL");
  assert.equal(redis.calls[0].body[1].includes("-- wavely:message-create"), true);
  assert.equal(redis.calls[0].body[2], "2");
  assert.equal(redis.calls[0].body[3], bottleKey(BOTTLE_ID));
  assert.equal(redis.calls[0].body[4], bottleMessagesKey(BOTTLE_ID));
  assert.equal(redis.calls[0].body[5], messageId);
  assert.equal(redis.calls[0].body[6], String(MESSAGE_CAPACITY));

  const bottle = await getBottleRecord(BOTTLE_ID, { env: TEST_ENV, fetchImpl: redis.fetchImpl });
  assert.equal(bottle.messageCount, 1);
  assert.equal(bottle.updatedAt, "2026-12-29T10:00:00.000Z");
});

test("createMessageRecord rejects missing, paused, and full bottles", async () => {
  const redis = createMockRedis();
  await assert.rejects(
    () =>
      createMessageRecord(BOTTLE_ID, validMessageInput(), {
        env: TEST_ENV,
        fetchImpl: redis.fetchImpl,
        generateId: () => "MissingBottleMsg",
      }),
    MessageBottleNotFoundError,
  );

  await seedBottle(redis, { acceptingMessages: false });
  await assert.rejects(
    () =>
      createMessageRecord(BOTTLE_ID, validMessageInput(), {
        env: TEST_ENV,
        fetchImpl: redis.fetchImpl,
        generateId: () => "PausedBottleMsg1",
      }),
    MessageBottlePausedError,
  );

  const fullRedis = createMockRedis();
  await seedBottle(fullRedis);
  await createMessageRecord(BOTTLE_ID, validMessageInput(), {
    env: TEST_ENV,
    fetchImpl: fullRedis.fetchImpl,
    generateId: () => "FirstMessage1234",
    capacity: 1,
  });
  await assert.rejects(
    () =>
      createMessageRecord(BOTTLE_ID, validMessageInput(), {
        env: TEST_ENV,
        fetchImpl: fullRedis.fetchImpl,
        generateId: () => "SecondMessage123",
        capacity: 1,
      }),
    MessageCapacityError,
  );
  assert.equal((await getMessageRecords(BOTTLE_ID, { env: TEST_ENV, fetchImpl: fullRedis.fetchImpl })).length, 1);
  assert.equal(
    (await getBottleRecord(BOTTLE_ID, { env: TEST_ENV, fetchImpl: fullRedis.fetchImpl })).messageCount,
    1,
  );
});

test("createMessageRecord detects capacity from actual stored messages even if the bottle counter is stale", async () => {
  const redis = createMockRedis({
    initialHashes: {
      [bottleKey(BOTTLE_ID)]: {
        id: BOTTLE_ID,
        ownerName: "Maya",
        title: "Stale counter",
        note: "",
        appearance: "{}",
        messageVisibility: "owner-only",
        acceptingMessages: "1",
        ownerKeyHash: hashOwnerKey(OWNER_KEY),
        messageCount: "0",
        createdAt: "2026-12-29T09:00:00.000Z",
        updatedAt: "2026-12-29T09:00:00.000Z",
      },
      [bottleMessagesKey(BOTTLE_ID)]: {
        ExistingMsg12345: JSON.stringify({
          id: "ExistingMsg12345",
          senderName: "Existing",
          content: "Already here",
          category: "new-beginnings",
          appearance: "classic",
          createdAt: "2026-12-29T09:00:00.000Z",
          isRead: false,
          isSaved: false,
        }),
      },
    },
  });

  await assert.rejects(
    () =>
      createMessageRecord(BOTTLE_ID, validMessageInput(), {
        env: TEST_ENV,
        fetchImpl: redis.fetchImpl,
        generateId: () => "NewMessage123456",
        capacity: 1,
      }),
    MessageCapacityError,
  );
  assert.equal(Object.keys(redis.getHash(bottleMessagesKey(BOTTLE_ID))).length, 1);
});

test("createMessageRecord retries message ID collisions and throws after exhausting attempts", async () => {
  const redis = createMockRedis();
  await seedBottle(redis);
  const existingId = "CollisionMsg1234";
  await createMessageRecord(BOTTLE_ID, validMessageInput(), {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
    generateId: () => existingId,
  });

  const ids = [existingId, "FreshMessage1234"];
  let index = 0;
  const created = await createMessageRecord(BOTTLE_ID, validMessageInput({ senderName: "Sam" }), {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
    generateId: () => ids[index++],
  });
  assert.equal(created.id, "FreshMessage1234");
  assert.equal(index, 2);
  assert.equal((await getMessageRecords(BOTTLE_ID, { env: TEST_ENV, fetchImpl: redis.fetchImpl })).length, 2);

  await assert.rejects(
    () =>
      createMessageRecord(BOTTLE_ID, validMessageInput(), {
        env: TEST_ENV,
        fetchImpl: redis.fetchImpl,
        generateId: () => existingId,
        maxAttempts: 3,
      }),
    MessageCollisionError,
  );
});

test("concurrent submissions respect bottle capacity atomically", async () => {
  const redis = createMockRedis();
  await seedBottle(redis);
  const capacity = 2;
  const ids = [
    "ConcurrentMsg001",
    "ConcurrentMsg002",
    "ConcurrentMsg003",
    "ConcurrentMsg004",
    "ConcurrentMsg005",
  ];
  let nextId = 0;

  const results = await Promise.allSettled(
    Array.from({ length: 5 }, (_, index) =>
      createMessageRecord(
        BOTTLE_ID,
        validMessageInput({ senderName: `Sender ${index + 1}`, content: `Wish number ${index + 1}` }),
        {
          env: TEST_ENV,
          fetchImpl: redis.fetchImpl,
          now: () => new Date(`2026-12-29T10:00:0${index}.000Z`),
          capacity,
          generateId: () => ids[nextId++],
        },
      ),
    ),
  );

  const fulfilled = results.filter((entry) => entry.status === "fulfilled");
  const rejected = results.filter((entry) => entry.status === "rejected");
  assert.equal(fulfilled.length, capacity);
  assert.equal(rejected.length, 3);
  assert.ok(rejected.every((entry) => entry.reason instanceof MessageCapacityError));

  const records = await getMessageRecords(BOTTLE_ID, { env: TEST_ENV, fetchImpl: redis.fetchImpl });
  assert.equal(records.length, capacity);
  assert.equal(new Set(records.map((entry) => entry.id)).size, capacity);
  const bottle = await getBottleRecord(BOTTLE_ID, { env: TEST_ENV, fetchImpl: redis.fetchImpl });
  assert.equal(bottle.messageCount, capacity);
});

test("createMessageRecord does not report success when Redis is unconfigured or fails", async () => {
  await assert.rejects(
    () =>
      createMessageRecord(BOTTLE_ID, validMessageInput(), {
        env: {},
        fetchImpl: async () => {
          throw new Error("should not be called");
        },
        generateId: () => "UnconfiguredMsg1",
      }),
    StoreConfigError,
  );

  const redis = createMockRedis();
  await seedBottle(redis);
  const failingFetch = async () => ({
    ok: false,
    status: 500,
    async text() {
      return JSON.stringify({ error: "simulated Redis EVAL failure" });
    },
  });

  await assert.rejects(
    () =>
      createMessageRecord(BOTTLE_ID, validMessageInput(), {
        env: TEST_ENV,
        fetchImpl: failingFetch,
        generateId: () => "FailedMessage123",
      }),
    StoreRequestError,
  );
  assert.equal(redis.getHash(bottleMessagesKey(BOTTLE_ID)), null);
  assert.equal(
    (await getBottleRecord(BOTTLE_ID, { env: TEST_ENV, fetchImpl: redis.fetchImpl })).messageCount,
    0,
  );
});

test("createMessageRecord validates its own configuration and generated IDs", async () => {
  const redis = createMockRedis();
  await seedBottle(redis);
  await assert.rejects(
    () => createMessageRecord(BOTTLE_ID, validMessageInput(), { env: TEST_ENV, fetchImpl: redis.fetchImpl, capacity: 0 }),
    TypeError,
  );
  await assert.rejects(
    () => createMessageRecord(BOTTLE_ID, validMessageInput(), { env: TEST_ENV, fetchImpl: redis.fetchImpl, maxAttempts: 0 }),
    TypeError,
  );
  await assert.rejects(
    () =>
      createMessageRecord(BOTTLE_ID, validMessageInput(), {
        env: TEST_ENV,
        fetchImpl: redis.fetchImpl,
        generateId: () => "bad",
      }),
    TypeError,
  );
});

test("getMessageRecords returns sorted normalized messages and getMessageRecord reads one", async () => {
  const redis = createMockRedis();
  await seedBottle(redis);
  await createMessageRecord(BOTTLE_ID, validMessageInput({ content: "Older wish" }), {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
    now: () => new Date("2026-12-29T09:00:00.000Z"),
    generateId: () => "OlderMessage1234",
  });
  await createMessageRecord(BOTTLE_ID, validMessageInput({ content: "Newer wish" }), {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
    now: () => new Date("2026-12-29T10:00:00.000Z"),
    generateId: () => "NewerMessage1234",
  });

  const records = await getMessageRecords(BOTTLE_ID, { env: TEST_ENV, fetchImpl: redis.fetchImpl });
  assert.deepEqual(records.map((entry) => entry.id), ["NewerMessage1234", "OlderMessage1234"]);
  assert.equal(records[0].content, "Newer wish");

  const single = await getMessageRecord(BOTTLE_ID, "OlderMessage1234", {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
  });
  assert.equal(single.content, "Older wish");
  assert.equal(
    await getMessageRecord(BOTTLE_ID, "MissingMessage12", { env: TEST_ENV, fetchImpl: redis.fetchImpl }),
    null,
  );
  assert.equal(
    (await getMessageRecords("MissingBottle123", { env: TEST_ENV, fetchImpl: redis.fetchImpl })).length,
    0,
  );
});

test("normalizeStoredMessage handles safe fallbacks and corrupt stored data", () => {
  const normalized = normalizeStoredMessage(
    JSON.stringify({
      senderName: "Sam",
      content: "Hello",
      category: "unknown-category",
      appearance: "unknown-appearance",
      isRead: "true",
      isSaved: 1,
      createdAt: "2026-12-29T10:00:00.000Z",
    }),
    "FallbackMsg12345",
  );
  assert.equal(normalized.id, "FallbackMsg12345");
  assert.equal(normalized.category, "new-beginnings");
  assert.equal(normalized.appearance, "classic");
  assert.equal(normalized.isRead, true);
  assert.equal(normalized.isSaved, true);
  assert.equal(normalized.facebookUrl, "");
  assert.equal(normalized.instagramUrl, "");
  assert.equal(normalized.consent, false);

  const legacy = normalizeStoredMessage(
    JSON.stringify({
      senderName: "Legacy",
      content: "An older wish without a Facebook profile link.",
      category: "new-beginnings",
      appearance: "classic",
      createdAt: "2026-12-29T10:00:00.000Z",
    }),
    "LegacyMsg1234567",
  );
  assert.equal(legacy.facebookUrl, "");
  assert.equal(legacy.instagramUrl, "");
  assert.equal(legacy.consent, false);
  assert.equal(toOwnerMessage(legacy).facebookUrl, "");
  assert.equal(toOwnerMessage(legacy).instagramUrl, "");
  assert.equal(toPublicMessage(legacy).facebookUrl, "");
  assert.equal(toPublicMessage(legacy).instagramUrl, "");

  const unsafeStored = normalizeStoredMessage(
    JSON.stringify({
      senderName: "Stored",
      facebookUrl: "javascript:alert(1)",
      instagramUrl: "https://www.instagram.com/p/example/",
      content: "A stored wish.",
      category: "new-beginnings",
      appearance: "classic",
      createdAt: "2026-12-29T10:00:00.000Z",
    }),
    "UnsafeMsg1234567",
  );
  assert.equal(unsafeStored.facebookUrl, "");
  assert.equal(unsafeStored.instagramUrl, "");

  assert.throws(() => normalizeStoredMessage("not json", "FallbackMsg12345"), StoreRequestError);
  assert.throws(() => normalizeStoredMessage("[]", "FallbackMsg12345"), StoreRequestError);
  assert.throws(() => normalizeStoredMessage({ senderName: "x" }, "bad"), StoreRequestError);
});

test("public serialization omits owner status fields and never exposes secrets", () => {
  const record = {
    id: "MessageId1234567",
    senderName: "Joshua",
    facebookUrl: "https://www.facebook.com/joshua.profile",
    instagramUrl: "https://www.instagram.com/joshua.profile/",
    content: "Wishing you happiness.",
    category: "new-beginnings",
    appearance: "champagne",
    createdAt: "2026-12-29T10:00:00.000Z",
    isRead: true,
    isSaved: true,
    consent: true,
    ownerKeyHash: "secret",
  };

  assert.deepEqual(toPublicMessage(record), {
    id: "MessageId1234567",
    senderName: "Joshua",
    facebookUrl: "https://www.facebook.com/joshua.profile",
    instagramUrl: "https://www.instagram.com/joshua.profile/",
    content: "Wishing you happiness.",
    category: "new-beginnings",
    appearance: "champagne",
    createdAt: "2026-12-29T10:00:00.000Z",
  });
  assert.equal("isRead" in toPublicMessage(record), false);
  assert.equal("isSaved" in toPublicMessage(record), false);
  assert.equal("consent" in toPublicMessage(record), false);
  assert.deepEqual(toOwnerMessage(record), {
    id: "MessageId1234567",
    senderName: "Joshua",
    facebookUrl: "https://www.facebook.com/joshua.profile",
    instagramUrl: "https://www.instagram.com/joshua.profile/",
    content: "Wishing you happiness.",
    category: "new-beginnings",
    appearance: "champagne",
    createdAt: "2026-12-29T10:00:00.000Z",
    isRead: true,
    isSaved: true,
  });
  assert.equal("ownerKeyHash" in toOwnerMessage(record), false);
  assert.equal("consent" in toOwnerMessage(record), false);
  assert.equal(toPublicMessage(null), null);
  assert.equal(toOwnerMessage(null), null);
});

test("updateMessageRecord changes only requested status fields and preserves message data", async () => {
  const redis = createMockRedis();
  await seedBottle(redis);
  const messageId = "UpdateMessage123";
  const created = await createMessageRecord(
    BOTTLE_ID,
    validMessageInput({ senderName: "Maya", content: "Keep every field." }),
    {
      env: TEST_ENV,
      fetchImpl: redis.fetchImpl,
      generateId: () => messageId,
    },
  );

  const read = await updateMessageRecord(BOTTLE_ID, messageId, { isRead: true }, {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
  });
  assert.deepEqual(read, { ...created, isRead: true });

  const saved = await updateMessageRecord(BOTTLE_ID, messageId, { isSaved: true }, {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
  });
  assert.equal(saved.isRead, true);
  assert.equal(saved.isSaved, true);

  const unread = await updateMessageRecord(BOTTLE_ID, messageId, { isRead: false }, {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
  });
  assert.equal(unread.isRead, false);
  assert.equal(unread.isSaved, true);
  assert.equal(unread.senderName, "Maya");
  assert.equal(unread.facebookUrl, "https://www.facebook.com/joshua.profile");
  assert.equal(unread.instagramUrl, "https://www.instagram.com/joshua.profile/");
  assert.equal(unread.consent, true);
  assert.equal(unread.content, "Keep every field.");
  assert.equal(unread.category, "new-beginnings");
  assert.equal(unread.appearance, "champagne");

  await assert.rejects(
    () => updateMessageRecord(BOTTLE_ID, "MissingMessage12", { isRead: true }, { env: TEST_ENV, fetchImpl: redis.fetchImpl }),
    MessageNotFoundError,
  );
  await assert.rejects(
    () => updateMessageRecord("MissingBottle123", messageId, { isRead: true }, { env: TEST_ENV, fetchImpl: redis.fetchImpl }),
    MessageNotFoundError,
  );
  await assert.rejects(
    () => updateMessageRecord(BOTTLE_ID, messageId, {}, { env: TEST_ENV, fetchImpl: redis.fetchImpl }),
    TypeError,
  );
  await assert.rejects(
    () => updateMessageRecord(BOTTLE_ID, "bad", { isRead: true }, { env: TEST_ENV, fetchImpl: redis.fetchImpl }),
    TypeError,
  );
});

test("deleteMessageRecord removes only the target message and keeps the bottle count accurate", async () => {
  const redis = createMockRedis();
  await seedBottle(redis);
  await createMessageRecord(BOTTLE_ID, validMessageInput({ senderName: "One" }), {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
    generateId: () => "DeleteMsgOne1234",
  });
  await createMessageRecord(BOTTLE_ID, validMessageInput({ senderName: "Two" }), {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
    generateId: () => "DeleteMsgTwo1234",
  });

  const first = await deleteMessageRecord(BOTTLE_ID, "DeleteMsgOne1234", {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
    now: () => new Date("2026-12-29T11:00:00.000Z"),
  });
  assert.deepEqual(first, { deleted: true, messageCount: 1 });
  assert.equal(
    (await getMessageRecords(BOTTLE_ID, { env: TEST_ENV, fetchImpl: redis.fetchImpl }))[0].id,
    "DeleteMsgTwo1234",
  );
  assert.equal(
    (await getBottleRecord(BOTTLE_ID, { env: TEST_ENV, fetchImpl: redis.fetchImpl })).messageCount,
    1,
  );

  const second = await deleteMessageRecord(BOTTLE_ID, "DeleteMsgTwo1234", {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
  });
  assert.deepEqual(second, { deleted: true, messageCount: 0 });
  assert.equal(redis.hashes.has(bottleMessagesKey(BOTTLE_ID)), false);
  assert.equal(
    (await getBottleRecord(BOTTLE_ID, { env: TEST_ENV, fetchImpl: redis.fetchImpl })).messageCount,
    0,
  );

  await assert.rejects(
    () => deleteMessageRecord(BOTTLE_ID, "DeleteMsgTwo1234", { env: TEST_ENV, fetchImpl: redis.fetchImpl }),
    MessageNotFoundError,
  );
  await assert.rejects(
    () => deleteMessageRecord("MissingBottle123", "DeleteMsgTwo1234", { env: TEST_ENV, fetchImpl: redis.fetchImpl }),
    MessageBottleNotFoundError,
  );
  await assert.rejects(
    () => deleteMessageRecord(BOTTLE_ID, "bad", { env: TEST_ENV, fetchImpl: redis.fetchImpl }),
    TypeError,
  );
});

test("deleteMessageRecord does not mutate messages belonging to another bottle", async () => {
  const redis = createMockRedis();
  await seedBottle(redis);
  const otherBottleId = "OtherBottle12345";
  await seedBottle(redis, {}, { id: otherBottleId, ownerKey: "o".repeat(43) });
  await createMessageRecord(otherBottleId, validMessageInput(), {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
    generateId: () => "OtherBottleMsg12",
  });
  await createMessageRecord(BOTTLE_ID, validMessageInput(), {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
    generateId: () => "ThisBottleMsg123",
  });

  await assert.rejects(
    () =>
      deleteMessageRecord(BOTTLE_ID, "OtherBottleMsg12", {
        env: TEST_ENV,
        fetchImpl: redis.fetchImpl,
      }),
    MessageNotFoundError,
  );
  assert.equal(
    (await getMessageRecord(otherBottleId, "OtherBottleMsg12", { env: TEST_ENV, fetchImpl: redis.fetchImpl })) !== null,
    true,
  );
  assert.equal(
    (await getBottleRecord(otherBottleId, { env: TEST_ENV, fetchImpl: redis.fetchImpl })).messageCount,
    1,
  );
});

test("failed status update or delete Redis operations propagate as storage errors", async () => {
  const redis = createMockRedis();
  await seedBottle(redis);
  await createMessageRecord(BOTTLE_ID, validMessageInput(), {
    env: TEST_ENV,
    fetchImpl: redis.fetchImpl,
    generateId: () => "FailureMsg123456",
  });
  const failingFetch = async () => ({
    ok: false,
    status: 500,
    async text() {
      return JSON.stringify({ error: "simulated Redis failure" });
    },
  });

  await assert.rejects(
    () => updateMessageRecord(BOTTLE_ID, "FailureMsg123456", { isRead: true }, { env: TEST_ENV, fetchImpl: failingFetch }),
    StoreRequestError,
  );
  await assert.rejects(
    () => deleteMessageRecord(BOTTLE_ID, "FailureMsg123456", { env: TEST_ENV, fetchImpl: failingFetch }),
    StoreRequestError,
  );
  assert.equal(
    (await getMessageRecord(BOTTLE_ID, "FailureMsg123456", { env: TEST_ENV, fetchImpl: redis.fetchImpl })).isRead,
    false,
  );
});
