import {
  CATEGORIES,
  NOTE_STYLES,
  getCategoryName,
  getNoteStyleName,
} from "./demo.js";

export const MESSAGE_LIMITS = Object.freeze({
  senderName: 40,
  content: 600,
});

export const MESSAGE_CATEGORIES = Object.freeze(CATEGORIES.map((category) => category.id));
export const MESSAGE_APPEARANCES = Object.freeze(NOTE_STYLES.map((style) => style.id));

export const MESSAGE_APPEARANCE_ALIASES = Object.freeze({
  "classic-paper": "classic",
  "midnight-blue": "midnight",
  "champagne-gold": "champagne",
  "ocean-mist": "ocean",
});

export const MESSAGE_ID_PATTERN = /^[A-Za-z0-9_-]{16}$/;

const INVISIBLE_CHARS =
  /[\u00AD\u061C\u180E\u200B\u200E\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF]/g;
const INVISIBLE_TEST =
  /[\s\p{Cf}\p{Cc}\p{Z}\p{M}\u034F\u115F\u1160\u17B4\u17B5\u180E\u3164\uFFA0]/gu;

const ANONYMOUS_NAME_LABELS = new Set([
  "anonymous",
  "anon",
  "anonymous user",
  "anonymous sender",
  "anonymous person",
  "unknown",
  "unknown user",
  "no name",
  "nameless",
  "guest",
  "guest user",
  "someone",
  "somebody",
  "stranger",
  "a stranger",
]);

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function isValidMessageId(value) {
  return typeof value === "string" && MESSAGE_ID_PATTERN.test(value);
}

export function countMessageCharacters(value) {
  return [...String(value ?? "")].length;
}

export function sanitizeMessageText(value, { multiline = false } = {}) {
  if (typeof value !== "string") {
    return "";
  }

  let text = value.normalize("NFC");

  if (multiline) {
    text = text
      .replace(/\r\n?/g, "\n")
      .replace(/[\u2028\u2029]/g, "\n")
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
      .replace(INVISIBLE_CHARS, "")
      .replace(/\t/g, "  ");
    text = text
      .split("\n")
      .map((line) => line.replace(/[ \u00A0]+$/g, ""))
      .join("\n")
      .replace(/\n{3,}/g, "\n\n");
  } else {
    text = text
      .replace(/[\u0000-\u001F\u007F]/g, " ")
      .replace(/\p{Cf}/gu, "")
      .replace(INVISIBLE_CHARS, "")
      .replace(/\s+/g, " ");
  }

  return text.trim();
}

export function sanitizeSenderName(value) {
  return sanitizeMessageText(value, { multiline: false });
}

export function sanitizeMessageContent(value) {
  return sanitizeMessageText(value, { multiline: true });
}

function visibleText(value) {
  return String(value ?? "").replace(INVISIBLE_TEST, "");
}

function isInvisibleOnly(value) {
  return visibleText(value).length === 0;
}

function normalizeNameKey(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function isAnonymousSenderName(value) {
  const key = normalizeNameKey(value);
  if (!key || ANONYMOUS_NAME_LABELS.has(key)) {
    return true;
  }
  return /^(anonymous|anon)(\s|$)/.test(key);
}

export function normalizeMessageCategory(value) {
  return typeof value === "string" && MESSAGE_CATEGORIES.includes(value) ? value : "";
}

export function normalizeMessageAppearance(value) {
  if (typeof value !== "string") {
    return "";
  }
  const normalized = value.trim();
  if (MESSAGE_APPEARANCES.includes(normalized)) {
    return normalized;
  }
  return MESSAGE_APPEARANCE_ALIASES[normalized] ?? "";
}

export function getMessageCategoryName(id) {
  return getCategoryName(id);
}

export function getMessageAppearanceName(id) {
  return getNoteStyleName(normalizeMessageAppearance(id) || "classic");
}

export function validateMessageDraft(draft) {
  const source = isPlainObject(draft) ? draft : {};
  const errors = {};

  const senderName = sanitizeSenderName(source.senderName);
  if (!senderName) {
    errors.senderName = "Please add your name so the wish can be signed.";
  } else if (countMessageCharacters(senderName) > MESSAGE_LIMITS.senderName) {
    errors.senderName = "Keep your name to 40 characters or fewer.";
  } else if (
    isInvisibleOnly(senderName) ||
    !/[\p{L}\p{N}]/u.test(visibleText(senderName))
  ) {
    errors.senderName = "Please enter a real name or nickname.";
  } else if (isAnonymousSenderName(senderName)) {
    errors.senderName = "Please use a name other than Anonymous.";
  }

  const content = sanitizeMessageContent(source.content);
  if (!content || isInvisibleOnly(content)) {
    errors.content = "Please write a wish before sending it.";
  } else if (countMessageCharacters(content) > MESSAGE_LIMITS.content) {
    errors.content = "Keep your wish to 600 characters or fewer.";
  }

  if (!normalizeMessageCategory(source.category)) {
    errors.category = "Choose a message category.";
  }

  const rawAppearance = source.appearance ?? source.noteStyle;
  if (!normalizeMessageAppearance(rawAppearance)) {
    errors.appearance = "Choose a note appearance.";
  }

  return errors;
}

export function buildMessagePayload(draft) {
  const source = isPlainObject(draft) ? draft : {};
  return {
    senderName: sanitizeSenderName(source.senderName),
    content: sanitizeMessageContent(source.content),
    category: normalizeMessageCategory(source.category) || MESSAGE_CATEGORIES[0],
    appearance:
      normalizeMessageAppearance(source.appearance ?? source.noteStyle) ||
      MESSAGE_APPEARANCES[0],
  };
}

export function normalizeMessageFromApi(apiMessage) {
  if (!isPlainObject(apiMessage) || !isValidMessageId(apiMessage.id)) {
    return null;
  }

  return {
    id: apiMessage.id,
    senderName: typeof apiMessage.senderName === "string" ? apiMessage.senderName : "",
    content: typeof apiMessage.content === "string" ? apiMessage.content : "",
    category: normalizeMessageCategory(apiMessage.category) || MESSAGE_CATEGORIES[0],
    appearance: normalizeMessageAppearance(apiMessage.appearance) || MESSAGE_APPEARANCES[0],
    createdAt: typeof apiMessage.createdAt === "string" ? apiMessage.createdAt : "",
    isRead: apiMessage.isRead === true,
    isSaved: apiMessage.isSaved === true,
  };
}

export function normalizeMessagesFromApi(payload) {
  const raw = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.messages)
      ? payload.messages
      : [];
  return raw.map(normalizeMessageFromApi).filter(Boolean);
}

export function getMessageStats(messages) {
  const list = Array.isArray(messages) ? messages : [];
  let unread = 0;
  let saved = 0;
  for (const message of list) {
    if (message && !message.isRead) {
      unread += 1;
    }
    if (message && message.isSaved) {
      saved += 1;
    }
  }
  return {
    total: list.length,
    unread,
    saved,
  };
}

export function filterMessages(messages, filter = "all") {
  const list = Array.isArray(messages) ? messages : [];
  if (filter === "unread") {
    return list.filter((message) => !message.isRead);
  }
  if (filter === "saved") {
    return list.filter((message) => message.isSaved);
  }
  return list;
}
