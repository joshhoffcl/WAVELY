import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { rateLimitKey, redisCommand, redisPipeline } from "./store.js";

const ID_BYTES = 12;
const OWNER_KEY_BYTES = 32;
const HASH_PATTERN = /^[a-f0-9]{64}$/;
const BEARER_PATTERN = /^Bearer\s+([A-Za-z0-9_-]+)$/i;

export function generateSecureId(byteLength = ID_BYTES) {
  if (!Number.isInteger(byteLength) || byteLength < 8 || byteLength > 64) {
    throw new RangeError("byteLength must be an integer between 8 and 64.");
  }
  return randomBytes(byteLength).toString("base64url");
}

export function generateBottleId() {
  return generateSecureId(ID_BYTES);
}

export function generateMessageId() {
  return generateSecureId(ID_BYTES);
}

export function generateOwnerKey() {
  return randomBytes(OWNER_KEY_BYTES).toString("base64url");
}

export function hashOwnerKey(ownerKey) {
  if (typeof ownerKey !== "string" || ownerKey.length === 0) {
    throw new TypeError("Owner key must be a non-empty string.");
  }
  return createHash("sha256").update(ownerKey, "utf8").digest("hex");
}

export function verifyOwnerKey(ownerKey, expectedHash) {
  if (typeof ownerKey !== "string" || ownerKey.length === 0) {
    return false;
  }
  if (typeof expectedHash !== "string" || !HASH_PATTERN.test(expectedHash)) {
    return false;
  }

  const actual = Buffer.from(hashOwnerKey(ownerKey), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

function readHeader(headers, name) {
  if (!headers) {
    return undefined;
  }
  if (typeof headers.get === "function") {
    return headers.get(name) ?? undefined;
  }

  const target = name.toLowerCase();
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() === target) {
      return headers[key];
    }
  }
  return undefined;
}

export function extractBearerToken(req) {
  const header = readHeader(req?.headers, "authorization");
  const value = Array.isArray(header) ? header[0] : header;

  if (typeof value !== "string") {
    return null;
  }

  const match = BEARER_PATTERN.exec(value.trim());
  return match ? match[1] : null;
}

export function hasAuthorizationHeader(req) {
  const header = readHeader(req?.headers, "authorization");
  const value = Array.isArray(header) ? header[0] : header;
  return typeof value === "string" && value.trim().length > 0;
}

export function isOwnerAuthorized(req, expectedHash) {
  const token = extractBearerToken(req);
  return token ? verifyOwnerKey(token, expectedHash) : false;
}

export function hashIdentifier(identifier) {
  if (typeof identifier !== "string" || identifier.trim() === "") {
    throw new TypeError("Identifier must be a non-empty string.");
  }
  return createHash("sha256").update(identifier.trim(), "utf8").digest("hex").slice(0, 32);
}

export function getClientIdentifier(req) {
  const forwarded = readHeader(req?.headers, "x-forwarded-for");
  const forwardedValue = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  const vercelForwarded = readHeader(req?.headers, "x-vercel-forwarded-for");
  const vercelForwardedValue = Array.isArray(vercelForwarded) ? vercelForwarded[0] : vercelForwarded;
  const realIp = readHeader(req?.headers, "x-real-ip");
  const realIpValue = Array.isArray(realIp) ? realIp[0] : realIp;
  const socketIp = req?.socket?.remoteAddress;
  const raw = String(forwardedValue ?? vercelForwardedValue ?? realIpValue ?? socketIp ?? "unknown")
    .split(",")[0]
    .trim() || "unknown";

  return hashIdentifier(raw);
}

export async function consumeRateLimit(
  identifier,
  {
    limit,
    windowSeconds,
    env = process.env,
    fetchImpl = globalThis.fetch,
    now = Date.now,
  } = {},
) {
  if (typeof identifier !== "string" || identifier.trim() === "") {
    throw new TypeError("A non-empty rate-limit identifier is required.");
  }
  if (!Number.isInteger(limit) || limit < 1) {
    throw new TypeError("limit must be a positive integer.");
  }
  if (!Number.isInteger(windowSeconds) || windowSeconds < 1) {
    throw new TypeError("windowSeconds must be a positive integer.");
  }
  if (typeof now !== "function") {
    throw new TypeError("now must be a function returning epoch milliseconds.");
  }

  const key = rateLimitKey(identifier.trim());
  const [rawCount, rawTtl] = await redisPipeline(
    [
      ["INCR", key],
      ["TTL", key],
    ],
    { env, fetchImpl },
  );

  const count = Number(rawCount);
  let ttl = Number(rawTtl);

  if (!Number.isFinite(count) || count < 1) {
    throw new Error("Unexpected rate-limit counter from Redis.");
  }

  if (!Number.isFinite(ttl) || ttl < 0) {
    await redisCommand(["EXPIRE", key, String(windowSeconds)], { env, fetchImpl });
    ttl = windowSeconds;
  }

  return {
    allowed: count <= limit,
    count,
    limit,
    remaining: Math.max(0, limit - count),
    resetAt: now() + ttl * 1000,
  };
}
