import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_BOTTLE_SETTINGS,
  DEFAULT_MESSAGE_SETTINGS,
  LIMITS,
  ValidationError,
  escapeHtml,
  isValidBottleId,
  isValidMessageId,
  sanitizePlainText,
  validateBottleCreate,
  validateBottleId,
  validateBottleUpdate,
  validateMessageId,
  validateMessageInput,
} from "../lib/validation.js";

const VALID_BOTTLE_ID = "AbCdEfGhIjKlMnOp";
const VALID_MESSAGE_ID = "QrStUvWxYz012345";

function validBottleInput(overrides = {}) {
  return {
    ownerName: "  Joshua  ",
    title: "  Wishes for 2027  ",
    ...overrides,
  };
}

test("sanitizePlainText collapses single-line whitespace and strips control characters", () => {
  assert.equal(sanitizePlainText("  Hello\n\tworld\u0000  "), "Hello world");
  assert.equal(sanitizePlainText("A\u0007B\u007FC"), "A B C");
  assert.equal(sanitizePlainText(42), "");
});

test("sanitizePlainText preserves useful line breaks in multiline text", () => {
  const input = "  First line  \r\n\r\n\r\nSecond\tline\u0000  \r\nThird line  ";
  assert.equal(sanitizePlainText(input, { multiline: true }), "First line\n\nSecond  line\nThird line");
});

test("validateBottleCreate returns trimmed values and safe defaults", () => {
  const result = validateBottleCreate(validBottleInput());

  assert.deepEqual(result, {
    ownerName: "Joshua",
    title: "Wishes for 2027",
    description: "",
    appearance: DEFAULT_BOTTLE_SETTINGS.appearance,
    color: DEFAULT_BOTTLE_SETTINGS.color,
    decoration: DEFAULT_BOTTLE_SETTINGS.decoration,
    privacy: DEFAULT_BOTTLE_SETTINGS.privacy,
    messageLimit: DEFAULT_BOTTLE_SETTINGS.messageLimit,
  });
});

test("validateBottleCreate accepts approved customization values and normalizes colors", () => {
  const result = validateBottleCreate({
    ownerName: "Maya",
    title: "New Year, Same Us",
    description: "  A little note for the year ahead.\n\nWith love.  ",
    appearance: "round",
    color: "#d9b46a",
    decoration: "fireworks",
    privacy: "public",
    messageLimit: 250,
  });

  assert.equal(result.description, "A little note for the year ahead.\n\nWith love.");
  assert.equal(result.appearance, "round");
  assert.equal(result.color, "#D9B46A");
  assert.equal(result.decoration, "fireworks");
  assert.equal(result.privacy, "public");
  assert.equal(result.messageLimit, 250);
});

test("validateBottleCreate reports missing, oversized, and invalid fields", () => {
  assert.throws(
    () =>
      validateBottleCreate({
        ownerName: "   ",
        title: "x".repeat(LIMITS.title + 1),
        appearance: "invisible",
        color: "#FF00FF",
        decoration: "confetti",
        privacy: "secret",
        messageLimit: 5,
        ownerKeyHash: "not-allowed",
      }),
    (error) => {
      assert.ok(error instanceof ValidationError);
      assert.equal(error.statusCode, 400);
      const fields = error.errors.map((entry) => entry.field);
      assert.ok(fields.includes("ownerName"));
      assert.ok(fields.includes("title"));
      assert.ok(fields.includes("appearance"));
      assert.ok(fields.includes("color"));
      assert.ok(fields.includes("decoration"));
      assert.ok(fields.includes("privacy"));
      assert.ok(fields.includes("messageLimit"));
      assert.ok(fields.includes("ownerKeyHash"));
      return true;
    },
  );
});

test("validateBottleCreate rejects non-object bodies", () => {
  assert.throws(() => validateBottleCreate(null), ValidationError);
  assert.throws(() => validateBottleCreate([]), ValidationError);
  assert.throws(() => validateBottleCreate("hello"), ValidationError);
});

test("validateBottleUpdate accepts partial updates, including pause and resume", () => {
  assert.deepEqual(validateBottleUpdate({ paused: true }), { paused: true });
  assert.deepEqual(validateBottleUpdate({ title: "  A New Title  ", color: "#eaf2f8" }), {
    title: "A New Title",
    color: "#EAF2F8",
  });
  assert.deepEqual(validateBottleUpdate({ description: null }), { description: "" });
});

