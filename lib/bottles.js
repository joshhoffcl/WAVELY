import {
  BOTTLE_BACKGROUNDS,
  BOTTLE_COLORS,
  BOTTLE_DECORATIONS,
  BOTTLE_STOPPERS,
  DEFAULT_BOTTLE_SETTINGS,
  MESSAGE_VISIBILITIES,
} from "./validation.js";
import {
  StoreRequestError,
  bottleKey,
  bottleMessagesKey,
  redisCommand,
} from "./store.js";
import {
  generateBottleId,
  generateOwnerKey as defaultGenerateOwnerKey,
  hashOwnerKey,
} from "./security.js";

export const BOTTLE_CREATE_MAX_ATTEMPTS = 5;
export const BOTTLE_CREATE_RATE_LIMIT = Object.freeze({
  limit: 10,
  windowSeconds: 60,
});

export class BottleCollisionError extends Error {
  constructor(message = "Unable to allocate a unique bottle ID.") {
    super(message);
    this.name = "BottleCollisionError";
  }
}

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
  throw new StoreRequestError("Stored bottle data is invalid.");
}

function parseAppearance(raw) {
  let source = raw;
  if (typeof raw === "string") {
    try {
      source = JSON.parse(raw);
    } catch {
      throw new StoreRequestError("Stored bottle appearance is invalid.");
    }
  }
  if (!isPlainObject(source)) {
    throw new StoreRequestError("Stored bottle appearance is invalid.");
  }

  const defaults = DEFAULT_BOTTLE_SETTINGS.appearance;
  return {
    color: BOTTLE_COLORS.includes(source.color) ? source.color : defaults.color,
    stopper: BOTTLE_STOPPERS.includes(source.stopper) ? source.stopper : defaults.stopper,
    decoration: BOTTLE_DECORATIONS.includes(source.decoration)
      ? source.decoration
      : defaults.decoration,
    background: BOTTLE_BACKGROUNDS.includes(source.background)
      ? source.background
      : defaults.background,
  };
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

function parseMessageCount(raw) {
  const value = Number.parseInt(String(raw ?? "0"), 10);
  return Number.isFinite(value) && value >= 0 ? value : 0;
}

export function normalizeStoredBottle(raw) {
  const hash = parseHash(raw);
  if (Object.keys(hash).length === 0) {
    return null;
  }
  if (typeof hash.id !== "string" || typeof hash.ownerKeyHash !== "string") {
    return null;
  }

  const createdAt = typeof hash.createdAt === "string" ? hash.createdAt : "";
  const updatedAt = typeof hash.updatedAt === "string" ? hash.updatedAt : createdAt;

  return {
    id: hash.id,
    ownerName: typeof hash.ownerName === "string" ? hash.ownerName : "",
    title: typeof hash.title === "string" ? hash.title : "",
    note: typeof hash.note === "string" ? hash.note : "",
    appearance: parseAppearance(hash.appearance),
    messageVisibility: MESSAGE_VISIBILITIES.includes(hash.messageVisibility)
      ? hash.messageVisibility
      : DEFAULT_BOTTLE_SETTINGS.messageVisibility,
    acceptingMessages: parseBoolean(hash.acceptingMessages, true),
    ownerKeyHash: hash.ownerKeyHash,
    messageCount: parseMessageCount(hash.messageCount),
    createdAt,
    updatedAt,
  };
}

export function toPublicBottle(record) {
  if (!record) {
    return null;
  }

  const bottle = {
    id: record.id,
    ownerName: record.ownerName,
    title: record.title,
    appearance: { ...record.appearance },
    messageVisibility: record.messageVisibility,
    acceptingMessages: Boolean(record.acceptingMessages),
    messageCount: record.messageCount ?? 0,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };

  if (record.messageVisibility === "link-access") {
    bottle.note = record.note;
  }

  return bottle;
}

export function toOwnerBottle(record) {
  if (!record) {
    return null;
  }

  return {
    id: record.id,
    ownerName: record.ownerName,
    title: record.title,
    note: record.note,
    appearance: { ...record.appearance },
    messageVisibility: record.messageVisibility,
    acceptingMessages: Boolean(record.acceptingMessages),
    messageCount: record.messageCount ?? 0,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

function hashFieldsFromRecord(record) {
  return [
    "id",
    record.id,
    "ownerName",
    record.ownerName,
    "title",
    record.title,
    "note",
    record.note,
    "appearance",
    JSON.stringify(record.appearance),
    "messageVisibility",
    record.messageVisibility,
    "acceptingMessages",
    record.acceptingMessages ? "1" : "0",
    "ownerKeyHash",
    record.ownerKeyHash,
    "messageCount",
    String(record.messageCount ?? 0),
    "createdAt",
    record.createdAt,
    "updatedAt",
    record.updatedAt,
  ];
}

export async function createBottleRecord(
  input,
  {
    env = process.env,
    fetchImpl = globalThis.fetch,
    now = () => new Date(),
    maxAttempts = BOTTLE_CREATE_MAX_ATTEMPTS,
    generateId = generateBottleId,
    generateOwnerKey = defaultGenerateOwnerKey,
  } = {},
) {
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1) {
    throw new TypeError("maxAttempts must be a positive integer.");
  }

  const appearance = {
    ...DEFAULT_BOTTLE_SETTINGS.appearance,
    ...(isPlainObject(input?.appearance) ? input.appearance : {}),
  };
  const messageVisibility = MESSAGE_VISIBILITIES.includes(input?.messageVisibility)
    ? input.messageVisibility
    : DEFAULT_BOTTLE_SETTINGS.messageVisibility;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const id = generateId();
    const ownerKey = generateOwnerKey();
    const ownerKeyHash = hashOwnerKey(ownerKey);
    const createdAt = nowIso(now);

    const claimed = await redisCommand(["HSETNX", bottleKey(id), "id", id], {
      env,
      fetchImpl,
    });

    if (Number(claimed) !== 1) {
      continue;
    }

    const record = {
      id,
      ownerName: String(input?.ownerName ?? ""),
      title: String(input?.title ?? ""),
      note: String(input?.note ?? ""),
      appearance,
      messageVisibility,
      acceptingMessages: true,
      ownerKeyHash,
      messageCount: 0,
      createdAt,
      updatedAt: createdAt,
    };

    try {
      await redisCommand(["HSET", bottleKey(id), ...hashFieldsFromRecord(record)], {
        env,
        fetchImpl,
      });
    } catch (error) {
      try {
        await redisCommand(["DEL", bottleKey(id)], { env, fetchImpl });
      } catch {
        // Best-effort cleanup; the original write error is more useful.
      }
      throw error;
    }

    // Redis hashes cannot exist while empty; bottle:{id}:messages is created
    // lazily on the first future message write. messageCount starts at 0.
    return {
      record,
      ownerKey,
      shareUrl: `/b/${id}`,
    };
  }

  throw new BottleCollisionError();
}

export async function getBottleRecord(
  id,
  { env = process.env, fetchImpl = globalThis.fetch } = {},
) {
  const raw = await redisCommand(["HGETALL", bottleKey(id)], { env, fetchImpl });
  return normalizeStoredBottle(raw);
}

export async function updateBottleRecord(
  id,
  updates,
  {
    env = process.env,
    fetchImpl = globalThis.fetch,
    now = () => new Date(),
  } = {},
) {
  const existing = await getBottleRecord(id, { env, fetchImpl });
  if (!existing) {
    return null;
  }

  const next = {
    ...existing,
    appearance: { ...existing.appearance },
  };
  const fields = [];

  if (updates.ownerName !== undefined) {
    next.ownerName = updates.ownerName;
    fields.push("ownerName", next.ownerName);
  }
  if (updates.title !== undefined) {
    next.title = updates.title;
    fields.push("title", next.title);
  }
  if (updates.note !== undefined) {
    next.note = updates.note;
    fields.push("note", next.note);
  }
  if (updates.appearance !== undefined) {
    next.appearance = { ...next.appearance, ...updates.appearance };
    fields.push("appearance", JSON.stringify(next.appearance));
  }
  if (updates.messageVisibility !== undefined) {
    next.messageVisibility = updates.messageVisibility;
    fields.push("messageVisibility", next.messageVisibility);
  }
  if (updates.acceptingMessages !== undefined) {
    next.acceptingMessages = Boolean(updates.acceptingMessages);
    fields.push("acceptingMessages", next.acceptingMessages ? "1" : "0");
  }

  next.updatedAt = nowIso(now);
  fields.push("updatedAt", next.updatedAt);

  await redisCommand(["HSET", bottleKey(id), ...fields], { env, fetchImpl });
  return next;
}

export async function deleteBottleRecord(
  id,
  { env = process.env, fetchImpl = globalThis.fetch } = {},
) {
  const deleted = await redisCommand(
    ["DEL", bottleKey(id), bottleMessagesKey(id)],
    { env, fetchImpl },
  );
  return Number(deleted) > 0;
}
