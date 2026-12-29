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

export function showToast(message, { tone = "default", duration = 3200 } = {}) {
  const toast = document.getElementById("toast");
  if (!toast) {
    return;
  }

  toast.textContent = message;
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

export function openDialog(dialog) {
  if (!dialog || dialog.open) {
    return;
  }
  if (typeof dialog.showModal === "function") {
    dialog.showModal();
  } else {
    dialog.setAttribute("open", "");
  }
  syncModalState();
}

export function closeDialog(dialog) {
  if (!dialog) {
    return;
  }
  if (typeof dialog.close === "function" && dialog.open) {
    dialog.close();
  } else {
    dialog.removeAttribute("open");
  }
  syncModalState();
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
    if (typeof dialog._wavelyOnClose === "function") {
      dialog._wavelyOnClose();
    }
  });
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
