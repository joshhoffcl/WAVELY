import { describeApiError, fetchBottle } from "./api.js";
import { isValidBottleId, normalizeBottleFromApi } from "./bottle-model.js";
import { ATMOSPHERES, BOTTLE_COLORS, DECORATIONS, STOPPERS } from "./demo.js";
import { getOwnerKey } from "./owner-key.js";
import { buildBottleUrl, copyText } from "./share.js";
import {
  DEFAULT_SITE_URL,
  SOCIAL_DESIGNS,
  SOCIAL_FORMATS,
  buildSocialGraphic,
  getSocialDesign,
  getSocialFormat,
  sanitizeSocialAppearance,
  sanitizeSocialText,
  sanitizeSocialUrl,
  socialGraphicFilename,
} from "./social-graphics.js";
import { escapeHtml, showToast } from "./ui.js";

const FONT_FILES = Object.freeze({
  displayRoman: "/assets/fonts/fraunces-latin-roman.woff2",
  displayItalic: "/assets/fonts/fraunces-latin-italic.woff2",
  bodyRoman: "/assets/fonts/instrument-sans-latin-roman.woff2",
});

const OWNER_KEY_PREFIX = "wavely:owner:";
const DEFAULT_PERSONAL_TITLE = "A year of little wishes";
const DEFAULT_APPEARANCE = Object.freeze({
  color: "midnight",
  stopper: "gold",
  decoration: "stars",
  atmosphere: "moonlit",
});

let embeddedFontCssPromise = null;

function defaultFieldsFor(designId, siteUrl = DEFAULT_SITE_URL) {
  const design = getSocialDesign(designId);
  const [headline1 = "", headline2 = ""] = design.headlineLines ?? [];
  return {
    headline1,
    headline2,
    supporting: design.supporting ?? "",
    tagline: design.tagline ?? "",
    ctaLabel: design.ctaLabel ?? "",
    siteUrl,
  };
}

function createState() {
  return {
    designId: "introduction",
    formatId: "portrait",
    fields: defaultFieldsFor("introduction"),
    personal: {
      title: DEFAULT_PERSONAL_TITLE,
      ownerName: "",
      bottleUrl: "",
      appearance: { ...DEFAULT_APPEARANCE },
    },
  };
}

function optionMarkup(options, selected) {
  return options
    .map(
      (option) =>
        `<option value="${escapeHtml(option.id)}"${option.id === selected ? " selected" : ""}>${escapeHtml(option.name)}</option>`,
    )
    .join("");
}

function getSavedBottleIds() {
  const ids = [];
  try {
    const storage = window.localStorage;
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (typeof key !== "string" || !key.startsWith(OWNER_KEY_PREFIX)) {
        continue;
      }
      const id = key.slice(OWNER_KEY_PREFIX.length);
      if (isValidBottleId(id) && !ids.includes(id)) {
        ids.push(id);
      }
    }
  } catch {
    return [];
  }
  return ids;
}

function savedBottleLabel(id, title = "") {
  const cleanTitle = sanitizeSocialText(title, 36);
  if (cleanTitle) {
    return `${cleanTitle} · ${id.slice(0, 4)}…${id.slice(-4)}`;
  }
  return `Saved bottle · ${id.slice(0, 4)}…${id.slice(-4)}`;
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

async function getEmbeddedFontCss() {
  if (!embeddedFontCssPromise) {
    embeddedFontCssPromise = (async () => {
      const [roman, italic, sans] = await Promise.all(
        Object.values(FONT_FILES).map(async (url) => {
          const response = await fetch(url);
          if (!response.ok) {
            throw new Error("Font request failed.");
          }
          return arrayBufferToBase64(await response.arrayBuffer());
        }),
      );
      return `@font-face{font-family:"Fraunces";font-style:normal;font-weight:500 600;src:url("data:font/woff2;base64,${roman}") format("woff2");}
@font-face{font-family:"Fraunces";font-style:italic;font-weight:500 600;src:url("data:font/woff2;base64,${italic}") format("woff2");}
@font-face{font-family:"Instrument Sans";font-style:normal;font-weight:400 700;src:url("data:font/woff2;base64,${sans}") format("woff2");}`;
    })().catch((error) => {
      embeddedFontCssPromise = null;
      throw error;
    });
  }
  return embeddedFontCssPromise;
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => {
    try {
      URL.revokeObjectURL(url);
    } catch {}
  }, 1200);
}

