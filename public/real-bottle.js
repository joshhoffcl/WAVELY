import { createBottleArtwork, createOptionIcon } from "./art.js";
import {
  ApiError,
  deleteBottle,
  deleteMessage,
  describeApiError,
  describeMessageError,
  fetchBottle,
  fetchMessages,
  updateBottle,
  updateMessage,
} from "./api.js";
import {
  getVisibilityDescription,
  getVisibilityLabel,
  getVisibilityShortLabel,
  isValidBottleId,
  normalizeBottleFromApi,
  toApiAppearance,
} from "./bottle-model.js";
import { ATMOSPHERES, BOTTLE_COLORS, DECORATIONS, STOPPERS } from "./demo.js";
import { iconMarkup, refreshIcons, setIconLabel } from "./icons.js";
import {
  filterMessages,
  getMessageAppearanceName,
  getMessageCategoryName,
  getMessageStats,
  isValidFacebookProfileUrl,
  isValidInstagramProfileUrl,
  normalizeFacebookProfileUrl,
  normalizeInstagramProfileUrl,
  normalizeMessageFromApi,
  normalizeMessagesFromApi,
} from "./message-model.js";
import { hideRealWishFlight, renderRealWishView } from "./real-wish.js";
import {
  OWNER_KEY_BACKUP_WARNING,
  downloadOwnerKeyBackup,
  getOwnerKey,
  isValidOwnerKey,
  removeOwnerKey,
  saveOwnerKey,
} from "./owner-key.js";
import { buildBottleUrl, openShareDialog, copyText } from "./share.js";
import {
  closeDialog,
  confirmAction,
  escapeHtml,
  formatDate,
  getInitial,
  openDialog,
  prefersReducedMotion,
  showToast,
  truncate,
  wireDialog,
} from "./ui.js";

const state = {
  bottleId: null,
  bottle: null,
  ownerKey: null,
  authorized: false,
  previewAsVisitor: false,
  customizeOpen: false,
  loading: true,
  error: null,
  deleted: false,
  busy: false,
  privacyRequestPending: false,
  notice: null,
  notify: showToast,
  dialogsWired: false,
  messages: [],
  messagesLoaded: false,
  messagesLoading: false,
  messagesError: null,
  messagesMode: null,
  messagesRequestId: 0,
  messageFilter: "all",
  messageBusy: false,
  activeMessageId: null,
  viewerReadOnly: false,
  wishOpen: false,
};

function notify(message, options) {
  if (typeof state.notify === "function") {
    state.notify(message, options);
  } else {
    showToast(message, options);
  }
}

function arrowIcon() {
  return iconMarkup("arrow-right", "icon-arrow");
}

function lockIcon() {
  return iconMarkup("lock");
}

function starIcon() {
  return iconMarkup("star", "icon-star");
}

function keyIcon() {
  return iconMarkup("key-round");
}

const FACEBOOK_PROFILE_FALLBACK = "Facebook profile not provided.";
const INSTAGRAM_PROFILE_FALLBACK = "Instagram profile not provided.";

function renderProfileLink(
  message,
  platform,
  { className = platform === "instagram" ? "wish-card__instagram" : "wish-card__facebook", compact = true } = {},
) {
  const isInstagram = platform === "instagram";
  const rawUrl = isInstagram ? message?.instagramUrl : message?.facebookUrl;
  const isValid = isInstagram ? isValidInstagramProfileUrl : isValidFacebookProfileUrl;
  const normalize = isInstagram ? normalizeInstagramProfileUrl : normalizeFacebookProfileUrl;
  const url = message && isValid(rawUrl) ? normalize(rawUrl) : "";
  const fallback = isInstagram ? INSTAGRAM_PROFILE_FALLBACK : FACEBOOK_PROFILE_FALLBACK;
  if (!url) {
    return `<span class="${escapeHtml(className)} ${escapeHtml(className)}--missing">${fallback}</span>`;
  }
  const sender = message?.senderName || "sender";
  const network = isInstagram ? "Instagram" : "Facebook";
  const label = compact ? `${network} profile` : `Open ${sender}'s ${network} profile in a new tab`;
  return `<a class="${escapeHtml(className)}" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(label)}">${iconMarkup("external-link")}<span>${network} Profile</span></a>`;
}

function renderFacebookProfileLink(message, options = {}) {
  return renderProfileLink(message, "facebook", options);
}

function renderInstagramProfileLink(message, options = {}) {
  return renderProfileLink(message, "instagram", options);
}

function setRealState(container, value) {
  if (container) {
    container.dataset.realState = value;
  }
  document.body.dataset.realState = value;
}

function stageArtHtml(
  bottle,
  {
    count = bottle.messageCount,
    notes = [],
    floatingNotes = false,
    idPrefix = "wavely-real-stage",
    ariaLabel,
  } = {},
) {
  const noteList = Array.isArray(notes) ? notes : [];
  return createBottleArtwork({
    color: bottle.color,
    stopper: bottle.stopper,
    decoration: bottle.decoration,
    atmosphere: bottle.atmosphere,
    notes: noteList,
    noteCount: count,
    glow: count > 0 ? Math.min(1, 0.3 + count * 0.08) : 0.18,
    floatingNotes,
    decorative: false,
    idPrefix,
    ariaLabel: ariaLabel ?? `A ${bottle.title} bottle from ${bottle.ownerName}.`,
  });
}

function getOwnerBottleLink() {
  if (!state.bottleId) {
    return "";
  }
  try {
    return buildBottleUrl(state.bottleId, globalThis.location?.origin ?? "");
  } catch {
    return "";
  }
}

function formatBottleCreatedLabel(bottle) {
  const formatted = bottle?.createdAt ? formatDate(bottle.createdAt, { long: true }) : "";
  return formatted || "Date unavailable";
}

function messageNotes(messages) {
  return (Array.isArray(messages) ? messages : []).map((message) => ({
    noteStyle: message.appearance,
  }));
}

function renderLoading(container) {
  setRealState(container, "loading");
  container.innerHTML = `<div class="container app-container">
    <div class="state-view loading-state" role="status" aria-live="polite">
      <div class="loading-orbit" aria-hidden="true"><span></span><span></span><span></span></div>
      <h1 class="app-title">Finding this bottle…</h1>
      <p class="app-subtitle">Listening for the tide and checking the bottle’s details.</p>
      <div class="skeleton-grid" aria-hidden="true">
        <div class="skeleton skeleton--stage"></div>
        <div class="skeleton-stack">
          <div class="skeleton skeleton--line"></div>
          <div class="skeleton skeleton--line skeleton--short"></div>
          <div class="skeleton skeleton--card"></div>
        </div>
      </div>
    </div>
  </div>`;
}

function renderUnavailable(container) {
  const status = state.error?.status ?? 404;
  const temporary = status >= 500;
  setRealState(container, temporary ? "unavailable" : "not-found");
  document.title = temporary ? "The tide is out for a moment - WAVELY" : "Bottle unavailable - WAVELY";

  container.innerHTML = `<div class="container app-container">
    <div class="state-view unavailable-state">
      <div class="state-view__art state-view__art--small" aria-hidden="true">${createBottleArtwork({ notes: [], glow: 0.12, decorative: true, idPrefix: "wavely-real-unavailable" })}</div>
      <h1 class="app-title">${temporary ? "The tide is out for a moment." : "This bottle has drifted out of reach."}</h1>
      <p class="app-subtitle">${temporary ? "We couldn’t load this bottle right now. Please try again in a little while." : "The link may be incomplete, or the bottle may have been removed. You can always create a bottle of your own for 2027."}</p>
      <div class="state-view__actions">
        ${temporary ? `<button class="button button--primary" type="button" id="real-retry">Try Again</button>` : `<a class="button button--primary" href="/#/create">Create your own bottle</a>`}
        <a class="button button--secondary" href="/">Return home</a>
      </div>
    </div>
  </div>`;

  container.querySelector("#real-retry")?.addEventListener("click", () => {
    loadBottle();
  });
}

function renderDeleted(container) {
  setRealState(container, "deleted");
  document.title = "Bottle deleted - WAVELY";
  container.innerHTML = `<div class="container app-container">
    <div class="state-view no-bottle-state" data-real-deleted>
      <div class="state-view__art state-view__art--small" aria-hidden="true">${createBottleArtwork({ notes: [], glow: 0.1, decorative: true, idPrefix: "wavely-real-deleted" })}</div>
      <h1 class="app-title">Your bottle has been permanently deleted.</h1>
      <p class="app-subtitle">All associated messages have been deleted. Your unique bottle link and owner key no longer work. You can always create a new bottle for 2027.</p>
      <div class="state-view__actions">
        <a class="button button--primary" href="/">Return Home</a>
        <a class="button button--secondary" href="/#/create">Create Another Bottle</a>
      </div>
    </div>
  </div>`;
}

function mapLoadError(error) {
  if (error instanceof ApiError && error.status === 404) {
    return { status: 404 };
  }
  if (error instanceof ApiError && error.status === 400) {
    return { status: 404 };
  }
  return { status: 503 };
}

function desiredMessagesMode() {
  if (state.authorized && !state.previewAsVisitor) {
    return "owner";
  }
  if (state.bottle?.messageVisibility === "link-access") {
    return "public";
  }
  return "none";
}

async function loadMessagesForCurrentMode({ force = false, preserveOnError = false } = {}) {
  const mode = desiredMessagesMode();
  if (mode === "none") {
    state.messagesRequestId += 1;
    state.messages = [];
    state.messagesLoaded = true;
    state.messagesLoading = false;
    state.messagesError = null;
    state.messagesMode = "none";
    return { ok: true, error: null };
  }

  const sameMode = state.messagesMode === mode;
  if (!force && state.messagesLoaded && sameMode) {
    return { ok: true, error: null };
  }

  const hadLoadedMessages = preserveOnError && sameMode && state.messagesLoaded;
  const requestId = ++state.messagesRequestId;
  if (!sameMode) {
    state.messages = [];
  }
  state.messagesMode = mode;
  state.messagesLoading = true;
  state.messagesError = null;

  try {
    const payload = await fetchMessages(state.bottleId, {
      ownerKey: mode === "owner" ? state.ownerKey : undefined,
    });
    if (requestId !== state.messagesRequestId) {
      return { ok: false, stale: true, error: null };
    }
    const messages = normalizeMessagesFromApi(payload);
    state.messages = messages;
    state.messagesLoaded = true;
    state.messagesLoading = false;
    state.messagesError = null;
    if (state.bottle) {
      state.bottle.messageCount = messages.length;
    }
    return { ok: true, error: null };
  } catch (error) {
    if (requestId !== state.messagesRequestId) {
      return { ok: false, stale: true, error: null };
    }
    state.messagesLoading = false;
    const message = describeMessageError(
      error,
      mode === "owner"
        ? "We couldn’t load your wishes right now. Please try again."
        : "We couldn’t load the wishes inside right now. Please try again.",
    );
    if (hadLoadedMessages) {
      state.messagesError = null;
      state.messagesLoaded = true;
      return { ok: false, error: message };
    }
    state.messages = [];
    state.messagesLoaded = false;
    state.messagesError = message;
    return { ok: false, error: message };
  }
}

