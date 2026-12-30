import { createBottleArtwork, createStepArt } from "./art.js";

export const DEFAULT_SITE_URL = "https://wavely-offcl.vercel.app";

export const SOCIAL_FORMATS = Object.freeze([
  {
    id: "portrait",
    label: "Instagram Feed Portrait",
    shortLabel: "Portrait",
    width: 1080,
    height: 1350,
    fileSuffix: "instagram-feed-portrait-1080x1350",
  },
  {
    id: "story",
    label: "Instagram Story",
    shortLabel: "Story",
    width: 1080,
    height: 1920,
    fileSuffix: "instagram-story-1080x1920",
  },
  {
    id: "square",
    label: "Facebook Square Post",
    shortLabel: "Square",
    width: 1080,
    height: 1080,
    fileSuffix: "facebook-square-1080x1080",
  },
  {
    id: "landscape",
    label: "Facebook Landscape Post",
    shortLabel: "Landscape",
    width: 1200,
    height: 630,
    fileSuffix: "facebook-landscape-1200x630",
  },
]);

export const SOCIAL_DESIGNS = Object.freeze([
  {
    id: "introduction",
    number: "01",
    slug: "wavely-introduction",
    title: "WAVELY Introduction",
    purpose: "Introduce WAVELY to new audiences.",
    headlineLines: ["MEET", "WAVELY."],
    supporting: "A little bottle for your messages, wishes, and memories.",
    tagline: "Let your wishes find their way.",
    ctaLabel: "",
    captions: {
      facebook:
        "Some words are meant to be kept. WAVELY is a little message bottle for the wishes, memories, and thoughts you want to hold close - and share with the people who matter. Create your own New Year 2027 bottle and let your wishes find their way.",
      instagram:
        "A little bottle for your messages, wishes, and memories. Let your wishes find their way. ✨",
      cta: "Create your WAVELY bottle: https://wavely-offcl.vercel.app",
      hashtags:
        "#WAVELY #NewYear2027 #MessageBottle #WishesFor2027 #DigitalKeepsake #LetYourWishesFindTheirWay",
    },
  },
  {
    id: "new-year",
    number: "02",
    slug: "new-year-announcement",
    title: "New Year Announcement",
    purpose: "Promote the New Year 2027 edition.",
    headlineLines: ["A NEW YEAR.", "A THOUSAND WISHES."],
    supporting:
      "Create your own bottle and collect little messages from the people who matter.",
    tagline: "Let your wishes find their way.",
    ctaLabel: "",
    captions: {
      facebook:
        "A new year. A thousand wishes. Create your own WAVELY bottle, invite the people you love to leave a message, and begin 2027 with something worth keeping. No accounts. No feeds. Just wishes.",
      instagram:
        "A new year. A thousand wishes. ✨ Create your own bottle and collect little messages from the people who matter.",
      cta: "Start your 2027 bottle: https://wavely-offcl.vercel.app",
      hashtags: "#WAVELY #NewYear2027 #Wishes #MessageBottle #Keepsake #2027",
    },
  },
  {
    id: "how-it-works",
    number: "03",
    slug: "how-wavely-works",
    title: "How WAVELY Works",
    purpose: "Explain how WAVELY works.",
    headlineLines: ["THREE STEPS.", "COUNTLESS MEMORIES."],
    supporting:
      "A few clicks to create it. One link to share it. A room full of wishes to keep.",
    tagline: "Let your wishes find their way.",
    ctaLabel: "",
    steps: [
      {
        number: "01",
        art: "create",
        title: "Create Your Bottle",
        description: "Customize your own personal message bottle.",
      },
      {
        number: "02",
        art: "share",
        title: "Share Your Link",
        description: "Invite friends and loved ones to leave something meaningful.",
      },
      {
        number: "03",
        art: "receive",
        title: "Receive Their Wishes",
        description: "Open your bottle and discover their messages.",
      },
    ],
    captions: {
      facebook:
        "Three steps. Countless memories. Create and customize your own bottle, share one link with the people you love, then open your bottle to discover their wishes. Simple by design, personal by nature.",
      instagram:
        "Three steps. Countless memories. 01 Create your bottle. 02 Share your link. 03 Receive their wishes. ✨",
      cta: "Make your bottle in a few clicks: https://wavely-offcl.vercel.app",
      hashtags: "#WAVELY #HowItWorks #NewYear2027 #MessageBottle #DigitalKeepsake #Wishes",
    },
  },
  {
    id: "message-invitation",
    number: "04",
    slug: "message-invitation",
    title: "Message Invitation",
    purpose: "Encourage people to participate.",
    headlineLines: ["LEAVE A LITTLE", "SOMETHING."],
    supporting:
      "A wish, a memory, a piece of advice, or something you've always wanted to say.",
    tagline: "Your words might become someone's favorite memory.",
    ctaLabel: "",
    captions: {
      facebook:
        "A wish, a memory, a piece of advice, or something you've always wanted to say. Some words are worth putting in a bottle. Leave a little something for someone who matters - your words might become their favorite memory.",
      instagram:
        "A wish, a memory, or something you've always wanted to say. Your words might become someone's favorite memory. ✨",
      cta: "Leave a wish in a WAVELY bottle: https://wavely-offcl.vercel.app",
      hashtags: "#WAVELY #LeaveAWish #NewYear2027 #WordsMatter #MessageBottle #Keepsake",
    },
  },
  {
    id: "personal-bottle",
    number: "05",
    slug: "personal-bottle-showcase",
    title: "Personal Bottle Showcase",
    purpose: "Showcase an individual's personalized WAVELY bottle.",
    headlineLines: ["THE PERSON", "I'M BECOMING."],
    supporting: "Every little message becomes part of my journey.",
    tagline: "Let your wishes find their way.",
    ctaLabel: "",
    captions: {
      facebook:
        "The person I'm becoming. Every little message becomes part of my journey. This is my WAVELY 2027 bottle - a small place for the words I want to carry into the new year.",
      instagram:
        "The person I'm becoming. Every little message becomes part of my journey. ✨",
      cta: "Create your own 2027 bottle: https://wavely-offcl.vercel.app",
      hashtags:
        "#WAVELY #NewYear2027 #PersonalBottle #WishesFor2027 #Keepsake #LetYourWishesFindTheirWay",
    },
  },
  {
    id: "call-to-action",
    number: "06",
    slug: "wavely-call-to-action",
    title: "WAVELY Call to Action",
    purpose: "Drive visitors to the live WAVELY website.",
    headlineLines: ["YOUR WORDS", "BELONG HERE."],
    supporting:
      "Create your bottle. Share your story. Collect your memories.",
    tagline: "Let your wishes find their way.",
    ctaLabel: "CREATE YOUR WAVELY BOTTLE.",
    captions: {
      facebook:
        "Your words belong here. Create your bottle, share your story, and collect the little messages that become memories. WAVELY 2027 is ready for you - no accounts, no feeds, just wishes.",
      instagram:
        "Your words belong here. Create your bottle. Share your story. Collect your memories. ✨",
      cta: "Create your WAVELY bottle: https://wavely-offcl.vercel.app",
      hashtags:
        "#WAVELY #NewYear2027 #CreateYourBottle #LetYourWishesFindTheirWay #MessageBottle #Wishes",
    },
  },
]);

const COLORS = Object.freeze({
  midnight: "#071A33",
  deep: "#102B46",
  ocean: "#174867",
  gold: "#D9B46A",
  goldLight: "#F6E7C4",
  goldDeep: "#9C7735",
  light: "#EAF2F8",
  muted: "#91A9BD",
  white: "#FFFFFF",
});

const BOTTLE_COLOR_NAMES = Object.freeze({
  crystal: "Crystal Clear",
  ocean: "Ocean Blue",
  midnight: "Midnight Blue",
  champagne: "Champagne Gold",
  frosted: "Frosted Glass",
});

const STOPPER_NAMES = Object.freeze({
  cork: "Classic Cork",
  gold: "Golden Cap",
  silver: "Silver Cap",
});

const DECORATION_NAMES = Object.freeze({
  stars: "Golden Stars",
  ribbons: "Small Ribbons",
  sparkles: "Floating Sparkles",
  confetti: "New Year Confetti",
  minimal: "Minimalist",
});

const APPEARANCE_SETS = Object.freeze({
  color: new Set(Object.keys(BOTTLE_COLOR_NAMES)),
  stopper: new Set(Object.keys(STOPPER_NAMES)),
  decoration: new Set(Object.keys(DECORATION_NAMES)),
  atmosphere: new Set(["midnight", "starlit", "golden", "moonlit"]),
});

const DEFAULT_APPEARANCE = Object.freeze({
  color: "midnight",
  stopper: "gold",
  decoration: "stars",
  atmosphere: "moonlit",
});

export function getSocialDesign(designId) {
  return SOCIAL_DESIGNS.find((design) => design.id === designId) ?? SOCIAL_DESIGNS[0];
}

export function getSocialFormat(formatId) {
  return SOCIAL_FORMATS.find((format) => format.id === formatId) ?? SOCIAL_FORMATS[0];
}

export function socialGraphicFilename(designId, formatId, extension = "png") {
  const design = getSocialDesign(designId);
  const format = getSocialFormat(formatId);
  return `${design.slug}-${format.fileSuffix}.${extension}`;
}

export function escapeXml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };
    return entities[character];
  });
}

export function sanitizeSocialText(value, maxLength = 180) {
  const clean = String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return Array.from(clean).slice(0, maxLength).join("");
}

