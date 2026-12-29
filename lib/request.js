export const MAX_JSON_BODY_BYTES = 16 * 1024;

export class RequestError extends Error {
  constructor(statusCode, code, message, details) {
    super(message);
    this.name = "RequestError";
    this.statusCode = statusCode;
    this.code = code;
    if (details !== undefined) {
      this.details = details;
    }
  }
}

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

export function getQueryParam(req, name) {
  const fromQuery = req?.query?.[name];
  if (typeof fromQuery === "string") {
    return fromQuery;
  }
  if (Array.isArray(fromQuery) && typeof fromQuery[0] === "string") {
    return fromQuery[0];
  }

  if (typeof req?.url === "string" && req.url.length > 0) {
    try {
      const url = new URL(req.url, "http://localhost");
      const value = url.searchParams.get(name);
      if (value !== null) {
        return value;
      }
    } catch {
      return null;
    }
  }

  return null;
}

export function getRequestOrigin(req) {
  const forwardedProto = readHeader(req, "x-forwarded-proto");
  const protoValue = String(Array.isArray(forwardedProto) ? forwardedProto[0] : forwardedProto ?? "https")
    .split(",")[0]
    .trim()
    .toLowerCase();
  const proto = protoValue === "http" || protoValue === "https" ? protoValue : "https";

  const forwardedHost = readHeader(req, "x-forwarded-host");
  const hostValue = readHeader(req, "host");
  const host = String(
    (Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost) ??
      (Array.isArray(hostValue) ? hostValue[0] : hostValue) ??
      "",
  )
    .split(",")[0]
    .trim();

  if (!host || !/^[A-Za-z0-9.-]+(?::\d+)?$|^\[[A-Fa-f0-9:]+\](?::\d+)?$/.test(host)) {
    return "http://localhost";
  }

  return `${proto}://${host}`;
}

export async function readJsonBody(req, { maxBytes = MAX_JSON_BODY_BYTES } = {}) {
  let raw;

  const contentLength = Number(readHeader(req, "content-length"));
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    throw new RequestError(413, "payload_too_large", "Request body is too large.");
  }

  if (req?.body !== undefined) {
    if (req.body === null) {
      raw = "";
    } else if (typeof req.body === "string") {
      raw = req.body;
    } else if (Buffer.isBuffer(req.body)) {
      if (req.body.length > maxBytes) {
        throw new RequestError(413, "payload_too_large", "Request body is too large.");
      }
      raw = req.body.toString("utf8");
    } else {
      return req.body;
    }
  } else {
    const chunks = [];
    let total = 0;
    try {
      for await (const chunk of req) {
        const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
        total += buffer.length;
        if (total > maxBytes) {
          throw new RequestError(413, "payload_too_large", "Request body is too large.");
        }
        chunks.push(buffer);
      }
    } catch (error) {
      if (error instanceof RequestError) {
        throw error;
      }
      throw new RequestError(400, "invalid_request", "Unable to read the request body.");
    }
    raw = Buffer.concat(chunks).toString("utf8");
  }

  if (Buffer.byteLength(raw, "utf8") > maxBytes) {
    throw new RequestError(413, "payload_too_large", "Request body is too large.");
  }

  if (raw.trim().length === 0) {
    throw new RequestError(400, "invalid_request", "A JSON request body is required.");
  }

  try {
    return JSON.parse(raw);
  } catch {
    throw new RequestError(400, "invalid_json", "Request body must be valid JSON.");
  }
}
