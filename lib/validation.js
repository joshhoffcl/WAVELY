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
  messageContent: 600,
  senderName: 40,
});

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
  "content",
  "category",
  "appearance",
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
  } = options;
  const raw = input[field];

  if (raw === undefined) {
    if (required) {
      errors.push({ field, message: `${label} is required.` });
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
    errors.push({ field, message: `${label} is required.` });
    return fallback;
  }

  if (codePointLength(value) > maxLength) {
    errors.push({
      field,
      message: `${label} must be ${maxLength} characters or fewer.`,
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

export function validateMessageInput(input) {
  const body = readObject(input);
  const errors = [];
  collectUnknownFields(body, MESSAGE_FIELDS, errors);

  const senderName = readText(
    body,
    "senderName",
    { label: "Your name", maxLength: LIMITS.senderName },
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

  const content = readText(
    body,
    "content",
    {
      label: "Message",
      maxLength: LIMITS.messageContent,
      multiline: true,
    },
    errors,
  );
  if (content.length > 0 && isInvisibleOnly(content)) {
    errors.push({
      field: "content",
      message: "Message cannot be empty.",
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

  throwIfErrors(errors);
  return {
    senderName,
    content,
    category,
    appearance,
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
