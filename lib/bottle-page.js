import { escapeHtml } from "./validation.js";

const SHARE_ICON = `<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="15" cy="4.5" r="2.2" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="5" cy="10" r="2.2" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="15" cy="15.5" r="2.2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m7 9 6-3.4M7 11l6 3.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`;
const LOCK_ICON = `<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><rect x="4" y="9" width="12" height="8" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M7 9V6.8a3 3 0 0 1 6 0V9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="10" cy="13" r="1.2" fill="currentColor"/></svg>`;
const LINK_ICON = `<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="M8.2 11.8 11.8 8.2M7.2 7.2l-1.5 1.5a3 3 0 0 0 4.2 4.2l1.5-1.5M12.8 12.8l1.5-1.5a3 3 0 0 0-4.2-4.2l-1.5 1.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>`;
const CLOSE_ICON = `<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><path d="m5 5 10 10M15 5 5 15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`;

function markSvg() {
  return `<svg class="brand-mark" aria-hidden="true" focusable="false"><use href="#wavely-mark"></use></svg>`;
}

function brandMarkSprite() {
  return `<svg class="svg-sprite" aria-hidden="true" focusable="false">
    <symbol id="wavely-mark" viewBox="0 0 32 32">
      <circle cx="16" cy="16" r="15" fill="none" stroke="currentColor" stroke-opacity=".22"/>
      <path d="M3.8 19.4c3.1-3.5 6.2-3.5 9.3 0s6.2 3.5 9.3 0 4.6-2.3 4.6-2.3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M5.8 24.2c2.5-2.5 5-2.5 7.5 0s5 2.5 7.5 0 3.8-1.7 3.8-1.7" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity=".65"/>
      <path d="M16 4.6l1.6 4.2 4.2 1.6-4.2 1.6L16 16.2l-1.6-4.2L10.2 10.4l4.2-1.6z" fill="currentColor"/>
    </symbol>
  </svg>`;
}

function headerMarkup() {
  return `<header class="site-header" id="top">
    <div class="container nav-shell">
      <a class="brand" href="/" aria-label="WAVELY home">
        ${markSvg()}
        <span class="brand-word">WAVELY</span>
      </a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="primary-navigation" aria-label="Open menu">
        <span class="nav-toggle__bar"></span>
        <span class="nav-toggle__bar"></span>
      </button>
      <nav class="primary-nav-wrap" aria-label="Primary">
        <ul class="primary-nav" id="primary-navigation">
          <li><a class="nav-link" href="/">Home</a></li>
          <li><a class="nav-link" href="/#how-it-works">How It Works</a></li>
          <li><a class="nav-link" href="/#about">About</a></li>
        </ul>
        <a class="nav-link nav-link--cta" href="/#/create">Create Your Bottle</a>
      </nav>
    </div>
  </header>`;
}

function footerMarkup() {
  return `<footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          <a class="brand" href="/" aria-label="WAVELY home">
            ${markSvg()}
            <span class="brand-word">WAVELY</span>
          </a>
          <p class="footer-tagline">Let your wishes find their way.</p>
          <p class="footer-copy">A New Year 2027 keepsake for the people you carry with you.</p>
          <button class="footer-share" type="button" data-share-page>
            ${SHARE_ICON}
            <span>Share WAVELY</span>
          </button>
        </div>
        <div>
          <h2 class="footer-heading">Explore</h2>
          <ul class="footer-links">
            <li><a class="footer-link" href="/">Home</a></li>
            <li><a class="footer-link" href="/#how-it-works">How It Works</a></li>
            <li><a class="footer-link" href="/#about">About</a></li>
            <li><a class="footer-link" href="/#/create">Create Your Bottle</a></li>
          </ul>
        </div>
        <div>
          <h2 class="footer-heading">Legal</h2>
          <ul class="footer-links">
            <li><button class="footer-link" type="button" data-legal="privacy">Privacy</button></li>
            <li><button class="footer-link" type="button" data-legal="terms">Terms</button></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <p>© 2027 WAVELY. All rights reserved.</p>
        <p>New Year 2027 Edition · Personal bottle</p>
      </div>
    </div>
  </footer>`;
}

