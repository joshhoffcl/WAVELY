import { SAMPLE_MESSAGES } from "./demo.js";
import {
  renderBottleArtwork,
  renderHeroArt,
  renderOceanBackdrop,
  renderStepArt,
} from "./art.js";
import { hideWishFlightOverlay, renderBottleView } from "./bottle.js";
import { initCountdown } from "./countdown.js";
import { iconMarkup, refreshIcons } from "./icons.js";
import { LEGAL_CONTENT } from "./legal-content.js";
import { initRealBottlePage } from "./real-bottle.js";
import { initShare } from "./share.js";
import { openDialog, prefersReducedMotion, scrollToTopInstant, showToast, wireDialog } from "./ui.js";

const VIEW_TITLES = Object.freeze({
  home: "WAVELY - Let your wishes find their way.",
  create: "Bottle Studio - WAVELY",
  owner: "My Bottle - WAVELY",
  visitor: "A Bottle for You - WAVELY",
  wish: "Leave a Wish - WAVELY",
});

const VALID_VIEWS = new Set(["home", "create", "owner", "visitor", "wish"]);

let homeRevealInitialized = false;
let syncCountdown = null;
let lastGlobalErrorToastAt = 0;
let headerElement = null;
let scrollFrameId = 0;

function initErrorHandling() {
  const report = (label, error) => {
    const name = error && typeof error === "object" && error.name ? error.name : "Error";
    console.error(`WAVELY ${label}:`, name);
    const now = Date.now();
    if (now - lastGlobalErrorToastAt < 1800) {
      return;
    }
    lastGlobalErrorToastAt = now;
    showToast("Something went wrong. Please try again.", {
      tone: "error",
      duration: 4600,
    });
  };

  window.addEventListener("error", (event) => {
    report("runtime error", event.error);
  });

  window.addEventListener("unhandledrejection", (event) => {
    report("unhandled rejection", event.reason);
  });
}

