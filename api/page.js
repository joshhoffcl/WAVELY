import { sendHtml, sendMethodNotAllowed } from "../lib/http.js";
import { getBottleRecord, toPublicBottle } from "../lib/bottles.js";
import { getQueryParam, getRequestOrigin } from "../lib/request.js";
import { isValidBottleId } from "../lib/validation.js";
import { renderBottlePage, renderUnavailablePage } from "../lib/bottle-page.js";
import { StoreConfigError, StoreRequestError } from "../lib/store.js";

const ALLOWED_METHODS = ["GET"];

function sendUnavailable(res, status, origin) {
  const headers = { "X-Robots-Tag": "noindex" };
  if (status >= 500) {
    headers["Retry-After"] = "30";
  }
  sendHtml(res, status, renderUnavailablePage({ status, origin }), headers);
}

export default async function handler(req, res, options = {}) {
  const method = String(req?.method ?? "GET").toUpperCase();

  if (!ALLOWED_METHODS.includes(method)) {
    sendMethodNotAllowed(res, ALLOWED_METHODS);
    return;
  }

  const origin = getRequestOrigin(req);
  const id = getQueryParam(req, "id");

  if (!isValidBottleId(id)) {
    sendUnavailable(res, 404, origin);
    return;
  }

  let bottle;
  try {
    const record = await getBottleRecord(id, {
      env: options.env ?? process.env,
      fetchImpl: options.fetchImpl ?? globalThis.fetch,
    });
    if (!record) {
      sendUnavailable(res, 404, origin);
      return;
    }
    bottle = toPublicBottle(record);
  } catch (error) {
    if (error instanceof StoreConfigError || error instanceof StoreRequestError) {
      sendUnavailable(res, 503, origin);
      return;
    }
    sendUnavailable(res, 500, origin);
    return;
  }

  sendHtml(res, 200, renderBottlePage({ bottle, origin }));
}
