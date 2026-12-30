import {
  CATEGORIES,
  NOTE_STYLES,
  addMessage,
  getCategoryName,
  getNoteStyleName,
  getState,
} from "./demo.js";
import { createBottleArtwork } from "./art.js";
import { iconMarkup, refreshIcons } from "./icons.js";
import {
  MESSAGE_LIMITS,
  formatMessageCharacterCount,
  getMessageCountState,
  normalizeFacebookProfileUrl,
  normalizeInstagramProfileUrl,
  validateMessageDraft,
} from "./message-model.js";
import {
  escapeHtml,
  navigate,
  prefersReducedMotion,
  showToast,
} from "./ui.js";

let flightTimer = null;
let previewPlacementCleanup = null;

function arrowIcon() {
  return iconMarkup("arrow-right", "icon-arrow");
}

function lockIcon() {
  return iconMarkup("lock");
}

function starIcon() {
  return iconMarkup("star", "icon-star");
}

function renderVisitorLoading(container) {
  container.innerHTML = `<div class="container app-container">
    <div class="state-view loading-state" role="status" aria-live="polite">
      <div class="loading-orbit" aria-hidden="true"><span></span><span></span><span></span></div>
      <h1 class="app-title">Finding this bottle…</h1>
      <p class="app-subtitle">Listening for the tide and checking for sealed notes.</p>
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

function renderVisitorUnavailable(container) {
  container.innerHTML = `<div class="container app-container">
    <div class="state-view unavailable-state">
      <div class="state-view__art" aria-hidden="true">${createBottleArtwork({ notes: [], glow: 0.12, decorative: true, idPrefix: "wavely-visitor-unavailable" })}</div>
      <h1 class="app-title">This bottle has drifted out of reach.</h1>
      <p class="app-subtitle">The link may be incomplete, or the bottle may have been removed. You can always create a bottle of your own for 2027.</p>
      <div class="state-view__actions">
        <a class="button button--primary" href="#/create">Create your own bottle</a>
        <a class="button button--secondary" href="#/">Return home</a>
      </div>
    </div>
  </div>`;
}

function renderVisitorPaused(container, bottle) {
  container.innerHTML = `<div class="container app-container">
    <div class="state-view paused-state">
      <div class="state-view__art state-view__art--small" aria-hidden="true">${createBottleArtwork({ color: bottle.color, stopper: bottle.stopper, decoration: bottle.decoration, atmosphere: bottle.atmosphere, notes: [], glow: 0.18, decorative: true, idPrefix: "wavely-visitor-paused" })}</div>
      <h1 class="app-title">This bottle is taking a little rest.</h1>
      <p class="app-subtitle">New wishes are temporarily paused. Please come back later.</p>
      <div class="state-view__actions">
        <a class="button button--primary" href="#/visitor">Back to the bottle</a>
        <a class="button button--secondary" href="#/">Return home</a>
      </div>
    </div>
  </div>`;
}

function renderVisitorView(container, { stateOverride } = {}) {
  const state = getState();

  if (stateOverride === "loading") {
    renderVisitorLoading(container);
    return;
  }
  if (stateOverride === "unavailable" || !state.hasBottle || !state.bottle) {
    renderVisitorUnavailable(container);
    return;
  }

  const bottle = state.bottle;
  const paused = stateOverride === "paused" || Boolean(bottle.paused);
  const messages = stateOverride === "empty" ? [] : state.messages;
  const count = messages.length;
  const showCount = Boolean(bottle.showWishCount);
  const countText = showCount
    ? count === 0
      ? "This bottle is waiting for its first wish."
      : count === 1
        ? "1 wish has found its way here."
        : `${count} wishes have found their way here.`
    : count === 0
      ? "A quiet bottle, waiting for its first wish."
      : "A bottle with a few quiet wishes inside.";
  const visitorHeading = paused
    ? "This bottle is taking a little rest."
    : "A little bottle of wishes for you to fill.";
  const visitorDescription = paused
    ? "New wishes are temporarily paused. Please come back later."
    : "Leave a message, share a little kindness, or send your New Year wishes.";

  container.innerHTML = `<div class="container app-container">
    <div class="visitor-hero">
      <div class="visitor-hero__copy">
        <div class="visitor-hero__meta">
          <span class="demo-badge"><span class="demo-badge__dot"></span>Visitor view · demo</span>
        </div>
        <p class="visitor-from">A bottle from <strong>${escapeHtml(bottle.ownerName)}</strong></p>
        <h1 class="app-title app-title--visitor">${visitorHeading}</h1>
        <p class="visitor-title">${escapeHtml(bottle.title)}</p>
        <p class="app-subtitle">${escapeHtml(bottle.intro || "A quiet place for the wishes of 2027.")}</p>
        <p class="visitor-description">${visitorDescription}</p>

        <div class="visitor-actions">
          <button class="button button--primary" type="button" id="visitor-leave-wish"${paused ? ' disabled aria-disabled="true"' : ""}>${paused ? "Wishes Paused" : `Leave a Wish ${arrowIcon()}`}</button>
          <span class="visitor-actions__note">${paused ? "New wishes are temporarily paused. Please come back later." : "No account needed. Add your name, Facebook and Instagram links, and a wish."}</span>
        </div>

        <div class="visitor-count" id="visitor-count">
          <span class="visitor-count__icon" aria-hidden="true">${starIcon()}</span>
          <span>${escapeHtml(countText)}</span>
        </div>

        <p class="visitor-privacy-note">${lockIcon()}<span>Only ${escapeHtml(bottle.ownerName)} can read the wishes inside. Your name, Facebook profile link, Instagram profile link, and message will be shared with ${escapeHtml(bottle.ownerName)} according to this bottle's privacy settings.</span></p>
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
  </div>`;

  const stageArt = container.querySelector("#visitor-stage-art");
  if (stageArt) {
    stageArt.innerHTML = createBottleArtwork({
      color: bottle.color,
      stopper: bottle.stopper,
      decoration: bottle.decoration,
      atmosphere: bottle.atmosphere,
      notes: messages.map((message) => ({ noteStyle: message.noteStyle })),
      noteCount: count,
      glow: count ? Math.min(1, 0.3 + count * 0.08) : 0.18,
      floatingNotes: count > 1,
      ariaLabel: `A ${bottle.ownerName} bottle with ${count} sealed ${count === 1 ? "wish" : "wishes"} inside.`,
    });
  }

  container.querySelector("#visitor-leave-wish")?.addEventListener("click", () => {
    if (paused) return;
    navigate("#/wish");
  });
  refreshIcons(container);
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
  if (field === "consent") {
    return { errorId: "wish-consent-error", inputId: "wish-consent" };
  }
  return { errorId: "", inputId: null };
}

function setFieldError(field, message) {
  const config = fieldConfig(field);
  const error = config.errorId ? document.getElementById(config.errorId) : null;
  const input = config.inputId ? document.getElementById(config.inputId) : null;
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

function hideWishFlight() {
  const flight = document.getElementById("wish-flight");
  if (!flight) {
    return;
  }
  window.clearTimeout(flightTimer);
  flightTimer = null;
  flight.hidden = true;
  flight.classList.remove("is-flying", "is-complete");
  document.documentElement.classList.remove("flight-open");
}

function renderWishView(container, { stateOverride } = {}) {
  if (typeof previewPlacementCleanup === "function") {
    previewPlacementCleanup();
    previewPlacementCleanup = null;
  }
  const state = getState();

  if (stateOverride === "loading") {
    renderVisitorLoading(container);
    return;
  }
  if (stateOverride === "unavailable" || !state.hasBottle || !state.bottle) {
    renderVisitorUnavailable(container);
    return;
  }

  const bottle = state.bottle;
  if (stateOverride === "paused" || bottle.paused) {
    renderVisitorPaused(container, bottle);
    return;
  }

  const draft = {
    senderName: "",
    facebookUrl: "",
    instagramUrl: "",
    content: "",
    category: CATEGORIES[0].id,
    noteStyle: NOTE_STYLES[0].id,
    consent: false,
  };

  container.innerHTML = `<div class="container app-container">
    <div class="wish-header">
      <div>
        <a class="back-link" href="#/visitor">
          ${iconMarkup("arrow-left", "icon-arrow")}
          Back to the bottle
        </a>
        <h1 class="app-title">Write a little wish.</h1>
        <p class="app-subtitle">For <strong>${escapeHtml(bottle.ownerName)}</strong>’s bottle, “${escapeHtml(bottle.title)}”. A few kind words can travel further than you think.</p>
      </div>
      <span class="demo-badge"><span class="demo-badge__dot"></span>Frontend demo</span>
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

        <fieldset class="option-fieldset">
          <legend class="field__label">Message category</legend>
          <div class="category-grid" id="wish-category-grid">${categoryOptions(draft.category)}</div>
        </fieldset>

        <fieldset class="option-fieldset">
          <legend class="field__label">Note appearance</legend>
          <div class="note-style-grid" id="wish-note-style-grid">${noteStyleOptions(draft.noteStyle)}</div>
        </fieldset>

        <div class="privacy-note" id="wish-privacy-disclosure">
          <span class="privacy-note__icon" aria-hidden="true">${lockIcon()}</span>
          <div class="privacy-note__body">
            <p>Your name, Facebook profile link, Instagram profile link, and message will be shared according to this bottle's privacy settings.</p>
            <p class="privacy-note__detail">This frontend demo keeps everything in this browser tab.</p>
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

        <div class="wish-form__actions">
          <a class="button button--ghost" href="#/visitor">Cancel</a>
          <button class="button button--primary" type="submit" id="wish-submit">Send Your Wish ${arrowIcon()}</button>
        </div>
        <p class="demo-note demo-note--center">Frontend demo only - your wish is added to this tab’s preview and is not sent to a server.</p>
      </form>

      <aside class="wish-preview" id="wish-preview" aria-label="Live note preview">
        <div class="wish-preview__card">
          <div class="wish-preview__head">
            <h2 class="wish-preview__title">Live preview</h2>
            <span class="stage-label stage-label--muted">New Year 2027</span>
          </div>
          <div class="note-preview note-style--${escapeHtml(draft.noteStyle)}" id="wish-note-preview">
            <div class="note-preview__top">
              <span class="note-preview__category" id="wish-preview-category">${escapeHtml(getCategoryName(draft.category))}</span>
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

  const form = container.querySelector("#wish-form");
  const layout = container.querySelector(".wish-layout");
  const preview = container.querySelector("#wish-preview");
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

  const renderContextArt = () => {
    if (!contextArt) return;
    contextArt.innerHTML = createBottleArtwork({
      color: bottle.color,
      stopper: bottle.stopper,
      decoration: bottle.decoration,
      atmosphere: bottle.atmosphere,
      notes: [{ noteStyle: draft.noteStyle }],
      glow: 0.45,
      decorative: true,
      idPrefix: "wavely-wish-context",
    });
  };

  const updatePreview = () => {
    if (notePreview) {
      notePreview.className = `note-preview note-style--${draft.noteStyle}`;
    }
    if (previewCategory) {
      previewCategory.textContent = getCategoryName(draft.category);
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
    categoryGrid.querySelectorAll(".category-chip").forEach((chip) => {
      const selected = chip.dataset.category === draft.category;
      chip.classList.toggle("is-selected", selected);
      const input = chip.querySelector("input");
      if (input) input.checked = selected;
    });
    noteStyleGrid.querySelectorAll(".note-style-option").forEach((option) => {
      const selected = option.dataset.noteStyle === draft.noteStyle;
      option.classList.toggle("is-selected", selected);
      const input = option.querySelector("input");
      if (input) input.checked = selected;
    });
  };

  const validate = () => validateMessageDraft({ ...draft, appearance: draft.noteStyle });

  const showErrors = (errors) => {
    setFieldError("senderName", errors.senderName ?? "");
    setFieldError("facebookUrl", errors.facebookUrl ?? "");
    setFieldError("instagramUrl", errors.instagramUrl ?? "");
    setFieldError("content", errors.content ?? "");
    setFieldError("consent", errors.consent ?? "");
  };

  const fieldHasError = (field) => {
    const config = fieldConfig(field);
    const error = config.errorId ? document.getElementById(config.errorId) : null;
    return Boolean(error && !error.hidden && error.textContent);
  };

  const validateField = (field) => {
    const errors = validate();
    setFieldError(field, errors[field] ?? "");
  };

  const clearOrValidateField = (field) => {
    if (fieldHasError(field)) {
      validateField(field);
    } else {
      setFieldError(field, "");
    }
  };

  const placePreview = () => {
    if (!form || !layout || !preview || !privacyDisclosure) {
      return;
    }
    const narrow =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(max-width: 980px)").matches;
    if (narrow) {
      if (preview.parentElement !== form || preview.nextElementSibling !== privacyDisclosure) {
        form.insertBefore(preview, privacyDisclosure);
      }
      preview.classList.add("wish-preview--inline");
    } else {
      if (preview.parentElement !== layout) {
        layout.appendChild(preview);
      }
      preview.classList.remove("wish-preview--inline");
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

  const completeWish = (wish) => {
    const flight = document.getElementById("wish-flight");
    const scene = document.getElementById("wish-flight-scene");
    const copy = document.getElementById("wish-flight-copy");
    const success = document.getElementById("wish-success");
    const successText = document.getElementById("wish-success-text");

    addMessage(wish);

    if (!flight) {
      showToast("Demo wish added to the bottle preview.", { tone: "success" });
      navigate("#/visitor");
      return;
    }

    flight.classList.add("is-complete");
    if (scene) scene.hidden = true;
    if (copy) copy.hidden = true;
    if (success) success.hidden = false;
    if (successText) {
      successText.textContent = `Your wish has been folded into ${bottle.ownerName}’s bottle in this frontend demo. Nothing was sent to a server.`;
    }
    flightTimer = null;
  };

  const playFlight = (wish) => {
    const flight = document.getElementById("wish-flight");
    const notePaper = document.getElementById("flight-note-paper");
    const flightBottle = document.getElementById("flight-bottle");
    const scene = document.getElementById("wish-flight-scene");
    const copy = document.getElementById("wish-flight-copy");
    const success = document.getElementById("wish-success");

    if (!flight) {
      completeWish(wish);
      return;
    }

    window.clearTimeout(flightTimer);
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
        idPrefix: "wavely-flight",
      });
    }

    if (prefersReducedMotion()) {
      completeWish(wish);
      return;
    }

    void flight.offsetWidth;
    flight.classList.add("is-flying");
    flightTimer = window.setTimeout(() => completeWish(wish), 2300);
  };

  nameInput.addEventListener("input", () => {
    draft.senderName = nameInput.value;
    clearOrValidateField("senderName");
    updatePreview();
  });

  nameInput.addEventListener("blur", () => {
    validateField("senderName");
  });

  facebookInput.addEventListener("input", () => {
    draft.facebookUrl = facebookInput.value;
    clearOrValidateField("facebookUrl");
  });

  facebookInput.addEventListener("blur", () => {
    validateField("facebookUrl");
  });

  instagramInput.addEventListener("input", () => {
    draft.instagramUrl = instagramInput.value;
    clearOrValidateField("instagramUrl");
  });

  instagramInput.addEventListener("blur", () => {
    validateField("instagramUrl");
  });

  consentInput.addEventListener("change", () => {
    draft.consent = consentInput.checked;
    validateField("consent");
  });

  consentInput.addEventListener("blur", () => {
    validateField("consent");
  });

  messageInput.addEventListener("input", () => {
    draft.content = messageInput.value;
    clearOrValidateField("content");
    updateCount();
    updatePreview();
  });

  messageInput.addEventListener("blur", () => {
    validateField("content");
  });

  categoryGrid.addEventListener("change", (event) => {
    const input = event.target.closest('input[name="category"]');
    if (!input) return;
    draft.category = input.value;
    syncSelections();
    updatePreview();
  });

  noteStyleGrid.addEventListener("change", (event) => {
    const input = event.target.closest('input[name="noteStyle"]');
    if (!input) return;
    draft.noteStyle = input.value;
    syncSelections();
    updatePreview();
    renderContextArt();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const errors = validate();
    showErrors(errors);
    const firstInvalid = Object.keys(errors)[0];
    if (firstInvalid) {
      const input =
        firstInvalid === "senderName"
          ? nameInput
          : firstInvalid === "facebookUrl"
            ? facebookInput
            : firstInvalid === "instagramUrl"
              ? instagramInput
              : firstInvalid === "content"
                ? messageInput
                : consentInput;
      input?.focus();
      showToast("Please check the highlighted fields before sending.", { tone: "error" });
      return;
    }

    const wish = {
      senderName: draft.senderName.trim(),
      facebookUrl: normalizeFacebookProfileUrl(draft.facebookUrl),
      instagramUrl: normalizeInstagramProfileUrl(draft.instagramUrl),
      content: draft.content.trim(),
      category: draft.category,
      noteStyle: draft.noteStyle,
      consent: true,
    };
    playFlight(wish);
  });

  const resetForm = () => {
    draft.senderName = "";
    draft.facebookUrl = "";
    draft.instagramUrl = "";
    draft.content = "";
    draft.category = CATEGORIES[0].id;
    draft.noteStyle = NOTE_STYLES[0].id;
    draft.consent = false;
    nameInput.value = "";
    facebookInput.value = "";
    instagramInput.value = "";
    consentInput.checked = false;
    messageInput.value = "";
    showErrors({});
    updateCount();
    syncSelections();
    updatePreview();
    renderContextArt();
    nameInput.focus();
  };

  const anotherButton = document.getElementById("wish-success-another");
  if (anotherButton) {
    anotherButton.onclick = () => {
      hideWishFlight();
      resetForm();
    };
  }

  window.addEventListener(
    "hashchange",
    () => {
      hideWishFlight();
    },
    { once: true },
  );

  updateCount();
  updatePreview();
  renderContextArt();
  refreshIcons(container);
}

export function renderVisitor(container, options = {}) {
  renderVisitorView(container, options);
}

export function renderWish(container, options = {}) {
  renderWishView(container, options);
}

export function hideWishFlightOverlay() {
  hideWishFlight();
}
