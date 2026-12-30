import {
  deleteBottle,
  getBottleColorName,
  getCategoryName,
  getMessageById,
  getNoteStyleName,
  getState,
  getStats,
  loadSampleMessages,
  markMessageRead,
  removeMessage,
  setPaused,
  setShowWishCount,
  subscribe,
  toggleMessageSaved,
} from "./demo.js";
import { createBottleArtwork } from "./art.js";
import { iconMarkup, refreshIcons, setIconLabel } from "./icons.js";
import {
  isValidFacebookProfileUrl,
  isValidInstagramProfileUrl,
  normalizeFacebookProfileUrl,
  normalizeInstagramProfileUrl,
} from "./message-model.js";
import { openShareDialog } from "./share.js";
import {
  closeDialog,
  confirmAction,
  escapeHtml,
  formatDate,
  getInitial,
  navigate,
  openDialog,
  prefersReducedMotion,
  showToast,
  truncate,
  wireDialog,
} from "./ui.js";

let activeMessageId = null;

function starIcon() {
  return iconMarkup("star", "icon-star");
}

function arrowIcon() {
  return iconMarkup("arrow-right", "icon-arrow");
}

const PROFILE_FALLBACKS = Object.freeze({
  facebook: "Facebook profile not provided.",
  instagram: "Instagram profile not provided.",
});

function renderProfileLink(message, platform, { className, compact = true } = {}) {
  const isInstagram = platform === "instagram";
  const rawUrl = isInstagram ? message?.instagramUrl : message?.facebookUrl;
  const isValid = isInstagram ? isValidInstagramProfileUrl : isValidFacebookProfileUrl;
  const normalize = isInstagram ? normalizeInstagramProfileUrl : normalizeFacebookProfileUrl;
  const url = message && isValid(rawUrl) ? normalize(rawUrl) : "";
  const fallbackClass = className || (isInstagram ? "wish-card__instagram" : "wish-card__facebook");
  if (!url) {
    return `<span class="${escapeHtml(fallbackClass)} ${escapeHtml(fallbackClass)}--missing">${PROFILE_FALLBACKS[platform]}</span>`;
  }
  const sender = message?.senderName || "sender";
  const network = isInstagram ? "Instagram" : "Facebook";
  const label = compact ? `${network} profile` : `Open ${sender}'s ${network} profile in a new tab`;
  return `<a class="${escapeHtml(fallbackClass)}" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(label)}">${iconMarkup("external-link")}<span>${network} Profile</span></a>`;
}

function renderOwnerLoading(container) {
  container.innerHTML = `<div class="container app-container">
    <div class="state-view loading-state" role="status" aria-live="polite">
      <div class="loading-orbit" aria-hidden="true"><span></span><span></span><span></span></div>
      <h1 class="app-title">Finding your bottle…</h1>
      <p class="app-subtitle">Listening for the tide and gathering your wishes.</p>
      <div class="skeleton-grid" aria-hidden="true">
        <div class="skeleton skeleton--stage"></div>
        <div class="skeleton-stack">
          <div class="skeleton skeleton--line"></div>
          <div class="skeleton skeleton--line skeleton--short"></div>
          <div class="skeleton skeleton--card"></div>
          <div class="skeleton skeleton--card"></div>
        </div>
      </div>
    </div>
  </div>`;
}

function renderOwnerUnavailable(container) {
  container.innerHTML = `<div class="container app-container">
    <div class="state-view unavailable-state">
      <div class="state-view__art" aria-hidden="true">${createBottleArtwork({ notes: [], glow: 0.12, decorative: true, idPrefix: "wavely-unavailable" })}</div>
      <h1 class="app-title">This bottle has drifted out of reach.</h1>
      <p class="app-subtitle">The link may be incomplete, or the bottle may have been removed. If this is your bottle, check that you are in the same browser tab where you created it.</p>
      <div class="state-view__actions">
        <a class="button button--primary" href="#/create">Create a bottle</a>
        <a class="button button--secondary" href="#/">Return home</a>
      </div>
    </div>
  </div>`;
}

