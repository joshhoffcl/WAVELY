import {
  CATEGORIES,
  NOTE_STYLES,
  getCategoryName,
  getNoteStyleName,
} from "./demo.js";

export const MESSAGE_LIMITS = Object.freeze({
  senderName: 40,
  facebookUrl: 2048,
  instagramUrl: 2048,
  content: 2000,
});

export const FACEBOOK_PROFILE_HOSTNAMES = Object.freeze([
  "facebook.com",
  "www.facebook.com",
  "m.facebook.com",
  "web.facebook.com",
]);

export const INSTAGRAM_PROFILE_HOSTNAMES = Object.freeze([
  "instagram.com",
  "www.instagram.com",
  "m.instagram.com",
]);

const FACEBOOK_RESERVED_PATHS = new Set([
  "about",
  "ads",
  "blog",
  "bookmarks",
  "business",
  "careers",
  "community",
  "developers",
  "donate",
  "events",
  "fb",
  "friends",
  "fundraisers",
  "games",
  "gaming",
  "groups",
  "hashtag",
  "help",
  "home.php",
  "jobs",
  "legal",
  "live",
  "login",
  "login.php",
  "marketplace",
  "media",
  "memories",
  "messages",
  "mom",
  "notes",
  "notifications",
  "offers",
  "pages",
  "people",
  "permalink",
  "permalink.php",
  "photo",
  "photo.php",
  "photos",
  "places",
  "policies",
  "posts",
  "privacy",
  "profile.php",
  "public",
  "recover",
  "register",
  "reel",
  "reels",
  "r.php",
  "saved",
  "search",
  "security",
  "settings",
  "share",
  "sharer",
  "signup",
  "stories",
  "story",
  "story.php",
  "terms",
  "transparency",
  "video",
  "videos",
  "voting",
  "watch",
  "weather",
]);

const FACEBOOK_CONTENT_SEGMENTS = new Set([
  "about",
  "ads",
  "events",
  "followers",
  "following",
  "friends",
  "groups",
  "insights",
  "lists",
  "live",
  "marketplace",
  "mentions",
  "messages",
  "notes",
  "permalink",
  "photo",
  "photos",
  "places",
  "post",
  "posts",
  "reel",
  "reels",
  "reviews",
  "saved",
  "share",
  "stories",
  "story",
  "tagged",
  "video",
  "videos",
  "watch",
]);

const INSTAGRAM_RESERVED_PATHS = new Set([
  "about",
  "accounts",
  "activity",
  "api",
  "ar",
  "audio",
  "business",
  "challenge",
  "contact",
  "creator",
  "developer",
  "direct",
  "directory",
  "download",
  "edit",
  "effects",
  "email",
  "emails",
  "explore",
  "graphql",
  "help",
  "invites",
  "jobs",
  "legal",
  "locations",
  "login",
  "mobile",
  "music",
  "notifications",
  "oauth",
  "p",
  "press",
  "privacy",
  "reel",
  "reels",
  "saved",
  "search",
  "security",
  "session",
  "settings",
  "share",
  "signup",
  "sms",
  "stories",
  "tags",
  "terms",
  "threads",
  "tv",
  "web",
  "your_activity",
]);