function openWishComposer() {
  if (state.bottle && !state.bottle.acceptingMessages) {
    notify("New wishes are temporarily paused. Please come back later.", { tone: "default" });
    return;
  }
  state.wishOpen = true;
  state.customizeOpen = false;
  render();
  window.scrollTo({ top: 0, behavior: "auto" });
}

function closeWishComposer() {
  hideRealWishFlight();
  state.wishOpen = false;
  render();
  window.scrollTo({ top: 0, behavior: "auto" });
}

function handleWishSubmitted() {
  if (state.bottle) {
    state.bottle.messageCount += 1;
  }
  state.messagesLoaded = false;
}

async function returnToBottleFromWish() {
  hideRealWishFlight();
  state.wishOpen = false;
  await loadMessagesForCurrentMode({ force: true });
  render();
  window.scrollTo({ top: 0, behavior: "auto" });
}

async function returnToOwnerFromPreview() {
  hideRealWishFlight();
  state.previewAsVisitor = false;
  state.wishOpen = false;
  state.customizeOpen = false;
  await loadMessagesForCurrentMode({ force: true });
  render();
  window.scrollTo({ top: 0, behavior: "auto" });
}

async function enterVisitorPreview() {
  hideRealWishFlight();
  state.previewAsVisitor = true;
  state.wishOpen = false;
  state.customizeOpen = false;
  await loadMessagesForCurrentMode({ force: true });
  render();
  window.scrollTo({ top: 0, behavior: "auto" });
}

function render() {
  const container = document.getElementById("view-bottle");
  if (!container) {
    return;
  }

  if (state.loading) {
    renderLoading(container);
    return;
  }
  if (state.deleted) {
    renderDeleted(container);
    return;
  }
  if (state.error) {
    renderUnavailable(container);
    return;
  }
  if (!state.bottle) {
    state.error = { status: 404 };
    renderUnavailable(container);
    return;
  }
  if (state.wishOpen && !state.bottle.acceptingMessages) {
    state.wishOpen = false;
    hideRealWishFlight();
  }
  if (state.wishOpen) {
    renderRealWishView(container, {
      bottle: state.bottle,
      preview: state.authorized && state.previewAsVisitor,
      notify,
      onBack: closeWishComposer,
      onBackToOwner: returnToOwnerFromPreview,
      onSubmitted: handleWishSubmitted,
      onReturnToBottle: returnToBottleFromWish,
    });
    return;
  }
  if (state.authorized && !state.previewAsVisitor) {
    renderOwnerView(container);
    return;
  }
  renderVisitorView(container, { preview: state.authorized && state.previewAsVisitor });
}

async function loadBottle() {
  const container = document.getElementById("view-bottle");
  if (!container || !isValidBottleId(state.bottleId)) {
    if (container) {
      state.loading = false;
      state.error = { status: 404 };
      render();
    }
    return;
  }

  state.loading = true;
  state.error = null;
  state.deleted = false;
  state.privacyRequestPending = false;
  state.wishOpen = false;
  state.activeMessageId = null;
  state.messageFilter = "all";
  state.messages = [];
  state.messagesLoaded = false;
  state.messagesLoading = false;
  state.messagesError = null;
  state.messagesMode = null;
  hideRealWishFlight();
  render();

  const storedKey = getOwnerKey(state.bottleId);
  let result;

  try {
    result = await fetchBottle(state.bottleId, { ownerKey: storedKey });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401 && storedKey) {
      removeOwnerKey(state.bottleId);
      try {
        result = await fetchBottle(state.bottleId);
        state.notice = "Your saved owner key didn’t match this bottle. You’re viewing as a visitor.";
      } catch (retryError) {
        state.loading = false;
        state.error = mapLoadError(retryError);
        render();
        return;
      }
    } else {
      state.loading = false;
      state.error = mapLoadError(error);
      render();
      return;
    }
  }

  state.loading = false;
  state.error = null;
  state.authorized = Boolean(result.authorized);
  state.bottle = normalizeBottleFromApi(result.bottle);
  state.ownerKey = state.authorized ? storedKey : null;
  if (!state.authorized && storedKey) {
    removeOwnerKey(state.bottleId);
  }
  state.previewAsVisitor = false;
  state.customizeOpen = false;
  state.wishOpen = false;
  await loadMessagesForCurrentMode({ force: true });
  render();

  if (state.notice) {
    const message = state.notice;
    state.notice = null;
    notify(message, { tone: "default", duration: 4600 });
  }
}

function getPrivacyRadios() {
  return [...document.querySelectorAll('input[name="privacy-visibility"]')];
}

function showPrivacyError(message) {
  const error = document.getElementById("privacy-error");
  if (!error) {
    return;
  }
  error.textContent = message;
  error.hidden = !message;
}

function syncPrivacyDialog() {
  const visibility = state.bottle?.messageVisibility ?? "owner-only";
  for (const input of getPrivacyRadios()) {
    input.checked = input.value === visibility;
    input.disabled = Boolean(state.busy || state.privacyRequestPending);
  }
  showPrivacyError("");
}

function showKeyError(message) {
  const error = document.getElementById("owner-key-error");
  const input = document.getElementById("owner-key-input");
  if (error) {
    error.textContent = message;
    error.hidden = !message;
  }
  if (input) {
    if (message) {
      input.setAttribute("aria-invalid", "true");
    } else {
      input.removeAttribute("aria-invalid");
    }
  }
}

function openOwnerKeyDialog() {
  const dialog = document.getElementById("owner-key-dialog");
  const input = document.getElementById("owner-key-input");
  if (!dialog) {
    return;
  }
  showKeyError("");
  if (input) {
    input.value = "";
    input.removeAttribute("aria-invalid");
  }
  wireDialog(dialog, {
    onClose: () => {
      showKeyError("");
      if (input) {
        input.value = "";
      }
    },
  });
  openDialog(dialog);
  window.requestAnimationFrame(() => input?.focus());
}

async function submitOwnerKey() {
  const dialog = document.getElementById("owner-key-dialog");
  const input = document.getElementById("owner-key-input");
  const submitButton = document.getElementById("owner-key-submit");
  const raw = input?.value ?? "";
  const key = raw.trim();

  if (!isValidOwnerKey(key)) {
    showKeyError("Enter the 43-character owner key you saved when you created this bottle.");
    input?.focus();
    return;
  }
  if (state.busy) {
    return;
  }

  state.busy = true;
  showKeyError("");
  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = "Checking…";
  }

  try {
    const result = await fetchBottle(state.bottleId, { ownerKey: key });
    if (!result.authorized) {
      showKeyError("That owner key doesn’t match this bottle.");
      return;
    }
    saveOwnerKey(state.bottleId, key);
    state.ownerKey = key;
    state.authorized = true;
    state.bottle = normalizeBottleFromApi(result.bottle);
    state.previewAsVisitor = false;
    state.customizeOpen = false;
    state.wishOpen = false;
    state.error = null;
    state.messagesMode = null;
    await loadMessagesForCurrentMode({ force: true });
    closeDialog(dialog);
    render();
    notify("Owner access restored.", { tone: "success" });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      showKeyError("That owner key doesn’t match this bottle.");
    } else if (error instanceof ApiError && error.status === 404) {
      showKeyError("This bottle is no longer available.");
    } else if (error instanceof ApiError && error.status === 503) {
      showKeyError("We couldn’t verify your key right now. Please try again shortly.");
    } else {
      showKeyError("We couldn’t verify your key right now. Check your connection and try again.");
    }
  } finally {
    state.busy = false;
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = "Verify Owner Key";
    }
  }
}

async function reloadAsVisitor(message) {
  const privacyDialog = document.getElementById("privacy-dialog");
  const keyDialog = document.getElementById("owner-key-dialog");
  if (privacyDialog?.open) {
    closeDialog(privacyDialog);
  }
  if (keyDialog?.open) {
    closeDialog(keyDialog);
  }

  removeOwnerKey(state.bottleId);
  state.ownerKey = null;
  state.authorized = false;
  state.previewAsVisitor = false;
  state.customizeOpen = false;
  state.wishOpen = false;
  state.activeMessageId = null;
  hideRealWishFlight();

  try {
    const result = await fetchBottle(state.bottleId);
    state.bottle = normalizeBottleFromApi(result.bottle);
    state.error = null;
    state.messagesMode = null;
    await loadMessagesForCurrentMode({ force: true });
    render();
  } catch (error) {
    state.bottle = null;
    state.error = mapLoadError(error);
    render();
  }
  notify(message, { tone: "error", duration: 4600 });
}

async function handleVisibilityChange(next) {
  if (state.busy || !state.bottle || !state.authorized) {
    syncPrivacyDialog();
    return;
  }
  const previous = state.bottle.messageVisibility;
  if (next === previous || (next !== "owner-only" && next !== "link-access")) {
    syncPrivacyDialog();
    return;
  }

  state.busy = true;
  const radios = getPrivacyRadios();
  radios.forEach((input) => {
    input.disabled = true;
  });
  showPrivacyError("");

  try {
    const payload = await updateBottle(state.bottleId, state.ownerKey, {
      messageVisibility: next,
    });
    state.bottle = normalizeBottleFromApi(payload.bottle);
    state.busy = false;
    render();
    syncPrivacyDialog();
    notify(`Privacy updated: ${getVisibilityLabel(next)}.`, { tone: "success" });
  } catch (error) {
    syncPrivacyDialog();
    if (error instanceof ApiError && error.status === 401) {
      state.busy = false;
      await reloadAsVisitor("Your owner key is no longer valid. You’re viewing as a visitor.");
      return;
    }
    const message = describeApiError(
      error,
      "We couldn’t update privacy settings right now. Please try again.",
    );
    showPrivacyError(message);
    notify(message, { tone: "error" });
  } finally {
    state.busy = false;
    getPrivacyRadios().forEach((input) => {
      input.disabled = false;
    });
  }
}

async function handlePrivacyRequest(next) {
  if (
    state.privacyRequestPending ||
    state.busy ||
    !state.bottle ||
    !state.authorized
  ) {
    syncPrivacyDialog();
    return;
  }
  const previous = state.bottle.messageVisibility;
  if (next === previous || (next !== "owner-only" && next !== "link-access")) {
    syncPrivacyDialog();
    return;
  }

  const makingPublic = next === "link-access";
  state.privacyRequestPending = true;
  let confirmed = false;
  try {
    confirmed = await confirmAction({
      title: makingPublic
        ? "Share your received wishes with the link?"
        : "Keep your received wishes private?",
      message: makingPublic
        ? "Anyone who has your bottle link will be able to read its messages. Only share the link with people you trust. You can change this back at any time."
        : "Only you will be able to read your received wishes. Anyone with the link will no longer see your messages. You can change this back at any time.",
      confirmLabel: makingPublic ? "Share With Link" : "Make Private",
      cancelLabel: "Cancel",
      tone: "default",
    });
  } finally {
    state.privacyRequestPending = false;
  }

  if (!confirmed) {
    syncPrivacyDialog();
    return;
  }
  await handleVisibilityChange(next);
}

