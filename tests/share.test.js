import test from "node:test";
import assert from "node:assert/strict";
import { buildBottleUrl, buildSharePayload } from "../public/share.js";

const VALID_BOTTLE_ID = "AbCdEfGhIjKlMnOp";

test("buildBottleUrl creates a clean public bottle URL", () => {
  assert.equal(
    buildBottleUrl(VALID_BOTTLE_ID, "https://wavely.example/"),
    `https://wavely.example/b/${VALID_BOTTLE_ID}`,
  );
  assert.equal(
    buildBottleUrl(VALID_BOTTLE_ID, "https://wavely.example"),
    `https://wavely.example/b/${VALID_BOTTLE_ID}`,
  );
  assert.equal(buildBottleUrl(VALID_BOTTLE_ID, ""), `/b/${VALID_BOTTLE_ID}`);
});

test("buildBottleUrl rejects invalid bottle IDs", () => {
  assert.throws(() => buildBottleUrl("short", "https://wavely.example"), TypeError);
  assert.throws(() => buildBottleUrl("../admin", "https://wavely.example"), TypeError);
  assert.throws(() => buildBottleUrl(null, "https://wavely.example"), TypeError);
});

test("buildSharePayload returns title, text, and URL for native sharing", () => {
  assert.deepEqual(
    buildSharePayload({
      bottleId: VALID_BOTTLE_ID,
      title: "Maya's 2027 bottle",
      description: "Leave a wish in my bottle.",
      origin: "https://wavely.example",
    }),
    {
      title: "Maya's 2027 bottle",
      text: "Leave a wish in my bottle.",
      url: `https://wavely.example/b/${VALID_BOTTLE_ID}`,
    },
  );

  const defaults = buildSharePayload({ bottleId: VALID_BOTTLE_ID, origin: "https://wavely.example" });
  assert.equal(defaults.title, "A WAVELY bottle");
  assert.match(defaults.text, /New Year wish/);
  assert.equal(defaults.url, `https://wavely.example/b/${VALID_BOTTLE_ID}`);
});
