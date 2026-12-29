import test from "node:test";
import assert from "node:assert/strict";
import {
  SHARE_CAPTION_TEXT,
  STORY_CARD_HEIGHT,
  STORY_CARD_QUOTE,
  STORY_CARD_WIDTH,
  buildBottleUrl,
  buildShareCaption,
  buildSharePayload,
  buildStoryCardModel,
  copyText,
  downloadStoryCardPng,
  renderStoryCardCanvas,
  shareLink,
  storyCardFilename,
} from "../public/share.js";

const VALID_BOTTLE_ID = "AbCdEfGhIjKlMnOp";
const OWNER_KEY = "k".repeat(43);

function createMockCanvas() {
  const texts = [];
  const gradient = { addColorStop() {} };
  const ctx = {
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    lineCap: "",
    font: "",
    textAlign: "left",
    textBaseline: "alphabetic",
    globalAlpha: 1,
    shadowColor: "",
    shadowBlur: 0,
    shadowOffsetY: 0,
    createLinearGradient() {
      return gradient;
    },
    createRadialGradient() {
      return gradient;
    },
    measureText(text) {
      return { width: String(text).length * 18 };
    },
    fillRect() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    bezierCurveTo() {},
    closePath() {},
    fill() {},
    stroke() {},
    arc() {},
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    fillText(text, x, y) {
      texts.push({ text: String(text), x, y });
    },
  };
  let blobType = null;
  const canvas = {
    width: 0,
    height: 0,
    texts,
    getBlobType() {
      return blobType;
    },
    getContext(kind) {
      assert.equal(kind, "2d");
      return ctx;
    },
    toBlob(callback, type) {
      blobType = type;
      callback(new Blob(["fake-png"], { type }));
    },
  };
  return canvas;
}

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

test("story card model, caption, and filename use the exact Phase 5 sharing copy", () => {
  assert.equal(STORY_CARD_WIDTH, 1080);
  assert.equal(STORY_CARD_HEIGHT, 1920);
  assert.equal(
    STORY_CARD_QUOTE,
    "I made my own bottle. Leave me something to remember.",
  );
  assert.equal(
    SHARE_CAPTION_TEXT,
    "I created my own WAVELY bottle for 2027! Leave me a little wish, message, or something you want me to remember. Every message means something. 🌊",
  );

  const link = `https://wavely.example/b/${VALID_BOTTLE_ID}`;
  assert.equal(
    buildShareCaption(link),
    `${SHARE_CAPTION_TEXT}\n\n${link}`,
  );
  assert.equal(buildShareCaption(), SHARE_CAPTION_TEXT);
  assert.equal(
    storyCardFilename(VALID_BOTTLE_ID),
    `wavely-story-${VALID_BOTTLE_ID}.png`,
  );
  assert.equal(storyCardFilename("bad"), "wavely-story.png");

  const model = buildStoryCardModel(
    {
      id: VALID_BOTTLE_ID,
      title: "Wishes for 2027",
      ownerName: "Maya",
      color: "champagne",
      stopper: "cork",
      decoration: "confetti",
      atmosphere: "golden",
      note: "A private note that must not appear.",
      messages: [{ content: "Secret message" }],
      ownerKey: OWNER_KEY,
    },
    link,
  );
  assert.equal(model.width, 1080);
  assert.equal(model.height, 1920);
  assert.equal(model.kicker, "WAVELY 2027");
  assert.equal(model.subtitle, "A LITTLE BOTTLE OF WISHES");
  assert.equal(model.title, "Wishes for 2027");
  assert.equal(model.ownerName, "Maya");
  assert.equal(model.displayLink, `wavely.example/b/${VALID_BOTTLE_ID}`);
  assert.equal(model.color, "champagne");
  assert.equal(model.stopper, "cork");
  assert.equal(model.decoration, "confetti");
  assert.equal(model.atmosphere, "golden");
  const serialized = JSON.stringify(model);
  assert.equal(serialized.includes(OWNER_KEY), false);
  assert.equal(serialized.includes("Secret message"), false);
  assert.equal(serialized.includes("A private note"), false);
  assert.equal("messages" in model, false);
});