const INSTAGRAM_CONTENT_SEGMENTS = new Set([
  "accounts",
  "direct",
  "explore",
  "hashtag",
  "locations",
  "p",
  "reel",
  "reels",
  "saved",
  "share",
  "stories",
  "tagged",
  "tv",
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

export const MESSAGE_CONTENT_WARNING_THRESHOLD = Math.floor(MESSAGE_LIMITS.content * 0.9);

export function formatMessageCharacterCount(value) {
  const count = Number(value);
  return Number.isFinite(count) ? Math.trunc(count).toLocaleString("en-US") : "0";
}

export function countMessageContentCharacters(value) {
  const raw = String(value ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u2028\u2029]/g, "\n");
  return Math.max(
    countMessageCharacters(raw),
    countMessageCharacters(sanitizeMessageContent(value)),
  );
}

export function getMessageCountState(value) {
  const count = countMessageContentCharacters(value);
  const limit = MESSAGE_LIMITS.content;
  const overBy = Math.max(0, count - limit);
  const isOverLimit = overBy > 0;
  const isNearLimit = count >= MESSAGE_CONTENT_WARNING_THRESHOLD;
  const warning = isOverLimit
    ? `Your message is ${formatMessageCharacterCount(overBy)} character${overBy === 1 ? "" : "s"} over the ${formatMessageCharacterCount(limit)}-character limit.`
    : isNearLimit
      ? `You're approaching the ${formatMessageCharacterCount(limit)}-character limit.`
      : "";
  return {
    count,
    limit,
    overBy,
    isNearLimit,
    isOverLimit,
    text: `${formatMessageCharacterCount(count)} / ${formatMessageCharacterCount(limit)}`,
    warning,
  };
}

function parseProfileUrl(value, hostnames, maxLength) {
  if (value === undefined) {
    return { status: "missing", url: "" };
  }
  if (typeof value !== "string") {
    return { status: "invalid", url: "" };
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return { status: "missing", url: "" };
  }
  if ([...trimmed].length > maxLength) {
    return { status: "invalid", url: "" };
  }
  if (/[\s\u0000-\u001F\u007F\\]/.test(trimmed)) {
    return { status: "invalid", url: "" };
  }
  if (!/^https:\/\//i.test(trimmed)) {
    return { status: "invalid", url: "" };
  }

  let url;
  try {
    url = new URL(trimmed);
  } catch {
    return { status: "invalid", url: "" };
  }

  if (url.protocol !== "https:" || url.username || url.password || url.port) {
    return { status: "invalid", url: "" };
  }

  const hostname = url.hostname.toLowerCase();
  if (!hostnames.includes(hostname)) {
    return { status: "invalid", url: "" };
  }

  return { status: "ok", url, hostname };
}

function analyzeFacebookProfileUrl(value) {
  const parsed = parseProfileUrl(value, FACEBOOK_PROFILE_HOSTNAMES, MESSAGE_LIMITS.facebookUrl);
  if (parsed.status !== "ok") {
    return { status: parsed.status, url: "" };
  }

  const { url, hostname } = parsed;
  const path = url.pathname;

  if (path === "/profile.php") {
    const ids = url.searchParams.getAll("id");
    if (ids.length !== 1 || !/^\d{1,30}$/.test(ids[0])) {
      return { status: "invalid", url: "" };
    }
    return { status: "valid", url: `https://${hostname}/profile.php?id=${ids[0]}` };
  }

  if (path.startsWith("/people/")) {
    const match = /^\/people\/([A-Za-z0-9._-]{1,100})\/(\d{1,30})\/?$/.exec(path);
    if (!match) {
      return { status: "invalid", url: "" };
    }
    const slug = match[1];
    if (slug === "." || slug === ".." || !/[A-Za-z0-9]/.test(slug)) {
      return { status: "invalid", url: "" };
    }
    const trailing = path.endsWith("/") ? "/" : "";
    return {
      status: "valid",
      url: `https://${hostname}/people/${slug}/${match[2]}${trailing}`,
    };
  }

  const singleMatch = /^\/([A-Za-z0-9._-]{1,64})\/?$/.exec(path);
  if (singleMatch) {
    const username = singleMatch[1];
    if (username === "." || username === ".." || !/[A-Za-z0-9]/.test(username)) {
      return { status: "invalid", url: "" };
    }
    if (FACEBOOK_RESERVED_PATHS.has(username.toLowerCase())) {
      return { status: "non_profile", url: "" };
    }
    const trailing = path.endsWith("/") ? "/" : "";
    return { status: "valid", url: `https://${hostname}/${username}${trailing}` };
  }

  const segments = path.split("/").filter(Boolean);
  if (segments.length > 0) {
    const first = segments[0].toLowerCase();
    if (
      FACEBOOK_RESERVED_PATHS.has(first) ||
      FACEBOOK_CONTENT_SEGMENTS.has(first) ||
      (segments.length > 1 && FACEBOOK_CONTENT_SEGMENTS.has(segments[1].toLowerCase()))
    ) {
      return { status: "non_profile", url: "" };
    }
  }

  return { status: "invalid", url: "" };
}

function analyzeInstagramProfileUrl(value) {
  const parsed = parseProfileUrl(value, INSTAGRAM_PROFILE_HOSTNAMES, MESSAGE_LIMITS.instagramUrl);
  if (parsed.status !== "ok") {
    return { status: parsed.status, url: "" };
  }

  const { url, hostname } = parsed;
  const path = url.pathname;
  const singleMatch = /^\/([A-Za-z0-9._]{1,30})\/?$/.exec(path);

  if (singleMatch) {
    const username = singleMatch[1];
    if (
      username === "." ||
      username === ".." ||
      !/[A-Za-z0-9]/.test(username) ||
      username.startsWith(".") ||
      username.endsWith(".") ||
      username.includes("..")
    ) {
      return { status: "invalid", url: "" };
    }
    if (INSTAGRAM_RESERVED_PATHS.has(username.toLowerCase())) {
      return { status: "non_profile", url: "" };
    }
    const trailing = path.endsWith("/") ? "/" : "";
    return { status: "valid", url: `https://${hostname}/${username}${trailing}` };
  }

  const segments = path.split("/").filter(Boolean);
  if (segments.length > 0) {
    const first = segments[0].toLowerCase();
    if (
      INSTAGRAM_RESERVED_PATHS.has(first) ||
      INSTAGRAM_CONTENT_SEGMENTS.has(first) ||
      (segments.length > 1 && INSTAGRAM_CONTENT_SEGMENTS.has(segments[1].toLowerCase()))
    ) {
      return { status: "non_profile", url: "" };
    }
  }

  return { status: "invalid", url: "" };
}

export function validateFacebookProfileUrl(value) {
  const result = analyzeFacebookProfileUrl(value);
  return {
    valid: result.status === "valid",
    normalized: result.status === "valid" ? result.url : "",
    reason: result.status === "valid" ? "" : result.status,
  };
}

export function normalizeFacebookProfileUrl(value) {
  const result = validateFacebookProfileUrl(value);
  return result.valid ? result.normalized : "";
}

export function isValidFacebookProfileUrl(value) {
  return validateFacebookProfileUrl(value).valid;
}

export function validateInstagramProfileUrl(value) {
  const result = analyzeInstagramProfileUrl(value);
  return {
    valid: result.status === "valid",
    normalized: result.status === "valid" ? result.url : "",
    reason: result.status === "valid" ? "" : result.status,
  };
}

export function normalizeInstagramProfileUrl(value) {
  const result = validateInstagramProfileUrl(value);
  return result.valid ? result.normalized : "";
}

export function isValidInstagramProfileUrl(value) {
  return validateInstagramProfileUrl(value).valid;
}

const PROFILE_ERROR_MESSAGES = Object.freeze({
  facebook: Object.freeze({
    missing: "Please enter your Facebook profile link.",
    invalid: "Please provide a valid Facebook profile URL.",
    non_profile: "Please enter your personal profile link, not a post or video link.",
  }),
  instagram: Object.freeze({
    missing: "Please enter your Instagram profile link.",
    invalid: "Please provide a valid Instagram profile URL.",
    non_profile: "Please enter your personal profile link, not a post or video link.",
  }),
});

function profileErrorMessage(platform, reason) {
  const messages = PROFILE_ERROR_MESSAGES[platform];
  return messages[reason] ?? messages.invalid;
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

  const facebook = validateFacebookProfileUrl(source.facebookUrl);
  if (!facebook.valid) {
    errors.facebookUrl = profileErrorMessage("facebook", facebook.reason);
  }

  const instagram = validateInstagramProfileUrl(source.instagramUrl);
  if (!instagram.valid) {
    errors.instagramUrl = profileErrorMessage("instagram", instagram.reason);
  }

  const content = sanitizeMessageContent(source.content);
  if (!content || isInvisibleOnly(content)) {
    errors.content = "Please write a message before sending.";
  } else if (countMessageContentCharacters(source.content) > MESSAGE_LIMITS.content) {
    errors.content = "Keep your wish to 2,000 characters or fewer.";
  }

  if (!normalizeMessageCategory(source.category)) {
    errors.category = "Choose a message category.";
  }

  const rawAppearance = source.appearance ?? source.noteStyle;
  if (!normalizeMessageAppearance(rawAppearance)) {
    errors.appearance = "Choose a note appearance.";
  }

  if (source.consent !== true) {
    errors.consent = "Please acknowledge the privacy notice.";
  }

  return errors;
}

export function buildMessagePayload(draft) {
  const source = isPlainObject(draft) ? draft : {};
  return {
    senderName: sanitizeSenderName(source.senderName),
    facebookUrl: normalizeFacebookProfileUrl(source.facebookUrl) || "",
    instagramUrl: normalizeInstagramProfileUrl(source.instagramUrl) || "",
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
    instagramUrl: normalizeInstagramProfileUrl(apiMessage.instagramUrl) || "",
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