function openPrivacyDialog() {
  if (!state.bottle || !state.authorized) {
    return;
  }
  if (state.customizeOpen) {
    state.customizeOpen = false;
    render();
  }
  const dialog = document.getElementById("privacy-dialog");
  if (!dialog) {
    return;
  }
  syncPrivacyDialog();
  wireDialog(dialog);
  openDialog(dialog);
}

async function copyOwnerKey() {
  const key = state.ownerKey || getOwnerKey(state.bottleId);
  if (!key) {
    notify("Owner key isn’t saved in this browser. Use the key you saved when you created the bottle.", {
      tone: "error",
    });
    return;
  }
  try {
    await copyText(key);
    notify("Owner key copied. Keep it private.", { tone: "success" });
  } catch {
    notify("Couldn’t copy the owner key. Please try again.", { tone: "error" });
  }
}

function handleDownloadOwnerKey() {
  if (!state.bottle || !state.bottleId) {
    return;
  }
  const key = state.ownerKey || getOwnerKey(state.bottleId);
  if (!key) {
    notify(
      "Owner key isn’t saved in this browser. Use the key or backup you saved when you created the bottle.",
      { tone: "error" },
    );
    return;
  }
  try {
    const { filename } = downloadOwnerKeyBackup({
      bottleId: state.bottleId,
      ownerKey: key,
      bottleTitle: state.bottle.title,
      ownerName: state.bottle.ownerName,
      link: getOwnerBottleLink(),
    });
    notify(`Owner key backup downloaded (${filename}). Keep this file private.`, {
      tone: "success",
    });
  } catch {
    notify(
      "Couldn’t download the owner key backup. Copy your key and save it somewhere safe.",
      { tone: "error" },
    );
  }
}

async function handlePauseToggle(button) {
  if (state.busy || !state.bottle || !state.authorized) {
    return;
  }
  const next = !state.bottle.acceptingMessages;
  if (!next) {
    const confirmed = await confirmAction({
      title: "Pause new wishes?",
      message:
        "Visitors will see that this bottle is taking a little rest. New wishes will be temporarily paused and cannot be submitted until you resume them.",
      confirmLabel: "Pause Messages",
      cancelLabel: "Cancel",
      tone: "default",
    });
    if (!confirmed) {
      return;
    }
    if (
      state.busy ||
      !state.bottle ||
      !state.authorized ||
      !state.bottle.acceptingMessages
    ) {
      return;
    }
  }
  state.busy = true;
  if (button) {
    button.disabled = true;
  }

  try {
    const payload = await updateBottle(state.bottleId, state.ownerKey, {
      acceptingMessages: next,
    });
    state.bottle = normalizeBottleFromApi(payload.bottle);
    state.busy = false;
    render();
    notify(next ? "New wishes resumed." : "New wishes paused.", { tone: "success" });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      state.busy = false;
      await reloadAsVisitor("Your owner key is no longer valid. You’re viewing as a visitor.");
      return;
    }
    const message = describeApiError(
      error,
      "We couldn’t update your bottle right now. Please try again.",
    );
    notify(message, { tone: "error" });
    if (button?.isConnected) {
      button.disabled = false;
    }
  } finally {
    state.busy = false;
  }
}

async function handleDelete(button) {
  if (state.busy || !state.bottle || !state.authorized) {
    return;
  }

  const confirmed = await confirmAction({
    title: "Permanently delete this bottle?",
    message:
      "Are you sure you want to permanently delete this bottle? All associated messages will be deleted, your unique bottle link will stop working, and your owner key will no longer work. This cannot be undone.",
    confirmLabel: "Delete Bottle Permanently",
    cancelLabel: "Keep Bottle",
    tone: "danger",
  });
  if (!confirmed) {
    return;
  }

  state.busy = true;
  if (button) {
    button.disabled = true;
  }

  try {
    await deleteBottle(state.bottleId, state.ownerKey);
    removeOwnerKey(state.bottleId);
    hideRealWishFlight();
    state.deleted = true;
    state.bottle = null;
    state.ownerKey = null;
    state.authorized = false;
    state.previewAsVisitor = false;
    state.customizeOpen = false;
    state.wishOpen = false;
    state.messages = [];
    state.messagesLoaded = false;
    state.messagesMode = null;
    state.error = null;
    state.busy = false;
    render();
    notify("Bottle permanently deleted.", { tone: "success" });
  } catch (error) {
    const message = describeApiError(
      error,
      "We couldn’t delete your bottle right now. Please try again.",
    );
    notify(message, { tone: "error" });
    if (button?.isConnected) {
      button.disabled = false;
    }
  } finally {
    state.busy = false;
  }
}

function optionCards({ name, options, selected, kind, showDescription = false }) {
  return options
    .map((option) => {
      const isSelected = option.id === selected;
      const visual =
        kind === "color"
          ? `<span class="color-swatch" style="--swatch:${escapeHtml(option.swatch)}"></span>`
          : kind === "atmosphere"
            ? `<span class="atmosphere-swatch atmosphere-swatch--${escapeHtml(option.id)}" aria-hidden="true"></span>`
            : `<span class="option-icon">${createOptionIcon(kind, option.id)}</span>`;
      return `<label class="option-card option-card--${kind}${isSelected ? " is-selected" : ""}" data-option="${kind}" data-value="${escapeHtml(option.id)}">
        <input class="option-input" type="radio" name="${escapeHtml(name)}" value="${escapeHtml(option.id)}"${isSelected ? " checked" : ""}>
        ${visual}
        <span class="option-card__text">
          <span class="option-card__name">${escapeHtml(option.name)}</span>
          ${showDescription ? `<span class="option-card__description">${escapeHtml(option.description)}</span>` : ""}
        </span>
        <span class="option-card__check" aria-hidden="true">${iconMarkup("check")}</span>
      </label>`;
    })
    .join("");
}

function syncCustomizeCards(form, draft) {
  form.querySelectorAll(".option-card").forEach((card) => {
    const selected = draft[card.dataset.option] === card.dataset.value;
    card.classList.toggle("is-selected", selected);
    const input = card.querySelector("input");
    if (input) {
      input.checked = selected;
    }
  });
}

function renderCustomizePreviewMarkup(draft) {
  const ownerLabel = draft.ownerName.trim() || "You";
  const titleLabel = draft.title.trim() || "Untitled bottle";
  const noteLabel =
    draft.note.trim() || "No introductory note yet. Add a short note for visitors.";
  return `<aside class="customize-preview" aria-labelledby="customize-preview-heading">
    <div class="customize-preview__head">
      <div>
        <h3 class="customize-preview__heading" id="customize-preview-heading">See your bottle take shape.</h3>
      </div>
      <span class="stage-label stage-label--muted">Not saved yet</span>
    </div>
    <div class="bottle-stage atmosphere--${escapeHtml(draft.atmosphere)}" id="customize-preview-stage" data-atmosphere="${escapeHtml(draft.atmosphere)}">
      <div class="bottle-stage__top">
        <span class="stage-label" id="customize-preview-owner">A bottle from ${escapeHtml(ownerLabel)}</span>
        <span class="stage-label stage-label--muted">New Year 2027</span>
      </div>
      <div class="bottle-stage__art" id="customize-preview-art"></div>
      <p class="bottle-stage__hint" id="customize-preview-hint">Preview updates as you type.</p>
    </div>
    <div class="customize-preview__copy">
      <p class="customize-preview__byline" id="customize-preview-byline">A bottle by ${escapeHtml(ownerLabel)}</p>
      <h4 class="customize-preview__title" id="customize-preview-title">${escapeHtml(titleLabel)}</h4>
      <p class="customize-preview__note" id="customize-preview-note">${escapeHtml(noteLabel)}</p>
    </div>
  </aside>`;
}

function renderCustomizePanel(bottle) {
  const draft = {
    ownerName: bottle.ownerName,
    title: bottle.title,
    note: bottle.note,
    color: bottle.color,
    stopper: bottle.stopper,
    decoration: bottle.decoration,
    atmosphere: bottle.atmosphere,
  };
  const noteLength = [...draft.note].length;

  return `<section class="customize-panel" id="owner-customize-panel" aria-labelledby="customize-title"${state.customizeOpen ? "" : " hidden"}>
    <div class="customize-panel__head">
      <div>
        <h2 class="section-title" id="customize-title">Refine your bottle.</h2>
        <p class="section-copy">Changes update your shared page right away. Preview them live before saving.</p>
      </div>
      <button class="button button--ghost button--compact" type="button" id="customize-cancel">${iconMarkup("x")}<span>Close</span></button>
    </div>
    <div class="customize-layout">
      <form class="customize-form" id="customize-form" novalidate>
        <div class="customize-grid">
          <div class="field">
            <div class="field__label-row">
              <label class="field__label" for="customize-owner-name">Owner's display name</label>
              <span class="field__required">Required</span>
            </div>
            <input class="field__input" id="customize-owner-name" name="ownerName" type="text" maxlength="40" autocomplete="name" value="${escapeHtml(draft.ownerName)}" aria-describedby="customize-owner-error">
            <p class="field__error" id="customize-owner-error" role="alert" hidden></p>
          </div>
          <div class="field">
            <div class="field__label-row">
              <label class="field__label" for="customize-title-input">Bottle title</label>
              <span class="field__required">Required</span>
            </div>
            <input class="field__input" id="customize-title-input" name="title" type="text" maxlength="70" value="${escapeHtml(draft.title)}" aria-describedby="customize-title-error">
            <p class="field__error" id="customize-title-error" role="alert" hidden></p>
          </div>
          <div class="field customize-grid__full">
            <div class="field__label-row">
              <label class="field__label" for="customize-note">Short introductory note</label>
              <span class="field__count" id="customize-note-count">${noteLength} / 250</span>
            </div>
            <textarea class="field__textarea" id="customize-note" name="note" rows="3" maxlength="250" placeholder="A little note for the people who open your bottle..." aria-describedby="customize-note-error">${escapeHtml(draft.note)}</textarea>
            <p class="field__error" id="customize-note-error" role="alert" hidden></p>
          </div>
        </div>

        <fieldset class="option-fieldset customize-fieldset">
          <legend class="field__label">Bottle color</legend>
          <div class="option-grid option-grid--colors">${optionCards({ name: "customize-color", options: BOTTLE_COLORS, selected: draft.color, kind: "color" })}</div>
        </fieldset>

        <fieldset class="option-fieldset customize-fieldset">
          <legend class="field__label">Bottle stopper</legend>
          <div class="option-grid option-grid--three">${optionCards({ name: "customize-stopper", options: STOPPERS, selected: draft.stopper, kind: "stopper" })}</div>
        </fieldset>

        <fieldset class="option-fieldset customize-fieldset">
          <legend class="field__label">Bottle decoration</legend>
          <div class="option-grid option-grid--decorations">${optionCards({ name: "customize-decoration", options: DECORATIONS, selected: draft.decoration, kind: "decoration" })}</div>
        </fieldset>

        <fieldset class="option-fieldset customize-fieldset">
          <legend class="field__label">Background atmosphere</legend>
          <div class="option-grid option-grid--atmospheres">${optionCards({ name: "customize-atmosphere", options: ATMOSPHERES, selected: draft.atmosphere, kind: "atmosphere", showDescription: true })}</div>
        </fieldset>

        <div class="field__error customize-error" id="customize-error" role="alert" hidden></div>
        <div class="dialog-actions customize-actions">
          <button class="button button--secondary" type="button" id="customize-cancel-bottom">Cancel</button>
          <button class="button button--primary" type="submit" id="customize-submit">Save Changes</button>
        </div>
      </form>
      ${renderCustomizePreviewMarkup(draft)}
    </div>
  </section>`;
}

