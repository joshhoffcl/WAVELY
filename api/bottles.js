import { sendMethodNotAllowed, sendNotImplemented } from "../lib/http.js";

// Phase 1 scaffold. Planned contract:
// POST   /api/bottles      -> create a bottle and return its one-time owner key (Phase 2)
// GET    /api/bottles?id=  -> read public bottle data, respecting privacy (Phase 2)
// PATCH  /api/bottles?id=  -> update settings and pause/resume submissions (Phase 2)
// DELETE /api/bottles?id=  -> delete the bottle and its messages (Phase 2)

const ALLOWED_METHODS = ["GET", "POST", "PATCH", "DELETE"];

const PLANNED_OPERATIONS = Object.freeze({
  GET: {
    phase: "Phase 2",
    message:
      "Bottle retrieval is planned for Phase 2 and is not available in this Phase 1 scaffold.",
  },
  POST: {
    phase: "Phase 2",
    message:
      "Bottle creation is planned for Phase 2 and is not available in this Phase 1 scaffold.",
  },
  PATCH: {
    phase: "Phase 2",
    message:
      "Bottle updates and pausing are planned for Phase 2 and are not available in this Phase 1 scaffold.",
  },
  DELETE: {
    phase: "Phase 2",
    message:
      "Bottle deletion is planned for Phase 2 and is not available in this Phase 1 scaffold.",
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
    endpoint: "/api/bottles",
    plannedPhase: operation.phase,
    message: operation.message,
  });
}