function dialogsMarkup() {
  return `  <dialog class="app-dialog app-dialog--wide share-dialog" id="share-dialog" aria-labelledby="share-dialog-title">
    <div class="dialog-card share-modal">
      <button class="dialog-close" type="button" data-close-dialog aria-label="Close share dialog">${CLOSE_ICON}</button>
      <div class="share-modal__grid">
        <div class="share-card-preview" id="share-card-preview"></div>
        <div class="share-modal__content">
          <p class="eyebrow">Share your bottle</p>
          <h2 id="share-dialog-title">Let the wishes find their way.</h2>
          <p class="share-bottle-meta" id="share-bottle-meta"></p>
          <p class="share-modal__copy" id="share-dialog-copy">Send this link to the people you love. They can open your bottle and leave a New Year wish.</p>

          <div class="share-link-box">
            <label class="share-link-box__label" for="share-link-input">Your bottle link</label>
            <div class="share-link-row">
              <input id="share-link-input" type="text" readonly aria-label="Bottle link">
              <button class="button button--primary button--compact" id="share-copy-button" type="button">Copy Link</button>
            </div>
            <p class="share-link-box__note" id="share-link-note">Anyone with this link can open your bottle. Your owner key is never included.</p>
          </div>

          <div class="share-modal__actions">
            <button class="button button--secondary button--compact" id="share-native-button" type="button">Share via Device</button>
            <button class="button button--ghost button--compact" id="share-caption-button" type="button">Copy Caption</button>
            <button class="button button--secondary button--compact" id="share-story-download" type="button">Download Story Card</button>
            <button class="button button--ghost button--compact" id="share-story-regenerate" type="button">Refresh Preview</button>
          </div>

          <div class="share-instructions">
            <h3>How to share</h3>
            <ol>
              <li>Copy your bottle link.</li>
              <li>Send it to friends or family with a short note.</li>
              <li>They open the link and leave a wish — no account needed.</li>
            </ol>
          </div>

          <div class="share-story-tip">
            <h3>For your Instagram Story</h3>
            <p>Download the 1080 × 1920 story card on the left, add it to your Instagram Story, and use Instagram’s Link sticker to attach your bottle link. The image itself is not clickable, and WAVELY never posts to Instagram for you.</p>
          </div>
        </div>
      </div>
    </div>
  </dialog>

  <dialog class="app-dialog app-dialog--medium message-dialog" id="message-dialog" aria-labelledby="message-dialog-title">
    <div class="dialog-card message-viewer">
      <button class="dialog-close" type="button" data-close-dialog aria-label="Close message">${CLOSE_ICON}</button>
      <div class="message-viewer__head">
        <p class="eyebrow" id="message-dialog-eyebrow">A wish for you</p>
        <h2 id="message-dialog-title">Open a note from your bottle.</h2>
      </div>
      <div class="message-viewer__stage">
        <article class="message-letter note-style--classic" id="message-letter">
          <div class="message-letter__fold" aria-hidden="true"></div>
          <p class="message-letter__category" id="message-category"></p>
          <p class="message-letter__content" id="message-content"></p>
          <div class="message-letter__footer">
            <div>
              <p class="message-letter__sender" id="message-sender"></p>
              <p class="message-letter__date" id="message-date"></p>
            </div>
            <span class="message-letter__seal" aria-hidden="true">W</span>
          </div>
        </article>
      </div>
      <p class="message-viewer__style" id="message-style-label"></p>
      <div class="message-viewer__actions">
        <button class="button button--secondary button--compact" type="button" data-close-dialog>Close</button>
        <button class="button button--secondary button--compact" type="button" id="message-read-toggle-button">Mark as Unread</button>
        <button class="button button--secondary button--compact" type="button" id="message-save-button" aria-pressed="false">Save Message</button>
        <button class="button button--danger-ghost button--compact" type="button" id="message-remove-button">Remove Message</button>
      </div>
    </div>
  </dialog>

  <dialog class="app-dialog app-dialog--narrow privacy-dialog" id="privacy-dialog" aria-labelledby="privacy-dialog-title">
    <div class="dialog-card privacy-card">
      <button class="dialog-close" type="button" data-close-dialog aria-label="Close privacy settings">${CLOSE_ICON}</button>
      <p class="eyebrow">Privacy settings</p>
      <h2 id="privacy-dialog-title">Who can see this bottle?</h2>
      <p class="privacy-card__copy">Choose whether your received wishes are private to you or readable by anyone with the bottle link. You can change this at any time — your owner key is never shared.</p>

      <fieldset class="option-fieldset visibility-fieldset">
        <legend class="field__label">Message visibility</legend>
        <div class="visibility-grid" id="privacy-visibility-grid">
          <label class="visibility-option" data-visibility="owner-only">
            <input class="sr-only" type="radio" name="privacy-visibility" value="owner-only">
            <span class="visibility-option__icon">${LOCK_ICON}</span>
            <span class="visibility-option__text">
              <strong>Only Me</strong>
              <small>Your received wishes are visible only to you.</small>
            </span>
            <span class="option-card__check" aria-hidden="true"></span>
          </label>
          <label class="visibility-option" data-visibility="link-access">
            <input class="sr-only" type="radio" name="privacy-visibility" value="link-access">
            <span class="visibility-option__icon">${LINK_ICON}</span>
            <span class="visibility-option__text">
              <strong>Anyone With the Link</strong>
              <small>Anyone who has your bottle link can read its messages.</small>
            </span>
            <span class="option-card__check" aria-hidden="true"></span>
          </label>
        </div>
      </fieldset>
      <p class="field__error" id="privacy-error" role="alert" hidden></p>

      <div class="dialog-actions">
        <button class="button button--primary" type="button" id="privacy-done">Done</button>
      </div>
    </div>
  </dialog>

  <dialog class="app-dialog app-dialog--wide preview-dialog" id="preview-dialog" aria-labelledby="preview-dialog-title">
    <div class="dialog-card preview-modal">
      <button class="dialog-close" type="button" data-close-dialog aria-label="Close bottle preview">${CLOSE_ICON}</button>
      <div class="preview-modal__grid">
        <div class="bottle-stage atmosphere--midnight" id="preview-stage">
          <div class="bottle-stage__top">
            <span class="stage-label">Visitor preview</span>
            <span class="stage-label stage-label--muted">New Year 2027</span>
          </div>
          <div class="bottle-stage__art" id="preview-stage-art"></div>
        </div>
        <div class="preview-modal__content">
          <p class="eyebrow">A peek at your bottle</p>
          <h2 id="preview-dialog-title">This is how your bottle will greet visitors.</h2>
          <p class="preview-modal__owner" id="preview-owner"></p>
          <h3 id="preview-title"></h3>
          <p class="preview-modal__intro" id="preview-intro"></p>
          <div class="preview-modal__note">Your changes are saved when you choose Update My Bottle.</div>
          <div class="dialog-actions">
            <button class="button button--secondary" type="button" data-close-dialog>Keep customizing</button>
            <button class="button button--primary" type="button" id="preview-create-button">Create My Bottle</button>
          </div>
        </div>
      </div>
    </div>
  </dialog>

  <dialog class="app-dialog app-dialog--narrow owner-key-dialog" id="owner-key-dialog" aria-labelledby="owner-key-dialog-title" aria-describedby="owner-key-dialog-copy">
    <div class="dialog-card owner-key-card">
      <button class="dialog-close" type="button" data-close-dialog aria-label="Close owner access">${CLOSE_ICON}</button>
      <p class="eyebrow">Owner access</p>
      <h2 id="owner-key-dialog-title">Enter your owner key.</h2>
      <p class="privacy-card__copy" id="owner-key-dialog-copy">Use the private owner key or downloaded backup you saved when you created this bottle. It is never part of the share link and is only sent securely to verify ownership. WAVELY stores only a hash of this key and cannot recover or reset it for you. If you lose this key and have no saved copy, ownership cannot be recovered through WAVELY’s account-free system.</p>
      <form id="owner-key-form" novalidate>
        <div class="field">
          <div class="field__label-row">
            <label class="field__label" for="owner-key-input">Owner key</label>
            <span class="field__required">Private</span>
          </div>
          <input class="field__input" id="owner-key-input" name="ownerKey" type="password" autocomplete="off" spellcheck="false" placeholder="Paste your saved owner key" aria-describedby="owner-key-error">
          <p class="field__error" id="owner-key-error" role="alert" hidden></p>
        </div>
        <div class="dialog-actions">
          <button class="button button--secondary" type="button" data-close-dialog>Cancel</button>
          <button class="button button--primary" type="submit" id="owner-key-submit">Verify Owner Key</button>
        </div>
      </form>
    </div>
  </dialog>

  <dialog class="app-dialog app-dialog--medium legal-dialog" id="legal-dialog" aria-labelledby="legal-dialog-title">
    <div class="dialog-card legal-card">
      <button class="dialog-close" type="button" data-close-dialog aria-label="Close policy">${CLOSE_ICON}</button>
      <p class="eyebrow">WAVELY policies</p>
      <h2 id="legal-dialog-title">Privacy</h2>
      <div class="legal-body" id="legal-dialog-body"></div>
      <div class="dialog-actions">
        <button class="button button--primary" type="button" data-close-dialog>Done</button>
      </div>
    </div>
  </dialog>

  <dialog class="app-dialog app-dialog--narrow confirm-dialog" id="confirm-dialog" aria-labelledby="confirm-title" aria-describedby="confirm-copy">
    <div class="dialog-card confirm-card">
      <div class="confirm-card__icon" aria-hidden="true">!</div>
      <p class="eyebrow">Please confirm</p>
      <h2 id="confirm-title">Are you sure?</h2>
      <p id="confirm-copy"></p>
      <div class="dialog-actions">
        <button class="button button--secondary" type="button" id="confirm-cancel">Cancel</button>
        <button class="button button--danger" type="button" id="confirm-ok">Confirm</button>
      </div>
    </div>
  </dialog>`;
}