function showCustomizeFieldError(field, message) {
  const errorId = field === "ownerName" ? "customize-owner-error" : field === "title" ? "customize-title-error" : "customize-note-error";
  const inputId = field === "ownerName" ? "customize-owner-name" : field === "title" ? "customize-title-input" : "customize-note";
  const error = document.getElementById(errorId);
  const input = document.getElementById(inputId);
  if (error) {
    error.textContent = message;
    error.hidden = !message;
  }
  if (input) {
    if (message) {
      input.setAttribute("aria-invalid", "true");
    } else {
      input.removeAttribute("aria-invalid");
    }
  }
}

function validateCustomizeDraft(draft) {
  const errors = {};
  const ownerName = draft.ownerName.trim();
  const title = draft.title.trim();
  const note = draft.note.trim();
  if (!ownerName) {
    errors.ownerName = "Please add your display name.";
  } else if ([...ownerName].length > 40) {
    errors.ownerName = "Keep your name to 40 characters or fewer.";
  }
  if (!title) {
    errors.title = "Please give your bottle a title.";
  } else if ([...title].length > 70) {
    errors.title = "Keep the title to 70 characters or fewer.";
  }
  if ([...note].length > 250) {
    errors.note = "Keep the note to 250 characters or fewer.";
  }
  return errors;
}

function readServerFieldErrors(error) {
  if (!(error instanceof ApiError) || !error.details) {
    return null;
  }
  const entries = Array.isArray(error.details)
    ? error.details
    : typeof error.details === "object"
      ? Object.entries(error.details).map(([field, message]) => ({
          field,
          message: typeof message === "string" ? message : String(message),
        }))
      : [];
  const fieldErrors = {};
  const otherMessages = [];
  for (const entry of entries) {
    if (!entry || typeof entry !== "object") {
      continue;
    }
    const field = typeof entry.field === "string" ? entry.field : "";
    const message = typeof entry.message === "string" ? entry.message : "";
    if (!field || !message) {
      continue;
    }
    if (field === "ownerName" || field === "title" || field === "note") {
      fieldErrors[field] ??= message;
    } else {
      otherMessages.push(message);
    }
  }
  if (Object.keys(fieldErrors).length === 0 && otherMessages.length === 0) {
    return null;
  }
  return { fieldErrors, otherMessages };
}

function focusCustomize(focus = "details") {
  const panel = document.getElementById("owner-customize-panel");
  const input = document.getElementById("customize-owner-name");
  const appearanceTarget = panel?.querySelector('input[name="customize-color"]');
  if (panel) {
    panel.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "start",
    });
  }
  const target = focus === "appearance" ? appearanceTarget : input;
  window.requestAnimationFrame(() => target?.focus({ preventScroll: true }));
}

function openCustomizePanel({ focus = "details" } = {}) {
  if (!state.authorized) {
    return;
  }
  if (state.customizeOpen) {
    focusCustomize(focus);
    return;
  }
  state.customizeOpen = true;
  render();
  window.requestAnimationFrame(() => focusCustomize(focus));
}

function closeCustomizePanel() {
  state.customizeOpen = false;
  render();
  window.requestAnimationFrame(() => {
    const button = document.getElementById("owner-customize");
    button?.focus({ preventScroll: true });
  });
}

function wireCustomizePanel(container, bottle) {
  const form = container.querySelector("#customize-form");
  const panel = container.querySelector("#owner-customize-panel");
  if (!form || !panel) {
    return;
  }

  const draft = {
    ownerName: bottle.ownerName,
    title: bottle.title,
    note: bottle.note,
    color: bottle.color,
    stopper: bottle.stopper,
    decoration: bottle.decoration,
    atmosphere: bottle.atmosphere,
  };
  const ownerInput = form.querySelector("#customize-owner-name");
  const titleInput = form.querySelector("#customize-title-input");
  const noteInput = form.querySelector("#customize-note");
  const noteCount = form.querySelector("#customize-note-count");
  const submitButton = form.querySelector("#customize-submit");
  const errorBanner = form.querySelector("#customize-error");
  const previewStage = panel.querySelector("#customize-preview-stage");
  const previewArt = panel.querySelector("#customize-preview-art");
  const previewOwner = panel.querySelector("#customize-preview-owner");
  const previewByline = panel.querySelector("#customize-preview-byline");
  const previewTitle = panel.querySelector("#customize-preview-title");
  const previewNote = panel.querySelector("#customize-preview-note");
  const previewHint = panel.querySelector("#customize-preview-hint");

  const renderPreviewText = () => {
    if (!previewStage) {
      return;
    }
    const ownerName = draft.ownerName.trim() || "You";
    const title = draft.title.trim() || "Untitled bottle";
    const note =
      draft.note.trim() || "No introductory note yet. Add a short note for visitors.";
    if (previewOwner) {
      previewOwner.textContent = `A bottle from ${ownerName}`;
    }
    if (previewByline) {
      previewByline.textContent = `A bottle by ${ownerName}`;
    }
    if (previewTitle) {
      previewTitle.textContent = title;
    }
    if (previewNote) {
      previewNote.textContent = note;
    }
    if (previewHint) {
      previewHint.textContent = draft.note.trim()
        ? "Live preview - save changes to publish."
        : "Add a short note to welcome visitors.";
    }
    const previewSvg = previewArt?.querySelector("svg");
    if (previewSvg) {
      previewSvg.setAttribute("aria-label", `Live preview of ${title} from ${ownerName}.`);
    }
  };

  const renderPreviewArt = () => {
    if (!previewStage || !previewArt) {
      return;
    }
    previewStage.classList.remove(
      "atmosphere--midnight",
      "atmosphere--starlit",
      "atmosphere--golden",
      "atmosphere--moonlit",
    );
    previewStage.classList.add(`atmosphere--${draft.atmosphere}`);
    previewStage.dataset.atmosphere = draft.atmosphere;
    const ownerName = draft.ownerName.trim() || "You";
    const title = draft.title.trim() || "Untitled bottle";
    previewArt.innerHTML = createBottleArtwork({
      color: draft.color,
      stopper: draft.stopper,
      decoration: draft.decoration,
      atmosphere: draft.atmosphere,
      notes: [{ noteStyle: "classic" }],
      glow: 0.36,
      floatingNotes: false,
      decorative: false,
      idPrefix: "wavely-customize-preview",
      ariaLabel: `Live preview of ${title} from ${ownerName}.`,
    });
  };

  const clearFieldError = (field) => {
    showCustomizeFieldError(field, "");
  };
  const showErrors = (errors) => {
    showCustomizeFieldError("ownerName", errors.ownerName ?? "");
    showCustomizeFieldError("title", errors.title ?? "");
    showCustomizeFieldError("note", errors.note ?? "");
  };
  const setErrorBanner = (message) => {
    if (!errorBanner) return;
    errorBanner.textContent = message;
    errorBanner.hidden = !message;
  };

  ownerInput?.addEventListener("input", () => {
    draft.ownerName = ownerInput.value;
    clearFieldError("ownerName");
    setErrorBanner("");
    renderPreviewText();
  });
  titleInput?.addEventListener("input", () => {
    draft.title = titleInput.value;
    clearFieldError("title");
    setErrorBanner("");
    renderPreviewText();
  });
  noteInput?.addEventListener("input", () => {
    draft.note = noteInput.value;
    clearFieldError("note");
    setErrorBanner("");
    if (noteCount) {
      const length = [...draft.note].length;
      noteCount.textContent = `${length} / 250`;
      noteCount.classList.toggle("is-near-limit", length > 225);
    }
    renderPreviewText();
  });

  form.addEventListener("change", (event) => {
    const input = event.target.closest('input[type="radio"]');
    if (!input) return;
    const card = input.closest(".option-card");
    const option = card?.dataset.option;
    if (!option) return;
    draft[option] = input.value;
    syncCustomizeCards(form, draft);
    renderPreviewArt();
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (state.busy) return;

    const errors = validateCustomizeDraft(draft);
    showErrors(errors);
    setErrorBanner("");
    const firstField = Object.keys(errors)[0];
    if (firstField) {
      const target =
        firstField === "ownerName" ? ownerInput : firstField === "title" ? titleInput : noteInput;
      target?.focus();
      return;
    }

    state.busy = true;
    form.setAttribute("aria-busy", "true");
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Saving…";
    }

    try {
      const payload = await updateBottle(state.bottleId, state.ownerKey, {
        ownerName: draft.ownerName.trim(),
        title: draft.title.trim(),
        note: draft.note.trim(),
        appearance: toApiAppearance(draft),
      });
      state.bottle = normalizeBottleFromApi(payload.bottle);
      state.customizeOpen = false;
      state.busy = false;
      render();
      notify("Bottle updated.", { tone: "success" });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        state.busy = false;
        await reloadAsVisitor("Your owner key is no longer valid. You’re viewing as a visitor.");
        return;
      }
      if (error instanceof ApiError && error.status === 404) {
        state.busy = false;
        state.error = { status: 404 };
        state.bottle = null;
        render();
        return;
      }
      const serverErrors = readServerFieldErrors(error);
      if (serverErrors) {
        showErrors(serverErrors.fieldErrors);
        const firstField = Object.keys(serverErrors.fieldErrors)[0];
        if (firstField) {
          const target =
            firstField === "ownerName"
              ? ownerInput
              : firstField === "title"
                ? titleInput
                : noteInput;
          target?.focus();
        }
        const message =
          serverErrors.otherMessages.join(" ") ||
          "Please check the highlighted fields and try again.";
        setErrorBanner(message);
        notify(message, { tone: "error" });
        return;
      }
      const message = describeApiError(
        error,
        "We couldn’t save your changes right now. Please try again.",
      );
      setErrorBanner(message);
      notify(message, { tone: "error" });
    } finally {
      state.busy = false;
      form.removeAttribute("aria-busy");
      if (submitButton?.isConnected) {
        submitButton.disabled = false;
        submitButton.textContent = "Save Changes";
      }
    }
  });

  form.querySelector("#customize-cancel")?.addEventListener("click", closeCustomizePanel);
  form.querySelector("#customize-cancel-bottom")?.addEventListener("click", closeCustomizePanel);
  container.querySelector("#customize-cancel")?.addEventListener("click", closeCustomizePanel);

  syncCustomizeCards(form, draft);
  renderPreviewText();
  renderPreviewArt();
}

