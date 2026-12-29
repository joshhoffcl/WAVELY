import {
  sendJson,
  sendMethodNotAllowed,
  sendNoContent,
} from "../lib/http.js";
import { getBottleRecord } from "../lib/bottles.js";
import {
  MESSAGE_CAPACITY,
  MESSAGE_RATE_LIMIT,
  MessageBottleNotFoundError,
  MessageBottlePausedError,
  MessageCapacityError,
  MessageCollisionError,
  MessageNotFoundError,
  createMessageRecord,
  deleteMessageRecord,
  getMessageRecords,
  toOwnerMessage,
  toPublicMessage,
  updateMessageRecord,
} from "../lib/messages.js";
import {
  RequestError,
  getQueryParam,
  readJsonBody,
} from "../lib/request.js";
import {
  StoreConfigError,
  StoreRequestError,
} from "../lib/store.js";
import {
  consumeRateLimit,
  extractBearerToken,
  getClientIdentifier,
  hasAuthorizationHeader,
  verifyOwnerKey,
} from "../lib/security.js";
import {
  ValidationError,
  isValidBottleId,
  isValidMessageId,
  validateMessageInput,
  validateMessageUpdate,
} from "../lib/validation.js";

const ALLOWED_METHODS = ["GET", "POST", "PATCH", "DELETE"];

