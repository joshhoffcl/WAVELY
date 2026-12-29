import { DEMO_BOTTLE_ID, DEMO_ORIGIN } from "./demo.js";
import { createBottleArtwork } from "./art.js";
import { escapeHtml, openDialog, showToast, wireDialog } from "./ui.js";

const BOTTLE_ID_PATTERN = /^[A-Za-z0-9_-]{16}$/;

export function buildBottleUrl(bottleId, origin = globalThis.location?.origin ?? "") {
  if (typeof bottleId !== "string" || !BOTTLE_ID_PATTERN.test(bottleId)) {
    throw new TypeError("A valid bottle ID is required.");
  }

  const base = typeof origin === "string" ? origin.replace(/\/+$/, "") : "";
  return `${base}/b/${bottleId}`;
}

export function buildSharePayload({
  bottleId,
  title = "A WAVELY bottle",
  description = "Leave a New Year wish in my WAVELY bottle.",
  origin,
} = {}) {
  return {
    title,
    text: description,
    url: buildBottleUrl(bottleId, origin),
  };
}

export async function copyText(text) {
  if (typeof text !== "string" || text.length === 0) {
    throw new TypeError("Text to copy is required.");
  }

  if (
    typeof navigator !== "undefined" &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === "function"
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Fall through to the legacy copy path when clipboard permission is denied.
    }
  }

  if (typeof document === "undefined") {
    throw new Error("Clipboard access is not available.");
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.top = "-9999px";
  textarea.style.left = "-9999px";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.focus({ preventScroll: true });
  textarea.select();
  textarea.setSelectionRange(0, textarea.value.length);

  const copied = document.execCommand("copy");
  textarea.remove();

  if (!copied) {
    throw new Error("The browser rejected the copy command.");
  }
}

export async function shareLink(payload) {
  if (!payload || typeof payload.url !== "string" || payload.url.length === 0) {
    throw new TypeError("A share payload with a URL is required.");
  }

  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share(payload);
      return "shared";
    } catch (error) {
      if (error && error.name === "AbortError") {
        return "cancelled";
      }
    }
  }

  await copyText(payload.url);
  return "copied";
}

export function getDemoBottleLink(bottle) {
  const id = bottle?.id && BOTTLE_ID_PATTERN.test(bottle.id) ? bottle.id : DEMO_BOTTLE_ID;
  return buildBottleUrl(id, DEMO_ORIGIN);
}

function renderShareCard(bottle, link) {
  return `<div class="share-card atmosphere--${escapeHtml(bottle.atmosphere)}">
    <div class="share-card__brand">
      <svg class="brand-mark" aria-hidden="true" focusable="false"><use href="#wavely-mark"></use></svg>
      <span>WAVELY</span>
    </div>
    <div class="share-card__art" aria-hidden="true">
      ${createBottleArtwork({
        color: bottle.color,
        stopper: bottle.stopper,
        decoration: bottle.decoration,
        atmosphere: bottle.atmosphere,
        notes: [{ noteStyle: "classic" }],
        glow: 0.55,
        decorative: true,
        idPrefix: "wavely-share-card",
      })}
    </div>
    <div class="share-card__copy">
      <p class="share-card__eyebrow">New Year 2027</p>
      <h3 class="share-card__title">${escapeHtml(bottle.title)}</h3>
      <p class="share-card__tagline">A little bottle of New Year wishes.</p>
      <p class="share-card__owner">From ${escapeHtml(bottle.ownerName)}</p>
    </div>
    <p class="share-card__link">${escapeHtml(link.replace(/^https?:\/\//, ""))}</p>
  </div>`;
}

export function openShareDialog(bottle) {
  const dialog = document.getElementById("share-dialog");
  if (!dialog || !bottle) {
    return;
  }

  const link = getDemoBottleLink(bottle);
  const cardPreview = document.getElementById("share-card-preview");
  const linkInput = document.getElementById("share-link-input");
  const copyButton = document.getElementById("share-copy-button");
  const nativeButton = document.getElementById("share-native-button");
  const captionButton = document.getElementById("share-caption-button");
  const dialogCopy = document.getElementById("share-dialog-copy");

  if (cardPreview) {
    cardPreview.innerHTML = renderShareCard(bottle, link);
  }
  if (linkInput) {
    linkInput.value = link;
    linkInput.onclick = () => linkInput.select();
  }
  if (dialogCopy) {
    dialogCopy.textContent = `Send this link to the people you love. They don’t need an account — just a name and a wish for ${bottle.ownerName}.`;
  }

  if (copyButton) {
    copyButton.onclick = async () => {
      try {
        await copyText(link);
        showToast("Demo link copied — real links arrive with the backend.", {
          tone: "success",
        });
      } catch {
        showToast("Couldn’t copy automatically. Select the link and copy it manually.", {
          tone: "error",
        });
      }
    };
  }

  if (nativeButton) {
    const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
    nativeButton.hidden = !canShare;
    nativeButton.onclick = async () => {
      try {
        const result = await shareLink({
          title: `${bottle.title} — WAVELY`,
          text: `Leave a New Year wish in ${bottle.ownerName}’s bottle.`,
          url: link,
        });
        if (result === "copied") {
          showToast("Demo link copied — real links arrive with the backend.", {
            tone: "success",
          });
        }
      } catch {
        showToast("Couldn’t share automatically. Copy the link instead.", { tone: "error" });
      }
    };
  }

  if (captionButton) {
    captionButton.onclick = async () => {
      const caption = `A little bottle of New Year wishes from ${bottle.ownerName}.\n${bottle.title}\n${link}\n#WAVELY #NewYear2027`;
      try {
        await copyText(caption);
        showToast("Share caption copied.", { tone: "success" });
      } catch {
        showToast("Couldn’t copy the caption. Please try again.", { tone: "error" });
      }
    };
  }

  wireDialog(dialog);
  openDialog(dialog);
}

export function initShare({ onNotify } = {}) {
  const buttons = document.querySelectorAll("[data-share-page]");
  if (buttons.length === 0) {
    return;
  }

  buttons.forEach((button) => {
    button.addEventListener("click", async () => {
      const payload = {
        title: "WAVELY — New Year 2027",
        text: "A new year. A thousand wishes. Let your wishes find their way.",
        url: window.location.href.split("#")[0],
      };

      try {
        const result = await shareLink(payload);
        if (result === "copied") {
          const message = "Link copied. Share WAVELY with someone you love.";
          if (typeof onNotify === "function") {
            onNotify(message);
          } else {
            showToast(message, { tone: "success" });
          }
        }
      } catch {
        const message = "Couldn’t share automatically. Copy the address from your browser.";
        if (typeof onNotify === "function") {
          onNotify(message);
        } else {
          showToast(message, { tone: "error" });
        }
      }
    });
  });
}