function wishFlightMarkup() {
  return `<div class="wish-flight" id="wish-flight" hidden>
    <div class="wish-flight__backdrop" aria-hidden="true"></div>
    <div class="wish-flight__stage" role="status" aria-live="polite">
      <div class="wish-flight__copy" id="wish-flight-copy">
        <p class="eyebrow eyebrow--center">Folding your wish</p>
        <h2 id="wish-flight-title">A little note, on its way.</h2>
        <p id="wish-flight-text">Watch your words fold into a paper note and drift toward the bottle.</p>
      </div>
      <div class="wish-flight__scene" id="wish-flight-scene" aria-hidden="true">
        <div class="flight-note" id="flight-note">
          <div class="flight-note__paper note-style--classic" id="flight-note-paper">
            <span class="flight-note__line"></span>
            <span class="flight-note__line"></span>
            <span class="flight-note__line flight-note__line--short"></span>
            <span class="flight-note__seal"></span>
          </div>
        </div>
        <div class="flight-bottle" id="flight-bottle"></div>
        <span class="flight-spark flight-spark--1"></span>
        <span class="flight-spark flight-spark--2"></span>
        <span class="flight-spark flight-spark--3"></span>
      </div>
      <div class="wish-success" id="wish-success" hidden>
        <div class="wish-success__icon" aria-hidden="true">
          <svg viewBox="0 0 32 32" focusable="false"><path d="M16 4l2.8 7.2L26 14l-7.2 2.8L16 24l-2.8-7.2L6 14l7.2-2.8z" fill="currentColor"/></svg>
        </div>
        <p class="eyebrow eyebrow--center">Wish folded</p>
        <h2 id="wish-success-title">Your wish is on its way.</h2>
        <p id="wish-success-text">Your wish has been folded into the bottle and saved for its owner.</p>
        <div class="wish-success__actions">
          <button class="button button--primary" type="button" id="wish-success-bottle">Return to the bottle</button>
          <button class="button button--secondary" type="button" id="wish-success-another">Write another wish</button>
        </div>
      </div>
    </div>
  </div>`;
}

