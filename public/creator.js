import {
  ATMOSPHERES,
  BOTTLE_COLORS,
  DECORATIONS,
  DEFAULT_DRAFT,
  STOPPERS,
  createDraftFromBottle,
  getBottleColorName,
  getOptionName,
  getState,
  updateBottle,
} from "./demo.js";
import { createBottleArtwork, createOptionIcon } from "./art.js";
import { ApiError, createBottle, describeApiError } from "./api.js";
import { normalizeBottleFromApi, toApiAppearance } from "./bottle-model.js";
import { renderCreationSuccess } from "./creation-success.js";
import { saveOwnerKey } from "./owner-key.js";
import {
  closeDialog,
  escapeHtml,
  navigate,
  openDialog,
  showToast,
  wireDialog,
} from "./ui.js";

function optionCards({ name, options, selected, kind, columns = "default", showDescription = false }) {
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
        <input class="sr-only" type="radio" name="${name}" value="${escapeHtml(option.id)}"${isSelected ? " checked" : ""}>
        ${visual}
        <span class="option-card__text">
          <span class="option-card__name">${escapeHtml(option.name)}</span>
          ${showDescription ? `<span class="option-card__description">${escapeHtml(option.description)}</span>` : ""}
        </span>
        <span class="option-card__check" aria-hidden="true"></span>
      </label>`;
    })
    .join("");
}

function fieldError(id, message) {
  const element = document.getElementById(id);
  if (!element) {
    return;
  }
  element.textContent = message;
  element.hidden = !message;
}

function fieldErrorId(field) {
  return field === "ownerName" ? "creator-owner-error" : `creator-${field}-error`;
}

function renderStageArt(container, draft) {
  if (!container) {
    return;
  }
  container.innerHTML = createBottleArtwork({
    color: draft.color,
    stopper: draft.stopper,
    decoration: draft.decoration,
    atmosphere: draft.atmosphere,
    notes: [{ noteStyle: "classic" }],
    glow: 0.55,
    ariaLabel: `A ${getBottleColorName(draft.color)} glass bottle with a ${getOptionName(STOPPERS, draft.stopper, "stopper")} and ${getOptionName(DECORATIONS, draft.decoration, "decoration")} against ${getOptionName(ATMOSPHERES, draft.atmosphere, "a New Year sky")}.`,
  });
}

function updateCaption(draft) {
  const owner = document.getElementById("creator-caption-owner");
  const title = document.getElementById("creator-caption-title");
  const intro = document.getElementById("creator-caption-intro");

  if (owner) {
    owner.textContent = draft.ownerName.trim() || "Your name";
    owner.classList.toggle("is-placeholder", !draft.ownerName.trim());
  }
  if (title) {
    title.textContent = draft.title.trim() || "Your bottle title";
    title.classList.toggle("is-placeholder", !draft.title.trim());
  }
  if (intro) {
    intro.textContent =
      draft.intro.trim() || "A short note for your visitors will appear here.";
    intro.classList.toggle("is-placeholder", !draft.intro.trim());
  }
}

function updateIntroCount(draft) {
  const count = document.getElementById("creator-intro-count");
  if (count) {
    const length = [...draft.intro].length;
    count.textContent = `${length} / 250`;
    count.classList.toggle("is-near-limit", length > 225);
  }
}

function syncOptionCards(form, draft) {
  form.querySelectorAll(".option-card").forEach((card) => {
    const selected = draft[card.dataset.option] === card.dataset.value;
    card.classList.toggle("is-selected", selected);
    const input = card.querySelector("input");
    if (input) {
      input.checked = selected;
    }
  });
}

function syncStage(stage, art, draft) {
  if (stage) {
    stage.dataset.atmosphere = draft.atmosphere;
    stage.className = `bottle-stage atmosphere--${draft.atmosphere}`;
  }
  renderStageArt(art, draft);
}

function validateDraft(draft) {
  const errors = {};
  const ownerName = draft.ownerName.trim();
  const title = draft.title.trim();
  const intro = draft.intro.trim();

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

  if ([...intro].length > 250) {
    errors.intro = "Keep the note to 250 characters or fewer.";
  }

  return errors;
}

export function renderCreatorView(container, { mode = "create", draft: initialDraft } = {}) {
  if (!container) {
    return;
  }

  const state = getState();
  const sourceDraft =
    initialDraft ??
    (mode === "edit" && state.hasBottle
      ? createDraftFromBottle(state.bottle)
      : { ...DEFAULT_DRAFT });
  const draft = { ...sourceDraft };
  const isEdit = mode === "edit" && state.hasBottle;

  document.title = "Bottle Studio — WAVELY";

  container.innerHTML = `<div class="container app-container">
    <div class="studio-header">
      <div class="studio-header__copy">
        <a class="back-link" href="#/">
          <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M11.5 4.5 6 10l5.5 5.5M6.5 10H16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
          Back to home
        </a>
        <p class="eyebrow">Bottle Studio · New Year 2027</p>
        <h1 class="app-title">${isEdit ? "Refine your bottle." : "Craft your bottle."}</h1>
        <p class="app-subtitle">Choose a look, write a few words, and watch your bottle take shape.</p>
      </div>
      <div class="studio-header__meta">
        <span class="demo-badge"><span class="demo-badge__dot"></span>${isEdit ? "Frontend demo" : "Secure bottle creation"}</span>
        <p class="demo-note">${isEdit ? "Nothing is saved to a server." : "Your bottle is saved when you create it."}</p>
      </div>
    </div>

    <div class="studio-grid">
      <form class="studio-panel" id="creator-form" novalidate>
        <section class="studio-section" aria-labelledby="creator-essentials-title">
          <div class="studio-section__head">
            <span class="studio-step">01</span>
            <div>
              <h2 id="creator-essentials-title">The essentials</h2>
              <p>Give your bottle a name and a few words for visitors.</p>
            </div>
          </div>

          <div class="field">
            <div class="field__label-row">
              <label class="field__label" for="creator-owner-name">Owner's display name</label>
              <span class="field__required">Required</span>
            </div>
            <input class="field__input" id="creator-owner-name" name="ownerName" type="text" maxlength="40" autocomplete="name" placeholder="e.g. Maya" value="${escapeHtml(draft.ownerName)}" aria-describedby="creator-owner-error">
            <p class="field__error" id="creator-owner-error" role="alert" hidden></p>
          </div>

          <div class="field">
            <div class="field__label-row">
              <label class="field__label" for="creator-title">Bottle title</label>
              <span class="field__required">Required</span>
            </div>
            <input class="field__input" id="creator-title" name="title" type="text" maxlength="70" placeholder="e.g. A Bottle of Little Hopes" value="${escapeHtml(draft.title)}" aria-describedby="creator-title-error">
            <p class="field__error" id="creator-title-error" role="alert" hidden></p>
          </div>

          <div class="field">
            <div class="field__label-row">
              <label class="field__label" for="creator-intro">Short introductory note</label>
              <span class="field__count" id="creator-intro-count">0 / 250</span>
            </div>
            <textarea class="field__textarea" id="creator-intro" name="intro" rows="3" maxlength="250" placeholder="A little note for the people who open your bottle..." aria-describedby="creator-intro-error">${escapeHtml(draft.intro)}</textarea>
            <p class="field__error" id="creator-intro-error" role="alert" hidden></p>
          </div>
        </section>

        <section class="studio-section" aria-labelledby="creator-color-title">
          <div class="studio-section__head">
            <span class="studio-step">02</span>
            <div>
              <h2 id="creator-color-title">Bottle color</h2>
              <p>Pick the glass that feels like your year.</p>
            </div>
          </div>
          <fieldset class="option-fieldset">
            <legend class="sr-only">Bottle color</legend>
            <div class="option-grid option-grid--colors">
              ${optionCards({ name: "color", options: BOTTLE_COLORS, selected: draft.color, kind: "color" })}
            </div>
          </fieldset>
        </section>

        <section class="studio-section" aria-labelledby="creator-stopper-title">
          <div class="studio-section__head">
            <span class="studio-step">03</span>
            <div>
              <h2 id="creator-stopper-title">Bottle stopper</h2>
              <p>Choose how your bottle is sealed.</p>
            </div>
          </div>
          <fieldset class="option-fieldset">
            <legend class="sr-only">Bottle stopper</legend>
            <div class="option-grid option-grid--three">
              ${optionCards({ name: "stopper", options: STOPPERS, selected: draft.stopper, kind: "stopper" })}
            </div>
          </fieldset>
        </section>

        <section class="studio-section" aria-labelledby="creator-decoration-title">
          <div class="studio-section__head">
            <span class="studio-step">04</span>
            <div>
              <h2 id="creator-decoration-title">Bottle decoration</h2>
              <p>Add a little sparkle — or keep it quiet.</p>
            </div>
          </div>
          <fieldset class="option-fieldset">
            <legend class="sr-only">Bottle decoration</legend>
            <div class="option-grid option-grid--decorations">
              ${optionCards({ name: "decoration", options: DECORATIONS, selected: draft.decoration, kind: "decoration" })}
            </div>
          </fieldset>
        </section>

        <section class="studio-section" aria-labelledby="creator-atmosphere-title">
          <div class="studio-section__head">
            <span class="studio-step">05</span>
            <div>
              <h2 id="creator-atmosphere-title">Background atmosphere</h2>
              <p>Set the scene around your bottle.</p>
            </div>
          </div>
          <fieldset class="option-fieldset">
            <legend class="sr-only">Background atmosphere</legend>
            <div class="option-grid option-grid--atmospheres">
              ${optionCards({ name: "atmosphere", options: ATMOSPHERES, selected: draft.atmosphere, kind: "atmosphere", showDescription: true })}
            </div>
          </fieldset>
        </section>

        <div class="submit-error" id="creator-submit-error" role="alert" hidden></div>
        <div class="studio-actions">
          <a class="button button--ghost" href="#/">Back</a>
          <button class="button button--ghost" type="button" id="creator-reset">Reset Customization</button>
          <button class="button button--secondary" type="button" id="creator-preview">Preview Bottle</button>
          <button class="button button--primary" type="submit" id="creator-submit">${isEdit ? "Update My Bottle" : "Create My Bottle"}</button>
        </div>
        <p class="demo-note demo-note--center">${isEdit ? "Frontend demo only — your bottle lives in this browser tab and is not saved to a server." : "Your bottle is stored securely. You’ll get a private owner key to manage it."}</p>
      </form>

      <aside class="studio-preview" aria-label="Live bottle preview">
        <div class="bottle-stage atmosphere--${escapeHtml(draft.atmosphere)}" id="creator-stage" data-atmosphere="${escapeHtml(draft.atmosphere)}">
          <div class="bottle-stage__top">
            <span class="stage-label">Live preview</span>
            <span class="stage-label stage-label--muted">New Year 2027</span>
          </div>
          <div class="bottle-stage__art" id="creator-stage-art"></div>
          <div class="bottle-stage__caption">
            <p class="stage-caption__owner" id="creator-caption-owner"></p>
            <h2 class="stage-caption__title" id="creator-caption-title"></h2>
            <p class="stage-caption__intro" id="creator-caption-intro"></p>
          </div>
        </div>
        <p class="studio-preview__hint">${isEdit ? "Every change appears here instantly. Your bottle is a frontend preview only." : "Every change appears here instantly. Create your bottle when it feels right."}</p>
      </aside>
    </div>
  </div>`;

  const form = container.querySelector("#creator-form");
  const stage = container.querySelector("#creator-stage");
  const stageArt = container.querySelector("#creator-stage-art");
  const ownerInput = container.querySelector("#creator-owner-name");
  const titleInput = container.querySelector("#creator-title");
  const introInput = container.querySelector("#creator-intro");
  const previewDialog = document.getElementById("preview-dialog");

  const syncAll = () => {
    syncOptionCards(form, draft);
    syncStage(stage, stageArt, draft);
    updateCaption(draft);
    updateIntroCount(draft);
  };

  const clearError = (field) => {
    fieldError(fieldErrorId(field), "");
    const input = form.elements[field];
    if (input) {
      input.removeAttribute("aria-invalid");
    }
  };

  const showErrors = (errors) => {
    for (const field of ["ownerName", "title", "intro"]) {
      const message = errors[field] ?? "";
      fieldError(fieldErrorId(field), message);
      const input = form.elements[field];
      if (input) {
        if (message) {
          input.setAttribute("aria-invalid", "true");
        } else {
          input.removeAttribute("aria-invalid");
        }
      }
    }
  };

  const submitButton = container.querySelector("#creator-submit");
  const submitError = container.querySelector("#creator-submit-error");
  let submitting = false;

  const setSubmitError = (message) => {
    if (!submitError) {
      return;
    }
    submitError.textContent = message;
    submitError.hidden = !message;
  };

  const applyServerValidationErrors = (error) => {
    const errors = {};
    const details = Array.isArray(error.details) ? error.details : [];
    for (const detail of details) {
      if (!detail || typeof detail.field !== "string") {
        continue;
      }
      if (detail.field === "ownerName") {
        errors.ownerName = detail.message;
      } else if (detail.field === "title") {
        errors.title = detail.message;
      } else if (detail.field === "note") {
        errors.intro = detail.message;
      }
    }
    showErrors(errors);
    const firstField = ["ownerName", "title", "intro"].find((field) => errors[field]);
    if (firstField) {
      form.elements[firstField]?.focus();
      return "Please check the highlighted fields and try again.";
    }
    return describeApiError(error, "Please check your bottle details and try again.");
  };

  const submitCreator = async () => {
    if (submitting) {
      return;
    }

    const errors = validateDraft(draft);
    showErrors(errors);
    setSubmitError("");
    const firstInvalid = Object.keys(errors)[0];
    if (firstInvalid) {
      form.elements[firstInvalid]?.focus();
      showToast("Please add a name and title for your bottle.", { tone: "error" });
      return;
    }

    if (isEdit) {
      updateBottle({
        ownerName: draft.ownerName.trim(),
        title: draft.title.trim(),
        intro: draft.intro.trim(),
        color: draft.color,
        stopper: draft.stopper,
        decoration: draft.decoration,
        atmosphere: draft.atmosphere,
      });
      navigate("#/owner");
      showToast("Demo bottle updated in this tab.", { tone: "success" });
      return;
    }

    submitting = true;
    form?.setAttribute("aria-busy", "true");
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Creating…";
    }

    try {
      const payload = await createBottle({
        ownerName: draft.ownerName.trim(),
        title: draft.title.trim(),
        note: draft.intro.trim(),
        appearance: toApiAppearance(draft),
        messageVisibility: "owner-only",
      });
      const bottle = normalizeBottleFromApi(payload.bottle);
      let keyPersisted = false;
      try {
        keyPersisted = saveOwnerKey(bottle.id, payload.ownerKey);
      } catch {
        keyPersisted = false;
      }
      renderCreationSuccess(container, {
        bottle,
        ownerKey: payload.ownerKey,
        shareUrl: payload.shareUrl,
        keyPersisted,
        onCreateAnother: () => renderCreatorView(container, { mode: "create" }),
      });
    } catch (error) {
      let message;
      if (error instanceof ApiError && error.code === "validation_error") {
        message = applyServerValidationErrors(error);
      } else {
        message = describeApiError(
          error,
          "We couldn’t create your bottle right now. Please try again.",
        );
      }
      setSubmitError(message);
      showToast(message, { tone: "error" });
    } finally {
      submitting = false;
      form?.removeAttribute("aria-busy");
      if (submitButton && submitButton.isConnected) {
        submitButton.disabled = false;
        submitButton.textContent = isEdit ? "Update My Bottle" : "Create My Bottle";
      }
    }
  };

  const openPreview = () => {
    if (!previewDialog) {
      return;
    }
    const previewStage = document.getElementById("preview-stage");
    const previewArt = document.getElementById("preview-stage-art");
    const previewOwner = document.getElementById("preview-owner");
    const previewTitle = document.getElementById("preview-title");
    const previewIntro = document.getElementById("preview-intro");
    const previewCreate = document.getElementById("preview-create-button");

    if (previewStage) {
      previewStage.className = `bottle-stage atmosphere--${draft.atmosphere}`;
      previewStage.dataset.atmosphere = draft.atmosphere;
    }
    renderStageArt(previewArt, draft);
    if (previewOwner) {
      previewOwner.textContent = draft.ownerName.trim() || "Your name";
    }
    if (previewTitle) {
      previewTitle.textContent = draft.title.trim() || "Your bottle title";
    }
    if (previewIntro) {
      previewIntro.textContent =
        draft.intro.trim() || "A short note for your visitors will appear here.";
    }
    const previewNote = previewDialog.querySelector(".preview-modal__note");
    if (previewNote) {
      previewNote.textContent = isEdit
        ? "Your changes are saved when you choose Update My Bottle."
        : "Your bottle is saved securely when you choose Create My Bottle.";
    }
    if (previewCreate) {
      previewCreate.textContent = isEdit ? "Update My Bottle" : "Create My Bottle";
      previewCreate.onclick = () => {
        closeDialog(previewDialog);
        submitCreator();
      };
    }
    wireDialog(previewDialog);
    openDialog(previewDialog);
  };

  ownerInput.addEventListener("input", () => {
    draft.ownerName = ownerInput.value;
    clearError("ownerName");
    updateCaption(draft);
  });

  titleInput.addEventListener("input", () => {
    draft.title = titleInput.value;
    clearError("title");
    updateCaption(draft);
  });

  introInput.addEventListener("input", () => {
    draft.intro = introInput.value;
    clearError("intro");
    updateCaption(draft);
    updateIntroCount(draft);
  });

  form.addEventListener("change", (event) => {
    const input = event.target.closest('input[type="radio"]');
    if (!input) {
      return;
    }
    const card = input.closest(".option-card");
    const option = card?.dataset.option;
    if (!option) {
      return;
    }
    draft[option] = input.value;
    syncOptionCards(form, draft);
    syncStage(stage, stageArt, draft);
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    submitCreator();
  });

  container.querySelector("#creator-reset").addEventListener("click", () => {
    const resetDraft = isEdit
      ? createDraftFromBottle(getState().bottle)
      : { ...DEFAULT_DRAFT };
    Object.assign(draft, resetDraft);
    ownerInput.value = draft.ownerName;
    titleInput.value = draft.title;
    introInput.value = draft.intro;
    showErrors({});
    syncAll();
    showToast("Customization reset.");
  });

  container.querySelector("#creator-preview").addEventListener("click", openPreview);

  syncAll();
}
