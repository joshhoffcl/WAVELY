const BOTTLE_ID_PATTERN = /^[A-Za-z0-9_-]{16}$/;
const OWNER_KEY_PATTERN = /^[A-Za-z0-9_-]{43}$/;

const memoryKeys = new Map();

function getStorage() {
  try {
    if (typeof globalThis !== "undefined" && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function assertBottleId(bottleId) {
  if (typeof bottleId !== "string" || !BOTTLE_ID_PATTERN.test(bottleId)) {
    throw new TypeError("A valid bottle ID is required.");
  }
}

export function isValidOwnerKey(value) {
  return typeof value === "string" && OWNER_KEY_PATTERN.test(value);
}

export function ownerKeyStorageKey(bottleId) {
  assertBottleId(bottleId);
  return `wavely:owner:${bottleId}`;
}

export function saveOwnerKey(bottleId, ownerKey) {
  assertBottleId(bottleId);
  if (!isValidOwnerKey(ownerKey)) {
    throw new TypeError("A valid owner key is required.");
  }

  memoryKeys.set(bottleId, ownerKey);

  const storage = getStorage();
  if (!storage) {
    return false;
  }

  try {
    storage.setItem(ownerKeyStorageKey(bottleId), ownerKey);
    return true;
  } catch {
    return false;
  }
}

export function getOwnerKey(bottleId) {
  if (typeof bottleId !== "string" || !BOTTLE_ID_PATTERN.test(bottleId)) {
    return null;
  }

  const storage = getStorage();
  if (storage) {
    try {
      const stored = storage.getItem(ownerKeyStorageKey(bottleId));
      if (isValidOwnerKey(stored)) {
        return stored;
      }
      if (stored) {
        storage.removeItem(ownerKeyStorageKey(bottleId));
      }
    } catch {
      // Fall back to the in-memory key below when storage access is denied.
    }
  }

  const inMemory = memoryKeys.get(bottleId);
  return isValidOwnerKey(inMemory) ? inMemory : null;
}

export function removeOwnerKey(bottleId) {
  if (typeof bottleId !== "string" || !BOTTLE_ID_PATTERN.test(bottleId)) {
    return;
  }

  memoryKeys.delete(bottleId);

  const storage = getStorage();
  if (!storage) {
    return;
  }
  try {
    storage.removeItem(ownerKeyStorageKey(bottleId));
  } catch {
    // Removing a key should never throw into UI code.
  }
}

export const OWNER_KEY_BACKUP_WARNING =
  "WAVELY stores only a hash of this key on the server. We cannot recover or reset it for you. If you lose this key and have no saved copy, ownership cannot be recovered through WAVELY’s account-free system.";

export function ownerKeyBackupFilename(bottleId) {
  assertBottleId(bottleId);
  return `wavely-owner-key-${bottleId}.txt`;
}

export function buildOwnerKeyBackup({
  bottleId,
  ownerKey,
  bottleTitle = "",
  ownerName = "",
  link = "",
} = {}) {
  assertBottleId(bottleId);
  if (!isValidOwnerKey(ownerKey)) {
    throw new TypeError("A valid owner key is required.");
  }
  const title = typeof bottleTitle === "string" && bottleTitle.trim() ? bottleTitle.trim() : "Untitled bottle";
  const owner = typeof ownerName === "string" && ownerName.trim() ? ownerName.trim() : "Bottle owner";
  const safeLink = typeof link === "string" ? link.trim() : "";
  return [
    "WAVELY 2027 - PRIVATE OWNER KEY BACKUP",
    "=======================================",
    "",
    "Keep this file private. Anyone with this owner key can edit, share, or delete your bottle.",
    "",
    `Bottle title: ${title}`,
    `Owner display name: ${owner}`,
    `Bottle link: ${safeLink || "(not available)"}`,
    `Bottle ID: ${bottleId}`,
    `Owner key: ${ownerKey}`,
    "",
    "IMPORTANT",
    OWNER_KEY_BACKUP_WARNING,
    "",
    "Store this backup somewhere safe, such as a password manager or an encrypted drive. Do not share it or paste it into public messages.",
    "",
  ].join("\n");
}

export function downloadOwnerKeyBackup(
  options = {},
  {
    documentRef = typeof document !== "undefined" ? document : null,
    urlRef = typeof URL !== "undefined" ? URL : null,
    blobFactory = typeof Blob !== "undefined" ? (parts, blobOptions) => new Blob(parts, blobOptions) : null,
  } = {},
) {
  const content = buildOwnerKeyBackup(options);
  const filename = ownerKeyBackupFilename(options.bottleId);
  if (!documentRef || typeof documentRef.createElement !== "function" || !urlRef || typeof urlRef.createObjectURL !== "function" || !blobFactory) {
    throw new Error("File download is not available in this browser.");
  }
  const blob = blobFactory([content], { type: "text/plain;charset=utf-8" });
  const url = urlRef.createObjectURL(blob);
  const anchor = documentRef.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  anchor.style.display = "none";
  documentRef.body?.appendChild?.(anchor);
  anchor.click();
  anchor.remove?.();
  if (typeof urlRef.revokeObjectURL === "function") {
    setTimeout(() => {
      try {
        urlRef.revokeObjectURL(url);
      } catch {}
    }, 1000);
  }
  return { filename, content };
}
