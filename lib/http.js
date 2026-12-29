const JSON_HEADERS = Object.freeze({
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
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
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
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

export function sendNotImplemented(res, { method, endpoint, plannedPhase, message }) {
  sendJson(res, 501, {
    error: "not_implemented",
    message,
    method,
    endpoint,
    plannedPhase,
  });
}
