import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { renderBottlePage, renderUnavailablePage } from "../lib/bottle-page.js";
import { copyText } from "../public/share.js";
import { closeDialog, openDialog, scrollToTopInstant, wireDialog } from "../public/ui.js";

const ROOT = new URL("../", import.meta.url);
const BOTTLE_ID = "AbCdEfGhIjKlMnOpQrStUv";

async function readProjectFile(path) {
  return readFile(new URL(path, ROOT), "utf8");
}

function sampleBottle() {
  return {
    id: BOTTLE_ID,
    ownerName: "Maya",
    title: "Wishes for 2027",
    note: "A private note.",
    appearance: {
      color: "ocean-blue",
      stopper: "golden-cap",
      decoration: "golden-stars",
      background: "midnight-ocean",
    },
    messageVisibility: "owner-only",
    acceptingMessages: true,
    messageCount: 0,
    createdAt: "2026-12-29T10:00:00.000Z",
    updatedAt: "2026-12-29T10:00:00.000Z",
  };
}

async function readRefinementCss() {
  const css = await readProjectFile("public/style.css");
  const marker = css.indexOf("30. Mobile, touch & motion refinement pass");
  assert.ok(marker > 0, "missing mobile refinement stylesheet section");
  return { css, refinement: css.slice(marker) };
}

test("HTML shells expose mobile viewport, format detection, and a bottom share close action", async () => {
  const index = await readProjectFile("public/index.html");
  const bottle = renderBottlePage({ origin: "https://wavely.example", bottle: sampleBottle() });
  const unavailable = renderUnavailablePage({ status: 404, origin: "https://wavely.example" });

  for (const html of [index, bottle, unavailable]) {
    assert.match(
      html,
      /<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content">/,
    );
    assert.match(html, /<meta name="format-detection" content="telephone=no">/);
  }

  for (const html of [index, bottle]) {
    const shareDialog = html.match(/<dialog[^>]*id="share-dialog"[\s\S]*?<\/dialog>/)?.[0] ?? "";
    assert.ok(shareDialog, "share dialog markup should exist");
    assert.match(shareDialog, /data-close-dialog aria-label="Close share dialog"/);
    assert.match(shareDialog, /class="dialog-actions share-modal__footer"/);
    assert.match(shareDialog, /share-modal__footer[\s\S]*?data-close-dialog[\s\S]*?>\s*Close\s*</);
  }
});