export function sanitizeSocialUrl(value, fallback = DEFAULT_SITE_URL) {
  const raw = String(value ?? "").trim();
  if (!raw) {
    return fallback;
  }
  let candidate = raw;
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(candidate)) {
    candidate = `https://${candidate}`;
  }
  try {
    const url = new URL(candidate);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return fallback;
    }
    if (candidate.length > 200) {
      return fallback;
    }
    url.hash = "";
    const path = url.pathname === "/" ? "" : url.pathname.replace(/\/+$/, "");
    return `${url.origin}${path}${url.search}`;
  } catch {
    return fallback;
  }
}

export function sanitizeSocialAppearance(appearance = {}) {
  return {
    color: APPEARANCE_SETS.color.has(appearance.color) ? appearance.color : DEFAULT_APPEARANCE.color,
    stopper: APPEARANCE_SETS.stopper.has(appearance.stopper) ? appearance.stopper : DEFAULT_APPEARANCE.stopper,
    decoration: APPEARANCE_SETS.decoration.has(appearance.decoration)
      ? appearance.decoration
      : DEFAULT_APPEARANCE.decoration,
    atmosphere: APPEARANCE_SETS.atmosphere.has(appearance.atmosphere)
      ? appearance.atmosphere
      : DEFAULT_APPEARANCE.atmosphere,
  };
}

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function sparkle(x, y, size, color, opacity = 1) {
  const cx = Number(x);
  const cy = Number(y);
  const s = Number(size);
  const inner = s * 0.28;
  return `<path d="M ${cx} ${cy - s} L ${cx + inner} ${cy - inner} L ${cx + s} ${cy} L ${cx + inner} ${cy + inner} L ${cx} ${cy + s} L ${cx - inner} ${cy + inner} L ${cx - s} ${cy} L ${cx - inner} ${cy - inner} Z" fill="${color}" opacity="${opacity}"/>`;
}

function fitFontSize(text, maxWidth, preferred, min = 16, factor = 0.56) {
  const length = Math.max(1, Array.from(String(text ?? "")).length);
  const fit = Math.floor(maxWidth / (length * factor));
  return Math.max(min, Math.min(preferred, fit));
}

function wrapText(text, maxChars, maxLines = 6) {
  const clean = sanitizeSocialText(text, 420);
  if (!clean) {
    return [];
  }
  const words = clean.split(" ");
  const lines = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) {
    lines.push(current);
  }
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = `${kept[maxLines - 1].slice(0, Math.max(4, maxChars - 1)).trim()}…`;
    return kept;
  }
  return lines;
}

function splitIntoTwoLines(text, maxChars) {
  const clean = sanitizeSocialText(text, 80).toUpperCase();
  if (!clean) {
    return ["", ""];
  }
  if (clean.length <= maxChars) {
    return [clean, ""];
  }
  const words = clean.split(" ");
  let best = null;
  let bestDiff = Infinity;
  for (let index = 1; index < words.length; index += 1) {
    const first = words.slice(0, index).join(" ");
    const second = words.slice(index).join(" ");
    if (first.length <= maxChars && second.length <= maxChars) {
      const diff = Math.abs(first.length - second.length);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = [first, second];
      }
    }
  }
  return best ?? [clean, ""];
}

function fontFamily(kind) {
  return kind === "display"
    ? "Fraunces, Georgia, serif"
    : "'Instrument Sans', 'Segoe UI', sans-serif";
}

function textLine({
  x,
  y,
  text,
  size = 28,
  fill = COLORS.light,
  weight = 400,
  italic = false,
  family = "body",
  anchor = "start",
  spacing = 0,
  opacity = 1,
  maxWidth = null,
  minSize = 14,
  factor = 0.56,
}) {
  const value = String(text ?? "");
  if (!value) {
    return "";
  }
  const fontSize = maxWidth ? fitFontSize(value, maxWidth, size, minSize, factor) : size;
  const textAnchor = anchor === "center" ? "middle" : anchor;
  return `<text x="${x}" y="${y}" font-family="${fontFamily(family)}" font-size="${fontSize}" font-weight="${weight}"${italic ? ' font-style="italic"' : ""} fill="${fill}" text-anchor="${textAnchor}"${spacing ? ` letter-spacing="${spacing}"` : ""}${opacity !== 1 ? ` opacity="${opacity}"` : ""}>${escapeXml(value)}</text>`;
}

function paragraph({
  x,
  y,
  text,
  size = 28,
  lineHeight = Math.round(size * 1.42),
  maxWidth = 760,
  fill = COLORS.light,
  opacity = 0.86,
  weight = 400,
  anchor = "start",
  maxLines = 4,
  maxChars = null,
}) {
  const chars = maxChars ?? Math.max(14, Math.floor(maxWidth / (size * 0.52)));
  const lines = wrapText(text, chars, maxLines);
  return lines
    .map((line, index) =>
      textLine({
        x,
        y: y + index * lineHeight,
        text: line,
        size,
        fill,
        weight,
        anchor,
        opacity,
      }),
    )
    .join("");
}

function headlineLine({
  uid,
  x,
  y,
  text,
  size,
  maxWidth,
  minSize = 36,
  anchor = "center",
  variant = "light",
}) {
  const clean = sanitizeSocialText(text, 80).toUpperCase();
  if (!clean) {
    return "";
  }
  const fill = variant === "gold" ? `url(#${uid}-gold)` : COLORS.light;
  return textLine({
    x,
    y,
    text: clean,
    size: fitFontSize(clean, maxWidth, size, minSize, 0.58),
    fill,
    weight: 500,
    italic: variant === "gold",
    family: "display",
    anchor,
    spacing: -1.5,
  });
}

function brandLockup({ x, y, scale = 1, align = "center", accent = COLORS.gold }) {
  const width = 182 * scale;
  const left = align === "center" ? x - width / 2 : x;
  return `<g transform="translate(${left.toFixed(1)} ${y}) scale(${scale})" aria-hidden="true">
    <g transform="translate(19 19) scale(1.16) translate(-16 -16)">
      <circle cx="16" cy="16" r="15" fill="none" stroke="${accent}" stroke-opacity=".55"/>
      <path d="M3.8 19.4c3.1-3.5 6.2-3.5 9.3 0s6.2 3.5 9.3 0 4.6-2.3 4.6-2.3" fill="none" stroke="${COLORS.light}" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M5.8 24.2c2.5-2.5 5-2.5 7.5 0s5 2.5 7.5 0 3.8-1.7 3.8-1.7" fill="none" stroke="${COLORS.light}" stroke-width="1.5" stroke-linecap="round" opacity=".65"/>
      <path d="M16 4.6l1.6 4.2 4.2 1.6-4.2 1.6L16 16.2l-1.6-4.2L10.2 10.4l4.2-1.6z" fill="${accent}"/>
    </g>
    <text x="49" y="19" font-family="'Instrument Sans', 'Segoe UI', sans-serif" font-size="24" font-weight="600" fill="${COLORS.light}" letter-spacing="5.5">WAVELY</text>
    <text x="50" y="37" font-family="'Instrument Sans', 'Segoe UI', sans-serif" font-size="10.5" font-weight="600" fill="${accent}" letter-spacing="3.4">NEW YEAR 2027</text>
  </g>`;
}

function stars(width, height, seed = 2027, count = 90, maxY = null) {
  const random = seededRandom(seed);
  const limitY = maxY ?? height * 0.82;
  const parts = [];
  for (let index = 0; index < count; index += 1) {
    const x = (random() * width).toFixed(1);
    const y = (random() * limitY).toFixed(1);
    const radius = (0.8 + random() * 2.1).toFixed(1);
    const opacity = (0.16 + random() * 0.48).toFixed(2);
    const fill = index % 7 === 0 ? COLORS.gold : COLORS.light;
    parts.push(`<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}" opacity="${opacity}"/>`);
  }
  for (let index = 0; index < Math.max(3, Math.round(count / 18)); index += 1) {
    const x = random() * width;
    const y = random() * limitY * 0.75;
    const size = 4 + random() * 7;
    parts.push(sparkle(x.toFixed(1), y.toFixed(1), size.toFixed(1), index % 2 ? COLORS.gold : COLORS.light, (0.35 + random() * 0.45).toFixed(2)));
  }
  return parts.join("");
}

function firework({ cx, cy, radius = 90, rays = 18, color = COLORS.gold, opacity = 0.7 }) {
  const parts = [];
  const offset = (rays % 2) * 0.12;
  for (let index = 0; index < rays; index += 1) {
    const angle = (index / rays) * Math.PI * 2 + offset;
    const inner = radius * (0.22 + (index % 3) * 0.05);
    const outer = radius * (0.74 + (index % 4) * 0.06);
    const x1 = (cx + Math.cos(angle) * inner).toFixed(1);
    const y1 = (cy + Math.sin(angle) * inner).toFixed(1);
    const x2 = (cx + Math.cos(angle) * outer).toFixed(1);
    const y2 = (cy + Math.sin(angle) * outer).toFixed(1);
    const dotX = (cx + Math.cos(angle) * (outer + 5)).toFixed(1);
    const dotY = (cy + Math.sin(angle) * (outer + 5)).toFixed(1);
    parts.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${index % 3 === 0 ? 1.8 : 1.1}" stroke-linecap="round" opacity="${opacity}"/>`);
    if (index % 2 === 0) {
      parts.push(`<circle cx="${dotX}" cy="${dotY}" r="${index % 4 === 0 ? 2.2 : 1.4}" fill="${color}" opacity="${opacity}"/>`);
    }
  }
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${Math.max(2.4, radius * 0.055)}" fill="${color}" opacity="${opacity}"/>`);
  return `<g>${parts.join("")}</g>`;
}