function parseRoute() {
  const raw = window.location.hash || "#/";

  if (!raw.startsWith("#/")) {
    const anchor = raw.replace(/^#/, "") || "top";
    return { view: "home", anchor, query: new URLSearchParams() };
  }

  const [pathPart, queryPart = ""] = raw.slice(2).split("?");
  const path = pathPart.replace(/\/+$/, "") || "home";
  const view = VALID_VIEWS.has(path) ? path : "home";
  return { view, anchor: null, query: new URLSearchParams(queryPart) };
}

function updateHeaderState() {
  if (!headerElement) {
    return;
  }
  headerElement.classList.toggle("is-scrolled", window.scrollY > 12);
}

function scheduleScrollSync() {
  if (scrollFrameId) {
    return;
  }
  const run = () => {
    scrollFrameId = 0;
    updateHeaderState();
    updateScrollSpy();
  };
  if (typeof window.requestAnimationFrame === "function") {
    scrollFrameId = window.requestAnimationFrame(run);
  } else {
    scrollFrameId = window.setTimeout(run, 16);
  }
}

function setActiveSection(active) {
  document.querySelectorAll("[data-nav]").forEach((link) => {
    const isActive = link.dataset.nav === active;
    link.classList.toggle("is-active", isActive);
    if (isActive) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

function updateScrollSpy() {
  if (document.body.dataset.view !== "home") {
    return;
  }

  const marker = window.scrollY + window.innerHeight * 0.35;
  const sections = [
    { id: "how-it-works", nav: "how-it-works" },
    { id: "about", nav: "about" },
  ];
  let active = "home";

  for (const section of sections) {
    const element = document.getElementById(section.id);
    if (!element) continue;
    const top = element.getBoundingClientRect().top + window.scrollY;
    if (top <= marker) {
      active = section.nav;
    }
  }

  setActiveSection(active);
}

function closeMobileNav() {
  const header = document.querySelector(".site-header");
  const toggle = document.querySelector(".nav-toggle");
  if (!header || !toggle || !header.classList.contains("nav-open")) {
    return;
  }
  header.classList.remove("nav-open");
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-label", "Open menu");
}

function initNavigation() {
  const header = document.querySelector(".site-header");
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("primary-navigation");
  const navWrap = document.querySelector(".primary-nav-wrap");

  if (!header || !toggle || !nav || !navWrap) {
    return;
  }

  const setOpen = (open) => {
    header.classList.toggle("nav-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    toggle.innerHTML = iconMarkup(open ? "x" : "menu", "icon icon--nav");
    refreshIcons(toggle);
  };

  toggle.addEventListener("click", () => {
    setOpen(!header.classList.contains("nav-open"));
  });

  navWrap.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      setOpen(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && header.classList.contains("nav-open")) {
      setOpen(false);
      toggle.focus();
    }
  });

  document.addEventListener("click", (event) => {
    if (header.classList.contains("nav-open") && !header.contains(event.target)) {
      setOpen(false);
    }
  });

  if (typeof window.matchMedia === "function") {
    const desktopQuery = window.matchMedia("(min-width: 861px)");
    const closeOnDesktop = (event) => {
      if (event.matches) {
        setOpen(false);
      }
    };
    if (typeof desktopQuery.addEventListener === "function") {
      desktopQuery.addEventListener("change", closeOnDesktop);
    } else if (typeof desktopQuery.addListener === "function") {
      desktopQuery.addListener(closeOnDesktop);
    }
  }
}

function initHeaderState() {
  headerElement = document.querySelector(".site-header");
  if (!headerElement) {
    return;
  }
  updateHeaderState();
}

function initSkipLink() {
  const skipLink = document.querySelector(".skip-link");
  const main = document.getElementById("main");
  if (!skipLink || !main) {
    return;
  }

  skipLink.addEventListener("click", (event) => {
    event.preventDefault();
    main.focus({ preventScroll: true });
    main.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  });
}

function initHomeReveal() {
  if (homeRevealInitialized) {
    return;
  }
  homeRevealInitialized = true;

  const items = document.querySelectorAll("#view-home [data-reveal]");
  if (items.length === 0) {
    return;
  }

  if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
    items.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  let remaining = items.length;
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
          remaining -= 1;
          if (remaining <= 0) {
            observer.disconnect();
          }
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
  );

  items.forEach((item) => observer.observe(item));
}

function initHomeArtwork() {
  try {
    renderOceanBackdrop(document.getElementById("ocean-backdrop"));
  } catch (error) {
    console.error("WAVELY backdrop artwork failed to render.", error);
  }

  try {
    renderHeroArt(document.getElementById("hero-art"));
  } catch (error) {
    console.error("WAVELY hero artwork failed to render.", error);
  }

  try {
    renderStepArt();
  } catch (error) {
    console.error("WAVELY step artwork failed to render.", error);
  }

  try {
    renderBottleArtwork(document.getElementById("home-example-art"), {
      color: "ocean",
      stopper: "gold",
      decoration: "stars",
      atmosphere: "moonlit",
      notes: SAMPLE_MESSAGES.slice(0, 5),
      glow: 0.72,
      floatingNotes: true,
      decorative: true,
      idPrefix: "wavely-home-example",
    });
  } catch (error) {
    console.error("WAVELY example artwork failed to render.", error);
  }
}

function initMetadata() {
  if (document.body.dataset.view !== "home") {
    return;
  }
  try {
    const homepageUrl = new URL("/", window.location.origin).href;
    const imageUrl = new URL("/assets/images/og-wavely.png", window.location.origin).href;
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) {
      canonical.setAttribute("href", homepageUrl);
    }
    const setMeta = (selector, value) => {
      const meta = document.querySelector(selector);
      if (meta) {
        meta.setAttribute("content", value);
      }
    };
    setMeta('meta[property="og:url"]', homepageUrl);
    setMeta('meta[property="og:image"]', imageUrl);
    setMeta('meta[name="twitter:image"]', imageUrl);
  } catch {
    // Keep the relative metadata fallbacks when an absolute origin is unavailable.
  }
}

function initCountdownSection() {
  const root = document.getElementById("new-year-countdown");
  if (!root) {
    return;
  }
  const controller = initCountdown({ root });
  syncCountdown = () => {
    const homeActive = document.body.dataset.view === "home" && !document.hidden;
    if (homeActive) {
      controller.start();
    } else {
      controller.stop();
    }
  };
  document.addEventListener("visibilitychange", syncCountdown);
  syncCountdown();
}

function initGlobalDialogs() {
  [
    "share-dialog",
    "message-dialog",
    "privacy-dialog",
    "preview-dialog",
    "confirm-dialog",
    "legal-dialog",
    "owner-key-dialog",
  ].forEach(
    (id) => {
      const dialog = document.getElementById(id);
      if (dialog) {
        wireDialog(dialog);
      }
    },
  );
}

function initLegalLinks() {
  const dialog = document.getElementById("legal-dialog");
  if (!dialog) {
    return;
  }

  const title = document.getElementById("legal-dialog-title");
  const body = document.getElementById("legal-dialog-body");

  document.querySelectorAll("[data-legal]").forEach((button) => {
    button.addEventListener("click", () => {
      const content = LEGAL_CONTENT[button.dataset.legal];
      if (!content) {
        return;
      }
      if (title) {
        title.textContent = content.title;
      }
      if (body) {
        body.innerHTML = content.body;
      }
      openDialog(dialog);
    });
  });
}

function scrollToAnchor(anchor) {
  const behavior = prefersReducedMotion() ? "auto" : "smooth";
  if (!anchor || anchor === "top") {
    window.scrollTo({ top: 0, behavior });
    return;
  }
  const target = document.getElementById(anchor);
  if (target) {
    target.scrollIntoView({ behavior, block: "start" });
  } else {
    window.scrollTo({ top: 0, behavior });
  }
}

function renderRoute({ initial = false } = {}) {
  const route = parseRoute();
  const views = document.querySelectorAll("main .view[data-view]");
  views.forEach((view) => {
    view.hidden = view.dataset.view !== route.view;
  });

  document.body.dataset.view = route.view;
  document.title = VIEW_TITLES[route.view] ?? VIEW_TITLES.home;
  closeMobileNav();
  hideWishFlightOverlay();
  if (typeof syncCountdown === "function") {
    syncCountdown();
  }

  const main = document.getElementById("main");

  if (route.view === "home") {
    setActiveSection(route.anchor === "how-it-works" ? "how-it-works" : route.anchor === "about" ? "about" : "home");
    window.requestAnimationFrame(() => {
      scrollToAnchor(route.anchor);
      updateScrollSpy();
    });
  } else {
    const container = document.getElementById(`view-${route.view}`);
    renderBottleView(route.view, container, { query: route.query });
    refreshIcons();
    setActiveSection(route.view === "create" ? "create" : "");
    scrollToTopInstant();
    updateHeaderState();
    if (!initial) {
      main?.focus({ preventScroll: true });
    }
  }
}

function init() {
  initErrorHandling();
  document.documentElement.classList.add("js");
  initMetadata();
  initNavigation();
  initHeaderState();
  window.addEventListener("scroll", scheduleScrollSync, { passive: true });
  window.addEventListener("resize", scheduleScrollSync, { passive: true });
  initSkipLink();
  initHomeReveal();
  initHomeArtwork();
  initCountdownSection();
  initGlobalDialogs();
  initLegalLinks();
  initShare({ onNotify: showToast });
  refreshIcons();

  if (document.body.dataset.view === "bottle") {
    initRealBottlePage({ onNotify: showToast });
    return;
  }

  window.addEventListener("hashchange", () => renderRoute());

  renderRoute({ initial: true });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