function readHeader(req, name) {
  const headers = req?.headers;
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

function parsePositiveInteger(value, fallback) {
  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    if (Number.isSafeInteger(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return fallback;
}

export function getMessageLimits(env = process.env) {
  return {
    capacity: parsePositiveInteger(env?.WAVELY_MESSAGE_LIMIT_PER_BOTTLE, MESSAGE_CAPACITY),
    rateLimit: parsePositiveInteger(env?.WAVELY_MESSAGE_RATE_LIMIT, MESSAGE_RATE_LIMIT.limit),
    rateWindowSeconds: parsePositiveInteger(
      env?.WAVELY_MESSAGE_RATE_WINDOW_SECONDS,
      MESSAGE_RATE_LIMIT.windowSeconds,
    ),
  };
}

function sendError(res, statusCode, error, message, extra = {}, headers = {}) {
  sendJson(res, statusCode, { error, message, ...extra }, headers);
}

function handleError(res, error) {
  if (error instanceof ValidationError) {
    sendError(res, 400, "validation_error", error.message, { details: error.errors });
    return;
  }
  if (error instanceof RequestError) {
    sendError(
      res,
      error.statusCode,
      error.code,
      error.message,
      error.details !== undefined ? { details: error.details } : {},
    );
    return;
  }
  if (error instanceof StoreConfigError || error instanceof StoreRequestError) {
    sendError(
      res,
      503,
      "storage_unavailable",
      "Bottle storage is temporarily unavailable. Please try again shortly.",
    );
    return;
  }
  if (error instanceof MessageBottleNotFoundError) {
    sendError(res, 404, "not_found", "Bottle not found.");
    return;
  }
  if (error instanceof MessageNotFoundError) {
    sendError(res, 404, "not_found", "Message not found.");
    return;
  }
  if (error instanceof MessageBottlePausedError) {
    sendError(res, 403, "messages_paused", "This bottle has paused new wishes right now.");
    return;
  }
  if (error instanceof MessageCapacityError) {
    sendError(res, 409, "bottle_full", "This bottle has reached its message limit.");
    return;
  }
  if (error instanceof MessageCollisionError) {
    sendError(
      res,
      500,
      "message_creation_failed",
      "We couldn't send your wish right now. Please try again.",
    );
    return;
  }
  console.error("WAVELY message API error:", error?.name ?? "Error");
  sendError(res, 500, "server_error", "Something went wrong. Please try again.");
}

function requireJsonContentType(req) {
  const header = readHeader(req, "content-type");
  const value = Array.isArray(header) ? header[0] : header;
  if (typeof value !== "string" || !/^application\/json(?:\s*;|$)/i.test(value.trim())) {
    throw new RequestError(
      415,
      "unsupported_media_type",
      "Content-Type must be application/json.",
    );
  }
}

function requireBottleId(req) {
  const id = getQueryParam(req, "bottle");
  if (!isValidBottleId(id)) {
    throw new ValidationError([
      { field: "bottle", message: "A valid bottle ID is required." },
    ]);
  }
  return id;
}

function requireMessageId(req) {
  const id = getQueryParam(req, "id");
  if (!isValidMessageId(id)) {
    throw new ValidationError([
      { field: "id", message: "A valid message ID is required." },
    ]);
  }
  return id;
}

function requireOwnerToken(req) {
  if (!hasAuthorizationHeader(req)) {
    throw new RequestError(401, "unauthorized", "An owner key is required.");
  }
  const token = extractBearerToken(req);
  if (!token) {
    throw new RequestError(401, "unauthorized", "The owner key is invalid.");
  }
  return token;
}

async function handleCreate(req, res, options) {
  requireJsonContentType(req);
  const bottleId = requireBottleId(req);
  const body = await readJsonBody(req);
  const input = validateMessageInput(body);
  const { env, fetchImpl, now } = options;

  const record = await getBottleRecord(bottleId, { env, fetchImpl });
  if (!record) {
    sendError(res, 404, "not_found", "Bottle not found.");
    return;
  }
  if (!record.acceptingMessages) {
    sendError(res, 403, "messages_paused", "This bottle has paused new wishes right now.");
    return;
  }

  const limits = getMessageLimits(env);
  if (record.messageCount >= limits.capacity) {
    sendError(res, 409, "bottle_full", "This bottle has reached its message limit.");
    return;
  }

  const decision = await consumeRateLimit(`message-submit:${getClientIdentifier(req)}`, {
    limit: limits.rateLimit,
    windowSeconds: limits.rateWindowSeconds,
    env,
    fetchImpl,
  });
  if (!decision.allowed) {
    const retryAfter = Math.max(1, Math.ceil((decision.resetAt - Date.now()) / 1000));
    sendError(
      res,
      429,
      "rate_limited",
      "You’ve sent several wishes in a short time. Please wait a moment and try again.",
      { retryAfter },
      { "Retry-After": String(retryAfter) },
    );
    return;
  }

  const created = await createMessageRecord(bottleId, input, {
    env,
    fetchImpl,
    now,
    capacity: limits.capacity,
  });

  sendJson(res, 201, {
    success: true,
    message: toPublicMessage(created),
  });
}

async function handleGet(req, res, options) {
  const bottleId = requireBottleId(req);
  const { env, fetchImpl } = options;
  const record = await getBottleRecord(bottleId, { env, fetchImpl });
  if (!record) {
    sendError(res, 404, "not_found", "Bottle not found.");
    return;
  }

  if (hasAuthorizationHeader(req)) {
    const token = extractBearerToken(req);
    if (!token || !verifyOwnerKey(token, record.ownerKeyHash)) {
      sendError(res, 401, "unauthorized", "The owner key is invalid.");
      return;
    }
    const records = await getMessageRecords(bottleId, { env, fetchImpl });
    const messages = records.map(toOwnerMessage);
    sendJson(res, 200, {
      success: true,
      authorized: true,
      bottleId,
      messages,
      count: messages.length,
    });
    return;
  }

  if (record.messageVisibility !== "link-access") {
    sendError(
      res,
      403,
      "messages_private",
      "This bottle keeps its messages private to the owner.",
    );
    return;
  }

  const records = await getMessageRecords(bottleId, { env, fetchImpl });
  const messages = records.map(toPublicMessage);
  sendJson(res, 200, {
    success: true,
    authorized: false,
    bottleId,
    messages,
    count: messages.length,
  });
}

async function handleUpdate(req, res, options) {
  requireJsonContentType(req);
  const bottleId = requireBottleId(req);
  const messageId = requireMessageId(req);
  const token = requireOwnerToken(req);
  const { env, fetchImpl } = options;

  const record = await getBottleRecord(bottleId, { env, fetchImpl });
  if (!record) {
    sendError(res, 404, "not_found", "Bottle not found.");
    return;
  }
  if (!verifyOwnerKey(token, record.ownerKeyHash)) {
    sendError(res, 401, "unauthorized", "The owner key is invalid.");
    return;
  }

  const body = await readJsonBody(req);
  const updates = validateMessageUpdate(body);
  const updated = await updateMessageRecord(bottleId, messageId, updates, {
    env,
    fetchImpl,
  });

  sendJson(res, 200, {
    success: true,
    message: toOwnerMessage(updated),
  });
}

async function handleDelete(req, res, options) {
  const bottleId = requireBottleId(req);
  const messageId = requireMessageId(req);
  const token = requireOwnerToken(req);
  const { env, fetchImpl, now } = options;

  const record = await getBottleRecord(bottleId, { env, fetchImpl });
  if (!record) {
    sendError(res, 404, "not_found", "Bottle not found.");
    return;
  }
  if (!verifyOwnerKey(token, record.ownerKeyHash)) {
    sendError(res, 401, "unauthorized", "The owner key is invalid.");
    return;
  }

  await deleteMessageRecord(bottleId, messageId, { env, fetchImpl, now });
  sendNoContent(res);
}

export default async function handler(req, res, options = {}) {
  const method = String(req?.method ?? "GET").toUpperCase();

  if (!ALLOWED_METHODS.includes(method)) {
    sendMethodNotAllowed(res, ALLOWED_METHODS);
    return;
  }

  const resolvedOptions = {
    env: options.env ?? process.env,
    fetchImpl: options.fetchImpl ?? globalThis.fetch,
    now: options.now ?? (() => new Date()),
  };

  try {
    switch (method) {
      case "POST":
        await handleCreate(req, res, resolvedOptions);
        break;
      case "GET":
        await handleGet(req, res, resolvedOptions);
        break;
      case "PATCH":
        await handleUpdate(req, res, resolvedOptions);
        break;
      case "DELETE":
        await handleDelete(req, res, resolvedOptions);
        break;
      default:
        sendMethodNotAllowed(res, ALLOWED_METHODS);
    }
  } catch (error) {
    handleError(res, error);
  }
}
