export const DEMO_ORIGIN = "https://wavely.example";
export const DEMO_BOTTLE_ID = "WavelyDemo2027AA";

export const BOTTLE_COLORS = Object.freeze([
  {
    id: "crystal",
    name: "Crystal Clear",
    description: "Clear glass with a soft moonlit edge.",
    swatch: "#EAF2F8",
  },
  {
    id: "ocean",
    name: "Ocean Blue",
    description: "Deep water blue with a bright rim.",
    swatch: "#174867",
  },
  {
    id: "midnight",
    name: "Midnight Blue",
    description: "Dark navy glass for a quiet night.",
    swatch: "#102B46",
  },
  {
    id: "champagne",
    name: "Champagne Gold",
    description: "Warm golden glass for a festive toast.",
    swatch: "#D9B46A",
  },
  {
    id: "frosted",
    name: "Frosted Glass",
    description: "Soft, misted glass with a pale glow.",
    swatch: "#D7E6F0",
  },
]);

export const STOPPERS = Object.freeze([
  { id: "cork", name: "Classic Cork", description: "Warm and timeless." },
  { id: "gold", name: "Golden Cap", description: "A little midnight sparkle." },
  { id: "silver", name: "Silver Cap", description: "Cool, quiet shine." },
]);

export const DECORATIONS = Object.freeze([
  {
    id: "stars",
    name: "Golden Stars",
    description: "Small stars gathered around the glass.",
  },
  {
    id: "ribbons",
    name: "Small Ribbons",
    description: "Delicate ribbons tied with care.",
  },
  {
    id: "sparkles",
    name: "Floating Sparkles",
    description: "Soft points of light in the air.",
  },
  {
    id: "confetti",
    name: "New Year Confetti",
    description: "Tiny pieces of celebration.",
  },
  {
    id: "minimal",
    name: "Minimalist",
    description: "Just the bottle and the sea.",
  },
]);

export const ATMOSPHERES = Object.freeze([
  {
    id: "midnight",
    name: "Midnight Ocean",
    description: "A moonlit sea under a quiet sky.",
  },
  {
    id: "starlit",
    name: "Starlit Sky",
    description: "A wide sky full of small lights.",
  },
  {
    id: "golden",
    name: "Golden Celebration",
    description: "Warm fireworks and champagne light.",
  },
  {
    id: "moonlit",
    name: "Moonlit Waves",
    description: "A bright moon and slow reflections.",
  },
]);

export const NOTE_STYLES = Object.freeze([
  {
    id: "classic",
    name: "Classic Paper",
    description: "Cream paper, navy ink, gold seal.",
  },
  {
    id: "midnight",
    name: "Midnight Blue",
    description: "Deep blue paper with moonlight ink.",
  },
  {
    id: "champagne",
    name: "Champagne Gold",
    description: "Warm gold paper for a festive note.",
  },
  {
    id: "starlight",
    name: "Starlight",
    description: "Pale paper with a soft starry glow.",
  },
  {
    id: "ocean",
    name: "Ocean Mist",
    description: "Cool blue paper with a sea-glass feel.",
  },
]);

export const CATEGORIES = Object.freeze([
  { id: "new-beginnings", name: "New Beginnings" },
  { id: "thank-you-2026", name: "Thank You, 2026" },
  { id: "dreams-wishes", name: "Dreams and Wishes" },
  { id: "love-friendship", name: "Love and Friendship" },
  { id: "encouragement", name: "Words of Encouragement" },
  { id: "dear-stranger", name: "Dear Stranger" },
  { id: "random-thoughts", name: "Random Thoughts" },
]);

export const DEFAULT_BOTTLE = Object.freeze({
  id: DEMO_BOTTLE_ID,
  ownerName: "Maya",
  title: "A Bottle of Little Hopes",
  intro:
    "A small collection of wishes for the year ahead. Leave a note, and thank you for being part of my 2027.",
  color: "ocean",
  stopper: "gold",
  decoration: "stars",
  atmosphere: "midnight",
  paused: false,
  showWishCount: true,
  createdAt: "2026-12-28T09:00:00.000Z",
  isDemo: true,
});

