import { createBottleArtwork } from "./art.js";
import { describeMessageError, submitMessage } from "./api.js";
import { CATEGORIES, NOTE_STYLES } from "./demo.js";
import {
  MESSAGE_LIMITS,
  buildMessagePayload,
  getMessageCategoryName,
  normalizeMessageFromApi,
  validateMessageDraft,
} from "./message-model.js";
import { escapeHtml, prefersReducedMotion, showToast } from "./ui.js";

let flightTimer = null;
let flightToken = 0;

function arrowIcon() {
  return `<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M4 10h11M11 5.5 15.5 10 11 14.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

function lockIcon() {
  return `<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><rect x="4.5" y="9" width="11" height="8" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M7 9V6.8a3 3 0 0 1 6 0V9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="10" cy="13" r="1.2" fill="currentColor"/></svg>`;
}

export function hideRealWishFlight() {
  const flight = document.getElementById("wish-flight");
  window.clearTimeout(flightTimer);
  flightTimer = null;
  flightToken += 1;
  if (!flight) {
    return;
  }
  flight.hidden = true;
  flight.classList.remove("is-flying", "is-complete");
  document.documentElement.classList.remove("flight-open");
}

function categoryOptions(selected) {
  return CATEGORIES.map(
    (category) =>
      `<label class="category-chip${category.id === selected ? " is-selected" : ""}" data-category="${escapeHtml(category.id)}">
        <input class="sr-only" type="radio" name="category" value="${escapeHtml(category.id)}"${category.id === selected ? " checked" : ""}>
        <span>${escapeHtml(category.name)}</span>
      </label>`,
  ).join("");
}

function noteStyleOptions(selected) {
  return NOTE_STYLES.map(
    (style) =>
      `<label class="note-style-option note-style--${escapeHtml(style.id)}${style.id === selected ? " is-selected" : ""}" data-note-style="${escapeHtml(style.id)}">
        <input class="sr-only" type="radio" name="noteStyle" value="${escapeHtml(style.id)}"${style.id === selected ? " checked" : ""}>
        <span class="note-style-option__swatch" aria-hidden="true"><span></span><span></span></span>
        <span class="note-style-option__name">${escapeHtml(style.name)}</span>
        <span class="option-card__check" aria-hidden="true"></span>
      </label>`,
  ).join("");
}

function fieldConfig(field) {
  if (field === "senderName") {
    return { errorId: "wish-senderName-error", inputId: "wish-name" };
  }
  if (field === "content") {
    return { errorId: "wish-message-error", inputId: "wish-message" };
  }
  if (field === "category") {
    return { errorId: "wish-category-error", inputId: null };
  }
  if (field === "appearance") {
    return { errorId: "wish-appearance-error", inputId: null };
  }
  return { errorId: "", inputId: null };
}

export function renderRealWishView(
  container,
  {
    bottle,
    preview = false,
    onBack,
    onBackToOwner,
    onSubmitted,
    onReturnToBottle,
    notify = showToast,
  } = {},
) {
  if (!container || !bottle) {
    return;
  }

  hideRealWishFlight();

  const visibility = bottle.messageVisibility === "link-access" ? "link-access" : "owner-only";
  const privacyDetail =
    visibility === "link-access"
      ? `Anyone with the link can read your wish.`
      : `Only ${bottle.ownerName} can read your wish.`;

  container.dataset.realState = preview ? "visitor-preview-wish" : "visitor-wish";
  document.title = `Leave a Wish — ${bottle.ownerName}'s 2027 Bottle | WAVELY`;

  container.innerHTML = `<div class="container app-container" data-real-wish-view>
    ${preview ? `<div class="real-preview-banner" role="status">
      <div class="real-preview-banner__copy">
        <strong>Visitor preview</strong>
        <p>This is how visitors see your bottle. A wish sent from here is saved to the bottle.</p>
      </div>
      <button class="button button--secondary button--compact" type="button" id="real-back-to-owner">Back to owner view</button>
    </div>` : ""}

    <div class="wish-header">
      <div>
        <button class="back-link" type="button" id="wish-back">
          <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M11.5 4.5 6 10l5.5 5.5M6.5 10H16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          Back to the bottle
        </button>
        <p class="eyebrow">Leave a Wish · New Year 2027</p>
        <h1 class="app-title">Write a little wish.</h1>
        <p class="app-subtitle">For <strong>${escapeHtml(bottle.ownerName)}</strong>’s bottle, “${escapeHtml(bottle.title)}”. A few kind words can travel further than you think.</p>
      </div>
      <span class="demo-badge"><span class="demo-badge__dot"></span>${preview ? "Visitor preview" : "Signed with your name"}</span>
    </div>

    <div class="wish-layout">
      <form class="compose-card" id="wish-form" novalidate>
        <div class="field">
          <div class="field__label-row">
            <label class="field__label" for="wish-name">Sender’s name</label>
            <span class="field__required">Required</span>
          </div>
          <input class="field__input" id="wish-name" name="senderName" type="text" maxlength="${MESSAGE_LIMITS.senderName}" autocomplete="name" placeholder="Your name" aria-describedby="wish-senderName-error">
          <p class="field__error" id="wish-senderName-error" role="alert" hidden></p>
        </div>

        <div class="field">
          <div class="field__label-row">
            <label class="field__label" for="wish-message">Your message</label>
            <span class="field__count" id="wish-message-count">0 / ${MESSAGE_LIMITS.content}</span>
          </div>
          <textarea class="wish-textarea" id="wish-message" name="content" rows="7" maxlength="${MESSAGE_LIMITS.content}" placeholder="Write your New Year wish..." aria-describedby="wish-message-error wish-message-hint"></textarea>
          <p class="field__hint" id="wish-message-hint">A few lines are plenty. Your message appears as plain text on a paper note.</p>
          <p class="field__error" id="wish-message-error" role="alert" hidden></p>
        </div>

        <fieldset class="option-fieldset" aria-describedby="wish-category-error">
          <legend class="field__label">Message category</legend>
          <div class="category-grid" id="wish-category-grid">${categoryOptions(CATEGORIES[0].id)}</div>
          <p class="field__error" id="wish-category-error" role="alert" hidden></p>
        </fieldset>

        <fieldset class="option-fieldset" aria-describedby="wish-appearance-error">
          <legend class="field__label">Note appearance</legend>
          <div class="note-style-grid" id="wish-note-style-grid">${noteStyleOptions(NOTE_STYLES[0].id)}</div>
          <p class="field__error" id="wish-appearance-error" role="alert" hidden></p>
        </fieldset>

        <div class="privacy-note">
          <span class="privacy-note__icon" aria-hidden="true">${lockIcon()}</span>
          <p>Your signed name and message will be shared with <strong>${escapeHtml(bottle.ownerName)}</strong> according to this bottle’s privacy settings. ${escapeHtml(privacyDetail)} Your wish is not anonymous.</p>
        </div>

        <p class="field__error wish-form__error" id="wish-form-error" role="alert" hidden></p>

        <div class="wish-form__actions">
          <button class="button button--ghost" type="button" id="wish-cancel">Cancel</button>
          <button class="button button--primary" type="submit" id="wish-submit">Send My Wish ${arrowIcon()}</button>
        </div>
      </form>

      <aside class="wish-preview" aria-label="Live note preview">
        <div class="wish-preview__card">
          <div class="wish-preview__head">
            <p class="eyebrow">Live note preview</p>
            <span class="stage-label stage-label--muted">New Year 2027</span>
          </div>
          <div class="note-preview note-style--${escapeHtml(NOTE_STYLES[0].id)}" id="wish-note-preview">
            <div class="note-preview__top">
              <span class="note-preview__category" id="wish-preview-category">${escapeHtml(getMessageCategoryName(CATEGORIES[0].id))}</span>
              <span class="note-preview__fold" aria-hidden="true"></span>
            </div>
            <p class="note-preview__content is-placeholder" id="wish-preview-content">Your wish will appear here as you write…</p>
            <div class="note-preview__footer">
              <div>
                <p class="note-preview__signature is-placeholder" id="wish-preview-signature">— Your name</p>
                <p class="note-preview__date">New Year 2027</p>
              </div>
              <span class="note-preview__seal" aria-hidden="true">W</span>
            </div>
          </div>
        </div>

        <div class="wish-context">
          <div class="wish-context__art" id="wish-context-art" aria-hidden="true"></div>
          <div>
            <p class="eyebrow">Into the bottle</p>
            <p>This wish will float into <strong>${escapeHtml(bottle.ownerName)}</strong>’s bottle.</p>
          </div>
        </div>
      </aside>
    </div>
  </div>`;

  const draft = {
    senderName: "",
    content: "",
    category: CATEGORIES[0].id,
    noteStyle: NOTE_STYLES[0].id,
  };

  const form = container.querySelector("#wish-form");
  const nameInput = container.querySelector("#wish-name");
  const messageInput = container.querySelector("#wish-message");
  const messageCount = container.querySelector("#wish-message-count");
  const categoryGrid = container.querySelector("#wish-category-grid");
  const noteStyleGrid = container.querySelector("#wish-note-style-grid");
  const notePreview = container.querySelector("#wish-note-preview");
  const previewCategory = container.querySelector("#wish-preview-category");
  const previewContent = container.querySelector("#wish-preview-content");
  const previewSignature = container.querySelector("#wish-preview-signature");
  const contextArt = container.querySelector("#wish-context-art");
  const submitButton = container.querySelector("#wish-submit");
  const formError = container.querySelector("#wish-form-error");
  const backButton = container.querySelector("#wish-back");
  const cancelButton = container.querySelector("#wish-cancel");
  const backToOwnerButton = container.querySelector("#real-back-to-owner");

  let submitting = false;

  const setFieldError = (field, message) => {
    const config = fieldConfig(field);
    const error = config.errorId ? container.querySelector(`#${config.errorId}`) : null;
    if (error) {
      error.textContent = message;
      error.hidden = !message;
    }
    const input = config.inputId ? container.querySelector(`#${config.inputId}`) : null;
    if (input) {
      if (message) {
        input.setAttribute("aria-invalid", "true");
      } else {
        input.removeAttribute("aria-invalid");
      }
    }
  };

  const showErrors = (errors) => {
    setFieldError("senderName", errors.senderName ?? "");
    setFieldError("content", errors.content ?? "");
    setFieldError("category", errors.category ?? "");
    setFieldError("appearance", errors.appearance ?? "");
  };

  const setFormError = (message) => {
    if (!formError) {
      return;
    }
    formError.textContent = message;
    formError.hidden = !message;
  };

  const clearFormError = () => {
    setFormError("");
  };

  const renderContextArt = () => {
    if (!contextArt) {
      return;
    }
    contextArt.innerHTML = createBottleArtwork({
      color: bottle.color,
      stopper: bottle.stopper,
      decoration: bottle.decoration,
      atmosphere: bottle.atmosphere,
      notes: [{ noteStyle: draft.noteStyle }],
      glow: 0.45,
      decorative: true,
      idPrefix: "wavely-real-wish-context",
    });
  };

  const updatePreview = () => {
    if (notePreview) {
      notePreview.className = `note-preview note-style--${draft.noteStyle}`;
    }
    if (previewCategory) {
      previewCategory.textContent = getMessageCategoryName(draft.category);
    }
    if (previewContent) {
      const content = draft.content.trim();
      previewContent.textContent = content || "Your wish will appear here as you write…";
      previewContent.classList.toggle("is-placeholder", !content);
    }
    if (previewSignature) {
      const name = draft.senderName.trim();
      previewSignature.textContent = name ? `— ${name}` : "— Your name";
      previewSignature.classList.toggle("is-placeholder", !name);
    }
  };

  const updateCount = () => {
    if (!messageCount) {
      return;
    }
    const length = [...draft.content].length;
    messageCount.textContent = `${length} / ${MESSAGE_LIMITS.content}`;
    messageCount.classList.toggle("is-near-limit", length > 540);
  };

  const syncSelections = () => {
    categoryGrid?.querySelectorAll(".category-chip").forEach((chip) => {
      const selected = chip.dataset.category === draft.category;
      chip.classList.toggle("is-selected", selected);
      const input = chip.querySelector("input");
      if (input) {
        input.checked = selected;
      }
    });
    noteStyleGrid?.querySelectorAll(".note-style-option").forEach((option) => {
      const selected = option.dataset.noteStyle === draft.noteStyle;
      option.classList.toggle("is-selected", selected);
      const input = option.querySelector("input");
      if (input) {
        input.checked = selected;
      }
    });
  };

  const resetForm = () => {
    draft.senderName = "";
    draft.content = "";
    draft.category = CATEGORIES[0].id;
    draft.noteStyle = NOTE_STYLES[0].id;
    if (nameInput) nameInput.value = "";
    if (messageInput) messageInput.value = "";
    showErrors({});
    clearFormError();
    updateCount();
    syncSelections();
    updatePreview();
    renderContextArt();
    nameInput?.focus();
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  const setSubmitBusy = (busy) => {
    if (form) {
      if (busy) {
        form.setAttribute("aria-busy", "true");
      } else {
        form.removeAttribute("aria-busy");
      }
    }
    if (!submitButton) {
      return;
    }
    submitButton.disabled = busy;
    submitButton.innerHTML = busy ? "Sending…" : `Send My Wish ${arrowIcon()}`;
  };

  const applyServerErrors = (error) => {
    if (!error || error.code !== "validation_error" || !Array.isArray(error.details)) {
      return;
    }
    const mapped = {};
    for (const entry of error.details) {
      if (
        entry &&
        typeof entry.field === "string" &&
        ["senderName", "content", "category", "appearance"].includes(entry.field) &&
        typeof entry.message === "string"
      ) {
        mapped[entry.field] = entry.message;
      }
    }
    if (Object.keys(mapped).length > 0) {
      showErrors(mapped);
    }
  };

  const playFlight = (wish) => {
    const flight = document.getElementById("wish-flight");
    if (!flight) {
      notify("Your wish has been saved to the bottle.", { tone: "success" });
      if (typeof onReturnToBottle === "function") {
        onReturnToBottle();
      } else if (typeof onBack === "function") {
        onBack();
      }
      return;
    }

    const scene = document.getElementById("wish-flight-scene");
    const copy = document.getElementById("wish-flight-copy");
    const success = document.getElementById("wish-success");
    const successText = document.getElementById("wish-success-text");
    const notePaper = document.getElementById("flight-note-paper");
    const flightBottle = document.getElementById("flight-bottle");

    const token = ++flightToken;
    window.clearTimeout(flightTimer);
    flightTimer = null;
    flight.hidden = false;
    flight.classList.remove("is-flying", "is-complete");
    document.documentElement.classList.add("flight-open");
    if (scene) scene.hidden = false;
    if (copy) copy.hidden = false;
    if (success) success.hidden = true;
    if (notePaper) {
      notePaper.className = `flight-note__paper note-style--${wish.noteStyle}`;
    }
    if (flightBottle) {
      flightBottle.innerHTML = createBottleArtwork({
        color: bottle.color,
        stopper: bottle.stopper,
        decoration: bottle.decoration,
        atmosphere: bottle.atmosphere,
        notes: [{ noteStyle: wish.noteStyle }],
        glow: 0.55,
        decorative: true,
        idPrefix: "wavely-real-flight",
      });
    }
    if (successText) {
      successText.textContent = `Your wish has been folded into ${bottle.ownerName}’s bottle and saved for them.`;
    }

    const complete = () => {
      if (token !== flightToken) {
        return;
      }
      flight.classList.add("is-complete");
      if (scene) scene.hidden = true;
      if (copy) copy.hidden = true;
      if (success) success.hidden = false;
      flightTimer = null;
    };

    if (prefersReducedMotion()) {
      complete();
      return;
    }

    void flight.offsetWidth;
    flight.classList.add("is-flying");
    flightTimer = window.setTimeout(complete, 2300);
  };

  const goBack = () => {
    hideRealWishFlight();
    if (typeof onBack === "function") {
      onBack();
    }
  };

  backButton?.addEventListener("click", goBack);
  cancelButton?.addEventListener("click", goBack);
  backToOwnerButton?.addEventListener("click", () => {
    hideRealWishFlight();
    if (typeof onBackToOwner === "function") {
      onBackToOwner();
    }
  });

  nameInput?.addEventListener("input", () => {
    draft.senderName = nameInput.value;
    setFieldError("senderName", "");
    clearFormError();
    updatePreview();
  });

  messageInput?.addEventListener("input", () => {
    draft.content = messageInput.value;
    setFieldError("content", "");
    clearFormError();
    updateCount();
    updatePreview();
  });

  categoryGrid?.addEventListener("change", (event) => {
    const input = event.target.closest('input[name="category"]');
    if (!input) {
      return;
    }
    draft.category = input.value;
    setFieldError("category", "");
    clearFormError();
    syncSelections();
    updatePreview();
  });

  noteStyleGrid?.addEventListener("change", (event) => {
    const input = event.target.closest('input[name="noteStyle"]');
    if (!input) {
      return;
    }
    draft.noteStyle = input.value;
    setFieldError("appearance", "");
    clearFormError();
    syncSelections();
    updatePreview();
    renderContextArt();
  });

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submitting) {
      return;
    }

    const errors = validateMessageDraft(draft);
    showErrors(errors);
    clearFormError();
    const firstInvalid = Object.keys(errors)[0];
    if (firstInvalid) {
      if (firstInvalid === "senderName") {
        nameInput?.focus();
      } else if (firstInvalid === "content") {
        messageInput?.focus();
      } else if (firstInvalid === "category") {
        categoryGrid?.querySelector('input[name="category"]')?.focus();
      } else if (firstInvalid === "appearance") {
        noteStyleGrid?.querySelector('input[name="noteStyle"]')?.focus();
      }
      notify("Please check the highlighted fields before sending.", { tone: "error" });
      return;
    }

    submitting = true;
    setSubmitBusy(true);

    try {
      const payload = await submitMessage(bottle.id, buildMessagePayload(draft));
      const saved = normalizeMessageFromApi(payload.message);
      submitting = false;
      setSubmitBusy(false);
      if (typeof onSubmitted === "function") {
        onSubmitted(saved);
      }
      playFlight(draft);
    } catch (error) {
      submitting = false;
      setSubmitBusy(false);
      const message = describeMessageError(
        error,
        "We couldn’t send your wish right now. Please try again.",
      );
      applyServerErrors(error);
      setFormError(message);
      notify(message, { tone: "error", duration: 4600 });
    }
  });

  const successBottle = document.getElementById("wish-success-bottle");
  if (successBottle) {
    successBottle.onclick = () => {
      hideRealWishFlight();
      if (typeof onReturnToBottle === "function") {
        onReturnToBottle();
      } else if (typeof onBack === "function") {
        onBack();
      }
    };
  }

  const successAnother = document.getElementById("wish-success-another");
  if (successAnother) {
    successAnother.onclick = () => {
      hideRealWishFlight();
      resetForm();
    };
  }

  updateCount();
  updatePreview();
  syncSelections();
  renderContextArt();
}
