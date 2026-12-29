import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_JSON_BODY_BYTES,
  RequestError,
  getQueryParam,
  getRequestOrigin,
  readJsonBody,
} from "../lib/request.js";

test("getQueryParam reads query objects, arrays, and URL search params", () => {
  assert.equal(getQueryParam({ query: { id: "abc" } }, "id"), "abc");
  assert.equal(getQueryParam({ query: { id: ["first", "second"] } }, "id"), "first");
  assert.equal(getQueryParam({ query: {}, url: "/api/page?id=from-url" }, "id"), "from-url");
  assert.equal(
    getQueryParam({ query: { id: 123 }, url: "/api/page?id=from-url" }, "id"),
    "from-url",
  );
  assert.equal(getQueryParam({ query: {}, url: "/api/page" }, "id"), null);
  assert.equal(getQueryParam({ query: {} }, "id"), null);
  assert.equal(getQueryParam({ query: { id: null } }, "id"), null);
});

test("getRequestOrigin honors forwarded headers, host, and safe fallbacks", () => {
  assert.equal(
    getRequestOrigin({
      headers: {
        host: "wavely.example",
        "x-forwarded-proto": "https",
      },
    }),
    "https://wavely.example",
  );
  assert.equal(
    getRequestOrigin({
      headers: {
        host: "internal:3000",
        "x-forwarded-host": "wavely.example",
        "x-forwarded-proto": "http, https",
      },
    }),
    "http://wavely.example",
  );
  assert.equal(
    getRequestOrigin({
      headers: { host: "wavely.example:3000" },
    }),
    "https://wavely.example:3000",
  );
  assert.equal(
    getRequestOrigin({
      headers: { host: "wavely.example", "x-forwarded-proto": "javascript" },
    }),
    "https://wavely.example",
  );
  assert.equal(getRequestOrigin({ headers: { host: "bad host" } }), "http://localhost");
  assert.equal(getRequestOrigin({ headers: { host: "evil.example/path" } }), "http://localhost");
  assert.equal(getRequestOrigin({ headers: {} }), "http://localhost");
  assert.equal(getRequestOrigin({}), "http://localhost");
});

test("readJsonBody reads object, string, and Buffer bodies", async () => {
  const object = { ownerName: "Maya" };
  assert.equal(await readJsonBody({ body: object }), object);
  assert.deepEqual(await readJsonBody({ body: '{"a":1}' }), { a: 1 });
  assert.deepEqual(await readJsonBody({ body: Buffer.from('{"b":2}') }), { b: 2 });
});

test("readJsonBody reads async iterable request streams and enforces size limits", async () => {
  async function* streamChunks(chunks) {
    for (const chunk of chunks) {
      yield chunk;
    }
  }

  assert.deepEqual(
    await readJsonBody({ body: undefined, stream: true, [Symbol.asyncIterator]: () => streamChunks(['{"ok":', "true}"]) }),
    { ok: true },
  );

  await assert.rejects(
    () =>
      readJsonBody({
        [Symbol.asyncIterator]: () => streamChunks([Buffer.alloc(10), Buffer.alloc(10)]),
      }, { maxBytes: 15 }),
    (error) => {
      assert.ok(error instanceof RequestError);
      assert.equal(error.statusCode, 413);
      assert.equal(error.code, "payload_too_large");
      return true;
    },
  );

  await assert.rejects(
    () =>
      readJsonBody({
        [Symbol.asyncIterator]: async function* brokenStream() {
          yield "{";
          throw new Error("stream broke");
        },
      }),
    (error) => {
      assert.ok(error instanceof RequestError);
      assert.equal(error.statusCode, 400);
      assert.equal(error.code, "invalid_request");
      return true;
    },
  );
});

test("readJsonBody rejects empty, malformed, oversized, and malformed-header bodies", async () => {
  const expectRequestError = async (req, status, code, options) => {
    await assert.rejects(
      () => readJsonBody(req, options),
      (error) => {
        assert.ok(error instanceof RequestError);
        assert.equal(error.statusCode, status);
        assert.equal(error.code, code);
        return true;
      },
    );
  };

  await expectRequestError({ body: "" }, 400, "invalid_request");
  await expectRequestError({ body: "   " }, 400, "invalid_request");
  await expectRequestError({ body: null }, 400, "invalid_request");
  await expectRequestError({ body: "{oops" }, 400, "invalid_json");
  await expectRequestError({ body: "x".repeat(MAX_JSON_BODY_BYTES + 1) }, 413, "payload_too_large");
  await expectRequestError(
    { headers: { "content-length": String(MAX_JSON_BODY_BYTES + 1) }, body: "" },
    413,
    "payload_too_large",
  );
  await expectRequestError({ body: "x".repeat(11) }, 413, "payload_too_large", { maxBytes: 10 });
  await expectRequestError(
    { headers: { "Content-Length": "999" }, body: "{}" },
    413,
    "payload_too_large",
    { maxBytes: 10 },
  );
});
