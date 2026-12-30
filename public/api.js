import { isValidBottleId } from "./bottle-model.js";
import {
  isValidFacebookProfileUrl,
  isValidInstagramProfileUrl,
  isValidMessageId,
} from "./message-model.js";

const API_BASE = "/api/bottles";
const MESSAGES_BASE = "/api/messages";
const REQUEST_TIMEOUT_MS = 15000;

export class ApiError extends Error {
  constructor(message, { code = "request_failed", status = 0, details, retryAfter = null } = {}) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    if (details !== undefined) {
      this.details = details;
    }
    this.retryAfter = retryAfter;
  }
}

function parseRetryAfter(value) {
  if (typeof value !== "string" || value.trim() === "") {
    return null;
  }
  const seconds = Number.parseInt(value.trim(), 10);
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : null;
}

function fallbackMessage(status) {
  if (status === 404) return "We couldn’t find that bottle.";
  if (status === 429) return "Too many requests right now. Please try again shortly.";
  if (status >= 500) return "Bottle storage is temporarily unavailable. Please try again shortly.";
  return "Something went wrong. Please try again.";
}

async function readPayload(response) {
  try {
    const text = await response.text();
    if (!text) {
      return null;
    }
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  } catch {
    return null;
  }
}

async function requestJson(url, { method = "GET", body, ownerKey } = {}) {
  const headers = { Accept: "application/json" };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (typeof ownerKey === "string" && ownerKey.length > 0) {
    headers.Authorization = `Bearer ${ownerKey}`;
  }

  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS) : null;

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller?.signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new ApiError("The request took too long. Please try again.", {
        code: "network_error",
        status: 0,
      });
    }
    throw new ApiError("We couldn’t reach WAVELY. Check your connection and try again.", {
      code: "network_error",
      status: 0,
    });
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }

  const payload = await readPayload(response);

  if (!response.ok) {
    const message =
      payload && typeof payload.message === "string" && payload.message.trim().length > 0
        ? payload.message
        : fallbackMessage(response.status);
    const retryAfter =
      payload && Number.isFinite(payload.retryAfter)
        ? payload.retryAfter
        : parseRetryAfter(response.headers?.get?.("Retry-After"));
    throw new ApiError(message, {
      code: payload && typeof payload.error === "string" ? payload.error : "request_failed",
      status: response.status,
      details: payload?.details,
      retryAfter,
    });
  }

  if (response.status === 204) {
    return null;
  }

  if (!payload || typeof payload !== "object") {
    throw new ApiError("WAVELY returned an unexpected response. Please try again.", {
      code: "invalid_response",
      status: response.status,
    });
  }

  return payload;
}

export async function createBottle(input) {
  const payload = await requestJson(API_BASE, { method: "POST", body: input });
  if (!payload || !payload.bottle || typeof payload.ownerKey !== "string") {
    throw new ApiError("WAVELY returned an unexpected response. Please try again.", {
      code: "invalid_response",
      status: 201,
    });
  }
  return payload;
}

export async function fetchBottle(bottleId, { ownerKey } = {}) {
  if (!isValidBottleId(bottleId)) {
    throw new ApiError("A valid bottle ID is required.", {
      code: "validation_error",
      status: 400,
    });
  }
  const payload = await requestJson(`${API_BASE}?id=${encodeURIComponent(bottleId)}`, {
    method: "GET",
    ownerKey,
  });
  if (!payload || !payload.bottle) {
    throw new ApiError("WAVELY returned an unexpected response. Please try again.", {
      code: "invalid_response",
      status: 200,
    });
  }
  return payload;
}

export async function updateBottle(bottleId, ownerKey, updates) {
  if (!isValidBottleId(bottleId)) {
    throw new ApiError("A valid bottle ID is required.", {
      code: "validation_error",
      status: 400,
    });
  }
  if (typeof ownerKey !== "string" || ownerKey.length === 0) {
    throw new ApiError("An owner key is required.", { code: "unauthorized", status: 401 });
  }
  const payload = await requestJson(`${API_BASE}?id=${encodeURIComponent(bottleId)}`, {
    method: "PATCH",
    body: updates,
    ownerKey,
  });
  if (!payload || !payload.bottle) {
    throw new ApiError("WAVELY returned an unexpected response. Please try again.", {
      code: "invalid_response",
      status: 200,
    });
  }
  return payload;
}

export async function deleteBottle(bottleId, ownerKey) {
  if (!isValidBottleId(bottleId)) {
    throw new ApiError("A valid bottle ID is required.", {
      code: "validation_error",
      status: 400,
    });
  }
  if (typeof ownerKey !== "string" || ownerKey.length === 0) {
    throw new ApiError("An owner key is required.", { code: "unauthorized", status: 401 });
  }
  await requestJson(`${API_BASE}?id=${encodeURIComponent(bottleId)}`, {
    method: "DELETE",
    ownerKey,
  });
}


function messagesUrl(bottleId, messageId) {
  const params = new URLSearchParams({ bottle: bottleId });
  if (messageId !== undefined) {
    params.set("id", messageId);
  }
  return `${MESSAGES_BASE}?${params.toString()}`;
}

function requireOwnerKey(ownerKey) {
  if (typeof ownerKey !== "string" || ownerKey.length === 0) {
    throw new ApiError("An owner key is required.", { code: "unauthorized", status: 401 });
  }
}

