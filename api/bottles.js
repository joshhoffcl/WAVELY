import {
  sendJson,
  sendMethodNotAllowed,
  sendNoContent,
} from "../lib/http.js";
import {
  BottleCollisionError,
  BOTTLE_CREATE_RATE_LIMIT,
  createBottleRecord,
  deleteBottleRecord,
  getBottleRecord,
  toOwnerBottle,
  toPublicBottle,
  updateBottleRecord,
} from "../lib/bottles.js";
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
  validateBottleCreate,
  validateBottleId,
  validateBottleUpdate,
} from "../lib/validation.js";

const ALLOWED_METHODS = ["GET", "POST", "PATCH", "DELETE"];

function parsePositiveInteger(value, fallback) {
  if (typeof value === "string" && /^\d+$/.test(value.trim())) {
    const parsed = Number.parseInt(value.trim(), 10);
    if (Number.isSafeInteger(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return fallback;
}

export function getBottleCreateRateLimit(env = process.env) {
  return {
    limit: parsePositiveInteger(env?.WAVELY_BOTTLE_CREATE_LIMIT, BOTTLE_CREATE_RATE_LIMIT.limit),
    windowSeconds: parsePositiveInteger(
      env?.WAVELY_BOTTLE_CREATE_WINDOW_SECONDS,
      BOTTLE_CREATE_RATE_LIMIT.windowSeconds,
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
  if (error instanceof BottleCollisionError) {
    sendError(
      res,
      500,
      "bottle_creation_failed",
      "We couldn't create your bottle right now. Please try again.",
    );
    return;
  }
  console.error("WAVELY bottle API error:", error?.name ?? "Error");
  sendError(res, 500, "server_error", "Something went wrong. Please try again.");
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

function getBottleId(req) {
  const id = getQueryParam(req, "id");
  return validateBottleId(id);
}

async function handleCreate(req, res, options) {
  const body = await readJsonBody(req);
  const input = validateBottleCreate(body);
  const { env, fetchImpl, now } = options;

  const rateLimit = getBottleCreateRateLimit(env);
  const clientIdentifier = getClientIdentifier(req);
  const decision = await consumeRateLimit(`bottle-create:${clientIdentifier}`, {
    limit: rateLimit.limit,
    windowSeconds: rateLimit.windowSeconds,
    env,
    fetchImpl,
  });

  if (!decision.allowed) {
    const retryAfter = Math.max(1, Math.ceil((decision.resetAt - Date.now()) / 1000));
    sendError(
      res,
      429,
      "rate_limited",
      "Too many bottles created from this network. Please try again shortly.",
      { retryAfter },
      { "Retry-After": String(retryAfter) },
    );
    return;
  }

  const { record, ownerKey, shareUrl } = await createBottleRecord(input, {
    env,
    fetchImpl,
    now,
  });

  sendJson(res, 201, {
    success: true,
    bottle: toOwnerBottle(record),
    ownerKey,
    shareUrl,
  });
}

async function handleGet(req, res, options) {
  const id = getBottleId(req);
  const record = await getBottleRecord(id, options);
  if (!record) {
    sendError(res, 404, "not_found", "Bottle not found.");
    return;
  }

  const shareUrl = `/b/${id}`;
  if (hasAuthorizationHeader(req)) {
    const token = extractBearerToken(req);
    if (!token || !verifyOwnerKey(token, record.ownerKeyHash)) {
      sendError(res, 401, "unauthorized", "The owner key is invalid.");
      return;
    }
    sendJson(res, 200, {
      success: true,
      authorized: true,
      bottle: toOwnerBottle(record),
      shareUrl,
    });
    return;
  }

  sendJson(res, 200, {
    success: true,
    authorized: false,
    bottle: toPublicBottle(record),
    shareUrl,
  });
}

async function handleUpdate(req, res, options) {
  const id = getBottleId(req);
  const token = requireOwnerToken(req);
  const record = await getBottleRecord(id, options);
  if (!record) {
    sendError(res, 404, "not_found", "Bottle not found.");
    return;
  }
  if (!verifyOwnerKey(token, record.ownerKeyHash)) {
    sendError(res, 401, "unauthorized", "The owner key is invalid.");
    return;
  }

  const body = await readJsonBody(req);
  const updates = validateBottleUpdate(body);
  const updated = await updateBottleRecord(id, updates, options);
  if (!updated) {
    sendError(res, 404, "not_found", "Bottle not found.");
    return;
  }

  sendJson(res, 200, {
    success: true,
    bottle: toOwnerBottle(updated),
    shareUrl: `/b/${id}`,
  });
}

async function handleDelete(req, res, options) {
  const id = getBottleId(req);
  const token = requireOwnerToken(req);
  const record = await getBottleRecord(id, options);
  if (!record) {
    sendError(res, 404, "not_found", "Bottle not found.");
    return;
  }
  if (!verifyOwnerKey(token, record.ownerKeyHash)) {
    sendError(res, 401, "unauthorized", "The owner key is invalid.");
    return;
  }

  await deleteBottleRecord(id, options);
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