function renderOwnerEmptyState(kind) {
  const bottle = state.bottle;
  if (kind === "loading") {
    return `<div class="empty-state empty-state--compact" role="status">
      <span class="empty-state__icon" aria-hidden="true">${starIcon()}</span>
      <h3>Gathering your wishes…</h3>
      <p>Checking inside your bottle for new notes.</p>
    </div>`;
  }

  if (kind === "error") {
    return `<div class="empty-state empty-state--compact owner-inbox-error" role="alert">
      <span class="empty-state__icon" aria-hidden="true">${starIcon()}</span>
      <h3>We couldn’t load your wishes right now.</h3>
      <p>${escapeHtml(state.messagesError || "Please try again in a moment.")}</p>
      <button class="button button--secondary button--compact" type="button" data-retry-messages>Try Again</button>
    </div>`;
  }

  if (kind === "all") {
    return `<div class="empty-state empty-state--wishes" data-real-empty-wishes>
      <div class="empty-state__art" aria-hidden="true">${createBottleArtwork({ color: bottle.color, stopper: bottle.stopper, decoration: bottle.decoration, atmosphere: bottle.atmosphere, notes: [], glow: 0.15, decorative: true, idPrefix: "wavely-real-empty-wishes" })}</div>
      <h3>Your bottle is waiting for its first wish.</h3>
      <p>Share your link so the people you love can leave their wishes inside.</p>
      <div class="empty-state__actions">
        <button class="button button--primary" type="button" data-owner-share>Share My Bottle</button>
        <button class="button button--secondary" type="button" data-copy-owner-key>Copy Owner Key</button>
      </div>
    </div>`;
  }

  if (kind === "unread") {
    return `<div class="empty-state empty-state--compact">
      <span class="empty-state__icon" aria-hidden="true">${starIcon()}</span>
      <h3>Nothing waiting. You’re all caught up.</h3>
      <p>Every wish in your bottle has been opened.</p>
      <button class="button button--secondary button--compact" type="button" data-filter-reset>View all wishes</button>
    </div>`;
  }

  return `<div class="empty-state empty-state--compact">
    <span class="empty-state__icon" aria-hidden="true">${starIcon()}</span>
    <h3>No saved wishes yet.</h3>
    <p>Tap “Save Message” while reading a wish to keep it close.</p>
    <button class="button button--secondary button--compact" type="button" data-filter-reset>Browse all wishes</button>
  </div>`;
}

function renderOwnerFilters() {
  const stats = state.messagesLoaded
    ? getMessageStats(state.messages)
    : { total: state.bottle?.messageCount ?? 0, unread: 0, saved: 0 };
  const items = [
    { id: "all", label: "All", count: stats.total },
    { id: "unread", label: "Unread", count: stats.unread },
    { id: "saved", label: "Saved", count: stats.saved },
  ];
  return items
    .map(
      (item) =>
        `<button class="filter-tab${state.messageFilter === item.id ? " is-active" : ""}" type="button" data-filter="${item.id}" aria-pressed="${state.messageFilter === item.id}">${item.label} <span>${item.count}</span></button>`,
    )
    .join("");
}

function renderOwnerMessageCard(message) {
  const style = message.appearance || "classic";
  const unread = !message.isRead;
  return `<article class="wish-card note-style--${escapeHtml(style)}${unread ? " is-unread" : ""}" data-message-id="${escapeHtml(message.id)}">
    <div class="wish-card__top">
      <div class="wish-card__sender">
        <span class="wish-card__avatar" aria-hidden="true">${escapeHtml(getInitial(message.senderName))}</span>
        <div>
          <p class="wish-card__name">${escapeHtml(message.senderName)}</p>
          <p class="wish-card__date">${escapeHtml(formatDate(message.createdAt))}</p>
          <p class="wish-card__facebook-row">${renderFacebookProfileLink(message)}</p>
          <p class="wish-card__instagram-row">${renderInstagramProfileLink(message)}</p>
        </div>
      </div>
      <span class="wish-card__status">${unread ? "New" : "Opened"}</span>
    </div>
    <div class="wish-card__meta">
      <span class="wish-card__category">${escapeHtml(getMessageCategoryName(message.category))}</span>
      <span class="wish-card__style">${escapeHtml(getMessageAppearanceName(style))}</span>
    </div>
    <p class="wish-card__excerpt">${escapeHtml(truncate(message.content, 150))}</p>
    <div class="wish-card__footer">
      <span class="wish-card__saved">${message.isSaved ? `${starIcon()} Saved` : ""}</span>
      <button class="wish-card__open" type="button" data-open-message="${escapeHtml(message.id)}">Open wish ${arrowIcon()}</button>
    </div>
  </article>`;
}

function renderOwnerMessageList() {
  if (state.messagesLoading && !state.messagesLoaded) {
    return renderOwnerEmptyState("loading");
  }
  if (state.messagesError && !state.messagesLoaded) {
    return renderOwnerEmptyState("error");
  }
  if (!state.messagesLoaded) {
    return renderOwnerEmptyState("loading");
  }
  if (state.messages.length === 0) {
    return renderOwnerEmptyState("all");
  }
  const filtered = filterMessages(state.messages, state.messageFilter);
  if (filtered.length === 0) {
    return renderOwnerEmptyState(state.messageFilter);
  }
  return `<div class="wish-grid">${filtered.map(renderOwnerMessageCard).join("")}</div>`;
}

function pulseCountElement(element) {
  if (!element) {
    return;
  }
  element.classList.remove("count-pulse");
  void element.offsetWidth;
  element.classList.add("count-pulse");
}

function updateOwnerInboxDom(container) {
  if (!container || !state.bottle) {
    return;
  }
  const bottle = state.bottle;
  const loaded = state.messagesLoaded;
  const messages = state.messages;
  const count = loaded ? messages.length : bottle.messageCount;
  const previousCount = container.dataset.wishCount;
  const countChanged = previousCount !== undefined && previousCount !== String(count);
  if (loaded) {
    bottle.messageCount = messages.length;
  }
  const notes = loaded ? messageNotes(messages) : [];

  const stageArt = container.querySelector("#owner-stage-art");
  if (stageArt) {
    stageArt.innerHTML = stageArtHtml(bottle, {
      count,
      notes,
      floatingNotes: notes.length > 1,
      idPrefix: "wavely-real-owner-stage",
    });
  }
  const stageCount = container.querySelector("#owner-stage-count");
  if (stageCount) {
    stageCount.textContent =
      count === 0
        ? "Waiting for its first wish"
        : `${count} ${count === 1 ? "wish" : "wishes"} inside`;
  }
  const stageHint = container.querySelector("#owner-stage .bottle-stage__hint");
  if (stageHint) {
    stageHint.textContent =
      count === 0 ? "A quiet bottle, ready for its first note." : "Each note adds a little more light.";
  }

  const stats = loaded ? getMessageStats(messages) : { total: bottle.messageCount, unread: 0, saved: 0 };
  const totalElement = container.querySelector("#stat-total");
  const unreadElement = container.querySelector("#stat-unread");
  const savedElement = container.querySelector("#stat-saved");
  if (totalElement) totalElement.textContent = String(loaded ? stats.total : bottle.messageCount);
  if (unreadElement) unreadElement.textContent = loaded ? String(stats.unread) : "-";
  if (savedElement) savedElement.textContent = loaded ? String(stats.saved) : "-";

  const wishCount = container.querySelector("#owner-wish-count");
  const wishCountLabel = container.querySelector("#owner-wish-count-label");
  if (wishCount) wishCount.textContent = String(count);
  if (wishCountLabel) wishCountLabel.textContent = count === 1 ? "wish inside" : "wishes inside";
  if (countChanged) {
    pulseCountElement(wishCount);
    pulseCountElement(totalElement);
  }
  container.dataset.wishCount = String(count);

  const filters = container.querySelector("#owner-message-filters");
  if (filters) filters.innerHTML = renderOwnerFilters();
  const messageList = container.querySelector("#owner-message-list");
  if (messageList) messageList.innerHTML = renderOwnerMessageList();
  const refreshButton = container.querySelector("#owner-refresh-messages");
  if (refreshButton) {
    refreshButton.disabled = state.messagesLoading;
    setIconLabel(refreshButton, "refresh-cw", state.messagesLoading ? "Refreshing…" : "Refresh");
  }
  refreshIcons(container);
}

async function refreshOwnerMessages(container) {
  if (state.messagesLoading || state.messageBusy) {
    return;
  }
  state.messagesLoading = true;
  state.messagesError = null;
  updateOwnerInboxDom(container);
  const result = await loadMessagesForCurrentMode({ force: true, preserveOnError: true });
  if (container.isConnected) {
    updateOwnerInboxDom(container);
  }
  if (result.ok) {
    notify("Wishes refreshed.", { tone: "success" });
  } else if (!result.stale && result.error) {
    notify(result.error, { tone: "error" });
  }
}

function setViewerBusy(busy) {
  const buttons = [
    document.getElementById("message-read-toggle-button"),
    document.getElementById("message-save-button"),
    document.getElementById("message-remove-button"),
  ];
  for (const button of buttons) {
    if (button) {
      button.disabled = busy;
    }
  }
}

function syncMessageDialog(messageId) {
  if (state.activeMessageId !== messageId) {
    return;
  }
  const message = state.messages.find((entry) => entry.id === messageId);
  if (!message) {
    return;
  }
  const readToggle = document.getElementById("message-read-toggle-button");
  const saveButton = document.getElementById("message-save-button");
  const removeButton = document.getElementById("message-remove-button");
  const readOnly = state.viewerReadOnly;
  for (const button of [readToggle, saveButton, removeButton]) {
    if (button) {
      button.hidden = readOnly;
    }
  }
  if (!readOnly) {
    if (readToggle) {
      readToggle.textContent = message.isRead ? "Mark as Unread" : "Mark as Read";
      readToggle.setAttribute("aria-pressed", String(message.isRead));
    }
    if (saveButton) {
      saveButton.textContent = message.isSaved ? "Saved" : "Save Message";
      saveButton.setAttribute("aria-pressed", String(message.isSaved));
    }
    if (removeButton) {
      removeButton.textContent = "Remove Message";
    }
  }
  setViewerBusy(state.messageBusy);
}

