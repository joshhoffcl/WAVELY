import {
  MESSAGE_CATEGORIES,
  NOTE_APPEARANCES,
  isValidMessageId,
  normalizeFacebookProfileUrl,
  normalizeInstagramProfileUrl,
} from "./validation.js";
import {
  StoreRequestError,
  bottleKey,
  bottleMessagesKey,
  redisCommand,
} from "./store.js";
import {
  generateMessageId as defaultGenerateMessageId,
} from "./security.js";

export const MESSAGE_CAPACITY = 500;
export const MESSAGE_RATE_LIMIT = Object.freeze({
  limit: 20,
  windowSeconds: 60,
});
export const MESSAGE_CREATE_MAX_ATTEMPTS = 5;

export class MessageBottleNotFoundError extends Error {
  constructor(message = "Bottle not found.") {
    super(message);
    this.name = "MessageBottleNotFoundError";
  }
}

export class MessageBottlePausedError extends Error {
  constructor(message = "This bottle has paused new messages.") {
    super(message);
    this.name = "MessageBottlePausedError";
  }
}

export class MessageCapacityError extends Error {
  constructor(message = "This bottle has reached its message limit.") {
    super(message);
    this.name = "MessageCapacityError";
  }
}

export class MessageCollisionError extends Error {
  constructor(message = "Unable to allocate a unique message ID.") {
    super(message);
    this.name = "MessageCollisionError";
  }
}

export class MessageNotFoundError extends Error {
  constructor(message = "Message not found.") {
    super(message);
    this.name = "MessageNotFoundError";
  }
}

const CREATE_MESSAGE_SCRIPT = `-- wavely:message-create
local bottleKey = KEYS[1]
local messagesKey = KEYS[2]
local messageId = ARGV[1]
local capacity = tonumber(ARGV[2])
local messageJson = ARGV[3]
local nowIso = ARGV[4]

if redis.call('EXISTS', bottleKey) == 0 then
  return {'not_found'}
end
if redis.call('HGET', bottleKey, 'acceptingMessages') ~= '1' then
  return {'paused'}
end
local count = redis.call('HLEN', messagesKey)
if count >= capacity then
  return {'full'}
end
if redis.call('HEXISTS', messagesKey, messageId) == 1 then
  return {'collision'}
end
redis.call('HSET', messagesKey, messageId, messageJson)
local newCount = redis.call('HLEN', messagesKey)
redis.call('HSET', bottleKey, 'messageCount', tostring(newCount), 'updatedAt', nowIso)
return {'ok', tostring(newCount)}`;

const UPDATE_MESSAGE_SCRIPT = `-- wavely:message-update
local bottleKey = KEYS[1]
local messagesKey = KEYS[2]
local messageId = ARGV[1]
local updatesJson = ARGV[2]

if redis.call('EXISTS', bottleKey) == 0 then
  return {'not_found'}
end
local raw = redis.call('HGET', messagesKey, messageId)
if not raw then
  return {'not_found'}
end
local message = cjson.decode(raw)
local updates = cjson.decode(updatesJson)
if updates.isRead ~= nil then
  message.isRead = updates.isRead
end
if updates.isSaved ~= nil then
  message.isSaved = updates.isSaved
end
local encoded = cjson.encode(message)
redis.call('HSET', messagesKey, messageId, encoded)
return {'ok', encoded}`;

const DELETE_MESSAGE_SCRIPT = `-- wavely:message-delete
local bottleKey = KEYS[1]
local messagesKey = KEYS[2]
local messageId = ARGV[1]
local nowIso = ARGV[2]

if redis.call('EXISTS', bottleKey) == 0 then
  return {'bottle_not_found'}
end
if redis.call('HEXISTS', messagesKey, messageId) == 0 then
  return {'message_not_found'}
end
redis.call('HDEL', messagesKey, messageId)
local newCount = redis.call('HLEN', messagesKey)
redis.call('HSET', bottleKey, 'messageCount', tostring(newCount), 'updatedAt', nowIso)
return {'ok', tostring(newCount)}`;

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function nowIso(now) {
  const value = typeof now === "function" ? now() : now ?? new Date();
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return new Date().toISOString();
  }
  return date.toISOString();
}

function parseBoolean(raw, fallback = false) {
  if (typeof raw === "boolean") {
    return raw;
  }
  if (typeof raw === "string") {
    if (raw === "1" || raw.toLowerCase() === "true") {
      return true;
    }
    if (raw === "0" || raw.toLowerCase() === "false") {
      return false;
    }
  }
  if (typeof raw === "number") {
    return raw !== 0;
  }
  return fallback;
}

