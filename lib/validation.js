export class ValidationError extends Error {
  constructor(errors) {
    const list = Array.isArray(errors)
      ? errors
      : [{ field: "body", message: String(errors) }];
    super(list[0]?.message ?? "Invalid input.");
    this.name = "ValidationError";
    this.statusCode = 400;
    this.errors = list;
  }
}

export const LIMITS = Object.freeze({
  ownerName: 40,
  title: 70,
  note: 250,
  messageContent: 2000,
  senderName: 40,
  facebookUrl: 2048,
  instagramUrl: 2048,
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

export const BOTTLE_COLORS = Object.freeze([
  "crystal-clear",
  "ocean-blue",
  "midnight-blue",
  "champagne-gold",
  "frosted-glass",
]);

export const BOTTLE_STOPPERS = Object.freeze([
  "classic-cork",
  "golden-cap",
  "silver-cap",
]);

export const BOTTLE_DECORATIONS = Object.freeze([
  "golden-stars",
  "small-ribbons",
  "floating-sparkles",
  "new-year-confetti",
  "minimalist",
]);

export const BOTTLE_BACKGROUNDS = Object.freeze([
  "midnight-ocean",
  "starlit-sky",
  "golden-celebration",
  "moonlit-waves",
]);

export const MESSAGE_VISIBILITIES = Object.freeze(["owner-only", "link-access"]);

export const DEFAULT_BOTTLE_SETTINGS = Object.freeze({
  appearance: Object.freeze({
    color: "ocean-blue",
    stopper: "golden-cap",
    decoration: "golden-stars",
    background: "midnight-ocean",
  }),
  messageVisibility: "owner-only",
});

export const MESSAGE_CATEGORIES = Object.freeze([
  "new-beginnings",
  "thank-you-2026",
  "dreams-wishes",
  "love-friendship",
  "encouragement",
  "dear-stranger",
  "random-thoughts",
]);

export const NOTE_APPEARANCES = Object.freeze([
  "classic",
  "midnight",
  "champagne",
  "starlight",
  "ocean",
]);

export const MESSAGE_APPEARANCES = NOTE_APPEARANCES;

const APPEARANCE_ALIASES = Object.freeze({
  "classic-paper": "classic",
  "midnight-blue": "midnight",
  "champagne-gold": "champagne",
  "ocean-mist": "ocean",
});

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

const BOTTLE_CREATE_FIELDS = new Set([
  "ownerName",
  "title",
  "note",
  "appearance",
  "messageVisibility",
]);

const BOTTLE_UPDATE_FIELDS = new Set([
  "ownerName",
  "title",
  "note",
  "appearance",
  "messageVisibility",
  "acceptingMessages",
]);

const APPEARANCE_FIELDS = Object.freeze({
  color: BOTTLE_COLORS,
  stopper: BOTTLE_STOPPERS,
  decoration: BOTTLE_DECORATIONS,
  background: BOTTLE_BACKGROUNDS,
});

const MESSAGE_FIELDS = new Set([
  "senderName",
  "facebookUrl",
  "instagramUrl",
  "content",
  "category",
  "appearance",
  "consent",
]);

const MESSAGE_UPDATE_FIELDS = new Set(["isRead", "isSaved"]);

const ID_PATTERN = /^[A-Za-z0-9_-]{16}$/;
const INVISIBLE_CHARS = /[\u00AD\u061C\u180E\u200B\u200E\u200F\u202A-\u202E\u2060-\u2064\u2066-\u206F\uFEFF]/g;
const INVISIBLE_TEST = /[\s\p{Cf}\p{Cc}\p{Z}\p{M}\u034F\u115F\u1160\u17B4\u17B5\u180E\u3164\uFFA0]/gu;
const HTML_ENTITIES = Object.freeze({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
});

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function readObject(input) {
  if (!isPlainObject(input)) {
    throw new ValidationError([
      { field: "body", message: "Request body must be a JSON object." },
    ]);
  }
  return input;
}

function collectUnknownFields(input, allowedFields, errors) {
  for (const key of Object.keys(input)) {
    if (!allowedFields.has(key)) {
      errors.push({ field: key, message: `Unknown field "${key}".` });
    }
  }
}

function codePointLength(value) {
  return [...value].length;
}

export function sanitizePlainText(value, { multiline = false } = {}) {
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

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => HTML_ENTITIES[character]);
}

function readText(input, field, options, errors) {
  const {
    label,
    maxLength,
    multiline = false,
    required = true,
    fallback = "",
    requiredMessage,
    maxLengthIncludesRaw = false,
  } = options;
  const raw = input[field];

  if (raw === undefined) {
    if (required) {
      errors.push({ field, message: requiredMessage ?? `${label} is required.` });
    }
    return fallback;
  }

  if (raw === null) {
    errors.push({ field, message: `${label} cannot be null.` });
    return fallback;
  }

  if (typeof raw !== "string") {
    errors.push({ field, message: `${label} must be text.` });
    return fallback;
  }

  const value = sanitizePlainText(raw, { multiline });

  if (required && value.length === 0) {
    errors.push({ field, message: requiredMessage ?? `${label} is required.` });
    return fallback;
  }

  const rawLength = maxLengthIncludesRaw
    ? codePointLength(raw.replace(/\r\n?/g, "\n").replace(/[\u2028\u2029]/g, "\n"))
    : 0;
  const length = Math.max(codePointLength(value), rawLength);
  if (length > maxLength) {
    errors.push({
      field,
      message: `${label} must be ${maxLength.toLocaleString("en-US")} characters or fewer.`,
    });
    return fallback;
  }

  return value;
}

function readEnum(input, field, allowedValues, fallback, errors) {
  const raw = input[field];

  if (raw === undefined) {
    return fallback;
  }

  if (raw === null) {
    errors.push({ field, message: `${field} cannot be null.` });
    return fallback;
  }

  if (typeof raw !== "string" || !allowedValues.includes(raw)) {
    errors.push({
      field,
      message: `${field} must be one of: ${allowedValues.join(", ")}.`,
    });
    return fallback;
  }

  return raw;
}

function readColor(input, field, allowedColors, fallback, errors) {
  const raw = input[field];

  if (raw === undefined || raw === null) {
    return fallback;
  }

  if (typeof raw !== "string") {
    errors.push({ field, message: `${field} must be a palette color.` });
    return fallback;
  }

  const normalized = raw.trim().toUpperCase();

  if (!allowedColors.includes(normalized)) {
    errors.push({
      field,
      message: `${field} must be one of the approved palette colors.`,
    });
    return fallback;
  }

  return normalized;
}

function readBoolean(input, field, fallback, errors) {
  const raw = input[field];

  if (raw === undefined) {
    return fallback;
  }

  if (raw === null) {
    errors.push({ field, message: `${field} cannot be null.` });
    return fallback;
  }

  if (typeof raw !== "boolean") {
    errors.push({ field, message: `${field} must be true or false.` });
    return fallback;
  }

  return raw;
}

function readAppearance(input, errors, { partial = false } = {}) {
  const raw = input.appearance;
  const defaults = DEFAULT_BOTTLE_SETTINGS.appearance;

  if (raw === undefined) {
    return partial ? undefined : { ...defaults };
  }

  if (raw === null || !isPlainObject(raw)) {
    errors.push({ field: "appearance", message: "appearance must be an object." });
    return partial ? {} : { ...defaults };
  }

  const errorsBefore = errors.length;
  for (const key of Object.keys(raw)) {
    if (!Object.hasOwn(APPEARANCE_FIELDS, key)) {
      errors.push({
        field: `appearance.${key}`,
        message: `Unknown appearance field "${key}".`,
      });
    }
  }

  const result = partial ? {} : { ...defaults };
  let provided = 0;

  for (const [key, allowedValues] of Object.entries(APPEARANCE_FIELDS)) {
    if (!Object.hasOwn(raw, key)) {
      continue;
    }
    provided += 1;
    const value = raw[key];
    if (typeof value !== "string" || !allowedValues.includes(value)) {
      errors.push({
        field: `appearance.${key}`,
        message: `appearance.${key} must be one of: ${allowedValues.join(", ")}.`,
      });
      continue;
    }
    result[key] = value;
  }

  if (partial && provided === 0 && errors.length === errorsBefore) {
    errors.push({
      field: "appearance",
      message: "appearance must include at least one supported field.",
    });
  }

  return result;
}

function throwIfErrors(errors) {
  if (errors.length > 0) {
    throw new ValidationError(errors);
  }
}

export function validateBottleCreate(input) {
  const body = readObject(input);
  const errors = [];
  collectUnknownFields(body, BOTTLE_CREATE_FIELDS, errors);

  const value = {
    ownerName: readText(
      body,
      "ownerName",
      { label: "Owner name", maxLength: LIMITS.ownerName },
      errors,
    ),
    title: readText(
      body,
      "title",
      { label: "Bottle title", maxLength: LIMITS.title },
      errors,
    ),
    note: readText(
      body,
      "note",
      {
        label: "Introductory note",
        maxLength: LIMITS.note,
        multiline: true,
        required: false,
      },
      errors,
    ),
    appearance: readAppearance(body, errors),
    messageVisibility: readEnum(
      body,
      "messageVisibility",
      MESSAGE_VISIBILITIES,
      DEFAULT_BOTTLE_SETTINGS.messageVisibility,
      errors,
    ),
  };

  throwIfErrors(errors);
  return value;
}

export function validateBottleUpdate(input) {
  const body = readObject(input);
  const errors = [];
  collectUnknownFields(body, BOTTLE_UPDATE_FIELDS, errors);

  const has = (field) => Object.hasOwn(body, field);
  const value = {};

  if (has("ownerName")) {
    value.ownerName = readText(
      body,
      "ownerName",
      { label: "Owner name", maxLength: LIMITS.ownerName },
      errors,
    );
  }
  if (has("title")) {
    value.title = readText(
      body,
      "title",
      { label: "Bottle title", maxLength: LIMITS.title },
      errors,
    );
  }
  if (has("note")) {
    value.note = readText(
      body,
      "note",
      {
        label: "Introductory note",
        maxLength: LIMITS.note,
        multiline: true,
        required: false,
      },
      errors,
    );
  }
  if (has("appearance")) {
    value.appearance = readAppearance(body, errors, { partial: true });
  }
  if (has("messageVisibility")) {
    value.messageVisibility = readEnum(
      body,
      "messageVisibility",
      MESSAGE_VISIBILITIES,
      DEFAULT_BOTTLE_SETTINGS.messageVisibility,
      errors,
    );
  }
  if (has("acceptingMessages")) {
    value.acceptingMessages = readBoolean(body, "acceptingMessages", true, errors);
  }

  if (Object.keys(value).length === 0 && errors.length === 0) {
    errors.push({
      field: "body",
      message: "At least one updatable field is required.",
    });
  }

  throwIfErrors(errors);
  return value;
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

function isAnonymousSenderName(value) {
  const key = normalizeNameKey(value);
  if (!key || ANONYMOUS_NAME_LABELS.has(key)) {
    return true;
  }
  return /^(anonymous|anon)(\s|$)/.test(key);
}

function readRequiredEnum(input, field, label, allowedValues, errors) {
  const raw = input[field];

  if (raw === undefined) {
    errors.push({ field, message: `${label} is required.` });
    return "";
  }
  if (raw === null) {
    errors.push({ field, message: `${label} cannot be null.` });
    return "";
  }
  if (typeof raw !== "string" || !allowedValues.includes(raw)) {
    errors.push({
      field,
      message: `${label} must be one of: ${allowedValues.join(", ")}.`,
    });
    return "";
  }
  return raw;
}

function readMessageAppearance(input, errors) {
  const raw = input.appearance;

  if (raw === undefined) {
    errors.push({ field: "appearance", message: "Note appearance is required." });
    return "";
  }
  if (raw === null) {
    errors.push({ field: "appearance", message: "Note appearance cannot be null." });
    return "";
  }
  if (typeof raw !== "string") {
    errors.push({ field: "appearance", message: "Note appearance must be text." });
    return "";
  }

  const normalized = raw.trim();
  if (NOTE_APPEARANCES.includes(normalized)) {
    return normalized;
  }
  if (Object.hasOwn(APPEARANCE_ALIASES, normalized)) {
    return APPEARANCE_ALIASES[normalized];
  }

  errors.push({
    field: "appearance",
    message: `Note appearance must be one of: ${NOTE_APPEARANCES.join(", ")}.`,
  });
  return "";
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
  const parsed = parseProfileUrl(value, FACEBOOK_PROFILE_HOSTNAMES, LIMITS.facebookUrl);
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
  const parsed = parseProfileUrl(value, INSTAGRAM_PROFILE_HOSTNAMES, LIMITS.instagramUrl);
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

function readProfileUrl(input, field, platform, validator, errors) {
  const result = validator(input[field]);
  if (result.valid) {
    return result.normalized;
  }
  const messages = PROFILE_ERROR_MESSAGES[platform];
  errors.push({
    field,
    message: messages[result.reason] ?? messages.invalid,
  });
  return "";
}

function readConsent(input, errors) {
  if (input.consent !== true) {
    errors.push({
      field: "consent",
      message: "Please acknowledge the privacy notice.",
    });
    return false;
  }
  return true;
}

export function validateMessageInput(input) {
  const body = readObject(input);
  const errors = [];
  collectUnknownFields(body, MESSAGE_FIELDS, errors);

  const senderName = readText(
    body,
    "senderName",
    {
      label: "Your name",
      maxLength: LIMITS.senderName,
      requiredMessage: "Please enter your name.",
    },
    errors,
  );
  if (senderName.length > 0) {
    if (isInvisibleOnly(senderName) || !/[\p{L}\p{N}]/u.test(visibleText(senderName))) {
      errors.push({
        field: "senderName",
        message: "Please enter a real name or nickname.",
      });
    } else if (isAnonymousSenderName(senderName)) {
      errors.push({
        field: "senderName",
        message: "Please use a name other than Anonymous.",
      });
    }
  }

  const facebookUrl = readProfileUrl(
    body,
    "facebookUrl",
    "facebook",
    validateFacebookProfileUrl,
    errors,
  );
  const instagramUrl = readProfileUrl(
    body,
    "instagramUrl",
    "instagram",
    validateInstagramProfileUrl,
    errors,
  );

  const content = readText(
    body,
    "content",
    {
      label: "Message",
      maxLength: LIMITS.messageContent,
      multiline: true,
      maxLengthIncludesRaw: true,
      requiredMessage: "Please write a message before sending.",
    },
    errors,
  );
  if (content.length > 0 && isInvisibleOnly(content)) {
    errors.push({
      field: "content",
      message: "Please write a message before sending.",
    });
  }

  const category = readRequiredEnum(
    body,
    "category",
    "Message category",
    MESSAGE_CATEGORIES,
    errors,
  );
  const appearance = readMessageAppearance(body, errors);
  const consent = readConsent(body, errors);

  throwIfErrors(errors);
  return {
    senderName,
    facebookUrl,
    instagramUrl,
    content,
    category,
    appearance,
    consent,
  };
}

export function validateMessageUpdate(input) {
  const body = readObject(input);
  const errors = [];
  collectUnknownFields(body, MESSAGE_UPDATE_FIELDS, errors);

  const has = (field) => Object.hasOwn(body, field);
  const value = {};

  if (has("isRead")) {
    value.isRead = readBoolean(body, "isRead", false, errors);
  }
  if (has("isSaved")) {
    value.isSaved = readBoolean(body, "isSaved", false, errors);
  }

  if (Object.keys(value).length === 0 && errors.length === 0) {
    errors.push({
      field: "body",
      message: "At least one message status field is required.",
    });
  }

  throwIfErrors(errors);
  return value;
}

export function isValidBottleId(value) {
  return typeof value === "string" && ID_PATTERN.test(value);
}

export function isValidMessageId(value) {
  return typeof value === "string" && ID_PATTERN.test(value);
}

export function validateBottleId(value) {
  if (!isValidBottleId(value)) {
    throw new ValidationError([
      { field: "id", message: "A valid bottle ID is required." },
    ]);
  }
  return value;
}

export function validateMessageId(value) {
  if (!isValidMessageId(value)) {
    throw new ValidationError([
      { field: "id", message: "A valid message ID is required." },
    ]);
  }
  return value;
}