async function updateMessageStatus(messageId, updates, { silentSuccess = false, successMessage = "" } = {}) {
  if (state.messageBusy || state.viewerReadOnly) {
    return false;
  }
  const current = state.messages.find((message) => message.id === messageId);
  if (!current) {
    return false;
  }

  state.messageBusy = true;
  setViewerBusy(true);
  try {
    const payload = await updateMessage(state.bottleId, state.ownerKey, messageId, updates);
    const updated = normalizeMessageFromApi(payload.message);
    if (!updated) {
      throw new ApiError("WAVELY returned an unexpected response. Please try again.", {
        code: "invalid_response",
        status: 200,
      });
    }
    state.messages = state.messages.map((message) => (message.id === messageId ? updated : message));
    state.messagesLoaded = true;
    state.messagesError = null;
    updateOwnerInboxDom(document.getElementById("view-bottle"));
    syncMessageDialog(messageId);
    if (!silentSuccess && successMessage) {
      notify(successMessage, { tone: "success" });
    }
    return true;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      state.messageBusy = false;
      setViewerBusy(false);
      closeDialog(document.getElementById("message-dialog"));
      await reloadAsVisitor("Your owner key is no longer valid. You’re viewing as a visitor.");
      return false;
    }
    if (error instanceof ApiError && error.status === 404) {
      state.messages = state.messages.filter((message) => message.id !== messageId);
      if (state.bottle) {
        state.bottle.messageCount = state.messages.length;
      }
      updateOwnerInboxDom(document.getElementById("view-bottle"));
      closeDialog(document.getElementById("message-dialog"));
      notify("This wish is no longer in your bottle.", { tone: "error" });
      return false;
    }
    const message = describeMessageError(
      error,
      "We couldn’t update that wish right now. Please try again.",
    );
    notify(message, { tone: "error" });
    return false;
  } finally {
    state.messageBusy = false;
    setViewerBusy(false);
    syncMessageDialog(messageId);
  }
}

async function handleDeleteMessage(messageId) {
  if (state.messageBusy || state.viewerReadOnly) {
    return;
  }
  const target = state.messages.find((message) => message.id === messageId);
  if (!target) {
    return;
  }

  const confirmed = await confirmAction({
    title: "Remove this wish?",
    message: `This will permanently remove ${target.senderName}’s wish from your bottle. This cannot be undone.`,
    confirmLabel: "Remove Wish",
    cancelLabel: "Keep Wish",
  });
  if (!confirmed) {
    return;
  }

  state.messageBusy = true;
  setViewerBusy(true);
  try {
    await deleteMessage(state.bottleId, state.ownerKey, messageId);
    state.messages = state.messages.filter((message) => message.id !== messageId);
    state.messagesLoaded = true;
    if (state.bottle) {
      state.bottle.messageCount = state.messages.length;
    }
    const dialog = document.getElementById("message-dialog");
    closeDialog(dialog);
    state.activeMessageId = null;
    updateOwnerInboxDom(document.getElementById("view-bottle"));
    notify("Wish removed from your bottle.", { tone: "success" });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      state.messageBusy = false;
      setViewerBusy(false);
      closeDialog(document.getElementById("message-dialog"));
      await reloadAsVisitor("Your owner key is no longer valid. You’re viewing as a visitor.");
      return;
    }
    if (error instanceof ApiError && error.status === 404) {
      state.messages = state.messages.filter((message) => message.id !== messageId);
      if (state.bottle) {
        state.bottle.messageCount = state.messages.length;
      }
      closeDialog(document.getElementById("message-dialog"));
      state.activeMessageId = null;
      updateOwnerInboxDom(document.getElementById("view-bottle"));
      notify("This wish is no longer in your bottle.", { tone: "error" });
      return;
    }
    notify(
      describeMessageError(error, "We couldn’t remove that wish right now. Please try again."),
      { tone: "error" },
    );
  } finally {
    state.messageBusy = false;
    setViewerBusy(false);
  }
}

function openMessageViewer(messageId, { readOnly = false } = {}) {
  const message = state.messages.find((entry) => entry.id === messageId);
  const dialog = document.getElementById("message-dialog");
  if (!message || !dialog) {
    return;
  }

  state.activeMessageId = message.id;
  state.viewerReadOnly = Boolean(readOnly);

  const eyebrow = document.getElementById("message-dialog-eyebrow");
  const title = document.getElementById("message-dialog-title");
  const letter = document.getElementById("message-letter");
  const category = document.getElementById("message-category");
  const content = document.getElementById("message-content");
  const sender = document.getElementById("message-sender");
  const facebook = document.getElementById("message-facebook");
  const instagram = document.getElementById("message-instagram");
  const date = document.getElementById("message-date");
  const styleLabel = document.getElementById("message-style-label");
  const readToggle = document.getElementById("message-read-toggle-button");
  const saveButton = document.getElementById("message-save-button");
  const removeButton = document.getElementById("message-remove-button");

  if (eyebrow) {
    eyebrow.textContent = readOnly ? "A note from the bottle" : "A wish for you";
  }
  if (title) {
    title.textContent = readOnly
      ? `A wish for ${state.bottle?.ownerName ?? "the owner"}.`
      : "Open a note from your bottle.";
  }
  if (letter) {
    letter.className = `message-letter note-style--${message.appearance || "classic"}`;
    letter.classList.remove("is-unfolding");
    void letter.offsetWidth;
    letter.classList.add("is-unfolding");
  }
  if (category) category.textContent = getMessageCategoryName(message.category);
  if (content) content.textContent = message.content;
  if (sender) sender.textContent = `- ${message.senderName}`;
  if (facebook) {
    facebook.innerHTML = renderFacebookProfileLink(message, {
      className: "message-letter__facebook",
      compact: false,
    });
  }
  if (instagram) {
    instagram.innerHTML = renderInstagramProfileLink(message, {
      className: "message-letter__instagram",
      compact: false,
    });
  }
  if (date) date.textContent = `Received ${formatDate(message.createdAt, { long: true })}`;
  if (styleLabel) styleLabel.textContent = getMessageAppearanceName(message.appearance);
  refreshIcons(dialog);

  if (readOnly) {
    if (readToggle) readToggle.onclick = null;
    if (saveButton) saveButton.onclick = null;
    if (removeButton) removeButton.onclick = null;
  } else {
    if (readToggle) {
      readToggle.onclick = () => {
        const current = state.messages.find((entry) => entry.id === state.activeMessageId);
        if (!current) return;
        updateMessageStatus(
          current.id,
          { isRead: !current.isRead },
          { successMessage: current.isRead ? "Marked as unread." : "Marked as read." },
        );
      };
    }
    if (saveButton) {
      saveButton.onclick = () => {
        const current = state.messages.find((entry) => entry.id === state.activeMessageId);
        if (!current) return;
        updateMessageStatus(
          current.id,
          { isSaved: !current.isSaved },
          { successMessage: current.isSaved ? "Wish removed from saved." : "Wish saved." },
        );
      };
    }
    if (removeButton) {
      removeButton.onclick = () => {
        if (state.activeMessageId) {
          handleDeleteMessage(state.activeMessageId);
        }
      };
    }
  }

  syncMessageDialog(message.id);
  wireDialog(dialog, {
    onClose: () => {
      state.activeMessageId = null;
      state.viewerReadOnly = false;
    },
  });
  openDialog(dialog);

  if (!readOnly && !message.isRead) {
    updateMessageStatus(message.id, { isRead: true }, { silentSuccess: true });
  }
}

function wireOwnerInbox(container) {
  const filters = container.querySelector("#owner-message-filters");
  const messageList = container.querySelector("#owner-message-list");
  const refreshButton = container.querySelector("#owner-refresh-messages");

  filters?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (!button) {
      return;
    }
    const filter = button.dataset.filter;
    if (filter !== "all" && filter !== "unread" && filter !== "saved") {
      return;
    }
    state.messageFilter = filter;
    updateOwnerInboxDom(container);
    container.querySelector(`[data-filter="${filter}"]`)?.focus({ preventScroll: true });
  });

  messageList?.addEventListener("click", (event) => {
    const retryButton = event.target.closest("[data-retry-messages]");
    if (retryButton) {
      refreshOwnerMessages(container);
      return;
    }
    const openButton = event.target.closest("[data-open-message]");
    if (openButton) {
      openMessageViewer(openButton.dataset.openMessage);
      return;
    }
    const shareButton = event.target.closest("[data-owner-share]");
    if (shareButton) {
      if (state.bottle) {
        openShareDialog(state.bottle, { real: true });
      }
      return;
    }
    const copyButton = event.target.closest("[data-copy-owner-key]");
    if (copyButton) {
      copyOwnerKey();
      return;
    }
    const resetFilter = event.target.closest("[data-filter-reset]");
    if (resetFilter) {
      state.messageFilter = "all";
      updateOwnerInboxDom(container);
      container.querySelector('[data-filter="all"]')?.focus({ preventScroll: true });
      return;
    }
    const card = event.target.closest(".wish-card");
    if (card && !event.target.closest("button, a")) {
      openMessageViewer(card.dataset.messageId);
    }
  });

  refreshButton?.addEventListener("click", () => {
    refreshOwnerMessages(container);
  });
}