function renderOwnerNoBottle(container) {
  container.innerHTML = `<div class="container app-container">
    <div class="state-view no-bottle-state">
      <div class="state-view__art state-view__art--small" aria-hidden="true">${createBottleArtwork({ notes: [], glow: 0.12, decorative: true, idPrefix: "wavely-nobottle" })}</div>
      <h1 class="app-title">Your 2027 bottle hasn’t been created yet.</h1>
      <p class="app-subtitle">Start with a name, a title, and a look. You can preview everything before sharing it with anyone.</p>
      <div class="state-view__actions">
        <a class="button button--primary" href="#/create">Create Your Bottle</a>
        <a class="button button--secondary" href="#/">Return home</a>
      </div>
    </div>
  </div>`;
}

function renderOwnerView(container, { stateOverride } = {}) {
  if (typeof container._ownerCleanup === "function") {
    container._ownerCleanup();
    container._ownerCleanup = null;
  }

  const state = getState();

  if (stateOverride === "loading") {
    renderOwnerLoading(container);
    return;
  }
  if (stateOverride === "unavailable") {
    renderOwnerUnavailable(container);
    return;
  }
  if (stateOverride === "no-bottle" || !state.hasBottle || !state.bottle) {
    renderOwnerNoBottle(container);
    return;
  }

  const bottle = state.bottle;
  const messageDialog = document.getElementById("message-dialog");
  const privacyDialog = document.getElementById("privacy-dialog");
  let forcedEmpty = stateOverride === "empty";
  let currentFilter = "all";
  const renderToken = `${Date.now()}-${Math.random()}`;
  container.dataset.ownerToken = renderToken;

  const getDisplayMessages = () => (forcedEmpty ? [] : getState().messages);

  container.innerHTML = `<div class="container app-container">
    <header class="owner-header">
      <div class="owner-header__copy">
        <div class="owner-header__meta">
          <span class="demo-badge"><span class="demo-badge__dot"></span>Owner view · demo</span>
        </div>
        <h1 class="app-title" id="owner-title">${escapeHtml(bottle.title)}</h1>
        <p class="owner-header__byline">A bottle by <strong>${escapeHtml(bottle.ownerName)}</strong></p>
        <p class="owner-header__intro">${escapeHtml(bottle.intro || "A quiet place for the wishes of 2027.")}</p>
      </div>
      <div class="owner-header__aside">
        <button class="button button--ghost button--compact" type="button" id="owner-preview-visitor">Preview as visitor ${arrowIcon()}</button>
        <p class="demo-note">Frontend demo - changes stay in this tab.</p>
      </div>
    </header>

    <div id="owner-paused-banner"></div>
    <div id="owner-demo-banner"></div>

    <div class="owner-layout">
      <section class="owner-stage-wrap" aria-label="Your bottle">
        <div class="bottle-stage atmosphere--${escapeHtml(bottle.atmosphere)}" id="owner-stage" data-atmosphere="${escapeHtml(bottle.atmosphere)}">
          <div class="bottle-stage__top">
            <span class="stage-label">Inside your bottle</span>
            <span class="stage-label stage-label--muted" id="owner-stage-count"></span>
          </div>
          <div class="bottle-stage__art" id="owner-stage-art"></div>
          <p class="bottle-stage__hint" id="owner-stage-hint"></p>
        </div>
      </section>

      <aside class="owner-summary">
        <div class="owner-note-card">
          <h2 class="owner-note-card__title">Note to visitors</h2>
          <p class="owner-note-card__text" id="owner-intro"></p>
        </div>

        <div class="stats-grid" id="owner-stats" aria-live="polite">
          <div class="stat-card">
            <span class="stat-card__value" id="stat-total">0</span>
            <span class="stat-card__label">Total wishes</span>
          </div>
          <div class="stat-card">
            <span class="stat-card__value" id="stat-unread">0</span>
            <span class="stat-card__label">Waiting to be opened</span>
          </div>
          <div class="stat-card">
            <span class="stat-card__value" id="stat-saved">0</span>
            <span class="stat-card__label">Saved messages</span>
          </div>
        </div>

        <div class="owner-actions">
          <button class="button button--primary owner-actions__wide" type="button" id="owner-share">${iconMarkup("share-2")}<span>Share My Bottle</span></button>
          <button class="button button--secondary" type="button" id="owner-customize">${iconMarkup("palette")}<span>Customize Bottle</span></button>
          <button class="button button--secondary" type="button" id="owner-view-messages">${iconMarkup("mail-open")}<span>View Messages</span></button>
          <button class="button button--secondary" type="button" id="owner-privacy">${iconMarkup("lock")}<span>Privacy Settings</span></button>
          <button class="button button--secondary" type="button" id="owner-pause">${iconMarkup("pause")}<span>Pause New Messages</span></button>
          <button class="button button--danger-ghost owner-actions__wide" type="button" id="owner-delete">${iconMarkup("trash-2")}<span>Delete Bottle</span></button>
        </div>
        <p class="demo-note">These controls update the frontend demo only. No backend changes are saved.</p>
      </aside>
    </div>

    <section class="wish-collection" id="owner-messages" aria-labelledby="owner-messages-title">
      <div class="wish-collection__head">
        <div>
          <h2 class="section-title" id="owner-messages-title" tabindex="-1">Wishes that found their way.</h2>
          <p class="section-copy">Open a note to read it, save the ones you want to keep close, or remove a wish from this demo bottle.</p>
        </div>
        <div class="filter-tabs" id="owner-message-filters" role="group" aria-label="Filter wishes"></div>
      </div>
      <div id="owner-message-list"></div>
    </section>
  </div>`;

  const stage = container.querySelector("#owner-stage");
  const stageArt = container.querySelector("#owner-stage-art");
  const stageCount = container.querySelector("#owner-stage-count");
  const stageHint = container.querySelector("#owner-stage-hint");
  const pausedBanner = container.querySelector("#owner-paused-banner");
  const demoBanner = container.querySelector("#owner-demo-banner");
  const filters = container.querySelector("#owner-message-filters");
  const messageList = container.querySelector("#owner-message-list");
  const pauseButton = container.querySelector("#owner-pause");
  const introElement = container.querySelector("#owner-intro");

  const renderStage = () => {
    const messages = getDisplayMessages();
    const notes = messages.map((message) => ({ noteStyle: message.noteStyle }));
    const glow = messages.length ? Math.min(1, 0.3 + messages.length * 0.08) : 0.18;
    stage.className = `bottle-stage atmosphere--${bottle.atmosphere}`;
    stage.dataset.atmosphere = bottle.atmosphere;
    stageArt.innerHTML = createBottleArtwork({
      color: bottle.color,
      stopper: bottle.stopper,
      decoration: bottle.decoration,
      atmosphere: bottle.atmosphere,
      notes,
      noteCount: messages.length,
      glow,
      floatingNotes: messages.length > 1,
      ariaLabel: `Your ${getBottleColorName(bottle.color)} bottle with ${messages.length} ${messages.length === 1 ? "wish" : "wishes"} inside.`,
    });
    stageCount.textContent =
      messages.length === 0
        ? "Waiting for its first wish"
        : `${messages.length} ${messages.length === 1 ? "wish" : "wishes"} inside`;
    stageHint.textContent =
      messages.length === 0
        ? "A quiet bottle, ready for its first note."
        : "Each note adds a little more light.";
  };

  const renderStats = () => {
    const stats = getStats(getDisplayMessages());
    const total = container.querySelector("#stat-total");
    const unread = container.querySelector("#stat-unread");
    const saved = container.querySelector("#stat-saved");
    if (total) total.textContent = String(stats.total);
    if (unread) unread.textContent = String(stats.unread);
    if (saved) saved.textContent = String(stats.saved);
  };

  const renderBanners = () => {
    const current = getState();
    const messages = getDisplayMessages();

    if (current.bottle?.paused) {
      pausedBanner.innerHTML = `<div class="paused-banner" role="status">
        <span class="paused-banner__icon" aria-hidden="true">${iconMarkup("pause")}</span>
        <div class="paused-banner__copy">
          <strong>New wishes are paused.</strong>
          <p>Visitors can still see your bottle, but they can’t leave a wish right now.</p>
        </div>
        <button class="button button--secondary button--compact" type="button" id="owner-resume-inline">${iconMarkup("play")}<span>Resume Messages</span></button>
      </div>`;
      pausedBanner.querySelector("#owner-resume-inline")?.addEventListener("click", () => {
        setPaused(false);
        showToast("Demo: new wishes resumed.", { tone: "success" });
      });
    } else {
      pausedBanner.innerHTML = "";
    }
    refreshIcons(pausedBanner);

    const showDemoBanner = forcedEmpty || (current.isNewDemo && messages.length === 0);
    if (showDemoBanner) {
      demoBanner.innerHTML = `<div class="demo-banner">
        <div>
          <strong>${forcedEmpty ? "Previewing an empty bottle." : "Your new demo bottle is ready."}</strong>
          <p>${forcedEmpty ? "This is how your bottle looks before the first wish arrives." : "Share it, or load a few sample wishes to preview how a fuller bottle feels."}</p>
        </div>
        <button class="button button--secondary button--compact" type="button" id="owner-load-samples">${iconMarkup("sparkles")}<span>Load sample wishes</span></button>
      </div>`;
      demoBanner.querySelector("#owner-load-samples")?.addEventListener("click", () => {
        forcedEmpty = false;
        loadSampleMessages();
        showToast("Sample wishes loaded for this demo.", { tone: "success" });
      });
    } else {
      demoBanner.innerHTML = "";
    }
  };

  const renderFilters = () => {
    const stats = getStats(getDisplayMessages());
    const items = [
      { id: "all", label: "All", count: stats.total },
      { id: "unread", label: "Unread", count: stats.unread },
      { id: "saved", label: "Saved", count: stats.saved },
    ];
    filters.innerHTML = items
      .map(
        (item) =>
          `<button class="filter-tab${currentFilter === item.id ? " is-active" : ""}" type="button" data-filter="${item.id}" aria-pressed="${currentFilter === item.id}">${item.label} <span>${item.count}</span></button>`,
      )
      .join("");
    refreshIcons(filters);
  };

  const renderEmptyState = (kind) => {
    if (kind === "all") {
      return `<div class="empty-state empty-state--wishes">
        <div class="empty-state__art" aria-hidden="true">${createBottleArtwork({ color: bottle.color, stopper: bottle.stopper, decoration: bottle.decoration, atmosphere: bottle.atmosphere, notes: [], glow: 0.15, decorative: true, idPrefix: "wavely-empty-wishes" })}</div>
        <h3>Your bottle is waiting for its first wish.</h3>
        <p>Share your link and let the messages find their way to you.</p>
        <div class="empty-state__actions">
          <button class="button button--primary" type="button" data-owner-share>Share My Bottle</button>
          <button class="button button--secondary" type="button" data-owner-load-samples>Load sample wishes</button>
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
  };

  const renderMessageList = () => {
    const messages = getDisplayMessages();
    if (messages.length === 0) {
      messageList.innerHTML = renderEmptyState("all");
      return;
    }

    const filtered = messages.filter((message) => {
      if (currentFilter === "unread") return !message.read;
      if (currentFilter === "saved") return message.saved;
      return true;
    });

    if (filtered.length === 0) {
      messageList.innerHTML = renderEmptyState(currentFilter);
      return;
    }

    messageList.innerHTML = `<div class="wish-grid">${filtered
      .map((message) => {
        const style = message.noteStyle || "classic";
        const unread = !message.read;
        return `<article class="wish-card note-style--${escapeHtml(style)}${unread ? " is-unread" : ""}" data-message-id="${escapeHtml(message.id)}">
          <div class="wish-card__top">
            <div class="wish-card__sender">
              <span class="wish-card__avatar" aria-hidden="true">${escapeHtml(getInitial(message.senderName))}</span>
              <div>
                <p class="wish-card__name">${escapeHtml(message.senderName)}</p>
                <p class="wish-card__date">${escapeHtml(formatDate(message.receivedAt))}</p>
                <p class="wish-card__facebook-row">${renderProfileLink(message, "facebook")}</p>
                <p class="wish-card__instagram-row">${renderProfileLink(message, "instagram")}</p>
              </div>
            </div>
            <span class="wish-card__status">${unread ? "New" : "Opened"}</span>
          </div>
          <div class="wish-card__meta">
            <span class="wish-card__category">${escapeHtml(getCategoryName(message.category))}</span>
            <span class="wish-card__style">${escapeHtml(getNoteStyleName(style))}</span>
          </div>
          <p class="wish-card__excerpt">${escapeHtml(truncate(message.content, 150))}</p>
          <div class="wish-card__footer">
            <span class="wish-card__saved">${message.saved ? `${starIcon()} Saved` : ""}</span>
            <button class="wish-card__open" type="button" data-open-message="${escapeHtml(message.id)}">Open wish ${arrowIcon()}</button>
          </div>
        </article>`;
      })
      .join("")}</div>`;
    refreshIcons(messageList);
  };

  const refresh = () => {
    const current = getState();
    if (!current.hasBottle || !current.bottle) {
      return;
    }
    if (introElement) {
      introElement.textContent = current.bottle.intro || "A quiet place for the wishes of 2027.";
    }
    if (pauseButton) {
      setIconLabel(
        pauseButton,
        current.bottle.paused ? "play" : "pause",
        current.bottle.paused ? "Resume Messages" : "Pause New Messages",
      );
    }
    renderStage();
    renderStats();
    renderBanners();
    renderFilters();
    renderMessageList();
    refreshIcons(container);
  };

  const openMessageViewer = (id) => {
    const message = getMessageById(id);
    if (!message || !messageDialog) {
      return;
    }

    activeMessageId = id;
    markMessageRead(id);

    const letter = document.getElementById("message-letter");
    const category = document.getElementById("message-category");
    const content = document.getElementById("message-content");
    const sender = document.getElementById("message-sender");
    const facebook = document.getElementById("message-facebook");
    const instagram = document.getElementById("message-instagram");
    const date = document.getElementById("message-date");
    const styleLabel = document.getElementById("message-style-label");
    const saveButton = document.getElementById("message-save-button");
    const removeButton = document.getElementById("message-remove-button");

    if (letter) {
      letter.className = `message-letter note-style--${message.noteStyle || "classic"}`;
      letter.classList.remove("is-unfolding");
      void letter.offsetWidth;
      letter.classList.add("is-unfolding");
    }
    if (category) category.textContent = getCategoryName(message.category);
    if (content) content.textContent = message.content;
    if (sender) sender.textContent = `- ${message.senderName}`;
    if (facebook) {
      facebook.innerHTML = renderProfileLink(message, "facebook", {
        className: "message-letter__facebook",
        compact: false,
      });
    }
    if (instagram) {
      instagram.innerHTML = renderProfileLink(message, "instagram", {
        className: "message-letter__instagram",
        compact: false,
      });
    }
    if (date) date.textContent = `Received ${formatDate(message.receivedAt, { long: true })}`;
    if (styleLabel) styleLabel.textContent = getNoteStyleName(message.noteStyle);

    if (saveButton) {
      saveButton.textContent = message.saved ? "Saved" : "Save Message";
      saveButton.setAttribute("aria-pressed", String(message.saved));
      saveButton.onclick = () => {
        if (!activeMessageId) return;
        const saved = toggleMessageSaved(activeMessageId);
        if (saved === null) return;
        saveButton.textContent = saved ? "Saved" : "Save Message";
        saveButton.setAttribute("aria-pressed", String(saved));
        showToast(saved ? "Wish saved." : "Wish removed from saved.", { tone: "success" });
      };
    }

    if (removeButton) {
      removeButton.onclick = async () => {
        if (!activeMessageId) return;
        const target = getMessageById(activeMessageId);
        if (!target) return;
        const confirmed = await confirmAction({
          title: "Remove this wish?",
          message: `This will remove ${target.senderName}’s wish from this demo bottle. This cannot be undone.`,
          confirmLabel: "Remove Wish",
          cancelLabel: "Keep Wish",
        });
        if (!confirmed) return;
        removeMessage(activeMessageId);
        closeDialog(messageDialog);
        showToast("Wish removed from this demo bottle.");
      };
    }

    wireDialog(messageDialog, {
      onClose: () => {
        activeMessageId = null;
      },
    });
    openDialog(messageDialog);
  };

  const openPrivacy = () => {
    if (!privacyDialog) {
      return;
    }
    const checkbox = document.getElementById("privacy-show-count");
    const doneButton = document.getElementById("privacy-done");
    if (checkbox) {
      checkbox.checked = Boolean(getState().bottle?.showWishCount);
      checkbox.onchange = () => {
        setShowWishCount(checkbox.checked);
        showToast(
          checkbox.checked
            ? "Demo: wish count will be visible to visitors."
            : "Demo: wish count hidden from visitors.",
          { tone: "success" },
        );
      };
    }
    if (doneButton) {
      doneButton.onclick = () => closeDialog(privacyDialog);
    }
    wireDialog(privacyDialog);
    openDialog(privacyDialog);
  };

  container.querySelector("#owner-preview-visitor")?.addEventListener("click", () => {
    navigate("#/visitor");
  });

  container.querySelector("#owner-share")?.addEventListener("click", () => {
    const current = getState();
    if (current.bottle) {
      openShareDialog(current.bottle);
    }
  });

  container.querySelector("#owner-customize")?.addEventListener("click", () => {
    navigate("#/create?mode=edit");
  });

  container.querySelector("#owner-view-messages")?.addEventListener("click", () => {
    const section = container.querySelector("#owner-messages");
    const heading = container.querySelector("#owner-messages-title");
    section?.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "start",
    });
    heading?.focus({ preventScroll: true });
  });

  container.querySelector("#owner-privacy")?.addEventListener("click", openPrivacy);

  pauseButton?.addEventListener("click", () => {
    const current = getState();
    if (!current.bottle) return;
    const nextPaused = !current.bottle.paused;
    setPaused(nextPaused);
    showToast(nextPaused ? "Demo: new wishes paused." : "Demo: new wishes resumed.", {
      tone: "success",
    });
  });

  container.querySelector("#owner-delete")?.addEventListener("click", async () => {
    const current = getState();
    const count = getDisplayMessages().length;
    const confirmed = await confirmAction({
      title: "Delete this bottle?",
      message: `This will remove the bottle and all ${count} ${count === 1 ? "demo wish" : "demo wishes"} from this preview. This cannot be undone.`,
      confirmLabel: "Delete Bottle",
      cancelLabel: "Keep Bottle",
    });
    if (!confirmed) return;
    deleteBottle();
    navigate("#/owner?state=no-bottle");
    showToast("Demo bottle deleted.");
  });

  filters.addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;
    currentFilter = button.dataset.filter;
    renderFilters();
    renderMessageList();
  });

  messageList.addEventListener("click", (event) => {
    const openButton = event.target.closest("[data-open-message]");
    if (openButton) {
      openMessageViewer(openButton.dataset.openMessage);
      return;
    }

    const shareButton = event.target.closest("[data-owner-share]");
    if (shareButton) {
      const current = getState();
      if (current.bottle) openShareDialog(current.bottle);
      return;
    }

    const loadButton = event.target.closest("[data-owner-load-samples]");
    if (loadButton) {
      forcedEmpty = false;
      loadSampleMessages();
      showToast("Sample wishes loaded for this demo.", { tone: "success" });
      return;
    }

    const resetFilter = event.target.closest("[data-filter-reset]");
    if (resetFilter) {
      currentFilter = "all";
      renderFilters();
      renderMessageList();
      return;
    }

    const card = event.target.closest(".wish-card");
    if (card && !event.target.closest("button, a")) {
      openMessageViewer(card.dataset.messageId);
    }
  });

  wireDialog(messageDialog, {
    onClose: () => {
      activeMessageId = null;
    },
  });

  const unsubscribe = subscribe(() => {
    if (container.dataset.ownerToken !== renderToken || container.hidden) {
      unsubscribe();
      if (container._ownerCleanup === unsubscribe) {
        container._ownerCleanup = null;
      }
      return;
    }
    refresh();
  });
  container._ownerCleanup = unsubscribe;

  refresh();
}

export function renderOwner(container, options = {}) {
  renderOwnerView(container, options);
}