export const DEFAULT_DRAFT = Object.freeze({
  ownerName: "",
  title: "",
  intro: "",
  color: "ocean",
  stopper: "gold",
  decoration: "stars",
  atmosphere: "midnight",
});

export const SAMPLE_MESSAGES = Object.freeze([
  {
    id: "sample-1",
    senderName: "Elena",
    content:
      "May your 2027 be full of slow mornings, brave beginnings, and people who make you feel at home.",
    category: "new-beginnings",
    noteStyle: "classic",
    receivedAt: "2026-12-28T08:42:00.000Z",
    read: false,
    saved: true,
  },
  {
    id: "sample-2",
    senderName: "Noah",
    content:
      "Thank you for the laughter, the late-night talks, and for always knowing when to send the perfect playlist. Here's to more of all of it.",
    category: "thank-you-2026",
    noteStyle: "midnight",
    receivedAt: "2026-12-28T07:15:00.000Z",
    read: false,
    saved: false,
  },
  {
    id: "sample-3",
    senderName: "Priya",
    content:
      "I hope this year brings you the kind of luck that feels like quiet confidence - and maybe a window seat on every flight.",
    category: "dreams-wishes",
    noteStyle: "champagne",
    receivedAt: "2026-12-27T19:20:00.000Z",
    read: true,
    saved: true,
  },
  {
    id: "sample-4",
    senderName: "Theo",
    content:
      "To one of my favorite people: may we keep finding reasons to celebrate the ordinary days. Happy 2027.",
    category: "love-friendship",
    noteStyle: "starlight",
    receivedAt: "2026-12-27T15:05:00.000Z",
    read: true,
    saved: false,
  },
  {
    id: "sample-5",
    senderName: "Amara",
    content:
      "You are braver than you think and closer than you feel. Keep going - good things are already on their way.",
    category: "encouragement",
    noteStyle: "ocean",
    receivedAt: "2026-12-26T21:48:00.000Z",
    read: false,
    saved: false,
  },
  {
    id: "sample-6",
    senderName: "A stranger on the internet",
    content:
      "I hope your year is gentler than the last, and that at least one impossible thing becomes ordinary.",
    category: "dear-stranger",
    noteStyle: "classic",
    receivedAt: "2026-12-26T11:30:00.000Z",
    read: true,
    saved: false,
  },
  {
    id: "sample-7",
    senderName: "Luca",
    content:
      "A random thought: the best part of every year is the people you get to share the small moments with. Glad you're one of mine.",
    category: "random-thoughts",
    noteStyle: "midnight",
    receivedAt: "2026-12-25T18:12:00.000Z",
    read: true,
    saved: false,
  },
]);

function cloneMessage(message) {
  return { ...message };
}

export function createDefaultBottle() {
  return { ...DEFAULT_BOTTLE };
}

export function createSampleMessages() {
  return SAMPLE_MESSAGES.map(cloneMessage);
}

export function createDraftFromBottle(bottle) {
  return {
    ownerName: bottle?.ownerName ?? "",
    title: bottle?.title ?? "",
    intro: bottle?.intro ?? "",
    color: bottle?.color ?? DEFAULT_DRAFT.color,
    stopper: bottle?.stopper ?? DEFAULT_DRAFT.stopper,
    decoration: bottle?.decoration ?? DEFAULT_DRAFT.decoration,
    atmosphere: bottle?.atmosphere ?? DEFAULT_DRAFT.atmosphere,
  };
}

export function getOptionName(options, id, fallback = "") {
  return options.find((option) => option.id === id)?.name ?? fallback;
}

export function getCategoryName(id) {
  return getOptionName(CATEGORIES, id, "A New Year wish");
}

export function getNoteStyleName(id) {
  return getOptionName(NOTE_STYLES, id, "Classic Paper");
}

export function getBottleColorName(id) {
  return getOptionName(BOTTLE_COLORS, id, "Ocean Blue");
}

