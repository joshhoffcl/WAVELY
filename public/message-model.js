import {
  CATEGORIES,
  NOTE_STYLES,
  getCategoryName,
  getNoteStyleName,
} from "./demo.js";

export const MESSAGE_LIMITS = Object.freeze({
  senderName: 40,
  facebookUrl: 2048,
  content: 600,
});

export const FACEBOOK_PROFILE_HOSTNAMES = Object.freeze([
  "facebook.com",
  "www.facebook.com",
  "m.facebook.com",
  "web.facebook.com",
  "fb.com",
  "www.fb.com",
]);

const FACEBOOK_RESERVED_PATHS = new Set([
  "about",
  "ads",
  "blog",
  "bookmarks",
  "business",
  "careers",
  "developers",
  "events",
  "friends",
  "fundraisers",
  "games",
  "gaming",
  "groups",
  "hashtag",
  "help",
  "home.php",
  "jobs",
  "live",
  "login",
  "marketplace",
  "memories",
  "messages",
  "mom",
  "notes",
  "notifications",
  "offers",
  "pages",
  "permalink.php",
  "photo",
  "photo.php",
  "photos",
  "places",
  "policies",
  "privacy",
  "profile.php",
  "reel",
  "reels",
  "saved",
  "search",
  "settings",
  "share",
  "sharer",
  "stories",
  "story.php",
  "terms",
  "video",
  "videos",
  "watch",
  "weather",
]);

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

export function normalizeFacebookProfileUrl(value) {
  if (typeof value !== "string") {
    return "";
  }

  const trimmed = value.trim();
  if (!trimmed || [...trimmed].length > MESSAGE_LIMITS.facebookUrl) {
    return "";
  }
  if (/[\s\u0000-\u001F\u007F\\]/.test(trimmed)) {
    return "";
  }
  if (!/^https:\/\//i.test(trimmed)) {
    return "";
  }

  let url;
  try {
    url = new URL(trimmed);
  } catch {
    return "";
  }

  if (url.protocol !== "https:" || url.username || url.password || url.port) {
    return "";
  }

  const hostname = url.hostname.toLowerCase();
  if (!FACEBOOK_PROFILE_HOSTNAMES.includes(hostname)) {
    return "";
  }

  if (url.pathname === "/profile.php") {
    const ids = url.searchParams.getAll("id");
    if (ids.length !== 1 || !/^\d{1,30}$/.test(ids[0])) {
      return "";
    }
    return `https://${hostname}/profile.php?id=${ids[0]}`;
  }

  const match = /^\/([A-Za-z0-9._-]{1,64})\/?$/.exec(url.pathname);
  if (!match) {
    return "";
  }
  const username = match[1];
  if (
    username === "." ||
    username === ".." ||
    !/[A-Za-z0-9]/.test(username) ||
    FACEBOOK_RESERVED_PATHS.has(username.toLowerCase())
  ) {
    return "";
  }

  const trailing = url.pathname.endsWith("/") ? "/" : "";
  return `https://${hostname}/${username}${trailing}`;
}

export function isValidFacebookProfileUrl(value) {
  return Boolean(normalizeFacebookProfileUrl(value));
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
    errors.senderName = "Please enter your name.";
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

  if (!normalizeFacebookProfileUrl(source.facebookUrl)) {
    errors.facebookUrl = "Please provide a valid Facebook profile URL.";
  }

  const content = sanitizeMessageContent(source.content);
  if (!content || isInvisibleOnly(content)) {
    errors.content = "Please write a message before sending.";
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

  if (source.consent !== true) {
    errors.consent =
      "Please confirm that you understand how your information and message will be shared.";
  }

  return errors;
}

export function buildMessagePayload(draft) {
  const source = isPlainObject(draft) ? draft : {};
  return {
    senderName: sanitizeSenderName(source.senderName),
    facebookUrl: normalizeFacebookProfileUrl(source.facebookUrl) || "",
    content: sanitizeMessageContent(source.content),
    category: normalizeMessageCategory(source.category) || MESSAGE_CATEGORIES[0],
    appearance:
      normalizeMessageAppearance(source.appearance ?? source.noteStyle) ||
      MESSAGE_APPEARANCES[0],
    consent: source.consent === true,
  };
}

export function normalizeMessageFromApi(apiMessage) {
  if (!isPlainObject(apiMessage) || !isValidMessageId(apiMessage.id)) {
    return null;
  }

  return {
    id: apiMessage.id,
    senderName: typeof apiMessage.senderName === "string" ? apiMessage.senderName : "",
    facebookUrl: normalizeFacebookProfileUrl(apiMessage.facebookUrl) || "",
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
