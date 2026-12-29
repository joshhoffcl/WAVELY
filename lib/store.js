const DEFAULT_TIMEOUT_MS = 8000;

export class StoreConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = "StoreConfigError";
  }
}

export class StoreRequestError extends Error {
  constructor(message, { status = 0, cause } = {}) {
    super(message, cause ? { cause } : undefined);
    this.name = "StoreRequestError";
    this.status = status;
  }
}

export function getRedisConfig(env = process.env) {
  const url = typeof env?.UPSTASH_REDIS_REST_URL === "string" ? env.UPSTASH_REDIS_REST_URL.trim() : "";
  const token = typeof env?.UPSTASH_REDIS_REST_TOKEN === "string" ? env.UPSTASH_REDIS_REST_TOKEN.trim() : "";

  if (!url || !token) {
    throw new StoreConfigError(
      "Upstash Redis is not configured. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.",
    );
  }

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new StoreConfigError("UPSTASH_REDIS_REST_URL must be a valid URL.");
  }

  if (parsed.protocol !== "https:") {
    throw new StoreConfigError("UPSTASH_REDIS_REST_URL must use HTTPS.");
  }

  return { url: url.replace(/\/+$/, ""), token };
}

export function isRedisConfigured(env = process.env) {
  try {
    getRedisConfig(env);
    return true;
  } catch {
    return false;
  }
}

function requireKeyPart(value, label) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new TypeError(`A non-empty ${label} is required.`);
  }
  return value.trim();
}

export function bottleKey(id) {
  return `bottle:${requireKeyPart(id, "bottle id")}`;
}

export function bottleMessagesKey(id) {
  return `bottle:${requireKeyPart(id, "bottle id")}:messages`;
}

export function rateLimitKey(identifier) {
  return `ratelimit:${requireKeyPart(identifier, "rate-limit identifier")}`;
}

function normalizeCommand(command) {
  if (!Array.isArray(command) || command.length === 0) {
    throw new TypeError("A Redis command must be a non-empty array.");
  }

  const normalized = command.map((part) => {
    if (typeof part !== "string" && typeof part !== "number") {
      throw new TypeError("Redis command arguments must be strings or numbers.");
    }
    return String(part);
  });

  if (normalized[0].trim() === "") {
    throw new TypeError("A Redis command name is required.");
  }

  return normalized;
}

async function requestRedis(path, body, options = {}) {
  const {
    env = process.env,
    fetchImpl = globalThis.fetch,
    timeoutMs = DEFAULT_TIMEOUT_MS,
  } = options;
  const config = getRedisConfig(env);

  if (typeof fetchImpl !== "function") {
    throw new StoreRequestError("No fetch implementation is available for Upstash Redis.");
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let response;
  try {
    response = await fetchImpl(`${config.url}${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new StoreRequestError("Upstash Redis request timed out.");
    }
    throw new StoreRequestError("Unable to reach Upstash Redis.", { cause: error });
  } finally {
    clearTimeout(timer);
  }

  let raw;
  try {
    raw = await response.text();
  } catch (error) {
    throw new StoreRequestError("Unable to read the Upstash Redis response.", { cause: error });
  }

  let payload;
  try {
    payload = raw ? JSON.parse(raw) : null;
  } catch {
    throw new StoreRequestError("Upstash Redis returned an invalid response.", {
      status: response.status,
    });
  }

  if (!response.ok) {
    const detail =
      payload && typeof payload === "object" && typeof payload.error === "string"
        ? payload.error
        : "Upstash Redis request failed.";
    throw new StoreRequestError(detail, { status: response.status });
  }

  return payload;
}

export async function redisCommand(command, options = {}) {
  const normalized = normalizeCommand(command);
  const payload = await requestRedis("", normalized, options);

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new StoreRequestError("Upstash Redis returned an unexpected response.");
  }
  if (payload.error) {
    throw new StoreRequestError(String(payload.error));
  }

  return payload.result;
}

export async function redisPipeline(commands, options = {}) {
  if (!Array.isArray(commands) || commands.length === 0) {
    throw new TypeError("A Redis pipeline must contain at least one command.");
  }

  const normalized = commands.map(normalizeCommand);
  const payload = await requestRedis("/pipeline", normalized, options);

  if (!Array.isArray(payload)) {
    throw new StoreRequestError("Upstash Redis returned an unexpected pipeline response.");
  }

  return payload.map((entry) => {
    if (!entry || typeof entry !== "object") {
      throw new StoreRequestError("Upstash Redis returned an invalid pipeline entry.");
    }
    if (entry.error) {
      throw new StoreRequestError(String(entry.error));
    }
    return entry.result;
  });
}
