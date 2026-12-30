import { createBottleArtwork } from "./art.js";
import { ApiError, describeMessageError, submitMessage } from "./api.js";
import { CATEGORIES, NOTE_STYLES } from "./demo.js";
import { iconMarkup, refreshIcons } from "./icons.js";
import {
  MESSAGE_LIMITS,
  buildMessagePayload,
  formatMessageCharacterCount,
  getMessageCategoryName,
  getMessageCountState,
  normalizeMessageFromApi,
  validateMessageDraft,
} from "./message-model.js";
import { escapeHtml, prefersReducedMotion, showToast } from "./ui.js";

let flightTimer = null;
let flightToken = 0;
let previewPlacementCleanup = null;

function arrowIcon() {
  return iconMarkup("arrow-right", "icon-arrow");
}

function lockIcon() {
  return iconMarkup("lock");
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
        <input class="option-input" type="radio" name="category" value="${escapeHtml(category.id)}"${category.id === selected ? " checked" : ""}>
        <span>${escapeHtml(category.name)}</span>
      </label>`,
  ).join("");
}

function noteStyleOptions(selected) {
  return NOTE_STYLES.map(
    (style) =>
      `<label class="note-style-option note-style--${escapeHtml(style.id)}${style.id === selected ? " is-selected" : ""}" data-note-style="${escapeHtml(style.id)}">
        <input class="option-input" type="radio" name="noteStyle" value="${escapeHtml(style.id)}"${style.id === selected ? " checked" : ""}>
        <span class="note-style-option__swatch" aria-hidden="true"><span></span><span></span></span>
        <span class="note-style-option__name">${escapeHtml(style.name)}</span>
        <span class="option-card__check" aria-hidden="true">${iconMarkup("check")}</span>
      </label>`,
  ).join("");
}

function fieldConfig(field) {
  if (field === "senderName") {
    return { errorId: "wish-senderName-error", inputId: "wish-name" };
  }
  if (field === "facebookUrl") {
    return { errorId: "wish-facebookUrl-error", inputId: "wish-facebook" };
  }
  if (field === "instagramUrl") {
    return { errorId: "wish-instagramUrl-error", inputId: "wish-instagram" };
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
  if (field === "consent") {
    return { errorId: "wish-consent-error", inputId: "wish-consent" };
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
  if (typeof previewPlacementCleanup === "function") {
    previewPlacementCleanup();
    previewPlacementCleanup = null;
  }

  const visibility = bottle.messageVisibility === "link-access" ? "link-access" : "owner-only";
  const privacyDetail =
    visibility === "link-access"
      ? `Anyone with the link can read your wish.`
      : `Only ${bottle.ownerName} can read your wish.`;

  container.dataset.realState = preview ? "visitor-preview-wish" : "visitor-wish";
  document.title = `Leave a Wish - ${bottle.ownerName}'s 2027 Bottle | WAVELY`;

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
          ${iconMarkup("arrow-left", "icon-arrow")}
          Back to the bottle
        </button>
        <h1 class="app-title">Write a little wish.</h1>
        <p class="app-subtitle">For <strong>${escapeHtml(bottle.ownerName)}</strong>’s bottle, “${escapeHtml(bottle.title)}”. A few kind words can travel further than you think.</p>
      </div>
      <span class="demo-badge"><span class="demo-badge__dot"></span>${preview ? "Visitor preview" : "Signed with your name"}</span>
    </div>

    <div class="wish-layout">
      <form class="compose-card" id="wish-form" novalidate>
        <div class="field">
          <div class="field__label-row">
            <label class="field__label" for="wish-name">Your Name <span class="field__required" aria-hidden="true">*</span></label>
          </div>
          <input class="field__input" id="wish-name" name="senderName" type="text" maxlength="${MESSAGE_LIMITS.senderName}" autocomplete="name" autocapitalize="words" placeholder="Enter your name" aria-describedby="wish-senderName-error" required aria-required="true">
          <p class="field__error" id="wish-senderName-error" role="alert" hidden></p>
        </div>

        <div class="field">
          <div class="field__label-row">
            <label class="field__label" for="wish-facebook">Facebook Profile Link <span class="field__required" aria-hidden="true">*</span></label>
          </div>
          <input class="field__input field__input--url" id="wish-facebook" name="facebookUrl" type="url" inputmode="url" autocomplete="url" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="${MESSAGE_LIMITS.facebookUrl}" placeholder="https://www.facebook.com/your.profile" aria-describedby="wish-facebookUrl-hint wish-facebookUrl-error" required aria-required="true">
          <p class="field__hint" id="wish-facebookUrl-hint">Enter your personal Facebook profile link.</p>
          <p class="field__error" id="wish-facebookUrl-error" role="alert" hidden></p>
        </div>

        <div class="field">
          <div class="field__label-row">
            <label class="field__label" for="wish-instagram">Instagram Profile Link <span class="field__required" aria-hidden="true">*</span></label>
          </div>
          <input class="field__input field__input--url" id="wish-instagram" name="instagramUrl" type="url" inputmode="url" autocomplete="url" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="${MESSAGE_LIMITS.instagramUrl}" placeholder="https://www.instagram.com/your.username/" aria-describedby="wish-instagramUrl-hint wish-instagramUrl-error" required aria-required="true">
          <p class="field__hint" id="wish-instagramUrl-hint">Enter your personal Instagram profile link.</p>
          <p class="field__error" id="wish-instagramUrl-error" role="alert" hidden></p>
        </div>

        <div class="field">
          <div class="field__label-row">
            <label class="field__label" for="wish-message">Your Message <span class="field__required" aria-hidden="true">*</span></label>
            <span class="field__count" id="wish-message-count">0 / ${formatMessageCharacterCount(MESSAGE_LIMITS.content)}</span>
          </div>
          <textarea class="wish-textarea" id="wish-message" name="content" rows="7" placeholder="Write your New Year wish..." aria-describedby="wish-message-hint wish-message-warning wish-message-error" required aria-required="true"></textarea>
          <p class="field__hint" id="wish-message-hint">A few lines are plenty. Your message appears as plain text on a paper note.</p>
          <p class="field__warning" id="wish-message-warning" role="status" hidden></p>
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

        <div class="privacy-note" id="wish-privacy-disclosure">
          <span class="privacy-note__icon" aria-hidden="true">${lockIcon()}</span>
          <div class="privacy-note__body">
            <p>Your name, Facebook profile link, Instagram profile link, and message will be shared according to this bottle's privacy settings.</p>
            <p class="privacy-note__detail">${escapeHtml(privacyDetail)}</p>
          </div>
        </div>

        <div class="field consent-field">
          <label class="consent-check" for="wish-consent">
            <input class="consent-check__input" id="wish-consent" name="consent" type="checkbox" aria-describedby="wish-consent-error" required>
            <span class="consent-check__box" aria-hidden="true">${iconMarkup("check")}</span>
            <span class="consent-check__text">I understand how my personal information and message will be shared.</span>
          </label>
          <p class="field__error" id="wish-consent-error" role="alert" hidden></p>
        </div>

        <p class="field__error wish-form__error" id="wish-form-error" role="alert" hidden></p>

        <div class="wish-form__actions">
          <button class="button button--ghost" type="button" id="wish-cancel">Cancel</button>
          <button class="button button--primary" type="submit" id="wish-submit">Send Your Wish ${arrowIcon()}</button>
        </div>
      </form>

      <aside class="wish-preview" id="wish-preview" aria-label="Live note preview">
        <div class="wish-preview__card">
          <div class="wish-preview__head">
            <h2 class="wish-preview__title">Live preview</h2>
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
                <p class="note-preview__signature is-placeholder" id="wish-preview-signature">- Your name</p>
                <p class="note-preview__date">New Year 2027</p>
              </div>
              <span class="note-preview__seal" aria-hidden="true">W</span>
            </div>
          </div>
        </div>

        <div class="wish-context">
          <div class="wish-context__art" id="wish-context-art" aria-hidden="true"></div>
          <div>
            <p class="wish-context__copy">This wish will float into <strong>${escapeHtml(bottle.ownerName)}</strong>’s bottle.</p>
          </div>
        </div>
      </aside>
    </div>
  </div>`;

  const draft = {
    senderName: "",
    facebookUrl: "",
    instagramUrl: "",
    content: "",
    category: CATEGORIES[0].id,
    noteStyle: NOTE_STYLES[0].id,
    consent: false,
  };

  const form = container.querySelector("#wish-form");
  const layout = container.querySelector(".wish-layout");
  const previewPanel = container.querySelector("#wish-preview");
  const privacyDisclosure = container.querySelector("#wish-privacy-disclosure");
  const nameInput = container.querySelector("#wish-name");
  const facebookInput = container.querySelector("#wish-facebook");
  const instagramInput = container.querySelector("#wish-instagram");
  const consentInput = container.querySelector("#wish-consent");
  const messageInput = container.querySelector("#wish-message");
  const messageCount = container.querySelector("#wish-message-count");
  const messageWarning = container.querySelector("#wish-message-warning");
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
    setFieldError("facebookUrl", errors.facebookUrl ?? "");
    setFieldError("instagramUrl", errors.instagramUrl ?? "");
    setFieldError("content", errors.content ?? "");
    setFieldError("category", errors.category ?? "");
    setFieldError("appearance", errors.appearance ?? "");
    setFieldError("consent", errors.consent ?? "");
  };

  const fieldHasError = (field) => {
    const config = fieldConfig(field);
    const error = config.errorId ? container.querySelector(`#${config.errorId}`) : null;
    return Boolean(error && !error.hidden && error.textContent);
  };

  const validateField = (field) => {
    const errors = validateMessageDraft(draft);
    setFieldError(field, errors[field] ?? "");
  };

  const clearOrValidateField = (field) => {
    if (fieldHasError(field)) {
      validateField(field);
    } else {
      setFieldError(field, "");
    }
  };

  const focusField = (field) => {
    if (field === "senderName") {
      nameInput?.focus();
    } else if (field === "facebookUrl") {
      facebookInput?.focus();
    } else if (field === "instagramUrl") {
      instagramInput?.focus();
    } else if (field === "content") {
      messageInput?.focus();
    } else if (field === "category") {
      categoryGrid?.querySelector('input[name="category"]')?.focus();
    } else if (field === "appearance") {
      noteStyleGrid?.querySelector('input[name="noteStyle"]')?.focus();
    } else if (field === "consent") {
      consentInput?.focus();
    }
  };

  const placePreview = () => {
    if (!form || !layout || !previewPanel || !privacyDisclosure) {
      return;
    }
    const narrow =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(max-width: 980px)").matches;
    if (narrow) {
      if (
        previewPanel.parentElement !== form ||
        previewPanel.nextElementSibling !== privacyDisclosure
      ) {
        form.insertBefore(previewPanel, privacyDisclosure);
      }
      previewPanel.classList.add("wish-preview--inline");
    } else {
      if (previewPanel.parentElement !== layout) {
        layout.appendChild(previewPanel);
      }
      previewPanel.classList.remove("wish-preview--inline");
    }
  };

  if (typeof window.matchMedia === "function") {
    const narrowQuery = window.matchMedia("(max-width: 980px)");
    const onNarrowChange = () => {
      if (container.isConnected) {
        placePreview();
      }
    };
    if (typeof narrowQuery.addEventListener === "function") {
      narrowQuery.addEventListener("change", onNarrowChange);
      previewPlacementCleanup = () => narrowQuery.removeEventListener("change", onNarrowChange);
    } else if (typeof narrowQuery.addListener === "function") {
      narrowQuery.addListener(onNarrowChange);
      previewPlacementCleanup = () => narrowQuery.removeListener(onNarrowChange);
    }
  }
  placePreview();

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
      previewSignature.textContent = name ? `- ${name}` : "- Your name";
      previewSignature.classList.toggle("is-placeholder", !name);
    }
  };

  const updateCount = () => {
    const state = getMessageCountState(draft.content);
    if (messageCount) {
      messageCount.textContent = state.text;
      messageCount.classList.toggle("is-near-limit", state.isNearLimit);
      messageCount.classList.toggle("is-over-limit", state.isOverLimit);
    }
    if (messageWarning) {
      if (messageWarning.textContent !== state.warning) {
        messageWarning.textContent = state.warning;
      }
      messageWarning.hidden = !state.warning;
      messageWarning.classList.toggle("is-over-limit", state.isOverLimit);
    }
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
    draft.facebookUrl = "";
    draft.instagramUrl = "";
    draft.content = "";
    draft.category = CATEGORIES[0].id;
    draft.noteStyle = NOTE_STYLES[0].id;
    draft.consent = false;
    if (nameInput) nameInput.value = "";
    if (facebookInput) facebookInput.value = "";
    if (instagramInput) instagramInput.value = "";
    if (consentInput) consentInput.checked = false;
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
    submitButton.setAttribute("aria-busy", String(busy));
    submitButton.innerHTML = busy
      ? `${iconMarkup("loader-circle", "icon-spin")}<span>Sending…</span>`
      : `Send Your Wish ${arrowIcon()}`;
    refreshIcons(submitButton);
  };

  const applyServerErrors = (error) => {
    if (!error || error.code !== "validation_error" || !Array.isArray(error.details)) {
      return "";
    }
    const mapped = {};
    for (const entry of error.details) {
      if (
        entry &&
        typeof entry.field === "string" &&
        ["senderName", "facebookUrl", "instagramUrl", "content", "category", "appearance", "consent"].includes(
          entry.field,
        ) &&
        typeof entry.message === "string"
      ) {
        mapped[entry.field] = entry.message;
      }
    }
    if (Object.keys(mapped).length > 0) {
      showErrors(mapped);
    }
    return ["senderName", "facebookUrl", "instagramUrl", "content", "category", "appearance", "consent"].find(
      (field) => mapped[field],
    ) ?? "";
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
    clearOrValidateField("senderName");
    clearFormError();
    updatePreview();
  });

  nameInput?.addEventListener("blur", () => {
    validateField("senderName");
  });

  facebookInput?.addEventListener("input", () => {
    draft.facebookUrl = facebookInput.value;
    clearOrValidateField("facebookUrl");
    clearFormError();
  });

  facebookInput?.addEventListener("blur", () => {
    validateField("facebookUrl");
  });

  instagramInput?.addEventListener("input", () => {
    draft.instagramUrl = instagramInput.value;
    clearOrValidateField("instagramUrl");
    clearFormError();
  });

  instagramInput?.addEventListener("blur", () => {
    validateField("instagramUrl");
  });

  consentInput?.addEventListener("change", () => {
    draft.consent = consentInput.checked;
    validateField("consent");
    clearFormError();
  });

  consentInput?.addEventListener("blur", () => {
    validateField("consent");
  });

  messageInput?.addEventListener("input", () => {
    draft.content = messageInput.value;
    clearOrValidateField("content");
    clearFormError();
    updateCount();
    updatePreview();
  });

  messageInput?.addEventListener("blur", () => {
    validateField("content");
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
      focusField(firstInvalid);
      notify("Please check the highlighted fields before sending.", { tone: "error" });
      return;
    }

    submitting = true;
    setSubmitBusy(true);

    try {
      const payload = await submitMessage(bottle.id, buildMessagePayload(draft));
      const saved = normalizeMessageFromApi(payload.message);
      if (!saved) {
        throw new ApiError("WAVELY returned an unexpected response. Please try again.", {
          code: "invalid_response",
          status: 201,
        });
      }
      if (typeof onSubmitted === "function") {
        onSubmitted(saved);
      }
      playFlight(draft);
    } catch (error) {
      const message = describeMessageError(
        error,
        "We couldn’t send your wish right now. Please try again.",
      );
      const firstInvalid = applyServerErrors(error);
      if (firstInvalid) {
        focusField(firstInvalid);
      }
      setFormError(message);
      notify(message, { tone: "error", duration: 4600 });
    } finally {
      submitting = false;
      setSubmitBusy(false);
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
  refreshIcons(container);
}
