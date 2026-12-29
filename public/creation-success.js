import { createBottleArtwork } from "./art.js";
import {
  OWNER_KEY_BACKUP_WARNING,
  downloadOwnerKeyBackup,
} from "./owner-key.js";
import { buildBottleUrl, copyText, openShareDialog } from "./share.js";
import { escapeHtml, showToast } from "./ui.js";

function arrowIcon() {
  return `<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M4 10h11M11 5.5 15.5 10 11 14.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

function renderSuccessArt(container, bottle) {
  if (!container) {
    return;
  }
  container.innerHTML = createBottleArtwork({
    color: bottle.color,
    stopper: bottle.stopper,
    decoration: bottle.decoration,
    atmosphere: bottle.atmosphere,
    notes: [{ noteStyle: "classic" }],
    glow: 0.55,
    ariaLabel: `Your ${bottle.title} bottle, ready to share.`,
  });
}

export function renderCreationSuccess(
  container,
  { bottle, ownerKey, keyPersisted = true, onCreateAnother } = {},
) {
  if (!container || !bottle || !ownerKey) {
    return;
  }

  const link = buildBottleUrl(bottle.id, window.location.origin);
  const savedKeyNote = keyPersisted
    ? "We’ve also saved this key in this browser so you can return to your bottle here. The server stores only a hash of it."
    : "Your browser blocked local storage. Copy this key now — you’ll need it to manage your bottle on another device or after refreshing.";

  document.title = "Bottle created — WAVELY";

  container.innerHTML = `<div class="container app-container">
    <div class="creation-success" data-creation-success>
      <div class="creation-success__hero">
        <div class="creation-success__copy">
          <a class="back-link" href="#/">
            <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M11.5 4.5 6 10l5.5 5.5M6.5 10H16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
            Back to home
          </a>
          <p class="eyebrow">Bottle created · New Year 2027</p>
          <h1 class="app-title">Your bottle is ready for 2027.</h1>
          <p class="app-subtitle">“${escapeHtml(bottle.title)}” by ${escapeHtml(bottle.ownerName)} is saved. Share its link with the people you love.</p>
          <div class="creation-success__actions">
            <a class="button button--primary" href="/b/${escapeHtml(bottle.id)}" id="creation-open-bottle">Open My Bottle ${arrowIcon()}</a>
            <button class="button button--secondary" type="button" id="creation-share">Share My Bottle</button>
            <button class="button button--ghost" type="button" id="creation-another">Create Another</button>
          </div>
        </div>
        <div class="creation-success__stage bottle-stage atmosphere--${escapeHtml(bottle.atmosphere)}">
          <div class="bottle-stage__top">
            <span class="stage-label">Your bottle</span>
            <span class="stage-label stage-label--muted">New Year 2027</span>
          </div>
          <div class="bottle-stage__art" id="creation-stage-art"></div>
          <p class="bottle-stage__hint">Saved and ready to share.</p>
        </div>
      </div>

      <div class="creation-success__grid">
        <section class="creation-key-card" aria-labelledby="creation-link-title">
          <p class="eyebrow">Shareable link</p>
          <h2 id="creation-link-title">One link for the people you love.</h2>
          <p class="creation-key-card__copy">Anyone with this link can open your bottle. Your owner key is never included in it.</p>
          <div class="share-link-row">
            <input id="creation-link-input" type="text" readonly value="${escapeHtml(link)}" aria-label="Shareable bottle link" spellcheck="false">
            <button class="button button--primary button--compact" type="button" id="creation-copy-link">Copy Link</button>
          </div>
        </section>

        <section class="creation-key-card creation-key-card--key" aria-labelledby="creation-key-title">
          <p class="eyebrow">Private owner key</p>
          <h2 id="creation-key-title">Save this key somewhere safe.</h2>
          <p class="creation-key-card__copy">This is the only time we’ll show it. Use it to manage your bottle on another device — never share it.</p>
          <div class="share-link-row">
            <input id="creation-key-input" type="text" readonly value="${escapeHtml(ownerKey)}" aria-label="Private owner key" spellcheck="false" autocomplete="off">
            <button class="button button--secondary button--compact" type="button" id="creation-copy-key">Copy Key</button>
          </div>
          <div class="creation-key-actions">
            <button class="button button--secondary button--compact" type="button" id="creation-download-key">Download Key Backup</button>
          </div>
          <p class="creation-key-note">${escapeHtml(savedKeyNote)}</p>
          <p class="creation-key-warning" id="creation-key-warning">${escapeHtml(OWNER_KEY_BACKUP_WARNING)}</p>
        </section>
      </div>
    </div>
  </div>`;

  renderSuccessArt(container.querySelector("#creation-stage-art"), bottle);

  const linkInput = container.querySelector("#creation-link-input");
  const keyInput = container.querySelector("#creation-key-input");

  container.querySelector("#creation-copy-link")?.addEventListener("click", async () => {
    try {
      await copyText(link);
      showToast("Bottle link copied.", { tone: "success" });
    } catch {
      linkInput?.focus();
      linkInput?.select();
      showToast("Couldn’t copy automatically. Select the link and copy it manually.", {
        tone: "error",
      });
    }
  });

  container.querySelector("#creation-copy-key")?.addEventListener("click", async () => {
    try {
      await copyText(ownerKey);
      showToast("Owner key copied. Keep it private.", { tone: "success" });
    } catch {
      keyInput?.focus();
      keyInput?.select();
      showToast("Couldn’t copy automatically. Select the key and save it somewhere safe.", {
        tone: "error",
      });
    }
  });

  container.querySelector("#creation-download-key")?.addEventListener("click", () => {
    try {
      const { filename } = downloadOwnerKeyBackup({
        bottleId: bottle.id,
        ownerKey,
        bottleTitle: bottle.title,
        ownerName: bottle.ownerName,
        link,
      });
      showToast(`Owner key backup downloaded (${filename}). Keep this file private.`, {
        tone: "success",
      });
    } catch {
      showToast(
        "Couldn’t download the owner key backup. Copy your key and save it somewhere safe.",
        { tone: "error" },
      );
    }
  });

  container.querySelector("#creation-share")?.addEventListener("click", () => {
    openShareDialog(bottle, { real: true, link });
  });

  container.querySelector("#creation-another")?.addEventListener("click", () => {
    if (typeof onCreateAnother === "function") {
      onCreateAnother();
      return;
    }
    window.location.assign(`${window.location.pathname}#/create`);
  });

  linkInput?.addEventListener("click", () => linkInput.select());
  keyInput?.addEventListener("click", () => keyInput.select());
}