function wavePath(width, height, y, amplitude, segments = 5) {
  const startX = -80;
  const endX = width + 80;
  const step = (endX - startX) / segments;
  let path = `M ${startX} ${y}`;
  for (let index = 0; index < segments; index += 1) {
    const x1 = startX + step * index;
    const x2 = x1 + step;
    const direction = index % 2 === 0 ? -1 : 1;
    const c1x = x1 + step * 0.33;
    const c2x = x1 + step * 0.66;
    path += ` C ${c1x.toFixed(1)} ${(y + direction * amplitude).toFixed(1)}, ${c2x.toFixed(1)} ${(y + direction * amplitude).toFixed(1)}, ${x2.toFixed(1)} ${y}`;
  }
  path += ` L ${endX} ${height + 24} L ${startX} ${height + 24} Z`;
  return path;
}

function oceanWaves({ uid, width, height, baseY, variant = "midnight" }) {
  const y = baseY ?? height * 0.8;
  const back = wavePath(width, height, y, 24, 5);
  const mid = wavePath(width, height, y + 32, 20, 4);
  const front = wavePath(width, height, y + 86, 26, 5);
  const goldTint = variant === "golden";
  return `<g aria-hidden="true">
    <path d="${back}" fill="url(#${uid}-wave-back)"/>
    <path d="${mid}" fill="${COLORS.deep}" opacity="${goldTint ? 0.7 : 0.76}"/>
    <path d="${front}" fill="url(#${uid}-wave-front)"/>
    <g fill="none" stroke="${COLORS.light}" stroke-linecap="round" opacity=".18">
      <path d="M ${width * 0.08} ${y + 48} C ${width * 0.17} ${y + 34} ${width * 0.25} ${y + 56} ${width * 0.34} ${y + 44}" stroke-width="1.6"/>
      <path d="M ${width * 0.62} ${y + 74} C ${width * 0.72} ${y + 60} ${width * 0.82} ${y + 82} ${width * 0.92} ${y + 66}" stroke-width="1.4"/>
    </g>
    <g opacity=".55">
      ${Array.from({ length: 5 }, (_, index) => {
        const rx = 42 - index * 5;
        return `<ellipse cx="${width * 0.5}" cy="${y + 46 + index * 20}" rx="${rx}" ry="${3.4 - index * 0.3}" fill="${index % 2 === 0 ? COLORS.light : COLORS.gold}" opacity="${(0.3 - index * 0.04).toFixed(2)}"/>`;
      }).join("")}
    </g>
  </g>`;
}

function commonDefs(uid) {
  return `<linearGradient id="${uid}-bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#061528"/>
      <stop offset=".38" stop-color="#0A2340"/>
      <stop offset=".72" stop-color="#102B46"/>
      <stop offset="1" stop-color="#051324"/>
    </linearGradient>
    <radialGradient id="${uid}-halo-gold" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#D9B46A" stop-opacity=".34"/>
      <stop offset=".48" stop-color="#D9B46A" stop-opacity=".12"/>
      <stop offset="1" stop-color="#D9B46A" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${uid}-halo-moon" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#EAF2F8" stop-opacity=".3"/>
      <stop offset=".45" stop-color="#EAF2F8" stop-opacity=".1"/>
      <stop offset="1" stop-color="#EAF2F8" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${uid}-moon-fill" cx="38%" cy="34%" r="70%">
      <stop offset="0" stop-color="#FFFFFF"/>
      <stop offset=".55" stop-color="#EAF2F8"/>
      <stop offset="1" stop-color="#B9CBD9"/>
    </radialGradient>
    <radialGradient id="${uid}-halo-ocean" cx="50%" cy="50%" r="50%">
      <stop offset="0" stop-color="#4E9BC7" stop-opacity=".32"/>
      <stop offset=".55" stop-color="#174867" stop-opacity=".16"/>
      <stop offset="1" stop-color="#071A33" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${uid}-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F8ECCD"/>
      <stop offset=".42" stop-color="#D9B46A"/>
      <stop offset="1" stop-color="#A27C3B"/>
    </linearGradient>
    <linearGradient id="${uid}-gold-soft" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#F6E7C4"/>
      <stop offset="1" stop-color="#D9B46A"/>
    </linearGradient>
    <linearGradient id="${uid}-glass" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#14385A" stop-opacity=".86"/>
      <stop offset="1" stop-color="#081D35" stop-opacity=".9"/>
    </linearGradient>
    <linearGradient id="${uid}-wave-back" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#174867" stop-opacity=".62"/>
      <stop offset="1" stop-color="#071A33" stop-opacity=".18"/>
    </linearGradient>
    <linearGradient id="${uid}-wave-front" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#102B46" stop-opacity=".92"/>
      <stop offset="1" stop-color="#041020" stop-opacity=".98"/>
    </linearGradient>
    <radialGradient id="${uid}-vignette" cx="50%" cy="44%" r="76%">
      <stop offset=".56" stop-color="#071A33" stop-opacity="0"/>
      <stop offset="1" stop-color="#020A15" stop-opacity=".58"/>
    </radialGradient>`;
}

function background({ uid, width, height, seed = 2027, starCount = 90, moon = null, goldGlow = null, oceanGlow = null, waveBase = null, variant = "midnight", fireworks = [], children = "" }) {
  const moonRadius = moon ? Math.max(14, Math.round(moon.r * 0.13)) : 0;
  const moonMarkup = moon
    ? `<circle cx="${moon.x}" cy="${moon.y}" r="${moon.r}" fill="url(#${uid}-halo-moon)"/>
       <circle cx="${moon.x}" cy="${moon.y}" r="${moonRadius}" fill="url(#${uid}-moon-fill)"/>
       <circle cx="${(moon.x - moonRadius * 0.32).toFixed(1)}" cy="${(moon.y - moonRadius * 0.32).toFixed(1)}" r="${(moonRadius * 0.18).toFixed(1)}" fill="#91A9BD" opacity=".16"/>
       <circle cx="${(moon.x + moonRadius * 0.32).toFixed(1)}" cy="${(moon.y + moonRadius * 0.3).toFixed(1)}" r="${(moonRadius * 0.12).toFixed(1)}" fill="#91A9BD" opacity=".14"/>
       <circle cx="${(moon.x + moonRadius * 0.26).toFixed(1)}" cy="${(moon.y - moonRadius * 0.4).toFixed(1)}" r="${(moonRadius * 0.07).toFixed(1)}" fill="#91A9BD" opacity=".12"/>`
    : "";
  const goldMarkup = goldGlow
    ? `<circle cx="${goldGlow.x}" cy="${goldGlow.y}" r="${goldGlow.r}" fill="url(#${uid}-halo-gold)"/>`
    : "";
  const oceanMarkup = oceanGlow
    ? `<circle cx="${oceanGlow.x}" cy="${oceanGlow.y}" r="${oceanGlow.r}" fill="url(#${uid}-halo-ocean)"/>`
    : "";
  return `<rect width="${width}" height="${height}" fill="url(#${uid}-bg)"/>
    ${oceanMarkup}
    ${goldMarkup}
    ${moonMarkup}
    <g aria-hidden="true">${stars(width, height, seed, starCount)}</g>
    ${fireworks.map((burst) => firework(burst)).join("")}
    ${children}
    ${oceanWaves({ uid, width, height, baseY: waveBase, variant })}
    <rect width="${width}" height="${height}" fill="url(#${uid}-vignette)"/>`;
}

function embedArtwork(svg, { x, y, width, height, crop = null }) {
  let output = svg.replace("<svg ", `<svg x="${x}" y="${y}" width="${width}" height="${height}" `);
  if (crop) {
    output = output.replace(/viewBox="[^"]+"/, `viewBox="${crop}"`);
  }
  return output;
}

function embedStepArt(kind, { x, y, width, height }) {
  const svg = createStepArt(kind);
  return svg.replace("<svg ", `<svg x="${x}" y="${y}" width="${width}" height="${height}" `);
}

function glassPanel(x, y, width, height, radius = 26, { strong = false } = {}) {
  return `<g>
    <rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" fill="${strong ? "#0D2B49" : "#0A223D"}" fill-opacity="${strong ? 0.9 : 0.76}" stroke="${COLORS.gold}" stroke-opacity=".34" stroke-width="1.5"/>
    <rect x="${x + 1}" y="${y + 1}" width="${width - 2}" height="${height * 0.42}" rx="${Math.max(0, radius - 1)}" fill="${COLORS.light}" fill-opacity=".025"/>
    <path d="M ${x + radius} ${y + 1} H ${x + width - radius}" stroke="${COLORS.goldLight}" stroke-opacity=".42" stroke-width="1.2"/>
  </g>`;
}

function linkPill({ uid, x, y, maxWidth, url, height = 48, fontSize = 20, align = "center" }) {
  const label = sanitizeSocialUrl(url);
  const fitted = fitFontSize(label, maxWidth - 56, fontSize, 14, 0.52);
  const width = Math.min(maxWidth, Math.max(260, Array.from(label).length * fitted * 0.52 + 64));
  const left = align === "center" ? x - width / 2 : align === "end" ? x - width : x;
  return `<g>
    <rect x="${left}" y="${y}" width="${width}" height="${height}" rx="${height / 2}" fill="#06182E" fill-opacity=".82" stroke="${COLORS.gold}" stroke-opacity=".55" stroke-width="1.4"/>
    <text x="${left + width / 2}" y="${y + height / 2 + fitted * 0.34}" font-family="'Instrument Sans', 'Segoe UI', sans-serif" font-size="${fitted}" font-weight="600" fill="${COLORS.light}" text-anchor="middle" letter-spacing=".2">${escapeXml(label)}</text>
  </g>`;
}