test("validateBottleUpdate rejects empty, unknown, and invalid updates", () => {
  assert.throws(() => validateBottleUpdate({}), ValidationError);
  assert.throws(() => validateBottleUpdate({ ownerKeyHash: "abc" }), ValidationError);
  assert.throws(() => validateBottleUpdate({ paused: "yes" }), ValidationError);
  assert.throws(() => validateBottleUpdate({ messageLimit: 501 }), ValidationError);
  assert.throws(() => validateBottleUpdate({ appearance: null }), ValidationError);
  assert.throws(() => validateBottleUpdate({ title: null }), ValidationError);
});

test("validateMessageInput returns sanitized plain text and defaults", () => {
  const result = validateMessageInput({
    content: "  May the new year bring you quiet joy.\n\nAnd good coffee.  ",
    senderName: "  Sam  ",
  });

  assert.deepEqual(result, {
    content: "May the new year bring you quiet joy.\n\nAnd good coffee.",
    senderName: "Sam",
    noteAppearance: DEFAULT_MESSAGE_SETTINGS.noteAppearance,
    noteColor: DEFAULT_MESSAGE_SETTINGS.noteColor,
  });
});

test("validateMessageInput accepts approved note appearance and color", () => {
  const result = validateMessageInput({
    content: "Happy 2027!",
    senderName: "Alex",
    noteAppearance: "starlight",
    noteColor: "#f4d8a8",
  });

  assert.equal(result.noteAppearance, "starlight");
  assert.equal(result.noteColor, "#F4D8A8");
});

test("validateMessageInput rejects missing, oversized, and unknown fields", () => {
  assert.throws(
    () =>
      validateMessageInput({
        content: "   ",
        senderName: "x".repeat(LIMITS.senderName + 1),
        noteAppearance: "neon",
        noteColor: "#000000",
        html: "<script>alert(1)</script>",
      }),
    (error) => {
      assert.ok(error instanceof ValidationError);
      const fields = error.errors.map((entry) => entry.field);
      assert.ok(fields.includes("content"));
      assert.ok(fields.includes("senderName"));
      assert.ok(fields.includes("noteAppearance"));
      assert.ok(fields.includes("noteColor"));
      assert.ok(fields.includes("html"));
      return true;
    },
  );
});

test("visitor content is preserved as plain text and escaped only for HTML output", () => {
  const payload = '<img src=x onerror="alert(1)"> & <script>alert(2)</script>';
  const result = validateMessageInput({
    content: payload,
    senderName: "<b>Sam</b>",
  });

  assert.equal(result.content, payload);
  assert.equal(result.senderName, "<b>Sam</b>");
  assert.equal(
    escapeHtml(result.content),
    "&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; &lt;script&gt;alert(2)&lt;/script&gt;",
  );
  assert.equal(escapeHtml(result.senderName), "&lt;b&gt;Sam&lt;/b&gt;");
  assert.equal(escapeHtml("'single'"), "&#39;single&#39;");
});

test("message length is counted in Unicode code points", () => {
  const emoji = "🌊";
  const accepted = validateMessageInput({
    content: emoji.repeat(LIMITS.messageContent),
    senderName: "Sam",
  });
  assert.equal([...accepted.content].length, LIMITS.messageContent);

  assert.throws(
    () =>
      validateMessageInput({
        content: emoji.repeat(LIMITS.messageContent + 1),
        senderName: "Sam",
      }),
    ValidationError,
  );
});

test("ID validators accept 16-character URL-safe IDs and reject unsafe values", () => {
  assert.equal(isValidBottleId(VALID_BOTTLE_ID), true);
  assert.equal(isValidMessageId(VALID_MESSAGE_ID), true);
  assert.equal(isValidBottleId("short"), false);
  assert.equal(isValidBottleId("AbCdEfGhIjKlMnOp!"), false);
  assert.equal(isValidBottleId("AbCdEfGhIjKlMnO "), false);
  assert.equal(isValidBottleId(null), false);

  assert.equal(validateBottleId(VALID_BOTTLE_ID), VALID_BOTTLE_ID);
  assert.equal(validateMessageId(VALID_MESSAGE_ID), VALID_MESSAGE_ID);
  assert.throws(() => validateBottleId("not-valid"), ValidationError);
  assert.throws(() => validateMessageId("not-valid"), ValidationError);
});