export async function submitMessage(bottleId, input) {
  if (!isValidBottleId(bottleId)) {
    throw new ApiError("A valid bottle ID is required.", {
      code: "validation_error",
      status: 400,
    });
  }
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    typeof input.senderName !== "string" ||
    typeof input.facebookUrl !== "string" ||
    !isValidFacebookProfileUrl(input.facebookUrl) ||
    typeof input.instagramUrl !== "string" ||
    !isValidInstagramProfileUrl(input.instagramUrl) ||
    typeof input.content !== "string" ||
    typeof input.category !== "string" ||
    typeof input.appearance !== "string" ||
    input.consent !== true
  ) {
    throw new ApiError("Please check the wish details and try again.", {
      code: "validation_error",
      status: 400,
    });
  }
  const payload = await requestJson(messagesUrl(bottleId), {
    method: "POST",
    body: input,
  });
  if (!payload || typeof payload.message !== "object" || payload.message === null) {
    throw new ApiError("WAVELY returned an unexpected response. Please try again.", {
      code: "invalid_response",
      status: 201,
    });
  }
  return payload;
}

export async function fetchMessages(bottleId, { ownerKey } = {}) {
  if (!isValidBottleId(bottleId)) {
    throw new ApiError("A valid bottle ID is required.", {
      code: "validation_error",
      status: 400,
    });
  }
  const payload = await requestJson(messagesUrl(bottleId), {
    method: "GET",
    ownerKey,
  });
  if (!payload || !Array.isArray(payload.messages)) {
    throw new ApiError("WAVELY returned an unexpected response. Please try again.", {
      code: "invalid_response",
      status: 200,
    });
  }
  return payload;
}

export async function updateMessage(bottleId, ownerKey, messageId, updates) {
  if (!isValidBottleId(bottleId)) {
    throw new ApiError("A valid bottle ID is required.", {
      code: "validation_error",
      status: 400,
    });
  }
  requireOwnerKey(ownerKey);
  if (!isValidMessageId(messageId)) {
    throw new ApiError("A valid message ID is required.", {
      code: "validation_error",
      status: 400,
    });
  }
  if (!updates || typeof updates !== "object" || Array.isArray(updates)) {
    throw new ApiError("Please choose a message update.", {
      code: "validation_error",
      status: 400,
    });
  }
  const keys = Object.keys(updates);
  if (
    keys.length === 0 ||
    keys.some((key) => key !== "isRead" && key !== "isSaved") ||
    keys.some((key) => typeof updates[key] !== "boolean")
  ) {
    throw new ApiError("Please choose a valid message update.", {
      code: "validation_error",
      status: 400,
    });
  }
  const payload = await requestJson(messagesUrl(bottleId, messageId), {
    method: "PATCH",
    body: updates,
    ownerKey,
  });
  if (!payload || typeof payload.message !== "object" || payload.message === null) {
    throw new ApiError("WAVELY returned an unexpected response. Please try again.", {
      code: "invalid_response",
      status: 200,
    });
  }
  return payload;
}

export async function deleteMessage(bottleId, ownerKey, messageId) {
  if (!isValidBottleId(bottleId)) {
    throw new ApiError("A valid bottle ID is required.", {
      code: "validation_error",
      status: 400,
    });
  }
  requireOwnerKey(ownerKey);
  if (!isValidMessageId(messageId)) {
    throw new ApiError("A valid message ID is required.", {
      code: "validation_error",
      status: 400,
    });
  }
  await requestJson(messagesUrl(bottleId, messageId), {
    method: "DELETE",
    ownerKey,
  });
}

export function describeMessageError(error, fallback = "Something went wrong. Please try again.") {
  if (!(error instanceof ApiError)) {
    return fallback;
  }
  if (error.code === "rate_limited" || error.status === 429) {
    if (Number.isFinite(error.retryAfter) && error.retryAfter > 0) {
      return `You’ve sent several wishes in a short time. Please wait ${error.retryAfter} seconds and try again.`;
    }
    return "You’ve sent several wishes in a short time. Please wait a moment and try again.";
  }
  if (error.code === "messages_paused") {
    return "This bottle has paused new wishes right now.";
  }
  if (error.code === "bottle_full") {
    return "This bottle has reached its message limit.";
  }
  if (error.code === "messages_private") {
    return "This bottle keeps its messages private to the owner.";
  }
  if (error.code === "storage_unavailable" || error.status === 503) {
    return "Bottle storage is temporarily unavailable. Please try again shortly.";
  }
  if (error.code === "network_error") {
    return "We couldn’t reach WAVELY. Check your connection and try again.";
  }
  if (error.code === "not_found" || error.status === 404) {
    return "This bottle or wish is no longer available.";
  }
  if (error.code === "unauthorized" || error.status === 401) {
    return "Your owner key is invalid. Please enter it again.";
  }
  if (error.code === "validation_error" || error.status === 400) {
    return error.message || "Please check the details and try again.";
  }
  return error.message || fallback;
}

export function describeApiError(error, fallback = "Something went wrong. Please try again.") {
  if (!(error instanceof ApiError)) {
    return fallback;
  }
  if (error.code === "rate_limited" || error.status === 429) {
    return "Too many bottles were created from this network. Please wait a moment and try again.";
  }
  if (error.code === "storage_unavailable" || error.status === 503) {
    return "Bottle storage is temporarily unavailable. Please try again shortly.";
  }
  if (error.code === "network_error") {
    return "We couldn’t reach WAVELY. Check your connection and try again.";
  }
  if (error.code === "not_found" || error.status === 404) {
    return "This bottle is no longer available.";
  }
  if (error.code === "unauthorized" || error.status === 401) {
    return "Your owner key is invalid. Please enter it again.";
  }
  if (error.code === "validation_error" || error.status === 400) {
    return error.message || "Please check the details and try again.";
  }
  return error.message || fallback;
}