function ctaButton({ uid, x, y, width, height, label, align = "center" }) {
  const clean = sanitizeSocialText(label, 48).toUpperCase();
  const left = align === "center" ? x - width / 2 : x;
  const size = fitFontSize(clean, width - 64, height * 0.31, 18, 0.55);
  return `<g>
    <rect x="${left}" y="${y}" width="${width}" height="${height}" rx="${height / 2}" fill="url(#${uid}-button-gold)" stroke="${COLORS.goldLight}" stroke-opacity=".75" stroke-width="1.4"/>
    <rect x="${left + 10}" y="${y + 4}" width="${width - 20}" height="${height * 0.36}" rx="${height / 2}" fill="${COLORS.white}" fill-opacity=".16"/>
    <text x="${left + width / 2}" y="${y + height / 2 + size * 0.34}" font-family="'Instrument Sans', 'Segoe UI', sans-serif" font-size="${size}" font-weight="700" fill="${COLORS.midnight}" text-anchor="middle" letter-spacing="1.4">${escapeXml(clean)}</text>
  </g>`;
}

function buttonGoldDefs(uid) {
  return `<linearGradient id="${uid}-button-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F8ECCD"/>
      <stop offset=".5" stop-color="#D9B46A"/>
      <stop offset="1" stop-color="#C79A50"/>
    </linearGradient>`;
}

function floatingLetter({ x, y, scale = 1, rotation = -8, opacity = 1, accent = COLORS.gold }) {
  return `<g transform="translate(${x} ${y}) rotate(${rotation}) scale(${scale})" opacity="${opacity}">
    <rect x="-64" y="-44" width="128" height="88" rx="12" fill="#FFF4DA" stroke="${COLORS.goldLight}" stroke-opacity=".7" stroke-width="1.6"/>
    <path d="M -64 -32 L 0 12 L 64 -32" fill="none" stroke="${COLORS.gold}" stroke-opacity=".75" stroke-width="1.6"/>
    <path d="M -42 -8 H 34 M -42 8 H 24 M -42 24 H 10" stroke="${COLORS.midnight}" stroke-opacity=".5" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="40" cy="26" r="10" fill="${accent}" opacity=".85"/>
    <circle cx="0" cy="0" r="90" fill="${accent}" opacity=".08"/>
  </g>`;
}

function drawLinkBlock({ uid, x, y, width, align = "center", label, url, pillHeight = 48, pillFont = 20, labelSize = 13 }) {
  const anchor = align === "center" ? "middle" : "start";
  return `<g>
    ${textLine({ x, y, text: sanitizeSocialText(label, 40), size: labelSize, fill: COLORS.gold, weight: 600, anchor, spacing: 2.4 })}
    ${linkPill({ uid, x, y: y + 14, maxWidth: width, url, height: pillHeight, fontSize: pillFont, align })}
  </g>`;
}

function normalizedFields(design, fields = {}) {
  const defaults = design.headlineLines ?? ["", ""];
  return {
    headline1: sanitizeSocialText(fields.headline1 ?? defaults[0] ?? "", 60),
    headline2: sanitizeSocialText(fields.headline2 ?? defaults[1] ?? "", 60),
    supporting: sanitizeSocialText(fields.supporting ?? design.supporting ?? "", 220),
    tagline: sanitizeSocialText(fields.tagline ?? design.tagline ?? "", 140),
    ctaLabel: sanitizeSocialText(fields.ctaLabel ?? design.ctaLabel ?? "", 60),
    siteUrl: sanitizeSocialUrl(fields.siteUrl, DEFAULT_SITE_URL),
  };
}

function renderIntroduction({ uid, format, design, fields }) {
  const { width: w, height: h } = format;
  const f = normalizedFields(design, fields);
  const layout = format.id;
  if (layout === "landscape") {
    return `${background({
      uid,
      width: w,
      height: h,
      seed: 101,
      starCount: 58,
      goldGlow: { x: 880, y: 300, r: 280 },
      oceanGlow: { x: 880, y: 480, r: 300 },
      waveBase: 478,
    })}
    ${brandLockup({ x: 64, y: 58, scale: 0.92, align: "left" })}
    ${headlineLine({ uid, x: 64, y: 190, text: f.headline1, size: 68, maxWidth: 510, minSize: 44, anchor: "start" })}
    ${headlineLine({ uid, x: 64, y: 288, text: f.headline2, size: 104, maxWidth: 540, minSize: 52, anchor: "start", variant: "gold" })}
    ${paragraph({ x: 64, y: 344, text: f.supporting, size: 24, lineHeight: 33, maxWidth: 500, maxLines: 2, fill: COLORS.light, opacity: 0.82 })}
    ${textLine({ x: 64, y: 448, text: f.tagline, size: 30, fill: COLORS.gold, italic: true, family: "display", weight: 500, maxWidth: 500 })}
    ${drawLinkBlock({ uid, x: 64, y: 506, width: 500, align: "left", label: "CREATE YOUR OWN BOTTLE", url: f.siteUrl, pillHeight: 42, pillFont: 17, labelSize: 11 })}
    ${embedArtwork(createBottleArtwork({ layout: "hero", color: "crystal", stopper: "gold", decoration: "stars", atmosphere: "midnight", notes: [{ noteStyle: "classic" }, { noteStyle: "starlight" }], floatingNotes: true, glow: 0.7, decorative: true, idPrefix: `${uid}-bottle` }), { x: 612, y: 86, width: 560, height: 414 })}`;
  }
  const isStory = layout === "story";
  const isSquare = layout === "square";
  const brandY = isStory ? 254 : isSquare ? 62 : 76;
  const h1Y = isStory ? 398 : isSquare ? 182 : 228;
  const h2Y = isStory ? 536 : isSquare ? 288 : 360;
  const supportY = isStory ? 622 : isSquare ? 340 : 426;
  const art = isStory
    ? { x: 78, y: 738, width: 924, height: 683 }
    : isSquare
      ? { x: 196, y: 382, width: 688, height: 509 }
      : { x: 126, y: 498, width: 828, height: 612 };
  const taglineY = isStory ? 1512 : isSquare ? 932 : 1188;
  const linkY = isStory ? 1588 : isSquare ? 978 : 1234;
  return `${background({
    uid,
    width: w,
    height: h,
    seed: 101,
    starCount: isStory ? 110 : isSquare ? 76 : 96,
    goldGlow: { x: w * 0.76, y: h * 0.34, r: 290 },
    oceanGlow: { x: w * 0.5, y: h * 0.78, r: 400 },
    waveBase: isStory ? 1590 : isSquare ? 900 : 1130,
  })}
  ${brandLockup({ x: 540, y: brandY, scale: isSquare ? 0.9 : 1, align: "center" })}
  ${headlineLine({ uid, x: 540, y: h1Y, text: f.headline1, size: isStory ? 92 : isSquare ? 68 : 78, maxWidth: 920, minSize: 46 })}
  ${headlineLine({ uid, x: 540, y: h2Y, text: f.headline2, size: isStory ? 150 : isSquare ? 108 : 136, maxWidth: 920, minSize: 58, variant: "gold" })}
  ${paragraph({ x: 540, y: supportY, text: f.supporting, size: isStory ? 32 : isSquare ? 26 : 29, lineHeight: isStory ? 44 : isSquare ? 35 : 39, maxWidth: 760, maxLines: 2, anchor: "middle", opacity: 0.86 })}
  ${embedArtwork(createBottleArtwork({ layout: "hero", color: "crystal", stopper: "gold", decoration: "stars", atmosphere: "midnight", notes: [{ noteStyle: "classic" }, { noteStyle: "starlight" }], floatingNotes: true, glow: 0.72, decorative: true, idPrefix: `${uid}-bottle` }), art)}
  ${textLine({ x: 540, y: taglineY, text: f.tagline, size: isStory ? 42 : isSquare ? 30 : 38, fill: COLORS.gold, italic: true, family: "display", weight: 500, anchor: "middle", maxWidth: 880, minSize: 24 })}
  ${drawLinkBlock({ uid, x: 540, y: linkY, width: 860, align: "center", label: "CREATE YOUR OWN BOTTLE", url: f.siteUrl, pillHeight: isStory ? 56 : isSquare ? 46 : 50, pillFont: isStory ? 22 : isSquare ? 18 : 20, labelSize: isStory ? 14 : isSquare ? 11 : 12 })}`;
}

