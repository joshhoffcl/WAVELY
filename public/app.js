import { SAMPLE_MESSAGES } from "./demo.js";
import {
  renderBottleArtwork,
  renderHeroArt,
  renderOceanBackdrop,
  renderStepArt,
} from "./art.js";
import { hideWishFlightOverlay, renderBottleView } from "./bottle.js";
import { initShare } from "./share.js";
import { openDialog, prefersReducedMotion, showToast, wireDialog } from "./ui.js";

const VIEW_TITLES = Object.freeze({
  home: "WAVELY — Let your wishes find their way.",
  create: "Bottle Studio — WAVELY",
  owner: "My Bottle — WAVELY",
  visitor: "A Bottle for You — WAVELY",
  wish: "Leave a Wish — WAVELY",
});

const VALID_VIEWS = new Set(["home", "create", "owner", "visitor", "wish"]);

const LEGAL_CONTENT = Object.freeze({
  privacy: {
    title: "Privacy",
    body: `<p>WAVELY is built around personal bottles, not public profiles. A bottle is meant to be opened only by the people its owner invites, and wishes are meant to be read only by that bottle’s owner.</p>
      <p>This page is a frontend preview. Anything you type into the Bottle Studio or the Leave a Wish form stays in this browser tab and is cleared when you refresh or close it. Nothing is sent to a server, and no analytics or tracking scripts are loaded.</p>
      <p>When the backend arrives, wish counts will be optional per bottle, and visitor names and messages will be shared only with the bottle owner according to that bottle’s privacy settings.</p>`,
  },
  terms: {
    title: "Terms",
    body: `<p>WAVELY is a New Year 2027 keepsake for collecting kind, signed wishes from people you choose. It is not a social network, a public feed, or a discovery service.</p>
      <p>Please write wishes with care. Do not use WAVELY to harass, impersonate, or share someone else’s private information. You are responsible for the words you leave in a bottle.</p>
      <p>This preview is provided as-is for demonstration. Bottles, messages, links, and privacy controls are frontend-only and are not persisted yet.</p>`,
  },
});

let homeRevealInitialized = false;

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
    desktopQuery.addEventListener("change", (event) => {
      if (event.matches) {
        setOpen(false);
      }
    });
  }
}

function initHeaderState() {
  const header = document.querySelector(".site-header");
  if (!header) {
    return;
  }

  const update = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  };

  update();
  window.addEventListener("scroll", update, { passive: true });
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

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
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

function initGlobalDialogs() {
  ["share-dialog", "message-dialog", "privacy-dialog", "preview-dialog", "confirm-dialog", "legal-dialog"].forEach(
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
    setActiveSection(route.view === "create" ? "create" : "");
    window.scrollTo({ top: 0, behavior: "auto" });
    if (!initial) {
      main?.focus({ preventScroll: true });
    }
  }
}

function init() {
  document.documentElement.classList.add("js");
  initNavigation();
  initHeaderState();
  initSkipLink();
  initHomeReveal();
  initHomeArtwork();
  initGlobalDialogs();
  initLegalLinks();
  initShare({ onNotify: showToast });

  window.addEventListener("hashchange", () => renderRoute());
  window.addEventListener("scroll", updateScrollSpy, { passive: true });
  window.addEventListener("resize", updateScrollSpy);

  renderRoute({ initial: true });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
