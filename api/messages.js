import { sendMethodNotAllowed, sendNotImplemented } from "../lib/http.js";

// Phase 1 scaffold. Planned contract:
// POST   /api/messages?bottle=      -> submit a visitor message (Phase 3)
// DELETE /api/messages?bottle=&id=  -> owner-authorized message deletion (Phase 3)

const ALLOWED_METHODS = ["POST", "DELETE"];

const PLANNED_OPERATIONS = Object.freeze({
  POST: {
    phase: "Phase 3",
    message:
      "Message submission is planned for Phase 3 and is not available in this Phase 1 scaffold.",
  },
  DELETE: {
    phase: "Phase 3",
    message:
      "Owner-authorized message deletion is planned for Phase 3 and is not available in this Phase 1 scaffold.",
  },
});

export default async function handler(req, res) {
  const method = String(req?.method ?? "GET").toUpperCase();

  if (!ALLOWED_METHODS.includes(method)) {
    sendMethodNotAllowed(res, ALLOWED_METHODS);
    return;
  }

  const operation = PLANNED_OPERATIONS[method];
  sendNotImplemented(res, {
    method,
    endpoint: "/api/messages",
    plannedPhase: operation.phase,
    message: operation.message,
  });
}