function renderNewYear({ uid, format, design, fields }) {
  const { width: w, height: h } = format;
  const f = normalizedFields(design, fields);
  const layout = format.id;
  if (layout === "landscape") {
    return `${background({
      uid,
      width: w,
      height: h,
      seed: 202,
      starCount: 70,
      goldGlow: { x: 870, y: 290, r: 310 },
      oceanGlow: { x: 870, y: 470, r: 280 },
      waveBase: 476,
      variant: "golden",
      fireworks: [
        { cx: 100, cy: 400, radius: 82, rays: 16, color: COLORS.gold, opacity: 0.45 },
        { cx: 560, cy: 110, radius: 72, rays: 14, color: COLORS.goldLight, opacity: 0.35 },
      ],
      children: `<text x="880" y="410" font-family="Fraunces, Georgia, serif" font-size="230" font-weight="500" fill="none" stroke="url(#${uid}-gold)" stroke-opacity=".2" text-anchor="middle" letter-spacing="-4">2027</text>`,
    })}
    ${brandLockup({ x: 64, y: 58, scale: 0.92, align: "left" })}
    ${headlineLine({ uid, x: 64, y: 176, text: f.headline1, size: 58, maxWidth: 500, minSize: 40, anchor: "start" })}
    ${headlineLine({ uid, x: 64, y: 238, text: splitIntoTwoLines(f.headline2, 13)[0], size: 56, maxWidth: 500, minSize: 38, anchor: "start" })}
    ${headlineLine({ uid, x: 64, y: 302, text: splitIntoTwoLines(f.headline2, 13)[1], size: 76, maxWidth: 500, minSize: 46, anchor: "start", variant: "gold" })}
    ${paragraph({ x: 64, y: 350, text: f.supporting, size: 21, lineHeight: 29, maxWidth: 470, maxLines: 2, opacity: 0.84 })}
    ${textLine({ x: 64, y: 455, text: f.tagline, size: 27, fill: COLORS.gold, italic: true, family: "display", weight: 500, maxWidth: 470 })}
    ${drawLinkBlock({ uid, x: 64, y: 510, width: 500, align: "left", label: "START YOUR 2027 BOTTLE", url: f.siteUrl, pillHeight: 42, pillFont: 17, labelSize: 11 })}
    ${embedArtwork(createBottleArtwork({ layout: "hero", color: "midnight", stopper: "gold", decoration: "stars", atmosphere: "golden", notes: [{ noteStyle: "classic" }, { noteStyle: "starlight" }, { noteStyle: "champagne" }], floatingNotes: true, glow: 0.86, decorative: true, idPrefix: `${uid}-bottle` }), { x: 610, y: 72, width: 560, height: 414 })}`;
  }
  const isStory = layout === "story";
  const isSquare = layout === "square";
  const brandY = isStory ? 254 : isSquare ? 62 : 76;
  const h1Y = isStory ? 392 : isSquare ? 178 : 230;
  const h2Y = isStory ? 512 : isSquare ? 270 : 344;
  const supportY = isStory ? 592 : isSquare ? 332 : 420;
  const art = isStory
    ? { x: 68, y: 696, width: 944, height: 698 }
    : isSquare
      ? { x: 206, y: 374, width: 668, height: 494 }
      : { x: 116, y: 486, width: 848, height: 627 };
  const watermarkY = isStory ? 1370 : isSquare ? 850 : 1090;
  const taglineY = isStory ? 1508 : isSquare ? 920 : 1194;
  const linkY = isStory ? 1582 : isSquare ? 966 : 1238;
  return `${background({
    uid,
    width: w,
    height: h,
    seed: 202,
    starCount: isStory ? 110 : isSquare ? 78 : 96,
    goldGlow: { x: 540, y: isStory ? 980 : h * 0.68, r: isStory ? 420 : 350 },
    oceanGlow: { x: 540, y: isStory ? 1420 : h * 0.8, r: 400 },
    waveBase: isStory ? 1590 : isSquare ? 900 : 1130,
    variant: "golden",
    fireworks: [
      { cx: 150, cy: isStory ? 720 : isSquare ? 430 : 520, radius: isStory ? 116 : 92, rays: 18, color: COLORS.gold, opacity: 0.58 },
      { cx: 930, cy: isStory ? 860 : isSquare ? 470 : 610, radius: isStory ? 96 : 80, rays: 16, color: COLORS.goldLight, opacity: 0.48 },
      { cx: 820, cy: isStory ? 1240 : isSquare ? 680 : 420, radius: isStory ? 76 : 62, rays: 14, color: COLORS.gold, opacity: 0.4 },
    ],
    children: `<text x="540" y="${watermarkY}" font-family="Fraunces, Georgia, serif" font-size="${isStory ? 280 : isSquare ? 200 : 236}" font-weight="500" fill="none" stroke="url(#${uid}-gold)" stroke-opacity=".18" text-anchor="middle" letter-spacing="-5">2027</text>`,
  })}
  ${brandLockup({ x: 540, y: brandY, scale: isSquare ? 0.9 : 1, align: "center" })}
  ${headlineLine({ uid, x: 540, y: h1Y, text: f.headline1, size: isStory ? 96 : isSquare ? 68 : 78, maxWidth: 920, minSize: 46 })}
  ${headlineLine({ uid, x: 540, y: h2Y, text: f.headline2, size: isStory ? 106 : isSquare ? 82 : 94, maxWidth: 920, minSize: 50, variant: "gold" })}
  ${paragraph({ x: 540, y: supportY, text: f.supporting, size: isStory ? 32 : isSquare ? 25 : 28, lineHeight: isStory ? 44 : isSquare ? 34 : 38, maxWidth: 780, maxLines: 2, anchor: "middle", opacity: 0.86 })}
  ${embedArtwork(createBottleArtwork({ layout: "hero", color: "midnight", stopper: "gold", decoration: "stars", atmosphere: "golden", notes: [{ noteStyle: "classic" }, { noteStyle: "starlight" }, { noteStyle: "champagne" }], floatingNotes: true, glow: 0.86, decorative: true, idPrefix: `${uid}-bottle` }), art)}
  ${textLine({ x: 540, y: taglineY, text: f.tagline, size: isStory ? 42 : isSquare ? 29 : 36, fill: COLORS.gold, italic: true, family: "display", weight: 500, anchor: "middle", maxWidth: 880, minSize: 24 })}
  ${drawLinkBlock({ uid, x: 540, y: linkY, width: 860, align: "center", label: "START YOUR 2027 BOTTLE", url: f.siteUrl, pillHeight: isStory ? 56 : isSquare ? 46 : 50, pillFont: isStory ? 22 : isSquare ? 18 : 20, labelSize: isStory ? 14 : isSquare ? 11 : 12 })}`;
}