export function renderBottlePage({ bottle, origin = "" }) {
  const id = escapeHtml(bottle.id);
  const ownerName = escapeHtml(bottle.ownerName);
  const title = escapeHtml(bottle.title);
  const pageTitle = escapeHtml(`${bottle.ownerName}'s New Year 2027 Bottle | WAVELY`);
  const description = escapeHtml(
    `"${bottle.title}" — Leave a little wish inside ${bottle.ownerName}'s New Year 2027 bottle.`,
  );
  const canonical = escapeHtml(`${origin}/b/${bottle.id}`);
  const ogImage = escapeHtml(`${origin}/assets/images/og-wavely.png`);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${pageTitle}</title>
  <meta name="description" content="${description}">
  <meta name="theme-color" content="#071A33">
  <meta name="color-scheme" content="dark">
  <link rel="canonical" href="${canonical}">
  <meta property="og:title" content="${pageTitle}">
  <meta property="og:description" content="${description}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="WAVELY">
  <meta property="og:locale" content="en_US">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${ogImage}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="WAVELY — Let your wishes find their way.">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${pageTitle}">
  <meta name="twitter:description" content="${description}">
  <meta name="twitter:image" content="${ogImage}">
  <meta name="twitter:image:alt" content="WAVELY — Let your wishes find their way.">
  <link rel="icon" href="/assets/icons/favicon.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/style.css">
  <script type="module" src="/app.js"></script>
</head>
<body data-view="bottle" data-bottle-id="${id}">
  <a class="skip-link" href="#main">Skip to content</a>
  ${brandMarkSprite()}
  <div class="ocean-backdrop" id="ocean-backdrop" aria-hidden="true"></div>
  ${headerMarkup()}
  <main id="main" tabindex="-1">
    <section class="view" id="view-bottle" data-view="bottle" aria-live="polite">
      <div class="container app-container">
        <div class="state-view loading-state" role="status">
          <div class="loading-orbit" aria-hidden="true"><span></span><span></span><span></span></div>
          <p class="eyebrow">Opening bottle</p>
          <h1 class="app-title">${ownerName}'s bottle…</h1>
          <p class="app-subtitle">${title}</p>
        </div>
      </div>
    </section>
  </main>
  ${footerMarkup()}
  ${dialogsMarkup()}
  ${wishFlightMarkup()}
  <div class="toast" id="toast" role="status" aria-live="polite" aria-atomic="true"></div>
</body>
</html>`;
}

export function renderUnavailablePage({ status = 404, origin = "" } = {}) {
  const isTemporary = status >= 500;
  const title = isTemporary ? "The tide is out for a moment — WAVELY" : "Bottle unavailable — WAVELY";
  const eyebrow = isTemporary ? "Temporarily unavailable" : "Bottle unavailable";
  const heading = isTemporary ? "The tide is out for a moment." : "This bottle has drifted out of reach.";
  const copy = isTemporary
    ? "We couldn’t load this bottle right now. Please try again in a little while."
    : "The link may be incomplete, or the bottle may have been removed. You can always create a bottle of your own for 2027.";
  const canonical = escapeHtml(origin ? `${origin}/` : "/");
  const description = escapeHtml(copy);
  const pageTitle = escapeHtml(title);
  const ogImage = escapeHtml(`${origin}/assets/images/og-wavely.png`);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <meta name="robots" content="noindex">
  <meta name="theme-color" content="#071A33">
  <meta name="color-scheme" content="dark">
  <link rel="canonical" href="${canonical}">
  <meta property="og:title" content="${pageTitle}">
  <meta property="og:description" content="${description}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="WAVELY">
  <meta property="og:locale" content="en_US">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${ogImage}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="WAVELY — Let your wishes find their way.">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${pageTitle}">
  <meta name="twitter:description" content="${description}">
  <meta name="twitter:image" content="${ogImage}">
  <meta name="twitter:image:alt" content="WAVELY — Let your wishes find their way.">
  <link rel="icon" href="/assets/icons/favicon.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/style.css">
</head>
<body data-view="unavailable">
  <div class="ocean-backdrop" aria-hidden="true">
    <svg class="ocean-svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <path d="M -100 760 C 120 720 260 800 480 760 C 700 720 860 800 1080 760 C 1240 730 1380 770 1540 744 L 1540 920 L -100 920 Z" fill="#102B46" opacity=".55"/>
      <path d="M -100 812 C 140 776 300 850 540 812 C 780 774 940 850 1180 812 C 1320 790 1440 816 1540 800 L 1540 920 L -100 920 Z" fill="#071A33" opacity=".8"/>
    </svg>
  </div>
  <main id="main" tabindex="-1">
    <div class="container app-container">
      <div class="state-view unavailable-state">
        <div class="state-view__art state-view__art--small" aria-hidden="true">
          <svg viewBox="0 0 160 160" focusable="false">
            <circle cx="80" cy="80" r="76" fill="none" stroke="#91A9BD" stroke-opacity=".18"/>
            <rect x="62" y="34" width="36" height="20" rx="6" fill="#D9B46A" opacity=".75"/>
            <path d="M66 54v18c0 5-13 8-13 21v34c0 12 11 20 27 20s27-8 27-20V93c0-13-13-16-13-21V54" fill="#EAF2F8" fill-opacity=".08" stroke="#EAF2F8" stroke-opacity=".55" stroke-width="2.4" stroke-linejoin="round"/>
            <path d="M62 112c6-3 12-3 18 0s12 3 18 0" fill="none" stroke="#D9B46A" stroke-width="2.4" stroke-linecap="round"/>
          </svg>
        </div>
        <p class="eyebrow">${eyebrow}</p>
        <h1 class="app-title">${heading}</h1>
        <p class="app-subtitle">${copy}</p>
        <div class="state-view__actions">
          <a class="button button--primary" href="/">Return home</a>
          <a class="button button--secondary" href="/#/create">Create your own bottle</a>
        </div>
      </div>
    </div>
  </main>
  <footer class="site-footer">
    <div class="container">
      <div class="footer-bottom">
        <p>© 2027 WAVELY. All rights reserved.</p>
        <p><a class="footer-link" href="${canonical}">wavely</a></p>
      </div>
    </div>
  </footer>
</body>
</html>`;
}