test("refinement CSS covers safe areas, touch targets, wrapping, input zoom, and sticky share controls", async () => {
  const { refinement } = await readRefinementCss();

  assert.match(refinement, /a,\s*button,\s*input,\s*select,\s*textarea,\s*label\s*\{\s*touch-action: manipulation;/);
  assert.match(refinement, /-webkit-tap-highlight-color:/);
  assert.match(
    refinement,
    /\.wish-card__facebook:not\(\.wish-card__facebook--missing\),\s*\.message-letter__facebook:not\(\.message-letter__facebook--missing\):not\(p\)\s*\{[^}]*min-height: 44px;/,
  );
  assert.match(
    refinement,
    /\.wish-card__excerpt,\s*\.wish-card__content,\s*\.note-preview__content,[\s\S]*?overflow-wrap: anywhere;\s*word-break: break-word;/,
  );
  assert.match(refinement, /\.share-link-row input,\s*\.creation-key-card \.share-link-row input\s*\{\s*font-size: 1rem;/);
  assert.match(
    refinement,
    /\.app-dialog\s*\{[\s\S]*?100dvh - 32px - env\(safe-area-inset-top, 0px\) - env\(safe-area-inset-bottom, 0px\)[\s\S]*?-webkit-overflow-scrolling: touch;/,
  );
  assert.match(
    refinement,
    /\.share-dialog \.dialog-close\s*\{[\s\S]*?position: sticky;[\s\S]*?top: var\(--dialog-close-offset\);/,
  );
  assert.match(refinement, /\.share-modal__footer\s*\{/);
  assert.match(
    refinement,
    /@media \(min-width: 641px\)\s*\{[\s\S]*?\.owner-key-card h2\s*\{\s*padding-right: 48px;/,
  );
  assert.match(refinement, /@media \(max-height: 500px\)\s*\{[\s\S]*?--dialog-top-clearance: 56px;/);
  assert.match(
    refinement,
    /@media \(max-width: 860px\)\s*\{\s*\.primary-nav-wrap\s*\{[\s\S]*?100dvh - var\(--header-height\) - env\(safe-area-inset-top, 0px\) - 24px/,
  );
});

test("refinement CSS provides fallbacks for missing :has(), backdrop-filter, native dialogs, and mobile motion", async () => {
  const { css, refinement } = await readRefinementCss();

  assert.match(refinement, /\.consent-check:focus-within/);
  assert.match(refinement, /\.consent-check\.is-checked/);
  assert.match(refinement, /\.visibility-option:focus-within/);
  assert.match(refinement, /\.visibility-option\.is-selected \.option-card__check/);
  assert.match(refinement, /@supports not \(\(backdrop-filter: blur\(1px\)\) or \(-webkit-backdrop-filter: blur\(1px\)\)\)/);
  assert.match(refinement, /@supports not selector\(dialog:modal\)/);
  assert.match(refinement, /\.view\s*\{\s*animation-fill-mode: backwards;/);
  assert.match(refinement, /\.app-dialog\[open\]\s*\{\s*animation-fill-mode: backwards;/);
  assert.match(refinement, /\.message-letter\.is-unfolding\s*\{\s*animation-fill-mode: backwards;/);
  assert.match(refinement, /\.wish-flight\.is-complete \.wish-success\s*\{\s*animation-fill-mode: backwards;/);
  assert.match(
    refinement,
    /@media \(max-width: 760px\), \(hover: none\) and \(pointer: coarse\)\s*\{\s*body\s*\{\s*background-attachment: scroll;/,
  );
  assert.match(refinement, /\.ocean-backdrop \.star--twinkle,\s*\.art-stars \.star--twinkle\s*\{\s*animation: none;/);
  assert.match(
    css,
    /@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?animation: none !important;[\s\S]*?transition: none !important;/,
  );
});

test("client scripts sync fallback states, skip forced motion, and keep scroll resets and copy cleanup safe", async () => {
  const [realBottle, realWish, visitor, app, creator, share] = await Promise.all([
    readProjectFile("public/real-bottle.js"),
    readProjectFile("public/real-wish.js"),
    readProjectFile("public/visitor.js"),
    readProjectFile("public/app.js"),
    readProjectFile("public/creator.js"),
    readProjectFile("public/share.js"),
  ]);

  assert.match(realBottle, /function syncPrivacySelection\(\)/);
  assert.match(realBottle, /classList\.toggle\("is-selected", input\.checked\)/);
  assert.match(realBottle, /syncPrivacySelection\(\);\s*handlePrivacyRequest/);
  assert.match(realBottle, /if \(!prefersReducedMotion\(\)\)\s*\{\s*void letter\.offsetWidth;/);
  assert.equal(realBottle.includes('window.scrollTo({ top: 0, behavior: "auto" })'), false);

  for (const source of [realWish, visitor]) {
    assert.match(source, /consentCheck\?\.classList\.toggle\("is-checked", Boolean\(consentInput\?\.checked\)\)/);
    assert.match(source, /consentInput\??\.addEventListener\("change",[\s\S]*?syncConsentState\(\)/);
  }
  assert.match(realWish, /consentInput\.checked = false;[\s\S]*?syncConsentState\(\)/);

  assert.match(app, /window\.addEventListener\("scroll", scheduleScrollSync, \{ passive: true \}\)/);
  assert.match(app, /window\.addEventListener\("resize", scheduleScrollSync, \{ passive: true \}\)/);
  assert.match(app, /desktopQuery\.addListener\(closeOnDesktop\)/);
  assert.match(app, /remaining -= 1;[\s\S]*?observer\.disconnect\(\)/);

  assert.match(creator, /onCreateAnother: \(\) => \{[\s\S]*?scrollToTopInstant\(\);/);
  assert.match(share, /try \{[\s\S]*?document\.execCommand\("copy"\)[\s\S]*?\} finally \{\s*textarea\.remove\(\);/);
});

test("scrollToTopInstant forces instant scrolling and restores inline scroll behavior", () => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, "document");

  const setGlobals = (windowValue, documentValue) => {
    Object.defineProperty(globalThis, "window", {
      value: windowValue,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(globalThis, "document", {
      value: documentValue,
      configurable: true,
      writable: true,
    });
  };

  try {
    const calls = [];
    const root = { style: { scrollBehavior: "smooth" } };
    setGlobals(
      {
        scrollTo(...args) {
          calls.push({ args, behavior: root.style.scrollBehavior });
        },
      },
      { documentElement: root },
    );

    scrollToTopInstant();
    assert.deepEqual(calls, [{ args: [0, 0], behavior: "auto" }]);
    assert.equal(root.style.scrollBehavior, "smooth");

    setGlobals(
      {
        scrollTo() {
          throw new Error("scroll failed");
        },
      },
      { documentElement: root },
    );
    assert.throws(() => scrollToTopInstant(), /scroll failed/);
    assert.equal(root.style.scrollBehavior, "smooth");
  } finally {
    if (originalWindow) {
      Object.defineProperty(globalThis, "window", originalWindow);
    } else {
      delete globalThis.window;
    }
    if (originalDocument) {
      Object.defineProperty(globalThis, "document", originalDocument);
    } else {
      delete globalThis.document;
    }
  }
});

test("dialog fallbacks set accessible modal attributes, dispatch close, and handle Escape", async () => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  const originalEvent = Object.getOwnPropertyDescriptor(globalThis, "Event");

  const createDialog = () => {
    const attributes = new Map();
    const listeners = new Map();
    return {
      dataset: {},
      scrollTop: 48,
      get open() {
        return attributes.has("open");
      },
      setAttribute(name, value) {
        attributes.set(name, String(value));
      },
      getAttribute(name) {
        return attributes.has(name) ? attributes.get(name) : null;
      },
      removeAttribute(name) {
        attributes.delete(name);
      },
      hasAttribute(name) {
        return attributes.has(name);
      },
      addEventListener(type, listener) {
        if (!listeners.has(type)) listeners.set(type, []);
        listeners.get(type).push(listener);
      },
      dispatchEvent(event) {
        for (const listener of listeners.get(event.type) ?? []) {
          listener(event);
        }
        return true;
      },
      emit(type, event = {}) {
        for (const listener of listeners.get(type) ?? []) {
          listener(event);
        }
      },
      contains() {
        return false;
      },
    };
  };

  const dialog = createDialog();
  const modalClasses = new Set();
  const documentMock = {
    activeElement: null,
    documentElement: {
      classList: {
        toggle(name, force) {
          if (force) modalClasses.add(name);
          else modalClasses.delete(name);
        },
      },
    },
    querySelector(selector) {
      return selector === "dialog[open]" && dialog.open ? dialog : null;
    },
    getElementById() {
      return null;
    },
  };

  try {
    Object.defineProperty(globalThis, "window", {
      value: {},
      configurable: true,
      writable: true,
    });
    Object.defineProperty(globalThis, "document", {
      value: documentMock,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(globalThis, "Event", {
      value: class {
        constructor(type) {
          this.type = type;
        }
      },
      configurable: true,
      writable: true,
    });

    openDialog(dialog);
    assert.equal(dialog.open, true);
    assert.equal(dialog.getAttribute("role"), "dialog");
    assert.equal(dialog.getAttribute("aria-modal"), "true");
    assert.equal(dialog.scrollTop, 0);
    assert.equal(modalClasses.has("modal-open"), true);

    let onCloseCalled = false;
    wireDialog(dialog, {
      onClose() {
        onCloseCalled = true;
      },
    });
    let prevented = false;
    dialog.emit("keydown", {
      key: "Escape",
      preventDefault() {
        prevented = true;
      },
    });
    assert.equal(prevented, true);
    assert.equal(dialog.open, false);
    assert.equal(dialog.hasAttribute("role"), true);
    assert.equal(modalClasses.has("modal-open"), false);
    assert.equal(onCloseCalled, true);
    await Promise.resolve();
  } finally {
    if (originalWindow) {
      Object.defineProperty(globalThis, "window", originalWindow);
    } else {
      delete globalThis.window;
    }
    if (originalDocument) {
      Object.defineProperty(globalThis, "document", originalDocument);
    } else {
      delete globalThis.document;
    }
    if (originalEvent) {
      Object.defineProperty(globalThis, "Event", originalEvent);
    } else {
      delete globalThis.Event;
    }
  }
});

test("copyText fallback always removes the temporary textarea and marks it hidden", async () => {
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, "document");

  try {
    Object.defineProperty(globalThis, "navigator", {
      value: {},
      configurable: true,
      writable: true,
    });

    const attributes = {};
    const removed = [];
    let style = {};
    const documentMock = {
      body: { appendChild() {} },
      createElement() {
        style = {};
        return {
          style,
          setAttribute(name, value) {
            attributes[name] = value;
          },
          focus() {},
          select() {},
          setSelectionRange() {},
          remove() {
            removed.push(true);
          },
        };
      },
      execCommand() {
        return false;
      },
    };
    Object.defineProperty(globalThis, "document", {
      value: documentMock,
      configurable: true,
      writable: true,
    });

    await assert.rejects(() => copyText("legacy copy"), /rejected the copy command/);
    assert.equal(removed.length, 1);
    assert.equal(attributes.readonly, "");
    assert.equal(attributes["aria-hidden"], "true");
    assert.equal(style.fontSize, "16px");

    documentMock.execCommand = () => {
      throw new Error("copy denied");
    };
    await assert.rejects(() => copyText("legacy copy"), /copy denied/);
    assert.equal(removed.length, 2);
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
