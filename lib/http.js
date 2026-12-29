export const CONTENT_SECURITY_POLICY = Object.freeze(
  [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "media-src 'self'",
    "manifest-src 'self'",
  ].join("; "),
);

const BASE_SECURITY_HEADERS = Object.freeze({
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
});

const JSON_HEADERS = Object.freeze({
  ...BASE_SECURITY_HEADERS,
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "Vary": "Authorization",
});

function applyHeaders(res, headers) {
  for (const [name, value] of Object.entries(headers)) {
    res.setHeader(name, value);
  }
}

export function sendJson(res, statusCode, payload, extraHeaders = {}) {
  res.statusCode = statusCode;
  applyHeaders(res, { ...JSON_HEADERS, ...extraHeaders });
  res.end(JSON.stringify(payload));
}

export function sendHtml(res, statusCode, html, extraHeaders = {}) {
  res.statusCode = statusCode;
  applyHeaders(res, {
    ...BASE_SECURITY_HEADERS,
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Security-Policy": CONTENT_SECURITY_POLICY,
    ...extraHeaders,
  });
  res.end(html);
}

export function sendMethodNotAllowed(res, allowedMethods) {
  const allowed = [...allowedMethods];
  sendJson(
    res,
    405,
    {
      error: "method_not_allowed",
      message: `Use ${allowed.join(", ")} for this endpoint.`,
      allowed,
    },
    { Allow: allowed.join(", ") },
  );
}

export function sendNoContent(res, extraHeaders = {}) {
  res.statusCode = 204;
  applyHeaders(res, {
    ...BASE_SECURITY_HEADERS,
    "Cache-Control": "no-store",
    ...extraHeaders,
  });
  res.end();
}

export function sendNotImplemented(res, { method, endpoint, plannedPhase, message }) {
  sendJson(res, 501, {
    error: "not_implemented",
    message,
    method,
    endpoint,
    plannedPhase,
  });
}