function parseHash(raw) {
  if (raw === null || raw === undefined) {
    return {};
  }
  if (Array.isArray(raw)) {
    const result = {};
    for (let index = 0; index + 1 < raw.length; index += 2) {
      result[String(raw[index])] = raw[index + 1];
    }
    return result;
  }
  if (isPlainObject(raw)) {
    return { ...raw };
  }
  throw new StoreRequestError("Stored message data is invalid.");
}

function parseMessageValue(raw, fallbackId) {
  let source = raw;
  if (typeof raw === "string") {
    try {
      source = JSON.parse(raw);
    } catch {
      throw new StoreRequestError("Stored message data is invalid.");
    }
  }
  if (!isPlainObject(source)) {
    throw new StoreRequestError("Stored message data is invalid.");
  }

  const id = isValidMessageId(source.id)
    ? source.id
    : isValidMessageId(fallbackId)
      ? fallbackId
      : "";
  if (!id) {
    throw new StoreRequestError("Stored message ID is invalid.");
  }

  const category = MESSAGE_CATEGORIES.includes(source.category)
    ? source.category
    : "new-beginnings";
  const appearance = NOTE_APPEARANCES.includes(source.appearance)
    ? source.appearance
    : "classic";

  return {
    id,
    senderName: typeof source.senderName === "string" ? source.senderName : "",
    facebookUrl: normalizeFacebookProfileUrl(source.facebookUrl) || "",
    instagramUrl: normalizeInstagramProfileUrl(source.instagramUrl) || "",
    content: typeof source.content === "string" ? source.content : "",
    category,
    appearance,
    createdAt: typeof source.createdAt === "string" ? source.createdAt : "",
    isRead: parseBoolean(source.isRead, false),
    isSaved: parseBoolean(source.isSaved, false),
    consent: source.consent === true,
  };
}

export function normalizeStoredMessage(raw, fallbackId) {
  return parseMessageValue(raw, fallbackId);
}

export function toOwnerMessage(record) {
  if (!record) {
    return null;
  }
  return {
    id: record.id,
    senderName: record.senderName,
    facebookUrl: typeof record.facebookUrl === "string" ? record.facebookUrl : "",
    instagramUrl: typeof record.instagramUrl === "string" ? record.instagramUrl : "",
    content: record.content,
    category: record.category,
    appearance: record.appearance,
    createdAt: record.createdAt,
    isRead: Boolean(record.isRead),
    isSaved: Boolean(record.isSaved),
  };
}

export function toPublicMessage(record) {
  if (!record) {
    return null;
  }
  return {
    id: record.id,
    senderName: record.senderName,
    facebookUrl: typeof record.facebookUrl === "string" ? record.facebookUrl : "",
    instagramUrl: typeof record.instagramUrl === "string" ? record.instagramUrl : "",
    content: record.content,
    category: record.category,
    appearance: record.appearance,
    createdAt: record.createdAt,
  };
}

function sortMessages(messages) {
  return [...messages].sort((left, right) => {
    const leftTime = Date.parse(left.createdAt) || 0;
    const rightTime = Date.parse(right.createdAt) || 0;
    if (rightTime !== leftTime) {
      return rightTime - leftTime;
    }
    return right.id.localeCompare(left.id);
  });
}

export async function createMessageRecord(
  bottleId,
  input,
  {
    env = process.env,
    fetchImpl = globalThis.fetch,
    now = () => new Date(),
    capacity = MESSAGE_CAPACITY,
    maxAttempts = MESSAGE_CREATE_MAX_ATTEMPTS,
    generateId = defaultGenerateMessageId,
  } = {},
) {
  if (!Number.isInteger(capacity) || capacity < 1) {
    throw new TypeError("capacity must be a positive integer.");
  }
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1) {
    throw new TypeError("maxAttempts must be a positive integer.");
  }

  const createdAt = nowIso(now);

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const id = generateId();
    if (!isValidMessageId(id)) {
      throw new TypeError("generateId must return a valid message ID.");
    }
    const record = {
      id,
      senderName: String(input?.senderName ?? ""),
      facebookUrl: normalizeFacebookProfileUrl(input?.facebookUrl) || "",
      instagramUrl: normalizeInstagramProfileUrl(input?.instagramUrl) || "",
      content: String(input?.content ?? ""),
      category: String(input?.category ?? ""),
      appearance: String(input?.appearance ?? ""),
      createdAt,
      isRead: false,
      isSaved: false,
      consent: input?.consent === true,
    };

    const result = await redisCommand(
      [
        "EVAL",
        CREATE_MESSAGE_SCRIPT,
        "2",
        bottleKey(bottleId),
        bottleMessagesKey(bottleId),
        id,
        String(capacity),
        JSON.stringify(record),
        createdAt,
      ],
      { env, fetchImpl },
    );

    if (!Array.isArray(result) || typeof result[0] !== "string") {
      throw new StoreRequestError("Upstash Redis returned an unexpected message write result.");
    }

    switch (result[0]) {
      case "ok":
        return record;
      case "collision":
        continue;
      case "not_found":
        throw new MessageBottleNotFoundError();
      case "paused":
        throw new MessageBottlePausedError();
      case "full":
        throw new MessageCapacityError();
      default:
        throw new StoreRequestError("Upstash Redis returned an unexpected message write result.");
    }
  }

  throw new MessageCollisionError();
}

