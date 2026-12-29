const BOTTLE_ID_PATTERN = /^[A-Za-z0-9_-]{16}$/;

export const COLOR_TO_API = Object.freeze({
  crystal: "crystal-clear",
  ocean: "ocean-blue",
  midnight: "midnight-blue",
  champagne: "champagne-gold",
  frosted: "frosted-glass",
});

export const API_TO_COLOR = Object.freeze({
  "crystal-clear": "crystal",
  "ocean-blue": "ocean",
  "midnight-blue": "midnight",
  "champagne-gold": "champagne",
  "frosted-glass": "frosted",
});

export const STOPPER_TO_API = Object.freeze({
  cork: "classic-cork",
  gold: "golden-cap",
  silver: "silver-cap",
});

export const API_TO_STOPPER = Object.freeze({
  "classic-cork": "cork",
  "golden-cap": "gold",
  "silver-cap": "silver",
});

export const DECORATION_TO_API = Object.freeze({
  stars: "golden-stars",
  ribbons: "small-ribbons",
  sparkles: "floating-sparkles",
  confetti: "new-year-confetti",
  minimal: "minimalist",
});

export const API_TO_DECORATION = Object.freeze({
  "golden-stars": "stars",
  "small-ribbons": "ribbons",
  "floating-sparkles": "sparkles",
  "new-year-confetti": "confetti",
  minimalist: "minimal",
});

export const BACKGROUND_TO_API = Object.freeze({
  midnight: "midnight-ocean",
  starlit: "starlit-sky",
  golden: "golden-celebration",
  moonlit: "moonlit-waves",
});

export const API_TO_BACKGROUND = Object.freeze({
  "midnight-ocean": "midnight",
  "starlit-sky": "starlit",
  "golden-celebration": "golden",
  "moonlit-waves": "moonlit",
});

export const VISIBILITY_OPTIONS = Object.freeze(["owner-only", "link-access"]);

export const INTERNAL_DEFAULTS = Object.freeze({
  color: "ocean",
  stopper: "gold",
  decoration: "stars",
  atmosphere: "midnight",
});

export function isValidBottleId(value) {
  return typeof value === "string" && BOTTLE_ID_PATTERN.test(value);
}

export function toApiAppearance(source = {}) {
  return {
    color: COLOR_TO_API[source.color] ?? "ocean-blue",
    stopper: STOPPER_TO_API[source.stopper] ?? "golden-cap",
    decoration: DECORATION_TO_API[source.decoration] ?? "golden-stars",
    background: BACKGROUND_TO_API[source.atmosphere] ?? "midnight-ocean",
  };
}

export function normalizeBottleFromApi(apiBottle) {
  const source = apiBottle && typeof apiBottle === "object" ? apiBottle : {};
  const appearance =
    source.appearance && typeof source.appearance === "object" ? source.appearance : {};
  const hasNote = Object.prototype.hasOwnProperty.call(source, "note");
  const note = typeof source.note === "string" ? source.note : "";
  const messageVisibility =
    source.messageVisibility === "link-access" ? "link-access" : "owner-only";
  const rawCount = Number(source.messageCount);
  const messageCount =
    Number.isFinite(rawCount) && rawCount >= 0 ? Math.floor(rawCount) : 0;

  return {
    id: typeof source.id === "string" ? source.id : "",
    ownerName: typeof source.ownerName === "string" ? source.ownerName : "",
    title: typeof source.title === "string" ? source.title : "",
    note,
    noteVisible: hasNote,
    color: API_TO_COLOR[appearance.color] ?? INTERNAL_DEFAULTS.color,
    stopper: API_TO_STOPPER[appearance.stopper] ?? INTERNAL_DEFAULTS.stopper,
    decoration:
      API_TO_DECORATION[appearance.decoration] ?? INTERNAL_DEFAULTS.decoration,
    atmosphere:
      API_TO_BACKGROUND[appearance.background] ?? INTERNAL_DEFAULTS.atmosphere,
    messageVisibility,
    acceptingMessages: source.acceptingMessages !== false,
    messageCount,
    createdAt: typeof source.createdAt === "string" ? source.createdAt : "",
    updatedAt: typeof source.updatedAt === "string" ? source.updatedAt : "",
    isReal: true,
  };
}

export function getVisibilityLabel(visibility) {
  return visibility === "link-access" ? "Anyone With the Link" : "Only Me";
}

export function getVisibilityDescription(visibility) {
  return visibility === "link-access"
    ? "Anyone who has your bottle link can read its messages."
    : "Your received wishes are visible only to you.";
}

export function getVisibilityShortLabel(visibility) {
  return visibility === "link-access" ? "Shared link" : "Private";
}

export function getApiVisibility(value) {
  return value === "link-access" ? "link-access" : "owner-only";
}