async function rasterizeSvgToPng(svg, format) {
  const svgBlob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgBlob);
  try {
    const image = new Image();
    image.decoding = "async";
    const loaded = new Promise((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("SVG image could not be loaded."));
    });
    image.src = url;
    await loaded;
    if (typeof image.decode === "function") {
      try {
        await image.decode();
      } catch {}
    }
    const canvas = document.createElement("canvas");
    canvas.width = format.width;
    canvas.height = format.height;
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Canvas is not available.");
    }
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, format.width, format.height);
    return await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("PNG encoding failed."));
        }
      }, "image/png");
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

function captionText(design, key, siteUrl) {
  const raw = design.captions?.[key] ?? "";
  const url = sanitizeSocialUrl(siteUrl, DEFAULT_SITE_URL);
  return raw.split(DEFAULT_SITE_URL).join(url);
}

export function renderSocialView(container, { query } = {}) {
  if (!container) {
    return;
  }

  const state = createState();
  const requestedDesign = query?.get("design");
  if (requestedDesign && SOCIAL_DESIGNS.some((design) => design.id === requestedDesign)) {
    state.designId = requestedDesign;
    state.fields = defaultFieldsFor(requestedDesign);
  }
  const requestedFormat = query?.get("format");
  if (requestedFormat && SOCIAL_FORMATS.some((format) => format.id === requestedFormat)) {
    state.formatId = requestedFormat;
  }

  const designOptions = SOCIAL_DESIGNS.map(
    (design) => `<option value="${escapeHtml(design.id)}">${escapeHtml(`${design.number} · ${design.title}`)}</option>`,
  ).join("");
  const formatOptions = SOCIAL_FORMATS.map(
    (format) =>
      `<option value="${escapeHtml(format.id)}">${escapeHtml(`${format.label} · ${format.width} × ${format.height}`)}</option>`,
  ).join("");

  container.innerHTML = `<div class="container app-container social-studio">
    <div class="studio-header social-header">
      <div class="studio-header__copy">
        <a class="back-link" href="#/">Back to home</a>
        <span class="eyebrow">Social Studio</span>
        <h1 class="app-title">Share WAVELY beautifully.</h1>
        <p class="app-subtitle">Choose a design and format, make the words yours, then download a ready-to-post PNG or SVG. The preview updates as you type.</p>
      </div>
      <div class="studio-header__meta">
        <span class="demo-badge"><span class="demo-badge__dot"></span>6 designs · 4 formats</span>
        <p class="demo-note">Built from the same WAVELY artwork and fonts as the site.</p>
      </div>
    </div>

    <div class="social-studio__grid">
      <form class="studio-panel social-controls" id="social-controls" novalidate>
        <section class="studio-section" aria-labelledby="social-design-title">
          <div class="studio-section__head">
            <span class="studio-step">01</span>
            <div>
              <h2 id="social-design-title">Design and format</h2>
              <p>Pick one of the six campaign graphics and the size you need.</p>
            </div>
          </div>
          <div class="social-fields">
            <div class="social-field-grid social-field-grid--formats">
              <div class="field">
                <label class="field__label" for="social-design">Design</label>
                <select class="field__input" id="social-design" name="design">${designOptions}</select>
              </div>
              <div class="field">
                <label class="field__label" for="social-format">Format</label>
                <select class="field__input" id="social-format" name="format">${formatOptions}</select>
              </div>
            </div>
          </div>
        </section>

        <section class="studio-section" aria-labelledby="social-copy-title">
          <div class="studio-section__head">
            <span class="studio-step">02</span>
            <div>
              <h2 id="social-copy-title">Words and link</h2>
              <p>Edit the headline, supporting line, tagline, and website address.</p>
            </div>
          </div>
          <div class="social-fields">
            <div class="social-field-grid">
              <div class="field">
                <label class="field__label" for="social-headline-1">Headline line 1</label>
                <input class="field__input" id="social-headline-1" name="headline1" type="text" maxlength="60" autocomplete="off">
              </div>
              <div class="field">
                <label class="field__label" for="social-headline-2">Headline line 2</label>
                <input class="field__input" id="social-headline-2" name="headline2" type="text" maxlength="60" autocomplete="off">
              </div>
            </div>
            <div class="field">
              <label class="field__label" for="social-supporting">Supporting line</label>
              <textarea class="field__textarea" id="social-supporting" name="supporting" rows="2" maxlength="220"></textarea>
            </div>
            <div class="field">
              <label class="field__label" for="social-tagline">Tagline</label>
              <input class="field__input" id="social-tagline" name="tagline" type="text" maxlength="140" autocomplete="off">
            </div>
            <div class="field social-cta-field" id="social-cta-field" hidden>
              <label class="field__label" for="social-cta-label">Call-to-action button</label>
              <input class="field__input" id="social-cta-label" name="ctaLabel" type="text" maxlength="60" autocomplete="off">
              <p class="field__hint">Shown on the gold button in the Call to Action design.</p>
            </div>
            <div class="field">
              <label class="field__label" for="social-site-url">Website URL</label>
              <input class="field__input" id="social-site-url" name="siteUrl" type="text" inputmode="url" maxlength="200" autocomplete="url" spellcheck="false">
              <p class="field__hint">Used in the graphic's link pill and in the call-to-action caption. Full https:// links work best.</p>
            </div>
          </div>
        </section>

        <section class="studio-section social-personal" id="social-personal-section" aria-labelledby="social-personal-title" hidden>
          <div class="studio-section__head">
            <span class="studio-step">03</span>
            <div>
              <h2 id="social-personal-title">Personal bottle details</h2>
              <p>Use a real bottle from this device, or fill in the details yourself. No private messages are read or exported.</p>
            </div>
          </div>

          <div class="social-fields">
            <div class="social-saved">
              <label class="field__label" for="social-saved-bottle">Saved bottle on this device</label>
              <div class="social-saved-row">
                <select class="field__input" id="social-saved-bottle" name="savedBottle"></select>
                <button class="button button--secondary button--compact" type="button" id="social-load-bottle">Load bottle</button>
              </div>
              <p class="field__hint" id="social-saved-status" role="status"></p>
            </div>

            <div class="field">
              <label class="field__label" for="social-bottle-title">Bottle title</label>
              <input class="field__input" id="social-bottle-title" name="bottleTitle" type="text" maxlength="64" autocomplete="off">
            </div>
            <div class="field">
              <label class="field__label" for="social-owner-name">Owner display name <span class="social-optional">(optional)</span></label>
              <input class="field__input" id="social-owner-name" name="ownerName" type="text" maxlength="44" autocomplete="name" placeholder="Leave blank to omit the name">
              <p class="field__hint">Only shown when you provide it or when a loaded bottle already has a display name.</p>
            </div>
            <div class="field">
              <label class="field__label" for="social-bottle-url">Actual bottle link <span class="social-optional">(optional)</span></label>
              <input class="field__input" id="social-bottle-url" name="bottleUrl" type="text" inputmode="url" maxlength="200" autocomplete="url" spellcheck="false" placeholder="https://wavely-offcl.vercel.app/b/...">
              <p class="field__hint">Paste the bottle's real sharing link. Leave it blank to show your website URL and invite viewers to create their own bottle instead.</p>
            </div>
            <div class="social-field-grid">
              <div class="field">
                <label class="field__label" for="social-bottle-color">Bottle color</label>
                <select class="field__input" id="social-bottle-color" name="color">${optionMarkup(BOTTLE_COLORS, state.personal.appearance.color)}</select>
              </div>
              <div class="field">
                <label class="field__label" for="social-bottle-stopper">Stopper</label>
                <select class="field__input" id="social-bottle-stopper" name="stopper">${optionMarkup(STOPPERS, state.personal.appearance.stopper)}</select>
              </div>
              <div class="field">
                <label class="field__label" for="social-bottle-decoration">Decoration</label>
                <select class="field__input" id="social-bottle-decoration" name="decoration">${optionMarkup(DECORATIONS, state.personal.appearance.decoration)}</select>
              </div>
              <div class="field">
                <label class="field__label" for="social-bottle-atmosphere">Atmosphere</label>
                <select class="field__input" id="social-bottle-atmosphere" name="atmosphere">${optionMarkup(ATMOSPHERES, state.personal.appearance.atmosphere)}</select>
              </div>
            </div>
          </div>
        </section>
      </form>

      <aside class="social-preview-panel" aria-label="Live social graphic preview">
        <div class="social-preview__head">
          <div>
            <span class="eyebrow">Live preview</span>
            <h2 class="social-preview__title" id="social-preview-title"></h2>
          </div>
          <span class="social-format-badge" id="social-format-badge"></span>
        </div>
        <div class="social-preview__stage" id="social-preview-stage"></div>
        <div class="social-preview__actions">
          <button class="button button--primary" type="button" id="social-download-png">Download PNG</button>
          <button class="button button--secondary" type="button" id="social-download-svg">Download SVG</button>
        </div>
        <p class="social-preview__file" id="social-file-name"></p>
        <p class="social-preview__hint">PNG exports use the exact pixel dimensions shown above. SVG downloads embed the WAVELY fonts so the layout travels with the file.</p>
      </aside>
    </div>

    <section class="social-captions" aria-labelledby="social-captions-title">
      <div class="social-captions__head">
        <div>
          <span class="eyebrow">Ready-to-post copy</span>
          <h2 class="social-captions__title" id="social-captions-title">Captions for this design</h2>
          <p class="social-captions__copy">Facebook caption, short Instagram caption, concise call to action, and hashtags. Copy any block and paste it with your downloaded graphic.</p>
        </div>
      </div>
      <div class="social-captions__grid">
        <article class="social-caption-card">
          <div class="social-caption-card__head">
            <h3 class="social-caption-card__label">Facebook caption</h3>
            <button class="button button--secondary button--compact social-copy-button" type="button" data-copy-caption="facebook">Copy</button>
          </div>
          <p class="social-caption-card__text" id="social-caption-facebook"></p>
        </article>
        <article class="social-caption-card">
          <div class="social-caption-card__head">
            <h3 class="social-caption-card__label">Instagram caption</h3>
            <button class="button button--secondary button--compact social-copy-button" type="button" data-copy-caption="instagram">Copy</button>
          </div>
          <p class="social-caption-card__text" id="social-caption-instagram"></p>
        </article>
        <article class="social-caption-card">
          <div class="social-caption-card__head">
            <h3 class="social-caption-card__label">Concise call to action</h3>
            <button class="button button--secondary button--compact social-copy-button" type="button" data-copy-caption="cta">Copy</button>
          </div>
          <p class="social-caption-card__text" id="social-caption-cta"></p>
        </article>
        <article class="social-caption-card">
          <div class="social-caption-card__head">
            <h3 class="social-caption-card__label">Hashtags</h3>
            <button class="button button--secondary button--compact social-copy-button" type="button" data-copy-caption="hashtags">Copy</button>
          </div>
          <p class="social-caption-card__text" id="social-caption-hashtags"></p>
        </article>
      </div>
    </section>
  </div>`;

  const elements = {
    form: container.querySelector("#social-controls"),
    designSelect: container.querySelector("#social-design"),
    formatSelect: container.querySelector("#social-format"),
    headline1: container.querySelector("#social-headline-1"),
    headline2: container.querySelector("#social-headline-2"),
    supporting: container.querySelector("#social-supporting"),
    tagline: container.querySelector("#social-tagline"),
    ctaField: container.querySelector("#social-cta-field"),
    ctaLabel: container.querySelector("#social-cta-label"),
    siteUrl: container.querySelector("#social-site-url"),
    personalSection: container.querySelector("#social-personal-section"),
    savedSelect: container.querySelector("#social-saved-bottle"),
    loadButton: container.querySelector("#social-load-bottle"),
    savedStatus: container.querySelector("#social-saved-status"),
    bottleTitle: container.querySelector("#social-bottle-title"),
    ownerName: container.querySelector("#social-owner-name"),
    bottleUrl: container.querySelector("#social-bottle-url"),
    color: container.querySelector("#social-bottle-color"),
    stopper: container.querySelector("#social-bottle-stopper"),
    decoration: container.querySelector("#social-bottle-decoration"),
    atmosphere: container.querySelector("#social-bottle-atmosphere"),
    previewTitle: container.querySelector("#social-preview-title"),
    formatBadge: container.querySelector("#social-format-badge"),
    previewStage: container.querySelector("#social-preview-stage"),
    fileName: container.querySelector("#social-file-name"),
    downloadPng: container.querySelector("#social-download-png"),
    downloadSvg: container.querySelector("#social-download-svg"),
    captionFacebook: container.querySelector("#social-caption-facebook"),
    captionInstagram: container.querySelector("#social-caption-instagram"),
    captionCta: container.querySelector("#social-caption-cta"),
    captionHashtags: container.querySelector("#social-caption-hashtags"),
  };

  function setSelectValue(select, value) {
    if (!select) {
      return;
    }
    const exists = [...select.options].some((option) => option.value === value);
    if (exists) {
      select.value = value;
    }
  }

  function syncCopyFields() {
    setSelectValue(elements.designSelect, state.designId);
    setSelectValue(elements.formatSelect, state.formatId);
    elements.headline1.value = state.fields.headline1;
    elements.headline2.value = state.fields.headline2;
    elements.supporting.value = state.fields.supporting;
    elements.tagline.value = state.fields.tagline;
    elements.ctaLabel.value = state.fields.ctaLabel;
    elements.siteUrl.value = state.fields.siteUrl;
  }

  function syncPersonalFields() {
    elements.bottleTitle.value = state.personal.title;
    elements.ownerName.value = state.personal.ownerName;
    elements.bottleUrl.value = state.personal.bottleUrl;
    setSelectValue(elements.color, state.personal.appearance.color);
    setSelectValue(elements.stopper, state.personal.appearance.stopper);
    setSelectValue(elements.decoration, state.personal.appearance.decoration);
    setSelectValue(elements.atmosphere, state.personal.appearance.atmosphere);
  }

  function syncDesignSpecificVisibility() {
    elements.ctaField.hidden = state.designId !== "call-to-action";
    elements.personalSection.hidden = state.designId !== "personal-bottle";
  }

  function currentFields() {
    return {
      headline1: elements.headline1.value,
      headline2: elements.headline2.value,
      supporting: elements.supporting.value,
      tagline: elements.tagline.value,
      ctaLabel: elements.ctaLabel.value,
      siteUrl: elements.siteUrl.value,
    };
  }

  function currentPersonal() {
    return {
      title: elements.bottleTitle.value,
      ownerName: elements.ownerName.value,
      bottleUrl: elements.bottleUrl.value,
      appearance: {
        color: elements.color.value,
        stopper: elements.stopper.value,
        decoration: elements.decoration.value,
        atmosphere: elements.atmosphere.value,
      },
    };
  }

  function buildGraphic(fontFaceCss = "") {
    const design = getSocialDesign(state.designId);
    const personal = currentPersonal();
    return buildSocialGraphic({
      designId: state.designId,
      formatId: state.formatId,
      fields: currentFields(),
      appearance: design.id === "personal-bottle" ? personal.appearance : {},
      bottle:
        design.id === "personal-bottle"
          ? { title: personal.title, ownerName: personal.ownerName, bottleUrl: personal.bottleUrl }
          : {},
      fontFaceCss,
    });
  }

  function renderPreview() {
    const design = getSocialDesign(state.designId);
    const format = getSocialFormat(state.formatId);
    const fields = currentFields();
    elements.previewTitle.textContent = `${design.number} · ${design.title}`;
    elements.formatBadge.textContent = `${format.width} × ${format.height} · ${format.shortLabel}`;
    elements.fileName.textContent = `PNG filename: ${socialGraphicFilename(design.id, format.id, "png")}`;
    elements.previewStage.innerHTML = buildGraphic();
    elements.captionFacebook.textContent = captionText(design, "facebook", fields.siteUrl);
    elements.captionInstagram.textContent = captionText(design, "instagram", fields.siteUrl);
    elements.captionCta.textContent = captionText(design, "cta", fields.siteUrl);
    elements.captionHashtags.textContent = captionText(design, "hashtags", fields.siteUrl);
  }

  function populateSavedBottles() {
    const ids = getSavedBottleIds();
    elements.savedSelect.replaceChildren();
    if (ids.length === 0) {
      const option = document.createElement("option");
      option.value = "";
      option.textContent = "No saved bottles found on this device";
      elements.savedSelect.append(option);
      elements.savedSelect.disabled = true;
      elements.loadButton.disabled = true;
      elements.savedStatus.textContent = "Create a bottle on this device and it will appear here. You can still enter a title, name, and real bottle link below.";
      return;
    }
    for (const id of ids) {
      const option = document.createElement("option");
      option.value = id;
      option.textContent = savedBottleLabel(id);
      elements.savedSelect.append(option);
    }
    elements.savedSelect.disabled = false;
    elements.loadButton.disabled = false;
    elements.savedStatus.textContent = "Loading a saved bottle fills in its title, display name, appearance, and real sharing link. Owner keys stay in your browser and are never included in the graphic.";
  }

  async function loadSelectedBottle() {
    const bottleId = elements.savedSelect.value;
    if (!bottleId || !isValidBottleId(bottleId)) {
      return;
    }
    const ownerKey = getOwnerKey(bottleId);
    if (!ownerKey) {
      elements.savedStatus.textContent = "That saved bottle's owner key is not available on this device.";
      elements.savedStatus.dataset.tone = "error";
      return;
    }
    elements.loadButton.disabled = true;
    elements.loadButton.textContent = "Loading…";
    elements.savedStatus.dataset.tone = "";
    elements.savedStatus.textContent = "Loading your saved bottle…";
    try {
      const payload = await fetchBottle(bottleId, { ownerKey });
      if (!container.isConnected) {
        return;
      }
      const bottle = normalizeBottleFromApi(payload.bottle);
      const resolvedId = bottle.id || bottleId;
      const origin = /^https?:\/\//i.test(window.location.origin) ? window.location.origin : DEFAULT_SITE_URL;
      const bottleUrl = buildBottleUrl(resolvedId, origin);
      const appearance = sanitizeSocialAppearance(bottle);
      const title = sanitizeSocialText(bottle.title, 64) || DEFAULT_PERSONAL_TITLE;
      const ownerName = sanitizeSocialText(bottle.ownerName, 44);
      state.personal = {
        title,
        ownerName,
        bottleUrl,
        appearance,
      };
      if (state.designId !== "personal-bottle") {
        state.designId = "personal-bottle";
        state.fields = defaultFieldsFor("personal-bottle", state.fields.siteUrl);
        syncCopyFields();
      }
      syncPersonalFields();
      syncDesignSpecificVisibility();
      const selectedOption = elements.savedSelect.selectedOptions[0];
      if (selectedOption) {
        selectedOption.textContent = savedBottleLabel(resolvedId, title);
      }
      elements.savedStatus.dataset.tone = "success";
      elements.savedStatus.textContent = `Loaded “${title}” from your saved bottles. Private messages are not included.`;
      renderPreview();
      showToast("Saved bottle loaded into the preview.", { tone: "success" });
    } catch (error) {
      if (!container.isConnected) {
        return;
      }
      elements.savedStatus.dataset.tone = "error";
      elements.savedStatus.textContent = describeApiError(error, "Could not load that saved bottle.");
    } finally {
      elements.loadButton.disabled = false;
      elements.loadButton.textContent = "Load bottle";
    }
  }

  function setButtonBusy(button, busy, busyLabel, idleLabel) {
    button.disabled = busy;
    button.textContent = busy ? busyLabel : idleLabel;
  }

  async function handleDownloadSvg() {
    const design = getSocialDesign(state.designId);
    const format = getSocialFormat(state.formatId);
    setButtonBusy(elements.downloadSvg, true, "Preparing SVG…", "Download SVG");
    try {
      const fontCss = await getEmbeddedFontCss();
      const svg = buildGraphic(fontCss);
      const filename = socialGraphicFilename(design.id, format.id, "svg");
      triggerDownload(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }), filename);
      showToast("SVG downloaded.", { tone: "success" });
    } catch {
      showToast("Could not export this SVG. Please try again.", { tone: "error" });
    } finally {
      setButtonBusy(elements.downloadSvg, false, "Preparing SVG…", "Download SVG");
    }
  }

  async function handleDownloadPng() {
    const design = getSocialDesign(state.designId);
    const format = getSocialFormat(state.formatId);
    setButtonBusy(elements.downloadPng, true, "Preparing PNG…", "Download PNG");
    try {
      const fontCss = await getEmbeddedFontCss();
      const svg = buildGraphic(fontCss);
      const blob = await rasterizeSvgToPng(svg, format);
      const filename = socialGraphicFilename(design.id, format.id, "png");
      triggerDownload(blob, filename);
      showToast("PNG downloaded.", { tone: "success" });
    } catch {
      showToast("Could not export this PNG. Please try again.", { tone: "error" });
    } finally {
      setButtonBusy(elements.downloadPng, false, "Preparing PNG…", "Download PNG");
    }
  }

  elements.form.addEventListener("submit", (event) => {
    event.preventDefault();
  });

  elements.designSelect.addEventListener("change", () => {
    state.designId = getSocialDesign(elements.designSelect.value).id;
    state.fields = defaultFieldsFor(state.designId, elements.siteUrl.value);
    syncCopyFields();
    syncDesignSpecificVisibility();
    renderPreview();
  });

  elements.formatSelect.addEventListener("change", () => {
    state.formatId = getSocialFormat(elements.formatSelect.value).id;
    renderPreview();
  });

  for (const [key, element] of [
    ["headline1", elements.headline1],
    ["headline2", elements.headline2],
    ["supporting", elements.supporting],
    ["tagline", elements.tagline],
    ["ctaLabel", elements.ctaLabel],
    ["siteUrl", elements.siteUrl],
  ]) {
    element.addEventListener("input", () => {
      state.fields[key] = element.value;
      renderPreview();
    });
  }

  for (const [key, element] of [
    ["title", elements.bottleTitle],
    ["ownerName", elements.ownerName],
    ["bottleUrl", elements.bottleUrl],
  ]) {
    element.addEventListener("input", () => {
      state.personal[key] = element.value;
      renderPreview();
    });
  }

  for (const [key, element] of [
    ["color", elements.color],
    ["stopper", elements.stopper],
    ["decoration", elements.decoration],
    ["atmosphere", elements.atmosphere],
  ]) {
    element.addEventListener("change", () => {
      state.personal.appearance[key] = element.value;
      renderPreview();
    });
  }

  elements.loadButton.addEventListener("click", () => {
    loadSelectedBottle();
  });

  elements.downloadPng.addEventListener("click", () => {
    handleDownloadPng();
  });

  elements.downloadSvg.addEventListener("click", () => {
    handleDownloadSvg();
  });

  container.querySelectorAll("[data-copy-caption]").forEach((button) => {
    button.addEventListener("click", async () => {
      const key = button.dataset.copyCaption;
      const design = getSocialDesign(state.designId);
      const text = captionText(design, key, elements.siteUrl.value);
      if (!text) {
        return;
      }
      try {
        await copyText(text);
        showToast("Caption copied.", { tone: "success" });
      } catch {
        showToast("Could not copy. Select the text and copy it manually.", { tone: "error" });
      }
    });
  });

  syncCopyFields();
  syncPersonalFields();
  syncDesignSpecificVisibility();
  populateSavedBottles();
  renderPreview();
}
