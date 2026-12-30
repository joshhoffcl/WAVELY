import { iconMarkup, refreshIcons } from "./icons.js";

const HTML_ENTITIES = Object.freeze({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
});

let toastTimer;
let confirmResolver = null;

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => HTML_ENTITIES[character]);
}

export function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function formatDate(iso, { long = false } = {}) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat("en-US", {
    month: long ? "long" : "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function truncate(text, maxLength = 140) {
  const characters = [...String(text ?? "")];
  if (characters.length <= maxLength) {
    return characters.join("");
  }
  return `${characters.slice(0, maxLength).join("").trimEnd()}…`;
}

export function getInitial(name) {
  const first = [...String(name ?? "").trim()][0];
  return first ? first.toUpperCase() : "W";
}

export function navigate(hash) {
  if (window.location.hash === hash) {
    window.dispatchEvent(new Event("hashchange"));
    return;
  }
  window.location.hash = hash;
}

export function scrollToTopInstant() {
  if (typeof window === "undefined" || typeof window.scrollTo !== "function") {
    return;
  }
  const root = typeof document !== "undefined" ? document.documentElement : null;
  const previous = root?.style?.scrollBehavior ?? "";
  if (root?.style) {
    root.style.scrollBehavior = "auto";
  }
  try {
    window.scrollTo(0, 0);
  } finally {
    if (root?.style) {
      root.style.scrollBehavior = previous;
    }
  }
}

export function showToast(message, { tone = "default", duration = 3200 } = {}) {
  const toast = document.getElementById("toast");
  if (!toast) {
    return;
  }

  const iconName = tone === "success" ? "circle-check" : tone === "error" ? "circle-alert" : "sparkles";
  toast.innerHTML = `${iconMarkup(iconName)}<span>${escapeHtml(message)}</span>`;
  refreshIcons(toast);
  toast.dataset.tone = tone;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, duration);
}

function syncModalState() {
  const hasOpenDialog = Boolean(document.querySelector("dialog[open]"));
  document.documentElement.classList.toggle("modal-open", hasOpenDialog);
}

function restoreDialogFocus(dialog) {
  if (!dialog || dialog._wavelyFocusRestored) {
    return;
  }
  dialog._wavelyFocusRestored = true;
  const target = dialog._wavelyReturnFocus;
  dialog._wavelyReturnFocus = null;
  if (target && target.isConnected && typeof target.focus === "function") {
    target.focus({ preventScroll: true });
    return;
  }
  const main = typeof document !== "undefined" ? document.getElementById("main") : null;
  if (main && typeof main.focus === "function") {
    main.focus({ preventScroll: true });
  }
}

export function openDialog(dialog) {
  if (!dialog || dialog.open) {
    return;
  }
  dialog._wavelyFocusRestored = false;
  const active = typeof document !== "undefined" ? document.activeElement : null;
  if (
    active &&
    active !== document.body &&
    typeof active.focus === "function" &&
    (typeof dialog.contains !== "function" || !dialog.contains(active))
  ) {
    dialog._wavelyReturnFocus = active;
  }
  if (typeof dialog.showModal === "function") {
    dialog.showModal();
  } else {
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("open", "");
  }
  dialog.scrollTop = 0;
  syncModalState();
}

export function closeDialog(dialog) {
  if (!dialog) {
    return;
  }
  const wasOpen = Boolean(dialog.open || dialog.hasAttribute?.("open"));
  if (typeof dialog.close === "function" && dialog.open) {
    dialog.close();
  } else {
    dialog.removeAttribute("open");
    if (wasOpen && typeof Event === "function" && typeof dialog.dispatchEvent === "function") {
      dialog.dispatchEvent(new Event("close"));
    }
  }
  syncModalState();
  if (wasOpen) {
    if (typeof queueMicrotask === "function") {
      queueMicrotask(() => {
        if (!dialog.open) {
          restoreDialogFocus(dialog);
        }
      });
    } else if (!dialog.open) {
      restoreDialogFocus(dialog);
    }
  }
}

export function wireDialog(dialog, { onClose } = {}) {
  if (!dialog) {
    return;
  }
  if (typeof onClose === "function") {
    dialog._wavelyOnClose = onClose;
  }
  if (dialog.dataset.wired === "true") {
    return;
  }
  dialog.dataset.wired = "true";

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      closeDialog(dialog);
      return;
    }
    const closer = event.target.closest("[data-close-dialog]");
    if (closer && dialog.contains(closer)) {
      closeDialog(dialog);
    }
  });

  dialog.addEventListener("close", () => {
    syncModalState();
    restoreDialogFocus(dialog);
    if (typeof dialog._wavelyOnClose === "function") {
      dialog._wavelyOnClose();
    }
  });

  if (typeof dialog.showModal !== "function") {
    dialog.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeDialog(dialog);
      }
    });
  }
}

export function confirmAction({
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "danger",
}) {
  const dialog = document.getElementById("confirm-dialog");
  if (!dialog) {
    return Promise.resolve(window.confirm(message));
  }
  wireDialog(dialog);

  const titleElement = document.getElementById("confirm-title");
  const copyElement = document.getElementById("confirm-copy");
  const confirmButton = document.getElementById("confirm-ok");
  const cancelButton = document.getElementById("confirm-cancel");

  if (titleElement) {
    titleElement.textContent = title;
  }
  if (copyElement) {
    copyElement.textContent = message;
  }
  if (confirmButton) {
    confirmButton.textContent = confirmLabel;
    confirmButton.classList.toggle("button--danger", tone === "danger");
    confirmButton.classList.toggle("button--primary", tone !== "danger");
  }
  if (cancelButton) {
    cancelButton.textContent = cancelLabel;
  }

  if (confirmResolver) {
    confirmResolver(false);
    confirmResolver = null;
  }

  return new Promise((resolve) => {
    confirmResolver = resolve;

    const finish = (result) => {
      if (!confirmResolver) {
        return;
      }
      confirmResolver = null;
      confirmButton?.removeEventListener("click", onConfirm);
      cancelButton?.removeEventListener("click", onCancel);
      dialog.removeEventListener("close", onClose);
      closeDialog(dialog);
      resolve(result);
    };

    const onConfirm = () => finish(true);
    const onCancel = () => finish(false);
    const onClose = () => finish(false);

    confirmButton?.addEventListener("click", onConfirm);
    cancelButton?.addEventListener("click", onCancel);
    dialog.addEventListener("close", onClose);
    openDialog(dialog);
  });
}
