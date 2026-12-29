import test from "node:test";
import assert from "node:assert/strict";
import bottlesHandler from "../api/bottles.js";
import messagesHandler from "../api/messages.js";
import pageHandler from "../api/page.js";

function createResponse() {
  const headers = {};
  return {
    statusCode: 0,
    headers,
    body: "",
    setHeader(name, value) {
      headers[name.toLowerCase()] = value;
    },
    end(chunk = "") {
      this.body = chunk;
    },
  };
}

async function invoke(handler, method) {
  const res = createResponse();
  await handler({ method, headers: {}, query: {} }, res);
  return res;
}

test("bottles API scaffold returns 501 for every planned method", async () => {
  for (const method of ["GET", "POST", "PATCH", "DELETE"]) {
    const res = await invoke(bottlesHandler, method);
    const payload = JSON.parse(res.body);

    assert.equal(res.statusCode, 501);
    assert.equal(res.headers["content-type"], "application/json; charset=utf-8");
    assert.equal(res.headers["cache-control"], "no-store");
    assert.equal(res.headers["x-content-type-options"], "nosniff");
    assert.equal(payload.error, "not_implemented");
    assert.equal(payload.method, method);
    assert.equal(payload.endpoint, "/api/bottles");
    assert.equal(payload.plannedPhase, "Phase 2");
    assert.match(payload.message, /Phase 1 scaffold/);
  }
});

test("bottles API scaffold returns 405 with Allow for unsupported methods", async () => {
  const res = await invoke(bottlesHandler, "PUT");
  const payload = JSON.parse(res.body);

  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.allow, "GET, POST, PATCH, DELETE");
  assert.equal(payload.error, "method_not_allowed");
  assert.deepEqual(payload.allowed, ["GET", "POST", "PATCH", "DELETE"]);
});

test("messages API scaffold returns 501 for planned methods and 405 otherwise", async () => {
  for (const method of ["POST", "DELETE"]) {
    const res = await invoke(messagesHandler, method);
    const payload = JSON.parse(res.body);

    assert.equal(res.statusCode, 501);
    assert.equal(payload.error, "not_implemented");
    assert.equal(payload.method, method);
    assert.equal(payload.endpoint, "/api/messages");
    assert.equal(payload.plannedPhase, "Phase 3");
  }

  const res = await invoke(messagesHandler, "GET");
  const payload = JSON.parse(res.body);

  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.allow, "POST, DELETE");
  assert.equal(payload.error, "method_not_allowed");
});

test("page API scaffold returns a safe HTML placeholder for GET", async () => {
  const res = await invoke(pageHandler, "GET");

  assert.equal(res.statusCode, 501);
  assert.equal(res.headers["content-type"], "text/html; charset=utf-8");
  assert.equal(res.headers["cache-control"], "no-store");
  assert.equal(res.headers["x-content-type-options"], "nosniff");
  assert.equal(res.headers["x-robots-tag"], "noindex");
  assert.match(res.body, /Bottle pages are on their way\./);
  assert.match(res.body, /href="\/"/);
  assert.match(res.body, /<meta name="robots" content="noindex">/);
  assert.doesNotMatch(res.body, /<script/i);
});

test("page API scaffold rejects non-GET methods", async () => {
  const res = await invoke(pageHandler, "POST");
  const payload = JSON.parse(res.body);

  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.allow, "GET");
  assert.equal(payload.error, "method_not_allowed");
});
