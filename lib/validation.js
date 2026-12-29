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
  title: 60,
  description: 280,
  messageContent: 500,
  senderName: 40,
  messageLimitMin: 10,
  messageLimitMax: 500,
  messageLimitDefault: 100,
});

export const BOTTLE_APPEARANCES = Object.freeze(["classic", "tall", "round"]);
export const BOTTLE_COLORS = Object.freeze([
  "#174867",
  "#102B46",
  "#D9B46A",
  "#EAF2F8",
  "#91A9BD",
]);
export const DECORATIONS = Object.freeze(["none", "stars", "fireworks", "waves"]);
export const PRIVACY_LEVELS = Object.freeze(["link-only", "public"]);
export const NOTE_APPEARANCES = Object.freeze(["classic", "ribbon", "starlight"]);
export const NOTE_COLORS = Object.freeze([
  "#EAF2F8",
  "#D9B46A",
  "#91A9BD",
  "#F4D8A8",
  "#BFD7E8",
]);

export const DEFAULT_BOTTLE_SETTINGS = Object.freeze({
  appearance: "classic",
  color: "#174867",
  decoration: "stars",
  privacy: "link-only",
  messageLimit: LIMITS.messageLimitDefault,
});

export const DEFAULT_MESSAGE_SETTINGS = Object.freeze({
  noteAppearance: "classic",
  noteColor: "#EAF2F8",
});

const BOTTLE_CREATE_FIELDS = new Set([
  "ownerName",
  "title",
  "description",
  "appearance",
  "color",
  "decoration",
  "privacy",
  "messageLimit",
]);

const BOTTLE_UPDATE_FIELDS = new Set([
  "ownerName",
  "title",
  "description",
  "appearance",
  "color",
  "decoration",
  "privacy",
  "paused",
  "messageLimit",
]);

const MESSAGE_FIELDS = new Set([
  "content",
  "senderName",
  "noteAppearance",
  "noteColor",
]);

const ID_PATTERN = /^[A-Za-z0-9_-]{16}$/;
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
      .replace(/\t/g, "  ");
    text = text
      .split("\n")
      .map((line) => line.replace(/[ \u00A0]+$/g, ""))
      .join("\n")
      .replace(/\n{3,}/g, "\n\n");
  } else {
    text = text
      .replace(/[\u0000-\u001F\u007F]/g, " ")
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

  if (raw === undefined || raw === null) {
    if (required) {
      errors.push({ field, message: `${label} is required.` });
    }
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

  if (raw === undefined || raw === null) {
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

function readMessageLimit(input, field, fallback, errors) {
  const raw = input[field];

  if (raw === undefined || raw === null) {
    return fallback;
  }

  if (
    !Number.isInteger(raw) ||
    raw < LIMITS.messageLimitMin ||
    raw > LIMITS.messageLimitMax
  ) {
    errors.push({
      field,
      message: `${field} must be an integer between ${LIMITS.messageLimitMin} and ${LIMITS.messageLimitMax}.`,
    });
    return fallback;
  }

  return raw;
}

function readBoolean(input, field, fallback, errors) {
  const raw = input[field];

  if (raw === undefined || raw === null) {
    return fallback;
  }

  if (typeof raw !== "boolean") {
    errors.push({ field, message: `${field} must be true or false.` });
    return fallback;
  }

  return raw;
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
    description: readText(
      body,
      "description",
      {
        label: "Description",
        maxLength: LIMITS.description,
        multiline: true,
        required: false,
      },
      errors,
    ),
    appearance: readEnum(
      body,
      "appearance",
      BOTTLE_APPEARANCES,
      DEFAULT_BOTTLE_SETTINGS.appearance,
      errors,
    ),
    color: readColor(
      body,
      "color",
      BOTTLE_COLORS,
      DEFAULT_BOTTLE_SETTINGS.color,
      errors,
    ),
    decoration: readEnum(
      body,
      "decoration",
      DECORATIONS,
      DEFAULT_BOTTLE_SETTINGS.decoration,
      errors,
    ),
    privacy: readEnum(
      body,
      "privacy",
      PRIVACY_LEVELS,
      DEFAULT_BOTTLE_SETTINGS.privacy,
      errors,
    ),
    messageLimit: readMessageLimit(
      body,
      "messageLimit",
      DEFAULT_BOTTLE_SETTINGS.messageLimit,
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

  for (const field of [
    "appearance",
    "color",
    "decoration",
    "privacy",
    "paused",
    "messageLimit",
  ]) {
    if (has(field) && body[field] === null) {
      errors.push({ field, message: `${field} cannot be null.` });
    }
  }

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
  if (has("description")) {
    value.description = readText(
      body,
      "description",
      {
        label: "Description",
        maxLength: LIMITS.description,
        multiline: true,
        required: false,
      },
      errors,
    );
  }
  if (has("appearance")) {
    value.appearance = readEnum(
      body,
      "appearance",
      BOTTLE_APPEARANCES,
      DEFAULT_BOTTLE_SETTINGS.appearance,
      errors,
    );
  }
  if (has("color")) {
    value.color = readColor(
      body,
      "color",
      BOTTLE_COLORS,
      DEFAULT_BOTTLE_SETTINGS.color,
      errors,
    );
  }
  if (has("decoration")) {
    value.decoration = readEnum(
      body,
      "decoration",
      DECORATIONS,
      DEFAULT_BOTTLE_SETTINGS.decoration,
      errors,
    );
  }
  if (has("privacy")) {
    value.privacy = readEnum(
      body,
      "privacy",
      PRIVACY_LEVELS,
      DEFAULT_BOTTLE_SETTINGS.privacy,
      errors,
    );
  }
  if (has("paused")) {
    value.paused = readBoolean(body, "paused", false, errors);
  }
  if (has("messageLimit")) {
    value.messageLimit = readMessageLimit(
      body,
      "messageLimit",
      DEFAULT_BOTTLE_SETTINGS.messageLimit,
      errors,
    );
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

export function validateMessageInput(input) {
  const body = readObject(input);
  const errors = [];
  collectUnknownFields(body, MESSAGE_FIELDS, errors);

  const value = {
    content: readText(
      body,
      "content",
      {
        label: "Message",
        maxLength: LIMITS.messageContent,
        multiline: true,
      },
      errors,
    ),
    senderName: readText(
      body,
      "senderName",
      { label: "Your name", maxLength: LIMITS.senderName },
      errors,
    ),
    noteAppearance: readEnum(
      body,
      "noteAppearance",
      NOTE_APPEARANCES,
      DEFAULT_MESSAGE_SETTINGS.noteAppearance,
      errors,
    ),
    noteColor: readColor(
      body,
      "noteColor",
      NOTE_COLORS,
      DEFAULT_MESSAGE_SETTINGS.noteColor,
      errors,
    ),
  };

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
