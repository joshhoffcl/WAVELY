const LUCIDE_DEFAULT_ATTRS = Object.freeze({
  xmlns: "http://www.w3.org/2000/svg",
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  "stroke-width": 1.75,
  "stroke-linecap": "round",
  "stroke-linejoin": "round",
  focusable: "false",
});

function toPascalCase(name) {
  return String(name)
    .trim()
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

export function iconMarkup(name, className = "") {
  const safeName = String(name ?? "").replace(/[^a-z0-9-]/gi, "");
  if (!safeName) {
    return "";
  }
  const classes = ["icon", className].filter(Boolean).join(" ");
  return `<i data-lucide="${safeName}" class="${classes}" aria-hidden="true"></i>`;
}

export function refreshIcons(root = typeof document !== "undefined" ? document : null) {
  if (typeof document === "undefined") {
    return 0;
  }
  const lucide = typeof globalThis !== "undefined" ? globalThis.lucide : null;
  if (!lucide || !lucide.icons || typeof lucide.createElement !== "function") {
    return 0;
  }
  const scope = root && typeof root.querySelectorAll === "function" ? root : document;
  const placeholders = [];
  if (scope.nodeType === 1 && scope.matches("i[data-lucide]")) {
    placeholders.push(scope);
  }
  if (typeof scope.querySelectorAll === "function") {
    placeholders.push(...scope.querySelectorAll("i[data-lucide]"));
  }
  let rendered = 0;
  for (const placeholder of placeholders) {
    const name = placeholder.getAttribute("data-lucide");
    if (!name) {
      continue;
    }
    const iconNode = lucide.icons[toPascalCase(name)];
    if (!iconNode) {
      console.warn(`[WAVELY] Lucide icon "${name}" is not available in the pinned bundle.`);
      continue;
    }
    const attrs = { ...LUCIDE_DEFAULT_ATTRS };
    const ariaLabel = placeholder.getAttribute("aria-label");
    const ariaLabelledBy = placeholder.getAttribute("aria-labelledby");
    if (ariaLabel) {
      attrs["aria-label"] = ariaLabel;
    }
    if (ariaLabelledBy) {
      attrs["aria-labelledby"] = ariaLabelledBy;
    }
    if (ariaLabel || ariaLabelledBy) {
      delete attrs["aria-hidden"];
      attrs.role = "img";
    } else {
      attrs["aria-hidden"] = "true";
    }
    const svg = lucide.createElement(iconNode, attrs);
    if (!svg) {
      continue;
    }
    svg.setAttribute("data-lucide", name);
    svg.setAttribute("focusable", "false");
    svg.classList.add("lucide", `lucide-${name}`);
    placeholder.classList.forEach((className) => svg.classList.add(className));
    placeholder.replaceWith(svg);
    rendered += 1;
  }
  return rendered;
}

export function setIconLabel(button, iconName, label) {
  if (!button || typeof document === "undefined") {
    return;
  }
  const icon = document.createElement("i");
  icon.setAttribute("data-lucide", iconName);
  icon.className = "icon";
  icon.setAttribute("aria-hidden", "true");
  const span = document.createElement("span");
  span.textContent = label;
  button.replaceChildren(icon, span);
  refreshIcons(button);
}

let observerStarted = false;
let pendingFrame = 0;

function scheduleRefresh() {
  if (typeof window === "undefined") {
    return;
  }
  if (pendingFrame) {
    return;
  }
  const raf =
    typeof window.requestAnimationFrame === "function"
      ? window.requestAnimationFrame.bind(window)
      : (callback) => setTimeout(callback, 16);
  pendingFrame = raf(() => {
    pendingFrame = 0;
    refreshIcons(document);
  });
}

function startIconObserver() {
  if (observerStarted || typeof document === "undefined" || typeof MutationObserver === "undefined") {
    return;
  }
  observerStarted = true;
  const observe = () => {
    if (!document.body) {
      return;
    }
    refreshIcons(document);
    if (!globalThis.lucide) {
      let attempts = 0;
      const timer = setInterval(() => {
        attempts += 1;
        if (globalThis.lucide || attempts >= 60) {
          clearInterval(timer);
          refreshIcons(document);
        }
      }, 50);
    }
    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (node.nodeType !== 1) {
            continue;
          }
          if (node.matches?.("i[data-lucide]") || node.querySelector?.("i[data-lucide]")) {
            scheduleRefresh();
            return;
          }
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", observe, { once: true });
  } else {
    observe();
  }
}

if (typeof document !== "undefined") {
  startIconObserver();
}