test("renderStoryCardCanvas draws a 1080×1920 card with public content only", () => {
  const canvas = createMockCanvas();
  const link = `https://wavely.example/b/${VALID_BOTTLE_ID}`;
  const rendered = renderStoryCardCanvas(
    canvas,
    {
      id: VALID_BOTTLE_ID,
      title: "Wishes for 2027",
      ownerName: "Maya",
      color: "ocean",
      stopper: "gold",
      decoration: "stars",
      atmosphere: "midnight",
      ownerKey: OWNER_KEY,
      messages: [{ content: "Secret message" }],
    },
    link,
  );
  assert.equal(rendered, true);
  assert.equal(canvas.width, 1080);
  assert.equal(canvas.height, 1920);
  const drawnText = canvas.texts.map((entry) => entry.text).join(" ");
  assert.match(drawnText, /WAVELY/);
  assert.match(drawnText, /2027/);
  assert.match(drawnText.replace(/\s+/g, ""), /ALITTLEBOTTLEOFWISHES/i);
  assert.match(drawnText, /Leave me something to remember/i);
  assert.match(drawnText, /Wishes for 2027/);
  assert.match(drawnText, /From Maya/);
  assert.match(drawnText, new RegExp(`wavely\\.example/b/${VALID_BOTTLE_ID}`));
  assert.equal(drawnText.includes(OWNER_KEY), false);
  assert.equal(drawnText.includes("Secret message"), false);
});

test("renderStoryCardCanvas returns false when canvas is unavailable", () => {
  assert.equal(renderStoryCardCanvas(null, {}), false);
  assert.equal(renderStoryCardCanvas({}, {}), false);
});

test("downloadStoryCardPng exports a PNG, triggers a download, and explains the Link sticker", async () => {
  const canvas = createMockCanvas();
  const anchors = [];
  const notifications = [];
  const fakeDocument = {
    body: { appendChild() {} },
    createElement() {
      const anchor = {
        style: {},
        click() {
          anchors.push({ href: anchor.href, download: anchor.download, rel: anchor.rel });
        },
        remove() {},
      };
      return anchor;
    },
  };
  const fakeUrl = {
    createObjectURL() {
      return "blob:wavely-story";
    },
    revokeObjectURL() {},
  };
  const result = await downloadStoryCardPng(
    canvas,
    `wavely-story-${VALID_BOTTLE_ID}.png`,
    {
      documentRef: fakeDocument,
      urlRef: fakeUrl,
      notify: (message, options) => notifications.push({ message, options }),
    },
  );
  assert.equal(result.filename, `wavely-story-${VALID_BOTTLE_ID}.png`);
  assert.equal(canvas.getBlobType(), "image/png");
  assert.equal(anchors.length, 1);
  assert.equal(anchors[0].download, `wavely-story-${VALID_BOTTLE_ID}.png`);
  assert.equal(anchors[0].href, "blob:wavely-story");
  assert.match(notifications[0].message, /Instagram Story/);
  assert.match(notifications[0].message, /Link sticker/);
  assert.equal(notifications[0].options.tone, "success");
});

test("copyText and shareLink handle clipboard, native share, cancellation, and fallback", async () => {
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, "document");

  const defineNavigator = (value) => {
    Object.defineProperty(globalThis, "navigator", {
      value,
      configurable: true,
      writable: true,
    });
  };

  try {
    let copied = "";
    defineNavigator({
      clipboard: {
        async writeText(text) {
          copied = text;
        },
      },
    });
    await copyText("hello");
    assert.equal(copied, "hello");

    const shared = [];
    defineNavigator({
      async share(payload) {
        shared.push(payload);
      },
    });
    assert.equal(
      await shareLink({ title: "Wavely", text: "Hi", url: "https://wavely.example/b/abc" }),
      "shared",
    );
    assert.equal(shared.length, 1);

    defineNavigator({
      async share() {
        const error = new Error("cancelled");
        error.name = "AbortError";
        throw error;
      },
    });
    assert.equal(
      await shareLink({ title: "Wavely", text: "Hi", url: "https://wavely.example/b/abc" }),
      "cancelled",
    );

    let fallbackCopied = "";
    defineNavigator({
      clipboard: {
        async writeText(text) {
          fallbackCopied = text;
        },
      },
      async share() {
        throw new Error("not supported");
      },
    });
    assert.equal(
      await shareLink({ title: "Wavely", text: "Hi", url: "https://wavely.example/b/abc" }),
      "copied",
    );
    assert.equal(fallbackCopied, "https://wavely.example/b/abc");

    let legacyCopy = "";
    defineNavigator({});
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      writable: true,
      value: {
        body: {
          appendChild() {},
        },
        createElement() {
          return {
            style: {},
            setAttribute() {},
            focus() {},
            select() {},
            setSelectionRange() {},
            remove() {},
            get value() {
              return legacyCopy;
            },
            set value(next) {
              legacyCopy = next;
            },
          };
        },
        execCommand(command) {
          assert.equal(command, "copy");
          return true;
        },
      },
    });
    await copyText("legacy copy");
    assert.equal(legacyCopy, "legacy copy");
  } finally {
    if (originalNavigator) {
      Object.defineProperty(globalThis, "navigator", originalNavigator);
    } else {
      delete globalThis.navigator;
    }
    if (originalDocument) {
      Object.defineProperty(globalThis, "document", originalDocument);
    } else {
      delete globalThis.document;
    }
  }
});