function stepCard({ uid, x, y, width, height, step, layout }) {
  const compact = layout === "square";
  const landscape = layout === "landscape";
  if (landscape) {
    return `<g>
      ${glassPanel(x, y, width, height, 20)}
      ${textLine({ x: x + 22, y: y + 38, text: step.number, size: 26, fill: `url(#${uid}-gold)`, family: "display", italic: true, weight: 500 })}
      ${embedStepArt(step.art, { x: x + 88, y: y + 14, width: 174, height: 116 })}
      ${textLine({ x: x + 22, y: y + 168, text: step.title, size: 25, fill: COLORS.light, family: "display", weight: 500, maxWidth: width - 44, minSize: 19 })}
      ${paragraph({ x: x + 22, y: y + 198, text: step.description, size: 17, lineHeight: 23, maxWidth: width - 44, maxLines: 2, opacity: 0.78 })}
    </g>`;
  }
  const numberX = compact ? x + 38 : x + 52;
  const artX = compact ? x + 104 : x + 108;
  const artW = compact ? 148 : 196;
  const artH = Math.round(artW * (120 / 180));
  const artY = y + (height - artH) / 2;
  const dividerX = compact ? x + 286 : x + 352;
  const textX = dividerX + (compact ? 28 : 42);
  const titleSize = compact ? 29 : 36;
  const descSize = compact ? 19 : 23;
  const descY = compact ? y + 84 : y + 106;
  return `<g>
    ${glassPanel(x, y, width, height, compact ? 22 : 28)}
    ${textLine({ x: numberX, y: y + height / 2 + 10, text: step.number, size: compact ? 30 : 38, fill: `url(#${uid}-gold)`, family: "display", italic: true, weight: 500 })}
    ${embedStepArt(step.art, { x: artX, y: artY, width: artW, height: artH })}
    <path d="M ${dividerX} ${y + 32} V ${y + height - 32}" stroke="${COLORS.gold}" stroke-opacity=".28" stroke-width="1.3"/>
    ${textLine({ x: textX, y: y + (compact ? 58 : 76), text: step.title, size: titleSize, fill: COLORS.light, family: "display", weight: 500, maxWidth: width - (textX - x) - 30, minSize: 22 })}
    ${paragraph({ x: textX, y: descY, text: step.description, size: descSize, lineHeight: compact ? 26 : 31, maxWidth: width - (textX - x) - 30, maxLines: 2, opacity: 0.8 })}
  </g>`;
}

function renderHowItWorks({ uid, format, design, fields }) {
  const { width: w, height: h } = format;
  const f = normalizedFields(design, fields);
  const steps = design.steps ?? [];
  const layout = format.id;
  if (layout === "landscape") {
    const cardW = 350;
    const gap = 19;
    const startX = 56;
    const cardY = 254;
    return `${background({
      uid,
      width: w,
      height: h,
      seed: 303,
      starCount: 52,
      moon: { x: 1040, y: 92, r: 180 },
      goldGlow: { x: 600, y: 420, r: 280 },
      oceanGlow: { x: 600, y: 540, r: 300 },
      waveBase: 494,
    })}
    ${brandLockup({ x: 56, y: 44, scale: 0.78, align: "left" })}
    ${headlineLine({ uid, x: 56, y: 130, text: f.headline1, size: 46, maxWidth: 700, minSize: 30, anchor: "start" })}
    ${headlineLine({ uid, x: 56, y: 182, text: f.headline2, size: 46, maxWidth: 800, minSize: 30, anchor: "start", variant: "gold" })}
    ${textLine({ x: 56, y: 214, text: f.supporting, size: 17, fill: COLORS.light, opacity: 0.78, maxWidth: 850, minSize: 13 })}
    ${steps.map((step, index) => stepCard({ uid, x: startX + index * (cardW + gap), y: cardY, width: cardW, height: 244, step, layout })).join("")}
    ${textLine({ x: 56, y: 538, text: f.tagline, size: 24, fill: COLORS.gold, italic: true, family: "display", weight: 500, maxWidth: 520 })}
    ${linkPill({ uid, x: 1132, y: 516, maxWidth: 534, url: f.siteUrl, height: 38, fontSize: 15, align: "end" })}`;
  }
  const isStory = layout === "story";
  const isSquare = layout === "square";
  const brandY = isStory ? 254 : isSquare ? 62 : 76;
  const h1Y = isStory ? 398 : isSquare ? 174 : 226;
  const h2Y = isStory ? 510 : isSquare ? 258 : 332;
  const supportY = isStory ? 586 : isSquare ? 316 : 406;
  const cardsTop = isStory ? 666 : isSquare ? 348 : 468;
  const cardH = isStory ? 232 : isSquare ? 150 : 194;
  const cardGap = isStory ? 28 : isSquare ? 16 : 24;
  const cardX = isStory ? 84 : isSquare ? 72 : 80;
  const cardW = isStory ? 912 : isSquare ? 936 : 920;
  const taglineY = isStory ? 1512 : isSquare ? 900 : 1178;
  const linkY = isStory ? 1584 : isSquare ? 946 : 1222;
  return `${background({
    uid,
    width: w,
    height: h,
    seed: 303,
    starCount: isStory ? 104 : isSquare ? 70 : 88,
    moon: { x: w * 0.8, y: h * 0.13, r: isStory ? 210 : 190 },
    goldGlow: { x: 540, y: isStory ? 950 : h * 0.6, r: 350 },
    oceanGlow: { x: 540, y: isStory ? 1460 : h * 0.82, r: 400 },
    waveBase: isStory ? 1590 : isSquare ? 900 : 1130,
  })}
  ${brandLockup({ x: 540, y: brandY, scale: isSquare ? 0.9 : 1, align: "center" })}
  ${headlineLine({ uid, x: 540, y: h1Y, text: f.headline1, size: isStory ? 94 : isSquare ? 66 : 78, maxWidth: 920, minSize: 44 })}
  ${headlineLine({ uid, x: 540, y: h2Y, text: f.headline2, size: isStory ? 92 : isSquare ? 68 : 80, maxWidth: 920, minSize: 44, variant: "gold" })}
  ${paragraph({ x: 540, y: supportY, text: f.supporting, size: isStory ? 30 : isSquare ? 23 : 27, lineHeight: isStory ? 40 : isSquare ? 31 : 35, maxWidth: 820, maxLines: 2, anchor: "middle", opacity: 0.82 })}
  ${steps.map((step, index) => stepCard({ uid, x: cardX, y: cardsTop + index * (cardH + cardGap), width: cardW, height: cardH, step, layout })).join("")}
  ${textLine({ x: 540, y: taglineY, text: f.tagline, size: isStory ? 40 : isSquare ? 28 : 34, fill: COLORS.gold, italic: true, family: "display", weight: 500, anchor: "middle", maxWidth: 880, minSize: 22 })}
  ${drawLinkBlock({ uid, x: 540, y: linkY, width: 860, align: "center", label: "CREATE YOUR OWN BOTTLE", url: f.siteUrl, pillHeight: isStory ? 56 : isSquare ? 44 : 48, pillFont: isStory ? 22 : isSquare ? 18 : 19, labelSize: isStory ? 14 : isSquare ? 11 : 12 })}`;
}

function renderMessageInvitation({ uid, format, design, fields }) {
  const { width: w, height: h } = format;
  const f = normalizedFields(design, fields);
  const layout = format.id;
  const bottleOptions = {
    layout: "stage",
    color: "ocean",
    stopper: "gold",
    decoration: "stars",
    atmosphere: "midnight",
    notes: [{ noteStyle: "classic" }, { noteStyle: "classic" }, { noteStyle: "starlight" }, { noteStyle: "champagne" }],
    noteCount: 4,
    floatingNotes: true,
    glow: 0.92,
    decorative: true,
    idPrefix: `${uid}-bottle`,
  };
  if (layout === "landscape") {
    return `${background({
      uid,
      width: w,
      height: h,
      seed: 404,
      starCount: 60,
      goldGlow: { x: 850, y: 300, r: 300 },
      oceanGlow: { x: 850, y: 460, r: 300 },
      waveBase: 472,
    })}
    ${brandLockup({ x: 64, y: 58, scale: 0.92, align: "left" })}
    ${headlineLine({ uid, x: 64, y: 180, text: f.headline1, size: 58, maxWidth: 520, minSize: 38, anchor: "start" })}
    ${headlineLine({ uid, x: 64, y: 264, text: f.headline2, size: 82, maxWidth: 520, minSize: 46, anchor: "start", variant: "gold" })}
    ${paragraph({ x: 64, y: 314, text: f.supporting, size: 21, lineHeight: 29, maxWidth: 480, maxLines: 3, opacity: 0.84 })}
    ${textLine({ x: 64, y: 448, text: f.tagline, size: 24, fill: COLORS.gold, italic: true, family: "display", weight: 500, maxWidth: 500, minSize: 18 })}
    ${drawLinkBlock({ uid, x: 64, y: 502, width: 500, align: "left", label: "LEAVE A WISH", url: f.siteUrl, pillHeight: 42, pillFont: 17, labelSize: 11 })}
    ${embedArtwork(createBottleArtwork(bottleOptions), { x: 610, y: 56, width: 540, height: 540 })}
    ${floatingLetter({ x: 1108, y: 220, scale: 0.72, rotation: 12, opacity: 0.9 })}
    ${floatingLetter({ x: 642, y: 474, scale: 0.62, rotation: -12, opacity: 0.86 })}`;
  }
  const isStory = layout === "story";
  const isSquare = layout === "square";
  if (isSquare) {
    return `${background({
      uid,
      width: w,
      height: h,
      seed: 404,
      starCount: 72,
      goldGlow: { x: 760, y: 480, r: 300 },
      oceanGlow: { x: 760, y: 800, r: 360 },
      waveBase: 860,
    })}
    ${brandLockup({ x: 72, y: 62, scale: 0.9, align: "left" })}
    ${headlineLine({ uid, x: 72, y: 190, text: f.headline1, size: 58, maxWidth: 470, minSize: 36, anchor: "start" })}
    ${headlineLine({ uid, x: 72, y: 282, text: f.headline2, size: 84, maxWidth: 480, minSize: 46, anchor: "start", variant: "gold" })}
    ${paragraph({ x: 72, y: 336, text: f.supporting, size: 23, lineHeight: 32, maxWidth: 470, maxLines: 3, opacity: 0.84 })}
    ${embedArtwork(createBottleArtwork(bottleOptions), { x: 440, y: 190, width: 600, height: 600 })}
    ${floatingLetter({ x: 958, y: 404, scale: 0.62, rotation: 10, opacity: 0.9 })}
    ${floatingLetter({ x: 566, y: 690, scale: 0.58, rotation: -12, opacity: 0.85 })}
    ${textLine({ x: 540, y: 858, text: f.tagline, size: 30, fill: COLORS.gold, italic: true, family: "display", weight: 500, anchor: "middle", maxWidth: 880, minSize: 22 })}
    ${drawLinkBlock({ uid, x: 540, y: 906, width: 860, align: "center", label: "LEAVE A WISH", url: f.siteUrl, pillHeight: 46, pillFont: 18, labelSize: 11 })}`;
  }
  const brandY = isStory ? 254 : 76;
  const h1Y = isStory ? 396 : 224;
  const h2Y = isStory ? 524 : 332;
  const supportY = isStory ? 612 : 404;
  const art = isStory
    ? { x: 170, y: 716, width: 740, height: 740 }
    : { x: 180, y: 440, width: 720, height: 720 };
  const taglineY = isStory ? 1526 : 1178;
  const linkY = isStory ? 1588 : 1228;
  return `${background({
    uid,
    width: w,
    height: h,
    seed: 404,
    starCount: isStory ? 110 : 94,
    goldGlow: { x: 540, y: isStory ? 1080 : 820, r: isStory ? 400 : 340 },
    oceanGlow: { x: 540, y: isStory ? 1460 : 1120, r: 400 },
    waveBase: isStory ? 1590 : 1130,
  })}
  ${brandLockup({ x: 540, y: brandY, scale: 1, align: "center" })}
  ${headlineLine({ uid, x: 540, y: h1Y, text: f.headline1, size: isStory ? 90 : 80, maxWidth: 920, minSize: 44 })}
  ${headlineLine({ uid, x: 540, y: h2Y, text: f.headline2, size: isStory ? 136 : 116, maxWidth: 920, minSize: 56, variant: "gold" })}
  ${paragraph({ x: 540, y: supportY, text: f.supporting, size: isStory ? 31 : 28, lineHeight: isStory ? 42 : 37, maxWidth: 780, maxLines: 3, anchor: "middle", opacity: 0.86 })}
  ${embedArtwork(createBottleArtwork(bottleOptions), art)}
  ${floatingLetter({ x: isStory ? 912 : 892, y: isStory ? 910 : 700, scale: isStory ? 0.9 : 0.76, rotation: 11, opacity: 0.92 })}
  ${floatingLetter({ x: isStory ? 174 : 170, y: isStory ? 1160 : 830, scale: isStory ? 0.82 : 0.7, rotation: -12, opacity: 0.86 })}
  ${textLine({ x: 540, y: taglineY, text: f.tagline, size: isStory ? 38 : 34, fill: COLORS.gold, italic: true, family: "display", weight: 500, anchor: "middle", maxWidth: 880, minSize: 22 })}
  ${drawLinkBlock({ uid, x: 540, y: linkY, width: 860, align: "center", label: "LEAVE A WISH", url: f.siteUrl, pillHeight: isStory ? 56 : 48, pillFont: isStory ? 22 : 19, labelSize: isStory ? 14 : 12 })}`;
}

function renderPersonalBottle({ uid, format, design, fields, appearance, bottle }) {
  const { width: w, height: h } = format;
  const f = normalizedFields(design, fields);
  const look = sanitizeSocialAppearance(appearance);
  const title = sanitizeSocialText(bottle?.title ?? "", 64) || "A year of little wishes";
  const owner = sanitizeSocialText(bottle?.ownerName ?? "", 44);
  const rawBottleUrl = sanitizeSocialText(bottle?.bottleUrl ?? "", 200);
  const resolvedBottleUrl = rawBottleUrl ? sanitizeSocialUrl(rawBottleUrl, "") : "";
  const shownUrl = resolvedBottleUrl || f.siteUrl;
  const linkLabel = resolvedBottleUrl ? "OPEN MY BOTTLE" : "CREATE YOUR OWN AT";
  const appearanceLabel = `${BOTTLE_COLOR_NAMES[look.color]} · ${DECORATION_NAMES[look.decoration]}`;
  const bottleOptions = {
    layout: "stage",
    color: look.color,
    stopper: look.stopper,
    decoration: look.decoration,
    atmosphere: look.atmosphere,
    notes: [{ noteStyle: "classic" }, { noteStyle: "starlight" }, { noteStyle: "champagne" }],
    floatingNotes: true,
    glow: 0.8,
    decorative: true,
    idPrefix: `${uid}-bottle`,
  };
  const layout = format.id;
  const displayUrl = shownUrl.replace(/^https?:\/\//, "").replace(/^www\./, "");
  if (layout === "landscape") {
    return `${background({
      uid,
      width: w,
      height: h,
      seed: 505,
      starCount: 66,
      goldGlow: { x: 850, y: 310, r: 300 },
      oceanGlow: { x: 850, y: 490, r: 300 },
      waveBase: 476,
      variant: "moonlit",
    })}
    ${brandLockup({ x: 56, y: 50, scale: 0.8, align: "left" })}
    ${headlineLine({ uid, x: 56, y: 136, text: f.headline1, size: 48, maxWidth: 520, minSize: 32, anchor: "start" })}
    ${headlineLine({ uid, x: 56, y: 196, text: f.headline2, size: 60, maxWidth: 530, minSize: 36, anchor: "start", variant: "gold" })}
    ${textLine({ x: 56, y: 228, text: f.supporting, size: 18, fill: COLORS.light, opacity: 0.8, maxWidth: 500, minSize: 14 })}
    ${glassPanel(56, 256, 520, 244, 22, { strong: true })}
    ${textLine({ x: 84, y: 294, text: "A PERSONAL 2027 BOTTLE", size: 11, fill: COLORS.gold, weight: 600, spacing: 2.2 })}
    ${textLine({ x: 84, y: 342, text: title, size: 38, fill: COLORS.light, family: "display", weight: 500, maxWidth: 460, minSize: 24 })}
    ${owner ? textLine({ x: 84, y: 382, text: `From ${owner}`, size: 23, fill: COLORS.gold, italic: true, family: "display", weight: 500, maxWidth: 460, minSize: 16 }) : ""}
    ${textLine({ x: 84, y: 412, text: appearanceLabel, size: 14, fill: COLORS.muted, weight: 500, spacing: 1.2, maxWidth: 450, minSize: 11 })}
    ${textLine({ x: 84, y: 448, text: linkLabel, size: 10, fill: COLORS.gold, weight: 600, spacing: 2 })}
    ${textLine({ x: 84, y: 474, text: displayUrl, size: 17, fill: COLORS.light, weight: 600, maxWidth: 462, minSize: 12, factor: 0.5 })}
    ${textLine({ x: 56, y: 556, text: f.tagline, size: 22, fill: COLORS.gold, italic: true, family: "display", weight: 500, maxWidth: 520, minSize: 16 })}
    ${embedArtwork(createBottleArtwork(bottleOptions), { x: 642, y: 70, width: 500, height: 500 })}
    ${floatingLetter({ x: 1104, y: 208, scale: 0.62, rotation: 10, opacity: 0.86 })}`;
  }
  const isStory = layout === "story";
  const isSquare = layout === "square";
  if (isSquare) {
    return `${background({
      uid,
      width: w,
      height: h,
      seed: 505,
      starCount: 76,
      goldGlow: { x: 540, y: 500, r: 320 },
      oceanGlow: { x: 540, y: 840, r: 380 },
      waveBase: 880,
      variant: "moonlit",
    })}
    ${brandLockup({ x: 540, y: 62, scale: 0.9, align: "center" })}
    ${headlineLine({ uid, x: 540, y: 172, text: f.headline1, size: 64, maxWidth: 920, minSize: 40 })}
    ${headlineLine({ uid, x: 540, y: 252, text: f.headline2, size: 88, maxWidth: 920, minSize: 46, variant: "gold" })}
    ${textLine({ x: 540, y: 304, text: f.supporting, size: 24, fill: COLORS.light, opacity: 0.84, anchor: "middle", maxWidth: 860, minSize: 17 })}
    ${embedArtwork(createBottleArtwork(bottleOptions), { x: 24, y: 336, width: 520, height: 520 })}
    ${glassPanel(552, 364, 456, 392, 24, { strong: true })}
    ${textLine({ x: 586, y: 408, text: "A PERSONAL 2027 BOTTLE", size: 12, fill: COLORS.gold, weight: 600, spacing: 2.2 })}
    ${textLine({ x: 586, y: 464, text: title, size: 38, fill: COLORS.light, family: "display", weight: 500, maxWidth: 388, minSize: 24 })}
    ${owner ? textLine({ x: 586, y: 506, text: `From ${owner}`, size: 24, fill: COLORS.gold, italic: true, family: "display", weight: 500, maxWidth: 388, minSize: 16 }) : ""}
    ${textLine({ x: 586, y: 538, text: appearanceLabel, size: 14, fill: COLORS.muted, weight: 500, spacing: 1.1, maxWidth: 388, minSize: 11 })}
    <path d="M 586 560 H 956" stroke="${COLORS.gold}" stroke-opacity=".28" stroke-width="1.2"/>
    ${textLine({ x: 586, y: 594, text: linkLabel, size: 10, fill: COLORS.gold, weight: 600, spacing: 2 })}
    ${textLine({ x: 586, y: 628, text: displayUrl, size: 18, fill: COLORS.light, weight: 600, maxWidth: 388, minSize: 12, factor: 0.5 })}
    ${textLine({ x: 586, y: 690, text: f.tagline, size: 24, fill: COLORS.gold, italic: true, family: "display", weight: 500, maxWidth: 388, minSize: 17 })}
    ${floatingLetter({ x: 936, y: 320, scale: 0.64, rotation: 10, opacity: 0.85 })}`;
  }
  const brandY = isStory ? 254 : 76;
  const h1Y = isStory ? 398 : 222;
  const h2Y = isStory ? 528 : 330;
  const supportY = isStory ? 612 : 396;
  if (isStory) {
    return `${background({
      uid,
      width: w,
      height: h,
      seed: 505,
      starCount: 112,
      goldGlow: { x: 540, y: 980, r: 380 },
      oceanGlow: { x: 540, y: 1380, r: 400 },
      waveBase: 1590,
      variant: "moonlit",
    })}
    ${brandLockup({ x: 540, y: brandY, scale: 1, align: "center" })}
    ${headlineLine({ uid, x: 540, y: h1Y, text: f.headline1, size: 92, maxWidth: 920, minSize: 46 })}
    ${headlineLine({ uid, x: 540, y: h2Y, text: f.headline2, size: 132, maxWidth: 920, minSize: 56, variant: "gold" })}
    ${textLine({ x: 540, y: supportY, text: f.supporting, size: 31, fill: COLORS.light, opacity: 0.86, anchor: "middle", maxWidth: 860, minSize: 20 })}
    ${embedArtwork(createBottleArtwork(bottleOptions), { x: 210, y: 642, width: 660, height: 660 })}
    ${glassPanel(110, 1326, 860, 244, 26, { strong: true })}
    ${textLine({ x: 540, y: 1358, text: "A PERSONAL 2027 BOTTLE", size: 12, fill: COLORS.gold, weight: 600, spacing: 2.4, anchor: "middle" })}
    ${textLine({ x: 540, y: 1410, text: title, size: 44, fill: COLORS.light, family: "display", weight: 500, anchor: "middle", maxWidth: 760, minSize: 28 })}
    ${owner ? textLine({ x: 540, y: 1450, text: `From ${owner}`, size: 27, fill: COLORS.gold, italic: true, family: "display", weight: 500, anchor: "middle", maxWidth: 760, minSize: 18 }) : ""}
    ${textLine({ x: 540, y: 1482, text: appearanceLabel, size: 15, fill: COLORS.muted, weight: 500, spacing: 1.2, anchor: "middle", maxWidth: 760, minSize: 12 })}
    ${textLine({ x: 540, y: 1512, text: linkLabel, size: 10, fill: COLORS.gold, weight: 600, spacing: 2, anchor: "middle" })}
    ${textLine({ x: 540, y: 1538, text: displayUrl, size: 18, fill: COLORS.light, weight: 600, anchor: "middle", maxWidth: 760, minSize: 12, factor: 0.5 })}
    ${textLine({ x: 540, y: 1630, text: f.tagline, size: 36, fill: COLORS.gold, italic: true, family: "display", weight: 500, anchor: "middle", maxWidth: 880, minSize: 22 })}
    ${floatingLetter({ x: 174, y: 870, scale: 0.82, rotation: -12, opacity: 0.86 })}
    ${floatingLetter({ x: 920, y: 1130, scale: 0.76, rotation: 11, opacity: 0.86 })}`;
  }
  return `${background({
    uid,
    width: w,
    height: h,
    seed: 505,
    starCount: 100,
    goldGlow: { x: 400, y: 760, r: 340 },
    oceanGlow: { x: 540, y: 1120, r: 420 },
    waveBase: 1130,
    variant: "moonlit",
  })}
  ${brandLockup({ x: 540, y: brandY, scale: 1, align: "center" })}
  ${headlineLine({ uid, x: 540, y: h1Y, text: f.headline1, size: 78, maxWidth: 920, minSize: 42 })}
  ${headlineLine({ uid, x: 540, y: h2Y, text: f.headline2, size: 108, maxWidth: 920, minSize: 50, variant: "gold" })}
  ${textLine({ x: 540, y: supportY, text: f.supporting, size: 29, fill: COLORS.light, opacity: 0.86, anchor: "middle", maxWidth: 860, minSize: 20 })}
  ${embedArtwork(createBottleArtwork(bottleOptions), { x: 54, y: 458, width: 556, height: 556 })}
  ${glassPanel(630, 494, 382, 432, 26, { strong: true })}
  ${textLine({ x: 662, y: 540, text: "A PERSONAL 2027 BOTTLE", size: 12, fill: COLORS.gold, weight: 600, spacing: 2.2 })}
  ${textLine({ x: 662, y: 604, text: title, size: 40, fill: COLORS.light, family: "display", weight: 500, maxWidth: 318, minSize: 24 })}
  ${owner ? textLine({ x: 662, y: 648, text: `From ${owner}`, size: 25, fill: COLORS.gold, italic: true, family: "display", weight: 500, maxWidth: 318, minSize: 16 }) : ""}
  ${textLine({ x: 662, y: 684, text: appearanceLabel, size: 14, fill: COLORS.muted, weight: 500, spacing: 1.1, maxWidth: 318, minSize: 11 })}
  <path d="M 662 710 H 980" stroke="${COLORS.gold}" stroke-opacity=".28" stroke-width="1.2"/>
  ${textLine({ x: 662, y: 748, text: linkLabel, size: 10, fill: COLORS.gold, weight: 600, spacing: 2 })}
  ${textLine({ x: 662, y: 784, text: displayUrl, size: 19, fill: COLORS.light, weight: 600, maxWidth: 318, minSize: 12, factor: 0.5 })}
  ${textLine({ x: 662, y: 858, text: f.tagline, size: 27, fill: COLORS.gold, italic: true, family: "display", weight: 500, maxWidth: 318, minSize: 17 })}
  ${floatingLetter({ x: 982, y: 442, scale: 0.56, rotation: 10, opacity: 0.86 })}
  ${floatingLetter({ x: 140, y: 880, scale: 0.76, rotation: -11, opacity: 0.86 })}
  ${textLine({ x: 540, y: 1182, text: f.tagline, size: 36, fill: COLORS.gold, italic: true, family: "display", weight: 500, anchor: "middle", maxWidth: 880, minSize: 22 })}`;
}

function renderCallToAction({ uid, format, design, fields }) {
  const { width: w, height: h } = format;
  const f = normalizedFields(design, fields);
  const layout = format.id;
  const cta = f.ctaLabel || design.ctaLabel || "CREATE YOUR WAVELY BOTTLE.";
  if (layout === "landscape") {
    return `${background({
      uid,
      width: w,
      height: h,
      seed: 606,
      starCount: 64,
      goldGlow: { x: 880, y: 300, r: 330 },
      oceanGlow: { x: 880, y: 480, r: 300 },
      waveBase: 480,
      variant: "golden",
      fireworks: [{ cx: 1110, cy: 130, radius: 68, rays: 14, color: COLORS.goldLight, opacity: 0.36 }],
    })}
    ${brandLockup({ x: 64, y: 58, scale: 0.92, align: "left" })}
    ${headlineLine({ uid, x: 64, y: 184, text: f.headline1, size: 60, maxWidth: 520, minSize: 38, anchor: "start" })}
    ${headlineLine({ uid, x: 64, y: 264, text: f.headline2, size: 80, maxWidth: 540, minSize: 46, anchor: "start", variant: "gold" })}
    ${paragraph({ x: 64, y: 312, text: f.supporting, size: 22, lineHeight: 30, maxWidth: 490, maxLines: 2, opacity: 0.84 })}
    ${ctaButton({ uid, x: 64, y: 382, width: 450, height: 66, label: cta, align: "left" })}
    ${textLine({ x: 64, y: 486, text: f.tagline, size: 24, fill: COLORS.gold, italic: true, family: "display", weight: 500, maxWidth: 500, minSize: 17 })}
    ${linkPill({ uid, x: 64, y: 512, maxWidth: 500, url: f.siteUrl, height: 42, fontSize: 17, align: "left" })}
    ${embedArtwork(createBottleArtwork({ layout: "hero", color: "ocean", stopper: "gold", decoration: "stars", atmosphere: "golden", notes: [{ noteStyle: "classic" }, { noteStyle: "starlight" }], floatingNotes: true, glow: 0.94, decorative: true, idPrefix: `${uid}-bottle` }), { x: 628, y: 72, width: 560, height: 414 })}`;
  }
  const isStory = layout === "story";
  const isSquare = layout === "square";
  const brandY = isStory ? 254 : isSquare ? 62 : 76;
  const h1Y = isStory ? 396 : isSquare ? 170 : 226;
  const h2Y = isStory ? 524 : isSquare ? 260 : 332;
  const supportY = isStory ? 606 : isSquare ? 318 : 402;
  const art = isStory
    ? { x: 146, y: 704, width: 788, height: 583 }
    : isSquare
      ? { x: 250, y: 358, width: 580, height: 429 }
      : { x: 156, y: 462, width: 768, height: 568 };
  const button = isStory
    ? { y: 1344, height: 84, width: 700 }
    : isSquare
      ? { y: 808, height: 64, width: 600 }
      : { y: 1048, height: 76, width: 640 };
  const taglineY = isStory ? 1488 : isSquare ? 912 : 1170;
  const linkY = isStory ? 1556 : isSquare ? 952 : 1206;
  return `${background({
    uid,
    width: w,
    height: h,
    seed: 606,
    starCount: isStory ? 110 : isSquare ? 76 : 96,
    goldGlow: { x: 540, y: isStory ? 950 : h * 0.68, r: isStory ? 420 : 360 },
    oceanGlow: { x: 540, y: isStory ? 1430 : h * 0.82, r: 400 },
    waveBase: isStory ? 1590 : isSquare ? 900 : 1130,
    variant: "golden",
    fireworks: [
      { cx: 140, cy: isStory ? 690 : isSquare ? 420 : 520, radius: isStory ? 112 : 88, rays: 18, color: COLORS.gold, opacity: 0.55 },
      { cx: 930, cy: isStory ? 840 : isSquare ? 470 : 600, radius: isStory ? 90 : 74, rays: 14, color: COLORS.goldLight, opacity: 0.42 },
    ],
  })}
  ${brandLockup({ x: 540, y: brandY, scale: isSquare ? 0.9 : 1, align: "center" })}
  ${headlineLine({ uid, x: 540, y: h1Y, text: f.headline1, size: isStory ? 96 : isSquare ? 68 : 88, maxWidth: 920, minSize: 44 })}
  ${headlineLine({ uid, x: 540, y: h2Y, text: f.headline2, size: isStory ? 124 : isSquare ? 90 : 106, maxWidth: 920, minSize: 50, variant: "gold" })}
  ${paragraph({ x: 540, y: supportY, text: f.supporting, size: isStory ? 32 : isSquare ? 25 : 30, lineHeight: isStory ? 44 : isSquare ? 34 : 39, maxWidth: 800, maxLines: 2, anchor: "middle", opacity: 0.86 })}
  ${embedArtwork(createBottleArtwork({ layout: "hero", color: "ocean", stopper: "gold", decoration: "stars", atmosphere: "golden", notes: [{ noteStyle: "classic" }, { noteStyle: "starlight" }], floatingNotes: true, glow: 0.94, decorative: true, idPrefix: `${uid}-bottle` }), art)}
  ${ctaButton({ uid, x: 540, y: button.y, width: button.width, height: button.height, label: cta, align: "center" })}
  ${textLine({ x: 540, y: taglineY, text: f.tagline, size: isStory ? 38 : isSquare ? 27 : 34, fill: COLORS.gold, italic: true, family: "display", weight: 500, anchor: "middle", maxWidth: 880, minSize: 22 })}
  ${linkPill({ uid, x: 540, y: linkY, maxWidth: 820, url: f.siteUrl, height: isStory ? 56 : isSquare ? 46 : 50, fontSize: isStory ? 22 : isSquare ? 18 : 20, align: "center" })}`;
}

export function buildSocialGraphic({
  designId = "introduction",
  formatId = "portrait",
  fields = {},
  appearance = {},
  bottle = {},
  fontFaceCss = "",
  siteUrl = DEFAULT_SITE_URL,
} = {}) {
  const design = getSocialDesign(designId);
  const format = getSocialFormat(formatId);
  const normalizedFieldsInput = { ...fields, siteUrl: fields.siteUrl ?? siteUrl };
  const uid = `social-${design.id}-${format.id}`;
  const common = { uid, format, design, fields: normalizedFieldsInput, appearance, bottle };
  let body = "";
  switch (design.id) {
    case "introduction":
      body = renderIntroduction(common);
      break;
    case "new-year":
      body = renderNewYear(common);
      break;
    case "how-it-works":
      body = renderHowItWorks(common);
      break;
    case "message-invitation":
      body = renderMessageInvitation(common);
      break;
    case "personal-bottle":
      body = renderPersonalBottle(common);
      break;
    case "call-to-action":
      body = renderCallToAction(common);
      break;
    default:
      body = renderIntroduction(common);
      break;
  }
  const title = `${design.title} - WAVELY New Year 2027`;
  const description = `${design.headlineLines.join(" ")} ${design.supporting}`;
  const fontStyle = fontFaceCss ? `<style>${fontFaceCss}</style>` : "";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${format.width}" height="${format.height}" viewBox="0 0 ${format.width} ${format.height}" role="img" aria-labelledby="${uid}-title ${uid}-desc">
  <title id="${uid}-title">${escapeXml(title)}</title>
  <desc id="${uid}-desc">${escapeXml(description)}</desc>
  ${fontStyle}
  <defs>
    ${commonDefs(uid)}
    ${buttonGoldDefs(uid)}
  </defs>
  ${body}
</svg>`;
  return svg.replace(/[ \t]+$/gm, "");
}