export async function getMessageRecords(
  bottleId,
  { env = process.env, fetchImpl = globalThis.fetch } = {},
) {
  const raw = await redisCommand(["HGETALL", bottleMessagesKey(bottleId)], {
    env,
    fetchImpl,
  });
  const hash = parseHash(raw);
  const records = [];
  for (const [messageId, value] of Object.entries(hash)) {
    records.push(parseMessageValue(value, messageId));
  }
  return sortMessages(records);
}

export async function getMessageRecord(
  bottleId,
  messageId,
  { env = process.env, fetchImpl = globalThis.fetch } = {},
) {
  if (!isValidMessageId(messageId)) {
    throw new TypeError("A valid message ID is required.");
  }
  const raw = await redisCommand(
    ["HGET", bottleMessagesKey(bottleId), messageId],
    { env, fetchImpl },
  );
  if (raw === null || raw === undefined) {
    return null;
  }
  return parseMessageValue(raw, messageId);
}

export async function updateMessageRecord(
  bottleId,
  messageId,
  updates,
  { env = process.env, fetchImpl = globalThis.fetch } = {},
) {
  if (!isValidMessageId(messageId)) {
    throw new TypeError("A valid message ID is required.");
  }

  const payload = {};
  if (typeof updates?.isRead === "boolean") {
    payload.isRead = updates.isRead;
  }
  if (typeof updates?.isSaved === "boolean") {
    payload.isSaved = updates.isSaved;
  }
  if (Object.keys(payload).length === 0) {
    throw new TypeError("At least one message status update is required.");
  }

  const result = await redisCommand(
    [
      "EVAL",
      UPDATE_MESSAGE_SCRIPT,
      "2",
      bottleKey(bottleId),
      bottleMessagesKey(bottleId),
      messageId,
      JSON.stringify(payload),
    ],
    { env, fetchImpl },
  );

  if (!Array.isArray(result) || typeof result[0] !== "string") {
    throw new StoreRequestError("Upstash Redis returned an unexpected message update result.");
  }
  if (result[0] === "not_found") {
    throw new MessageNotFoundError();
  }
  if (result[0] !== "ok" || typeof result[1] !== "string") {
    throw new StoreRequestError("Upstash Redis returned an unexpected message update result.");
  }
  return parseMessageValue(result[1], messageId);
}

export async function deleteMessageRecord(
  bottleId,
  messageId,
  {
    env = process.env,
    fetchImpl = globalThis.fetch,
    now = () => new Date(),
  } = {},
) {
  if (!isValidMessageId(messageId)) {
    throw new TypeError("A valid message ID is required.");
  }

  const result = await redisCommand(
    [
      "EVAL",
      DELETE_MESSAGE_SCRIPT,
      "2",
      bottleKey(bottleId),
      bottleMessagesKey(bottleId),
      messageId,
      nowIso(now),
    ],
    { env, fetchImpl },
  );

  if (!Array.isArray(result) || typeof result[0] !== "string") {
    throw new StoreRequestError("Upstash Redis returned an unexpected message delete result.");
  }
  if (result[0] === "bottle_not_found") {
    throw new MessageBottleNotFoundError();
  }
  if (result[0] === "message_not_found") {
    throw new MessageNotFoundError();
  }
  if (result[0] !== "ok") {
    throw new StoreRequestError("Upstash Redis returned an unexpected message delete result.");
  }

  const messageCount = Number.parseInt(String(result[1] ?? "0"), 10);
  return {
    deleted: true,
    messageCount: Number.isFinite(messageCount) && messageCount >= 0 ? messageCount : 0,
  };
}