function renderOwnerView(container) {
  const bottle = state.bottle;
  if (!bottle) {
    return;
  }
  setRealState(container, "owner");
  document.title = `${bottle.ownerName}'s New Year 2027 Bottle | WAVELY`;

  const visibility = bottle.messageVisibility;
  const paused = !bottle.acceptingMessages;
  const loaded = state.messagesLoaded;
  const messages = state.messages;
  const count = loaded ? messages.length : bottle.messageCount;
  const previousCount = container.dataset.wishCount;
  if (loaded) {
    bottle.messageCount = messages.length;
  }
  const stats = loaded
    ? getMessageStats(messages)
    : { total: bottle.messageCount, unread: 0, saved: 0 };
  const stageNotes = loaded ? messageNotes(messages) : [];
  const noteText =
    bottle.note.trim() || "No introductory note yet. Use Edit Bottle to add one.";
  const bottleLink = getOwnerBottleLink();
  const createdLabel = formatBottleCreatedLabel(bottle);
  const statusLabel = paused ? "Paused - not accepting new wishes" : "Accepting new wishes";

  container.innerHTML = `<div class="container app-container" data-owner-view>
    <header class="owner-header">
      <div class="owner-header__copy">
        <div class="owner-header__meta">
          <span class="demo-badge"><span class="demo-badge__dot"></span>Owner view</span>
        </div>
        <h1 class="app-title" id="owner-title">${escapeHtml(bottle.title)}</h1>
        <p class="owner-header__byline">A bottle by <strong>${escapeHtml(bottle.ownerName)}</strong></p>
        <p class="owner-header__intro">${escapeHtml(noteText)}</p>
      </div>
      <div class="owner-header__aside">
        <button class="button button--ghost button--compact" type="button" id="owner-preview-visitor">Preview as visitor ${arrowIcon()}</button>
        <p class="demo-note">Your owner key is saved in this browser. Download a private backup - WAVELY can’t recover it if you lose it.</p>
      </div>
    </header>

    <section class="owner-overview-card" id="owner-overview" aria-labelledby="owner-overview-title">
      <div class="owner-overview-card__head">
        <div>
          <h2 class="owner-overview-card__title" id="owner-overview-title">Your bottle at a glance.</h2>
        </div>
        <div class="owner-overview-card__chips">
          <span class="real-status-chip"><span class="real-status-chip__dot${paused ? " is-paused" : ""}" aria-hidden="true"></span>${paused ? "Paused" : "Accepting wishes"}</span>
          <span class="real-chip" data-owner-visibility="${escapeHtml(visibility)}">${escapeHtml(getVisibilityLabel(visibility))}</span>
        </div>
      </div>
      <div class="owner-overview-grid">
        <div class="owner-overview-item owner-overview-item--wide">
          <span class="owner-overview-item__label">Bottle URL</span>
          ${bottleLink
            ? `<a class="owner-overview-item__value owner-overview-item__link" id="owner-bottle-url" href="${escapeHtml(bottleLink)}" target="_blank" rel="noopener">${escapeHtml(bottleLink)}</a>`
            : `<span class="owner-overview-item__value" id="owner-bottle-url">Unavailable</span>`}
        </div>
        <div class="owner-overview-item">
          <span class="owner-overview-item__label">Created</span>
          <span class="owner-overview-item__value" id="owner-created-date">${escapeHtml(createdLabel)}</span>
        </div>
        <div class="owner-overview-item">
          <span class="owner-overview-item__label">Status</span>
          <span class="owner-overview-item__value" id="owner-status">${escapeHtml(statusLabel)}</span>
        </div>
        <div class="owner-overview-item">
          <span class="owner-overview-item__label">Privacy</span>
          <span class="owner-overview-item__value" id="owner-privacy-label">${escapeHtml(getVisibilityLabel(visibility))}</span>
        </div>
      </div>
    </section>

    <div id="owner-paused-banner">${paused ? `<div class="paused-banner" role="status">
      <span class="paused-banner__icon" aria-hidden="true">${iconMarkup("pause")}</span>
      <div class="paused-banner__copy">
        <strong>New wishes are paused.</strong>
        <p>Visitors see “This bottle is taking a little rest.” New wishes are temporarily paused until you resume them.</p>
      </div>
      <button class="button button--secondary button--compact" type="button" id="owner-resume-inline">${iconMarkup("play")}<span>Resume Messages</span></button>
    </div>` : ""}</div>

    <div class="owner-layout">
      <section class="owner-stage-wrap" aria-label="Your bottle">
        <div class="bottle-stage atmosphere--${escapeHtml(bottle.atmosphere)}" id="owner-stage" data-atmosphere="${escapeHtml(bottle.atmosphere)}">
          <div class="bottle-stage__top">
            <span class="stage-label">Inside your bottle</span>
            <span class="stage-label stage-label--muted" id="owner-stage-count">${count === 0 ? "Waiting for its first wish" : `${count} ${count === 1 ? "wish" : "wishes"} inside`}</span>
          </div>
          <div class="bottle-stage__art" id="owner-stage-art"></div>
          <p class="bottle-stage__hint">${count === 0 ? "A quiet bottle, ready for its first note." : "Each note adds a little more light."}</p>
        </div>
      </section>

      <aside class="owner-summary">
        <div class="owner-note-card">
          <div class="owner-note-card__head">
            <h2 class="owner-note-card__title">Note to visitors</h2>
            <span class="real-chip" data-owner-visibility="${escapeHtml(visibility)}">${escapeHtml(getVisibilityLabel(visibility))}</span>
          </div>
          <p class="owner-note-card__text" id="owner-intro">${escapeHtml(noteText)}</p>
          <p class="owner-note-card__meta">${escapeHtml(getVisibilityDescription(visibility))}</p>
        </div>

        <div class="real-status-row" aria-label="Bottle status">
          <span class="real-status-chip"><span class="real-status-chip__dot${paused ? " is-paused" : ""}" aria-hidden="true"></span>${paused ? "Wishes paused" : "Wishes open"}</span>
          <span class="real-status-chip">${escapeHtml(getVisibilityShortLabel(visibility))}</span>
        </div>

        <div class="stats-grid" id="owner-stats" aria-live="polite">
          <div class="stat-card">
            <span class="stat-card__value" id="stat-total">${loaded ? stats.total : bottle.messageCount}</span>
            <span class="stat-card__label">Total wishes</span>
          </div>
          <div class="stat-card">
            <span class="stat-card__value" id="stat-unread">${loaded ? stats.unread : "-"}</span>
            <span class="stat-card__label">Waiting to be opened</span>
          </div>
          <div class="stat-card">
            <span class="stat-card__value" id="stat-saved">${loaded ? stats.saved : "-"}</span>
            <span class="stat-card__label">Saved messages</span>
          </div>
        </div>

        <div class="owner-actions">
          <button class="button button--primary owner-actions__wide" type="button" id="owner-share">${iconMarkup("share-2")}<span>Share My Bottle</span></button>
          <button class="button button--secondary" type="button" id="owner-edit">${iconMarkup("pencil")}<span>Edit Bottle</span></button>
          <button class="button button--secondary" type="button" id="owner-customize">${iconMarkup("palette")}<span>Customize Appearance</span></button>
          <button class="button button--secondary" type="button" id="owner-privacy">${iconMarkup("lock")}<span>Manage Privacy</span></button>
          <button class="button button--secondary" type="button" id="owner-pause">${iconMarkup(paused ? "play" : "pause")}<span>${paused ? "Resume Messages" : "Pause Messages"}</span></button>
          <button class="button button--danger-ghost owner-actions__wide" type="button" id="owner-delete">${iconMarkup("trash-2")}<span>Delete Bottle</span></button>
        </div>

        <div class="owner-key-panel" id="owner-key-panel">
          <div class="owner-key-panel__head">
            <h3 class="owner-key-panel__title">Owner key backup</h3>
            <span class="real-chip">Private</span>
          </div>
          <p class="owner-key-panel__copy">Keep this key private - anyone with it can edit, share, or delete your bottle.</p>
          <p class="owner-key-panel__warning" id="owner-key-warning">${escapeHtml(OWNER_KEY_BACKUP_WARNING)}</p>
          <div class="owner-key-panel__actions">
            <button class="button button--secondary button--compact" type="button" id="owner-copy-key">${iconMarkup("copy")}<span>Copy Owner Key</span></button>
            <button class="button button--secondary button--compact" type="button" id="owner-download-key">${iconMarkup("download")}<span>Download Key Backup</span></button>
          </div>
        </div>

        <p class="demo-note">Wishes sent through your share link appear here for your eyes only. Keep your owner key private.</p>
      </aside>
    </div>

    ${renderCustomizePanel(bottle)}

    <section class="wish-collection" id="owner-messages" aria-labelledby="owner-messages-title">
      <div class="wish-collection__head">
        <div>
          <h2 class="section-title" id="owner-messages-title" tabindex="-1">Wishes that found their way.</h2>
          <p class="section-copy">Open a note to read it, mark it as unread, save the ones you want to keep close, or remove a wish from your bottle.</p>
        </div>
        <div class="real-wish-count"><span id="owner-wish-count">${count}</span><small id="owner-wish-count-label">${count === 1 ? "wish inside" : "wishes inside"}</small></div>
      </div>
      <div class="inbox-toolbar">
        <div class="filter-tabs" id="owner-message-filters" role="group" aria-label="Filter wishes">${renderOwnerFilters()}</div>
        <button class="button button--secondary button--compact" type="button" id="owner-refresh-messages">${iconMarkup("refresh-cw")}<span>Refresh</span></button>
      </div>
      <div id="owner-message-list">${renderOwnerMessageList()}</div>
    </section>
  </div>`;

  const stageArt = container.querySelector("#owner-stage-art");
  if (stageArt) {
    stageArt.innerHTML = stageArtHtml(bottle, {
      count,
      notes: stageNotes,
      floatingNotes: stageNotes.length > 1,
      idPrefix: "wavely-real-owner-stage",
    });
  }

  container.querySelector("#owner-preview-visitor")?.addEventListener("click", () => {
    enterVisitorPreview();
  });

  container.querySelector("#owner-share")?.addEventListener("click", () => {
    if (state.bottle) {
      openShareDialog(state.bottle, {
        real: true,
        link: getOwnerBottleLink() || undefined,
      });
    }
  });

  container.querySelector("#owner-copy-key")?.addEventListener("click", copyOwnerKey);
  container.querySelector("#owner-download-key")?.addEventListener("click", handleDownloadOwnerKey);
  container.querySelector("#owner-edit")?.addEventListener("click", () => {
    openCustomizePanel({ focus: "details" });
  });
  container.querySelector("#owner-customize")?.addEventListener("click", () => {
    openCustomizePanel({ focus: "appearance" });
  });
  container.querySelector("#owner-privacy")?.addEventListener("click", openPrivacyDialog);

  const pauseButton = container.querySelector("#owner-pause");
  pauseButton?.addEventListener("click", () => handlePauseToggle(pauseButton));
  const resumeInline = container.querySelector("#owner-resume-inline");
  resumeInline?.addEventListener("click", () => handlePauseToggle(resumeInline));

  const deleteButton = container.querySelector("#owner-delete");
  deleteButton?.addEventListener("click", () => handleDelete(deleteButton));

  wireOwnerInbox(container);
  wireCustomizePanel(container, bottle);
  if (previousCount !== undefined && previousCount !== String(count)) {
    pulseCountElement(container.querySelector("#owner-wish-count"));
    pulseCountElement(container.querySelector("#stat-total"));
  }
  container.dataset.wishCount = String(count);
  refreshIcons(container);
}

function renderPublicEmptyState(kind) {
  if (kind === "loading") {
    return `<div class="empty-state empty-state--compact" role="status">
      <span class="empty-state__icon" aria-hidden="true">${starIcon()}</span>
      <h3>Gathering the wishes…</h3>
      <p>Listening for notes inside the bottle.</p>
    </div>`;
  }
  if (kind === "error") {
    return `<div class="empty-state empty-state--compact" role="alert">
      <span class="empty-state__icon" aria-hidden="true">${starIcon()}</span>
      <h3>We couldn’t load the wishes right now.</h3>
      <p>${escapeHtml(state.messagesError || "Please try again in a moment.")}</p>
      <button class="button button--secondary button--compact" type="button" data-retry-messages>Try Again</button>
    </div>`;
  }
  return `<div class="empty-state empty-state--compact">
    <span class="empty-state__icon" aria-hidden="true">${starIcon()}</span>
    <h3>This bottle is waiting for its first wish.</h3>
    <p>Be the first to leave a little wish inside.</p>
    <button class="button button--secondary button--compact" type="button" data-leave-wish>Leave a Wish</button>
  </div>`;
}

function renderPublicMessageCard(message) {
  const style = message.appearance || "classic";
  return `<article class="wish-card note-style--${escapeHtml(style)}" data-public-message-id="${escapeHtml(message.id)}">
    <div class="wish-card__top">
      <div class="wish-card__sender">
        <span class="wish-card__avatar" aria-hidden="true">${escapeHtml(getInitial(message.senderName))}</span>
        <div>
          <p class="wish-card__name">${escapeHtml(message.senderName)}</p>
          <p class="wish-card__date">${escapeHtml(formatDate(message.createdAt))}</p>
          <p class="wish-card__facebook-row">${renderFacebookProfileLink(message)}</p>
          <p class="wish-card__instagram-row">${renderInstagramProfileLink(message)}</p>
        </div>
      </div>
    </div>
    <div class="wish-card__meta">
      <span class="wish-card__category">${escapeHtml(getMessageCategoryName(message.category))}</span>
      <span class="wish-card__style">${escapeHtml(getMessageAppearanceName(style))}</span>
    </div>
    <p class="wish-card__content">${escapeHtml(message.content)}</p>
    <div class="wish-card__footer wish-card__footer--end">
      <button class="wish-card__open" type="button" data-open-message="${escapeHtml(message.id)}">Open note ${arrowIcon()}</button>
    </div>
  </article>`;
}