function createInitialState() {
  return {
    hasBottle: true,
    bottle: createDefaultBottle(),
    messages: createSampleMessages(),
    isNewDemo: false,
  };
}

let state = createInitialState();
const listeners = new Set();

function emit() {
  listeners.forEach((listener) => listener(state));
}

export function getState() {
  return state;
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function updateBottle(patch) {
  if (!state.hasBottle || !state.bottle) {
    return;
  }
  state = {
    ...state,
    bottle: { ...state.bottle, ...patch },
  };
  emit();
}

export function createBottleFromDraft(draft) {
  const bottle = {
    ...createDefaultBottle(),
    id: DEMO_BOTTLE_ID,
    ownerName: String(draft.ownerName ?? "").trim(),
    title: String(draft.title ?? "").trim(),
    intro: String(draft.intro ?? "").trim(),
    color: draft.color ?? DEFAULT_DRAFT.color,
    stopper: draft.stopper ?? DEFAULT_DRAFT.stopper,
    decoration: draft.decoration ?? DEFAULT_DRAFT.decoration,
    atmosphere: draft.atmosphere ?? DEFAULT_DRAFT.atmosphere,
    paused: false,
    showWishCount: true,
    createdAt: new Date().toISOString(),
    isDemo: true,
  };

  state = {
    hasBottle: true,
    bottle,
    messages: [],
    isNewDemo: true,
  };
  emit();
  return bottle;
}

export function loadSampleMessages() {
  if (!state.hasBottle) {
    return;
  }
  state = {
    ...state,
    messages: createSampleMessages(),
    isNewDemo: false,
  };
  emit();
}

export function addMessage({
  senderName,
  facebookUrl,
  instagramUrl,
  content,
  category,
  noteStyle,
  consent,
}) {
  if (!state.hasBottle) {
    return null;
  }

  const message = {
    id: `wish-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    senderName: String(senderName ?? "").trim(),
    facebookUrl: typeof facebookUrl === "string" ? facebookUrl.trim() : "",
    instagramUrl: typeof instagramUrl === "string" ? instagramUrl.trim() : "",
    content: String(content ?? "").trim(),
    category: category || CATEGORIES[0].id,
    noteStyle: noteStyle || NOTE_STYLES[0].id,
    consent: consent === true,
    receivedAt: new Date().toISOString(),
    read: false,
    saved: false,
  };

  state = {
    ...state,
    messages: [message, ...state.messages],
    isNewDemo: false,
  };
  emit();
  return message;
}

export function markMessageRead(id) {
  const target = state.messages.find((message) => message.id === id);
  if (!target || target.read) {
    return;
  }
  state = {
    ...state,
    messages: state.messages.map((message) =>
      message.id === id ? { ...message, read: true } : message,
    ),
  };
  emit();
}

export function toggleMessageSaved(id) {
  const target = state.messages.find((message) => message.id === id);
  if (!target) {
    return null;
  }
  const nextSaved = !target.saved;
  state = {
    ...state,
    messages: state.messages.map((message) =>
      message.id === id ? { ...message, saved: nextSaved } : message,
    ),
  };
  emit();
  return nextSaved;
}

export function removeMessage(id) {
  const exists = state.messages.some((message) => message.id === id);
  if (!exists) {
    return false;
  }
  state = {
    ...state,
    messages: state.messages.filter((message) => message.id !== id),
  };
  emit();
  return true;
}

export function setPaused(paused) {
  updateBottle({ paused: Boolean(paused) });
}

export function setShowWishCount(show) {
  updateBottle({ showWishCount: Boolean(show) });
}

export function deleteBottle() {
  state = {
    hasBottle: false,
    bottle: null,
    messages: [],
    isNewDemo: false,
  };
  emit();
}

export function resetDemo() {
  state = createInitialState();
  emit();
}

export function getMessageById(id) {
  return state.messages.find((message) => message.id === id) ?? null;
}

export function getStats(messages = state.messages) {
  return {
    total: messages.length,
    unread: messages.filter((message) => !message.read).length,
    saved: messages.filter((message) => message.saved).length,
  };
}