function renderPublicMessageList() {
  if (state.messagesLoading && !state.messagesLoaded) {
    return renderPublicEmptyState("loading");
  }
  if (state.messagesError && !state.messagesLoaded) {
    return renderPublicEmptyState("error");
  }
  if (!state.messagesLoaded) {
    return renderPublicEmptyState("loading");
  }
  if (state.messages.length === 0) {
    return renderPublicEmptyState("empty");
  }
  return `<div class="wish-grid">${state.messages.map(renderPublicMessageCard).join("")}</div>`;
}

async function refreshVisitorMessages(container) {
  if (state.messagesLoading) {
    return;
  }
  state.messagesLoading = true;
  state.messagesError = null;
  render();
  const result = await loadMessagesForCurrentMode({ force: true, preserveOnError: true });
  render();
  if (!result.ok && !result.stale && result.error) {
    notify(result.error, { tone: "error" });
  }
  if (container && container.isConnected) {
    container.querySelector("#visitor-messages-title")?.focus({ preventScroll: true });
  }
}

function renderVisitorView(container, { preview = false } = {}) {
  const bottle = state.bottle;
  if (!bottle) {
    return;
  }
  setRealState(container, preview ? "visitor-preview" : "visitor");
  document.title = `${bottle.ownerName}'s New Year 2027 Bottle | WAVELY`;

  const paused = !bottle.acceptingMessages;
  const visibility = bottle.messageVisibility;
  const linkAccess = visibility === "link-access";
  const loaded = state.messagesLoaded;
  const count = linkAccess && loaded ? state.messages.length : bottle.messageCount;
  const showCount = linkAccess;
  const showNote = linkAccess && bottle.note.trim().length > 0;
  const introText = showNote ? bottle.note.trim() : "A quiet place for the wishes of 2027.";
  const countText = showCount
    ? count === 0
      ? "This bottle is waiting for its first wish."
      : count === 1
        ? "1 wish has found its way here."
        : `${count} wishes have found their way here.`
    : "The owner keeps this bottle’s wishes private.";
  const visitorHeading = paused
    ? "This bottle is taking a little rest."
    : "A little bottle of wishes for you to fill.";
  const visitorDescription = paused
    ? "New wishes are temporarily paused. Please come back later."
    : "Leave a message, share a little kindness, or send your New Year wishes.";
  const privacyCopy = linkAccess
    ? `Anyone who has your bottle link can read its messages. Your name, Facebook profile link, Instagram profile link, and message will be visible to ${bottle.ownerName} and anyone with the link.`
    : `Only ${bottle.ownerName} can read the wishes inside. Your name, Facebook profile link, Instagram profile link, and message will be shared only with ${bottle.ownerName}.`;
  const stageNotes = linkAccess && loaded ? messageNotes(state.messages) : [];

  container.innerHTML = `<div class="container app-container" data-visitor-view>
    ${preview ? `<div class="real-preview-banner" role="status">
      <div class="real-preview-banner__copy">
        <strong>Visitor preview</strong>
        <p>This is how visitors see your bottle. Wish submissions are live here.</p>
      </div>
      <button class="button button--secondary button--compact" type="button" id="real-back-to-owner">Back to owner view</button>
    </div>` : ""}

    <div class="visitor-hero">
      <div class="visitor-hero__copy">
        <div class="visitor-hero__meta">
          <span class="demo-badge"><span class="demo-badge__dot"></span>${preview ? "Visitor preview" : "Visitor view"}</span>
        </div>
        <p class="visitor-from">A bottle from <strong>${escapeHtml(bottle.ownerName)}</strong></p>
        <h1 class="app-title app-title--visitor">${visitorHeading}</h1>
        <p class="visitor-title">${escapeHtml(bottle.title)}</p>
        <p class="app-subtitle">${escapeHtml(introText)}</p>
        <p class="visitor-description">${visitorDescription}</p>

        <div class="visitor-actions">
          <button class="button button--primary" type="button" id="visitor-leave-wish"${paused ? ' disabled aria-disabled="true"' : ""}>${paused ? "Wishes Paused" : `Leave a Wish ${arrowIcon()}`}</button>
          <span class="visitor-actions__note">${paused ? "New wishes are temporarily paused. Please come back later." : "No account needed. Add your name, Facebook and Instagram links, and a wish."}</span>
        </div>

        ${preview ? "" : `<div class="visitor-owner-access">
          <button class="button button--ghost button--compact" type="button" id="real-owner-access">${keyIcon()}<span>Bottle owner? Enter your owner key</span></button>
        </div>`}

        <div class="visitor-count" id="visitor-count">
          <span class="visitor-count__icon" aria-hidden="true">${starIcon()}</span>
          <span>${escapeHtml(countText)}</span>
        </div>

        <p class="visitor-privacy-note">${lockIcon()}<span>${escapeHtml(privacyCopy)}</span></p>
      </div>

      <div class="visitor-hero__stage">
        <div class="bottle-stage atmosphere--${escapeHtml(bottle.atmosphere)}" id="visitor-stage" data-atmosphere="${escapeHtml(bottle.atmosphere)}">
          <div class="bottle-stage__top">
            <span class="stage-label">A bottle for you</span>
            <span class="stage-label stage-label--muted">New Year 2027</span>
          </div>
          <div class="bottle-stage__art" id="visitor-stage-art"></div>
          <p class="bottle-stage__hint">${paused ? "The bottle is resting for a moment." : count === 0 ? "A quiet bottle, ready for its first note." : "Sealed notes are waiting inside."}</p>
        </div>
      </div>
    </div>

    <div class="visitor-steps" aria-label="How leaving a wish works">
      <div class="visitor-step">
        <span class="visitor-step__number">01</span>
        <div><h2>Write a wish</h2><p>Say something kind, honest, or hopeful for the year ahead.</p></div>
      </div>
      <div class="visitor-step">
        <span class="visitor-step__number">02</span>
        <div><h2>Sign your name</h2><p>Your wish is signed, never anonymous. A name makes it personal.</p></div>
      </div>
      <div class="visitor-step">
        <span class="visitor-step__number">03</span>
        <div><h2>Send it into the bottle</h2><p>Your note folds into a paper wish and waits for ${escapeHtml(bottle.ownerName)} to open it.</p></div>
      </div>
    </div>

    ${linkAccess ? `<section class="wish-collection wish-collection--public" id="visitor-messages" aria-labelledby="visitor-messages-title">
      <div class="wish-collection__head">
        <div>
          <h2 class="section-title" id="visitor-messages-title" tabindex="-1">Wishes that found their way.</h2>
          <p class="section-copy">The owner chose link access, so these wishes are visible to anyone with this bottle’s link.</p>
        </div>
        <div class="real-wish-count"><span>${count}</span><small>${count === 1 ? "wish inside" : "wishes inside"}</small></div>
      </div>
      <div id="visitor-message-list">${renderPublicMessageList()}</div>
    </section>` : ""}
  </div>`;

  const stageArt = container.querySelector("#visitor-stage-art");
  if (stageArt) {
    stageArt.innerHTML = stageArtHtml(bottle, {
      count,
      notes: stageNotes,
      floatingNotes: stageNotes.length > 1,
      idPrefix: preview ? "wavely-real-preview-stage" : "wavely-real-visitor-stage",
    });
  }

  container.querySelector("#visitor-leave-wish")?.addEventListener("click", () => {
    if (paused) {
      return;
    }
    openWishComposer();
  });
  container.querySelector("#real-owner-access")?.addEventListener("click", openOwnerKeyDialog);
  container.querySelector("#real-back-to-owner")?.addEventListener("click", () => {
    returnToOwnerFromPreview();
  });

  const messageList = container.querySelector("#visitor-message-list");
  messageList?.addEventListener("click", (event) => {
    const retryButton = event.target.closest("[data-retry-messages]");
    if (retryButton) {
      refreshVisitorMessages(container);
      return;
    }
    const leaveButton = event.target.closest("[data-leave-wish]");
    if (leaveButton) {
      openWishComposer();
      return;
    }
    const openButton = event.target.closest("[data-open-message]");
    if (openButton) {
      openMessageViewer(openButton.dataset.openMessage, { readOnly: true });
      return;
    }
    const card = event.target.closest(".wish-card");
    if (card && !event.target.closest("button, a")) {
      openMessageViewer(card.dataset.publicMessageId, { readOnly: true });
    }
  });
  refreshIcons(container);
}

function wireRealDialogs() {
  if (state.dialogsWired) {
    return;
  }
  state.dialogsWired = true;

  const privacyDialog = document.getElementById("privacy-dialog");
  if (privacyDialog) {
    wireDialog(privacyDialog);
    getPrivacyRadios().forEach((input) => {
      input.addEventListener("change", () => {
        if (input.checked) {
          handlePrivacyRequest(input.value);
        }
      });
    });
    document.getElementById("privacy-done")?.addEventListener("click", () => {
      closeDialog(privacyDialog);
    });
  }

  const keyDialog = document.getElementById("owner-key-dialog");
  const keyForm = document.getElementById("owner-key-form");
  const keyInput = document.getElementById("owner-key-input");
  if (keyDialog) {
    wireDialog(keyDialog, {
      onClose: () => {
        showKeyError("");
        if (keyInput) {
          keyInput.value = "";
        }
      },
    });
  }
  if (keyInput) {
    keyInput.addEventListener("input", () => {
      showKeyError("");
    });
  }
  keyForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    submitOwnerKey();
  });

  const messageDialog = document.getElementById("message-dialog");
  if (messageDialog) {
    wireDialog(messageDialog, {
      onClose: () => {
        state.activeMessageId = null;
        state.viewerReadOnly = false;
      },
    });
  }
}

export async function initRealBottlePage({ onNotify } = {}) {
  const container = document.getElementById("view-bottle");
  const bottleId = document.body.dataset.bottleId ?? "";
  state.notify = typeof onNotify === "function" ? onNotify : showToast;
  state.bottleId = bottleId;
  state.bottle = null;
  state.ownerKey = null;
  state.authorized = false;
  state.previewAsVisitor = false;
  state.customizeOpen = false;
  state.loading = true;
  state.error = null;
  state.deleted = false;
  state.busy = false;
  state.privacyRequestPending = false;
  state.notice = null;
  state.dialogsWired = false;
  state.messages = [];
  state.messagesLoaded = false;
  state.messagesLoading = false;
  state.messagesError = null;
  state.messagesMode = null;
  state.messagesRequestId = 0;
  state.messageFilter = "all";
  state.messageBusy = false;
  state.activeMessageId = null;
  state.viewerReadOnly = false;
  state.wishOpen = false;
  hideRealWishFlight();

  if (!container) {
    return;
  }

  wireRealDialogs();

  if (!isValidBottleId(bottleId)) {
    state.loading = false;
    state.error = { status: 404 };
    render();
    return;
  }

  await loadBottle();
}
