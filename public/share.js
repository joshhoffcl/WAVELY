import {
  ATMOSPHERES,
  BOTTLE_COLORS,
  DECORATIONS,
  DEMO_BOTTLE_ID,
  DEMO_ORIGIN,
  STOPPERS,
} from "./demo.js";
import {
  API_TO_BACKGROUND,
  API_TO_COLOR,
  API_TO_DECORATION,
  API_TO_STOPPER,
} from "./bottle-model.js";
import { createBottleArtwork } from "./art.js";
import { escapeHtml, openDialog, showToast, wireDialog } from "./ui.js";

const BOTTLE_ID_PATTERN = /^[A-Za-z0-9_-]{16}$/;

export const STORY_CARD_WIDTH = 1080;
export const STORY_CARD_HEIGHT = 1920;
export const STORY_CARD_QUOTE =
  "I made my own bottle. Leave me something to remember.";
export const SHARE_CAPTION_TEXT =
  "I created my own WAVELY bottle for 2027! Leave me a little wish, message, or something you want me to remember. Every message means something. 🌊";

const STORY_PALETTES = Object.freeze({
  crystal: {
    top: "#F7FCFF",
    mid: "#D8E9F4",
    bottom: "#A9C5D8",
    glow: "#EAF2F8",
    outline: "#EAF2F8",
    ink: "#102B46",
  },
  ocean: {
    top: "#4B8FB6",
    mid: "#245C80",
    bottom: "#0E3654",
    glow: "#7DC7E8",
    outline: "#B9DDF0",
    ink: "#EAF2F8",
  },
  midnight: {
    top: "#3A5E7C",
    mid: "#173A58",
    bottom: "#071A33",
    glow: "#9BC1DD",
    outline: "#A9C7DD",
    ink: "#EAF2F8",
  },
  champagne: {
    top: "#F6E7C4",
    mid: "#D9B46A",
    bottom: "#9C7735",
    glow: "#F6E7C4",
    outline: "#F6E7C4",
    ink: "#3D2C12",
  },
  frosted: {
    top: "#F2FAFF",
    mid: "#D7E6F0",
    bottom: "#A9C2D2",
    glow: "#FFFFFF",
    outline: "#F2FAFF",
    ink: "#173A58",
  },
});

const STORY_STOPPERS = Object.freeze({
  cork: { top: "#D7A876", mid: "#B98558", bottom: "#8A5D3B", outline: "#E7C39C" },
  gold: { top: "#F6E7C4", mid: "#D9B46A", bottom: "#9C7735", outline: "#FFF3D0" },
  silver: { top: "#FFFFFF", mid: "#C9D8E4", bottom: "#7E98AD", outline: "#FFFFFF" },
});

const NOTE_PAPER_PALETTES = Object.freeze([
  { paper: "#FFF8E8", deep: "#F1E2C4", ink: "#102B46", accent: "#D9B46A" },
  { paper: "#173A58", deep: "#102B46", ink: "#EAF2F8", accent: "#D9B46A" },
  { paper: "#F6E7C4", deep: "#E5CEA0", ink: "#3D2C12", accent: "#9C7735" },
]);

function resolveOption(value, allowed, apiMap, fallback) {
  if (allowed.some((option) => option.id === value)) {
    return value;
  }
  if (typeof value === "string" && apiMap && Object.hasOwn(apiMap, value)) {
    return apiMap[value];
  }
  return fallback;
}

function cleanCardText(value, fallback, maxLength) {
  if (typeof value !== "string") {
    return fallback;
  }
  const cleaned = value
    .normalize("NFC")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) {
    return fallback;
  }
  return [...cleaned].slice(0, maxLength).join("");
}

export function buildBottleUrl(bottleId, origin = globalThis.location?.origin ?? "") {
  if (typeof bottleId !== "string" || !BOTTLE_ID_PATTERN.test(bottleId)) {
    throw new TypeError("A valid bottle ID is required.");
  }

  const base = typeof origin === "string" ? origin.replace(/\/+$/, "") : "";
  return `${base}/b/${bottleId}`;
}

export function buildSharePayload({
  bottleId,
  title = "A WAVELY bottle",
  description = "Leave a New Year wish in my WAVELY bottle.",
  origin,
} = {}) {
  return {
    title,
    text: description,
    url: buildBottleUrl(bottleId, origin),
  };
}

export function buildShareCaption(link = "") {
  const url = typeof link === "string" ? link.trim() : "";
  return url ? `${SHARE_CAPTION_TEXT}\n\n${url}` : SHARE_CAPTION_TEXT;
}

export function storyCardFilename(bottleId) {
  return typeof bottleId === "string" && BOTTLE_ID_PATTERN.test(bottleId)
    ? `wavely-story-${bottleId}.png`
    : "wavely-story.png";
}

export function buildStoryCardModel(bottle, link = "") {
  const source = bottle && typeof bottle === "object" ? bottle : {};
  const rawLink = typeof link === "string" ? link.trim() : "";
  const displayLink = rawLink
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "")
    .replace(/\s+/g, " ");
  return {
    width: STORY_CARD_WIDTH,
    height: STORY_CARD_HEIGHT,
    brand: "WAVELY",
    edition: "2027",
    kicker: "WAVELY 2027",
    subtitle: "A LITTLE BOTTLE OF WISHES",
    quote: STORY_CARD_QUOTE,
    title: cleanCardText(source.title, "A little bottle of wishes", 90),
    ownerName: cleanCardText(source.ownerName, "Someone who cares", 50),
    link: rawLink,
    displayLink: cleanCardText(displayLink, "Leave a little wish inside", 120),
    color: resolveOption(source.color, BOTTLE_COLORS, API_TO_COLOR, "ocean"),
    stopper: resolveOption(source.stopper, STOPPERS, API_TO_STOPPER, "gold"),
    decoration: resolveOption(source.decoration, DECORATIONS, API_TO_DECORATION, "stars"),
    atmosphere: resolveOption(source.atmosphere, ATMOSPHERES, API_TO_BACKGROUND, "midnight"),
  };
}

function roundedRectPath(ctx, x, y, width, height, radius) {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawTrackedText(ctx, text, x, y, tracking = 0, align = "left") {
  const characters = [...String(text ?? "")];
  if (characters.length === 0) {
    return 0;
  }
  const widths = characters.map((character) => ctx.measureText(character).width);
  const total = widths.reduce((sum, width) => sum + width, 0) + tracking * (characters.length - 1);
  let cursor = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
  const previousAlign = ctx.textAlign || "left";
  ctx.textAlign = "left";
  characters.forEach((character, index) => {
    ctx.fillText(character, cursor, y);
    cursor += widths[index] + tracking;
  });
  ctx.textAlign = previousAlign;
  return total;
}

function wrapCanvasText(ctx, text, maxWidth, maxLines = 2) {
  const words = String(text ?? "").split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return [""];
  }
  const lines = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
      if (lines.length === maxLines) {
        break;
      }
    }
  }
  if (lines.length < maxLines && current) {
    lines.push(current);
  }
  if (lines.length === maxLines) {
    let consumed = lines.join(" ");
    if (consumed.length < String(text).trim().length) {
      let last = lines[maxLines - 1];
      while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
        last = last.slice(0, -1).trimEnd();
      }
      lines[maxLines - 1] = `${last}…`;
    }
  }
  return lines;
}

function fitCanvasFont(ctx, text, maxWidth, { maxSize, minSize, weight = 500, family, style = "" }) {
  let size = maxSize;
  const prefix = `${style ? `${style} ` : ""}${weight} `;
  while (size > minSize) {
    ctx.font = `${prefix}${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) {
      break;
    }
    size -= 2;
  }
  ctx.font = `${prefix}${size}px ${family}`;
  return size;
}

function drawStar(ctx, x, y, radius, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - radius);
  ctx.quadraticCurveTo(x + radius * 0.2, y - radius * 0.2, x + radius, y);
  ctx.quadraticCurveTo(x + radius * 0.2, y + radius * 0.2, x, y + radius);
  ctx.quadraticCurveTo(x - radius * 0.2, y + radius * 0.2, x - radius, y);
  ctx.quadraticCurveTo(x - radius * 0.2, y - radius * 0.2, x, y - radius);
  ctx.fill();
  ctx.restore();
}

function drawFirework(ctx, cx, cy, radius, rays, color) {
  ctx.save();
  ctx.globalAlpha = 0.72;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  for (let index = 0; index < rays; index += 1) {
    const angle = (Math.PI * 2 * index) / rays;
    const inner = radius * 0.28;
    const outer = radius * (0.78 + ((index * 7) % 5) * 0.05);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
    ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + Math.cos(angle) * (outer + 12), cy + Math.sin(angle) * (outer + 12), 3.5, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();
}

function drawWave(ctx, y, amplitude, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-40, y);
  for (let x = -40; x <= STORY_CARD_WIDTH + 80; x += 120) {
    ctx.quadraticCurveTo(x + 60, y - amplitude, x + 120, y);
  }
  ctx.lineTo(STORY_CARD_WIDTH + 80, STORY_CARD_HEIGHT + 40);
  ctx.lineTo(-40, STORY_CARD_HEIGHT + 40);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFloatingNote(ctx, x, y, width, height, rotation, palette) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.shadowColor = "rgba(0, 0, 0, 0.35)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 12;
  roundedRectPath(ctx, -width / 2, -height / 2, width, height, 8);
  ctx.fillStyle = palette.paper;
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = palette.accent;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = palette.ink;
  ctx.globalAlpha = 0.45;
  ctx.fillRect(-width / 2 + 18, -height / 2 + 24, width * 0.58, 3);
  ctx.fillRect(-width / 2 + 18, -height / 2 + 38, width * 0.44, 3);
  ctx.fillRect(-width / 2 + 18, -height / 2 + 52, width * 0.34, 3);
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(width / 2 - 24, height / 2 - 24, 11, 0, Math.PI * 2);
  ctx.fillStyle = palette.accent;
  ctx.fill();
  ctx.restore();
}

function drawBottleIllustration(ctx, model) {
  const palette = STORY_PALETTES[model.color] ?? STORY_PALETTES.ocean;
  const stopper = STORY_STOPPERS[model.stopper] ?? STORY_STOPPERS.gold;
  const cx = STORY_CARD_WIDTH / 2;
  const top = 708;

  ctx.save();
  ctx.globalAlpha = 0.28;
  const halo = ctx.createRadialGradient(cx, top + 260, 20, cx, top + 260, 360);
  halo.addColorStop(0, palette.glow);
  halo.addColorStop(0.55, "rgba(217, 180, 106, 0.16)");
  halo.addColorStop(1, "rgba(7, 26, 51, 0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, top + 260, 360, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Stopper
  ctx.save();
  const stopperGradient = ctx.createLinearGradient(cx - 40, top - 70, cx + 40, top);
  stopperGradient.addColorStop(0, stopper.top);
  stopperGradient.addColorStop(0.55, stopper.mid);
  stopperGradient.addColorStop(1, stopper.bottom);
  roundedRectPath(ctx, cx - 42, top - 62, 84, 72, 16);
  ctx.fillStyle = stopperGradient;
  ctx.fill();
  ctx.strokeStyle = stopper.outline;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // Bottle body path
  const bodyTop = top + 60;
  const bodyBottom = top + 570;
  const bodyHalf = 148;
  ctx.save();
  const glass = ctx.createLinearGradient(cx - bodyHalf, bodyTop, cx + bodyHalf, bodyBottom);
  glass.addColorStop(0, palette.top);
  glass.addColorStop(0.34, palette.mid);
  glass.addColorStop(0.7, palette.bottom);
  glass.addColorStop(1, palette.mid);
  ctx.beginPath();
  ctx.moveTo(cx - 48, top);
  ctx.lineTo(cx - 48, bodyTop);
  ctx.bezierCurveTo(cx - 48, bodyTop + 26, cx - bodyHalf, bodyTop + 36, cx - bodyHalf, bodyTop + 112);
  ctx.lineTo(cx - bodyHalf, bodyBottom - 84);
  ctx.bezierCurveTo(cx - bodyHalf, bodyBottom - 20, cx - 86, bodyBottom, cx, bodyBottom);
  ctx.bezierCurveTo(cx + 86, bodyBottom, cx + bodyHalf, bodyBottom - 20, cx + bodyHalf, bodyBottom - 84);
  ctx.lineTo(cx + bodyHalf, bodyTop + 112);
  ctx.bezierCurveTo(cx + bodyHalf, bodyTop + 36, cx + 48, bodyTop + 26, cx + 48, bodyTop);
  ctx.lineTo(cx + 48, top);
  ctx.closePath();
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.globalAlpha = 0.72;
  ctx.strokeStyle = palette.outline;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Glass shine
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.moveTo(cx - bodyHalf + 26, bodyTop + 128);
  ctx.quadraticCurveTo(cx - bodyHalf + 48, bodyTop + 116, cx - bodyHalf + 52, bodyTop + 190);
  ctx.lineTo(cx - bodyHalf + 52, bodyBottom - 140);
  ctx.quadraticCurveTo(cx - bodyHalf + 26, bodyBottom - 160, cx - bodyHalf + 26, bodyBottom - 210);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  // Notes inside bottle
  const noteStyles = [
    NOTE_PAPER_PALETTES[0],
    NOTE_PAPER_PALETTES[2],
    NOTE_PAPER_PALETTES[1],
  ];
  [
    { x: cx - 42, y: bodyBottom - 166, r: -14, w: 92, h: 68 },
    { x: cx + 44, y: bodyBottom - 146, r: 12, w: 88, h: 64 },
    { x: cx - 4, y: bodyBottom - 102, r: 4, w: 98, h: 70 },
  ].forEach((note, index) => {
    drawFloatingNote(ctx, note.x, note.y, note.w, note.h, note.r, noteStyles[index]);
  });

  // Bottle label
  ctx.save();
  roundedRectPath(ctx, cx - 90, bodyTop + 164, 180, 112, 14);
  ctx.fillStyle = "rgba(255, 248, 232, 0.94)";
  ctx.fill();
  ctx.strokeStyle = "rgba(217, 180, 106, 0.8)";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = "#102B46";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "600 26px 'Instrument Sans', 'Segoe UI', sans-serif";
  ctx.fillText("WAVELY", cx, bodyTop + 202);
  ctx.fillStyle = "#9C7735";
  ctx.font = "italic 500 42px 'Fraunces', Georgia, serif";
  ctx.fillText("2027", cx, bodyTop + 242);
  ctx.restore();

  // Floating notes around bottle
  drawFloatingNote(ctx, cx - 258, top + 218, 122, 86, -16, NOTE_PAPER_PALETTES[1]);
  drawFloatingNote(ctx, cx + 266, top + 184, 110, 80, 14, NOTE_PAPER_PALETTES[0]);
  drawFloatingNote(ctx, cx + 228, top + 454, 96, 72, -8, NOTE_PAPER_PALETTES[2]);

  // Decorations around bottle
  if (model.decoration === "stars" || model.decoration === "sparkles") {
    [
      [cx - 226, top + 84, 18],
      [cx + 214, top + 66, 14],
      [cx - 182, top + 504, 13],
      [cx + 300, top + 342, 16],
      [cx - 302, top + 356, 12],
    ].forEach(([x, y, radius], index) => {
      drawStar(ctx, x, y, radius, index % 2 === 0 ? "#F6E7C4" : "#D9B46A", 0.9);
    });
  } else if (model.decoration === "confetti") {
    [
      [cx - 242, top + 86, "#D9B46A", -0.5],
      [cx + 242, top + 106, "#EAF2F8", 0.4],
      [cx - 204, top + 474, "#D9B46A", 0.8],
      [cx + 280, top + 394, "#EAF2F8", -0.3],
      [cx + 184, top + 40, "#F6E7C4", 0.6],
    ].forEach(([x, y, color, rotation]) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(-9, -4, 18, 8);
      ctx.restore();
    });
  } else if (model.decoration === "ribbons") {
    ctx.save();
    ctx.strokeStyle = "#D9B46A";
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 52, top + 8);
    ctx.bezierCurveTo(cx - 130, top + 20, cx - 164, top + 78, cx - 118, top + 116);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 52, top + 8);
    ctx.bezierCurveTo(cx + 130, top + 20, cx + 164, top + 78, cx + 118, top + 116);
    ctx.stroke();
    ctx.restore();
  }

  // Sparkles / tiny bubbles
  ctx.save();
  ctx.fillStyle = "#F6E7C4";
  for (let index = 0; index < 14; index += 1) {
    const angle = (Math.PI * 2 * index) / 14;
    const radius = 188 + (index % 4) * 42;
    ctx.globalAlpha = 0.25 + (index % 3) * 0.12;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(angle) * radius, top + 300 + Math.sin(angle) * radius * 0.7, 3 + (index % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawStoryCardScene(ctx, model) {
  // Midnight navy background
  const background = ctx.createLinearGradient(0, 0, 0, STORY_CARD_HEIGHT);
  background.addColorStop(0, "#071A33");
  background.addColorStop(0.46, "#0E2A47");
  background.addColorStop(0.78, "#102B46");
  background.addColorStop(1, "#061528");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, STORY_CARD_WIDTH, STORY_CARD_HEIGHT);

  // Subtle moon halo and stars
  const moonGlow = ctx.createRadialGradient(820, 230, 10, 820, 230, 320);
  moonGlow.addColorStop(0, "rgba(234, 242, 248, 0.22)");
  moonGlow.addColorStop(0.5, "rgba(217, 180, 106, 0.09)");
  moonGlow.addColorStop(1, "rgba(7, 26, 51, 0)");
  ctx.fillStyle = moonGlow;
  ctx.fillRect(0, 0, STORY_CARD_WIDTH, 720);

  ctx.save();
  let seed = 2027;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let index = 0; index < 72; index += 1) {
    const x = 40 + random() * (STORY_CARD_WIDTH - 80);
    const y = 40 + random() * 1120;
    const radius = 1.4 + random() * 2.4;
    ctx.globalAlpha = 0.22 + random() * 0.5;
    ctx.fillStyle = index % 5 === 0 ? "#D9B46A" : "#EAF2F8";
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Golden fireworks
  drawFirework(ctx, 162, 670, 128, 22, "#D9B46A");
  drawFirework(ctx, 918, 610, 104, 18, "#F6E7C4");
  drawFirework(ctx, 850, 862, 74, 14, "#D9B46A");
  if (model.atmosphere === "golden") {
    drawFirework(ctx, 240, 900, 82, 16, "#F6E7C4");
  }

  // Soft light behind illustration
  const centerGlow = ctx.createRadialGradient(540, 980, 60, 540, 980, 520);
  centerGlow.addColorStop(0, "rgba(217, 180, 106, 0.2)");
  centerGlow.addColorStop(0.55, "rgba(23, 72, 103, 0.16)");
  centerGlow.addColorStop(1, "rgba(7, 26, 51, 0)");
  ctx.fillStyle = centerGlow;
  ctx.fillRect(0, 520, STORY_CARD_WIDTH, 860);

  // Top brand lockup
  ctx.save();
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.strokeStyle = "#D9B46A";
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(540, 106, 25, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(521, 112);
  ctx.quadraticCurveTo(530, 103, 540, 112);
  ctx.quadraticCurveTo(550, 121, 559, 112);
  ctx.stroke();
  drawStar(ctx, 540, 94, 6, "#D9B46A", 0.95);
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#EAF2F8";
  ctx.font = "600 34px 'Instrument Sans', 'Segoe UI', sans-serif";
  drawTrackedText(ctx, "WAVELY", 540, 164, 11, "center");
  ctx.fillStyle = "#D9B46A";
  ctx.font = "600 20px 'Instrument Sans', 'Segoe UI', sans-serif";
  drawTrackedText(ctx, "NEW YEAR 2027", 540, 214, 6, "center");
  ctx.restore();

  // Hero heading
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#EAF2F8";
  ctx.font = "500 102px 'Fraunces', Georgia, serif";
  ctx.fillText("WAVELY 2027", 540, 322);
  ctx.fillStyle = "#D9B46A";
  ctx.font = "600 23px 'Instrument Sans', 'Segoe UI', sans-serif";
  drawTrackedText(ctx, model.subtitle, 540, 392, 5, "center");
  ctx.fillStyle = "#F6E7C4";
  ctx.font = "italic 500 44px 'Fraunces', Georgia, serif";
  const quoteLines = wrapCanvasText(ctx, `“${model.quote}”`, 830, 2);
  quoteLines.forEach((line, index) => {
    ctx.fillText(line, 540, 476 + index * 56);
  });
  ctx.restore();

  // Bottle + floating notes
  drawBottleIllustration(ctx, model);

  // Ocean waves
  drawWave(ctx, 1252, 26, "#174867", 0.72);
  drawWave(ctx, 1322, 20, "#102B46", 0.85);
  drawWave(ctx, 1402, 30, "#071A33", 0.96);
  drawWave(ctx, 1492, 24, "#0C2744", 0.98);

  // Bottle title and owner
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#EAF2F8";
  ctx.font = "500 68px 'Fraunces', Georgia, serif";
  const titleLines = wrapCanvasText(ctx, model.title, 860, 2);
  const titleStart = titleLines.length === 1 ? 1552 : 1510;
  titleLines.forEach((line, index) => {
    ctx.fillText(line, 540, titleStart + index * 74);
  });
  const ownerY = titleStart + titleLines.length * 74 + 26;
  ctx.fillStyle = "#D9B46A";
  ctx.font = "italic 500 42px 'Fraunces', Georgia, serif";
  ctx.fillText(`From ${model.ownerName}`, 540, ownerY);
  ctx.restore();

  // Link pill
  ctx.save();
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.font = "600 27px 'Instrument Sans', 'Segoe UI', sans-serif";
  let linkText = model.displayLink;
  while (ctx.measureText(linkText).width > 780 && linkText.length > 12) {
    linkText = `${linkText.slice(0, -2)}…`;
  }
  const linkWidth = Math.min(880, Math.max(360, ctx.measureText(linkText).width + 84));
  const linkY = 1746;
  roundedRectPath(ctx, 540 - linkWidth / 2, linkY - 34, linkWidth, 68, 34);
  ctx.fillStyle = "rgba(7, 26, 51, 0.68)";
  ctx.fill();
  ctx.strokeStyle = "rgba(217, 180, 106, 0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#EAF2F8";
  ctx.fillText(linkText, 540, linkY + 1);
  ctx.fillStyle = "#91A9BD";
  ctx.font = "500 23px 'Instrument Sans', 'Segoe UI', sans-serif";
  drawTrackedText(ctx, "LEAVE A LITTLE WISH INSIDE", 540, 1832, 3, "center");
  ctx.fillStyle = "#D9B46A";
  ctx.font = "italic 500 31px 'Fraunces', Georgia, serif";
  ctx.fillText("Let your wishes find their way.", 540, 1880);
  ctx.restore();
}

export function renderStoryCardCanvas(canvas, bottleOrModel, link) {
  if (!canvas || typeof canvas.getContext !== "function") {
    return false;
  }
  const model =
    bottleOrModel &&
    bottleOrModel.width === STORY_CARD_WIDTH &&
    bottleOrModel.height === STORY_CARD_HEIGHT &&
    typeof bottleOrModel.quote === "string"
      ? bottleOrModel
      : buildStoryCardModel(bottleOrModel, link ?? bottleOrModel?.link ?? "");
  canvas.width = STORY_CARD_WIDTH;
  canvas.height = STORY_CARD_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return false;
  }
  drawStoryCardScene(ctx, model);
  return true;
}

export function downloadStoryCardPng(
  canvas,
  filename = "wavely-story.png",
  {
    documentRef = typeof document !== "undefined" ? document : null,
    urlRef = typeof URL !== "undefined" ? URL : null,
    notify = showToast,
  } = {},
) {
  if (!canvas || typeof canvas.toBlob !== "function") {
    return Promise.reject(new Error("Story card canvas is not available."));
  }
  if (!documentRef || !urlRef || typeof urlRef.createObjectURL !== "function") {
    return Promise.reject(new Error("File download is not available in this browser."));
  }
  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error("Could not create the story card PNG."));
          return;
        }
        const url = urlRef.createObjectURL(blob);
        const anchor = documentRef.createElement("a");
        anchor.href = url;
        anchor.download = filename;
        anchor.rel = "noopener";
        anchor.style.display = "none";
        documentRef.body?.appendChild?.(anchor);
        anchor.click();
        anchor.remove?.();
        setTimeout(() => {
          try {
            urlRef.revokeObjectURL?.(url);
          } catch {}
        }, 1000);
        if (typeof notify === "function") {
          notify(
            "Story card downloaded. Add it to your Instagram Story and use the Link sticker to attach your bottle link.",
            { tone: "success" },
          );
        }
        resolve({ filename, blob });
      }, "image/png");
    } catch (error) {
      reject(error);
    }
  });
}

export async function copyText(text) {
  if (typeof text !== "string" || text.length === 0) {
    throw new TypeError("Text to copy is required.");
  }

  if (
    typeof navigator !== "undefined" &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === "function"
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Fall through to the legacy copy path when clipboard permission is denied.
    }
  }

  if (typeof document === "undefined") {
    throw new Error("Clipboard access is not available.");
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.setAttribute("aria-hidden", "true");
  textarea.style.position = "fixed";
  textarea.style.top = "-9999px";
  textarea.style.left = "-9999px";
  textarea.style.opacity = "0";
  textarea.style.fontSize = "16px";
  document.body.appendChild(textarea);

  try {
    textarea.focus({ preventScroll: true });
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);

    const copied = document.execCommand("copy");
    if (!copied) {
      throw new Error("The browser rejected the copy command.");
    }
  } finally {
    textarea.remove();
  }
}

export async function shareLink(payload) {
  if (!payload || typeof payload.url !== "string" || payload.url.length === 0) {
    throw new TypeError("A share payload with a URL is required.");
  }

  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share(payload);
      return "shared";
    } catch (error) {
      if (error && error.name === "AbortError") {
        return "cancelled";
      }
    }
  }

  await copyText(payload.url);
  return "copied";
}

export function getDemoBottleLink(bottle) {
  const id = bottle?.id && BOTTLE_ID_PATTERN.test(bottle.id) ? bottle.id : DEMO_BOTTLE_ID;
  return buildBottleUrl(id, DEMO_ORIGIN);
}

function renderShareCardFallback(bottle, link) {
  return `<div class="share-card atmosphere--${escapeHtml(bottle.atmosphere)}">
    <div class="share-card__brand">
      <svg class="brand-mark" aria-hidden="true" focusable="false"><use href="#wavely-mark"></use></svg>
      <span>WAVELY</span>
    </div>
    <div class="share-card__art" aria-hidden="true">
      ${createBottleArtwork({
        color: bottle.color,
        stopper: bottle.stopper,
        decoration: bottle.decoration,
        atmosphere: bottle.atmosphere,
        notes: [{ noteStyle: "classic" }],
        glow: 0.55,
        decorative: true,
        idPrefix: "wavely-share-card",
      })}
    </div>
    <div class="share-card__copy">
      <p class="share-card__eyebrow">New Year 2027</p>
      <h3 class="share-card__title">${escapeHtml(bottle.title)}</h3>
      <p class="share-card__tagline">A little bottle of New Year wishes.</p>
      <p class="share-card__owner">From ${escapeHtml(bottle.ownerName)}</p>
    </div>
    <p class="share-card__link">${escapeHtml(link.replace(/^https?:\/\//, ""))}</p>
  </div>`;
}

function renderStoryPreview(cardPreview, bottle, link) {
  if (!cardPreview) {
    return null;
  }
  const model = buildStoryCardModel(bottle, link);
  cardPreview.innerHTML = "";
  const frame = document.createElement("div");
  frame.className = "story-card-frame";
  const canvas = document.createElement("canvas");
  canvas.id = "story-card-canvas";
  canvas.className = "story-card-canvas";
  canvas.width = STORY_CARD_WIDTH;
  canvas.height = STORY_CARD_HEIGHT;
  canvas.setAttribute("role", "img");
  canvas.setAttribute(
    "aria-label",
    `Instagram Story card preview for ${model.title} by ${model.ownerName}`,
  );
  frame.appendChild(canvas);
  const caption = document.createElement("p");
  caption.className = "story-card-caption";
  caption.textContent = "1080 × 1920 · Instagram Story card";
  cardPreview.append(frame, caption);
  const rendered = renderStoryCardCanvas(canvas, model);
  if (!rendered) {
    cardPreview.innerHTML = renderShareCardFallback(bottle, link);
    return null;
  }
  if (typeof document !== "undefined" && document.fonts?.ready) {
    document.fonts.ready
      .then(() => {
        if (canvas.isConnected) {
          renderStoryCardCanvas(canvas, model);
        }
      })
      .catch(() => {});
  }
  return { canvas, model };
}

export function openShareDialog(bottle, options = {}) {
  const dialog = document.getElementById("share-dialog");
  if (!dialog || !bottle) {
    return;
  }

  const isReal = Boolean(options.real || options.isReal || bottle.isReal);
  let link;
  if (typeof options.link === "string" && options.link.length > 0) {
    link = options.link;
  } else if (isReal) {
    try {
      link = buildBottleUrl(bottle.id, globalThis.location?.origin ?? "");
    } catch {
      link = getDemoBottleLink(bottle);
    }
  } else {
    link = getDemoBottleLink(bottle);
  }

  const cardPreview = document.getElementById("share-card-preview");
  const linkInput = document.getElementById("share-link-input");
  const copyButton = document.getElementById("share-copy-button");
  const nativeButton = document.getElementById("share-native-button");
  const captionButton = document.getElementById("share-caption-button");
  const storyDownloadButton = document.getElementById("share-story-download");
  const storyRegenerateButton = document.getElementById("share-story-regenerate");
  const dialogCopy = document.getElementById("share-dialog-copy");
  const linkNote = document.getElementById("share-link-note");
  const meta = document.getElementById("share-bottle-meta");
  const copiedMessage = isReal ? "Bottle link copied." : "Demo link copied.";

  let storyPreview = renderStoryPreview(cardPreview, bottle, link);

  if (meta) {
    meta.textContent = `${bottle.title} · by ${bottle.ownerName}`;
  }
  if (linkInput) {
    linkInput.value = link;
    linkInput.setAttribute("aria-label", isReal ? "Bottle link" : "Demo bottle link");
    linkInput.onclick = () => linkInput.select();
  }
  if (dialogCopy) {
    dialogCopy.textContent = isReal
      ? `Send this link to the people you love. They can open ${bottle.ownerName}’s bottle and leave a New Year wish.`
      : `Send this link to the people you love. They don’t need an account - just a name and a wish for ${bottle.ownerName}.`;
  }
  if (linkNote) {
    linkNote.textContent = isReal
      ? "Anyone with this link can open your bottle. Your owner key is never included."
      : "Demo link placeholder - create a real bottle in Bottle Studio to get a live link.";
  }

  if (copyButton) {
    copyButton.onclick = async () => {
      try {
        await copyText(link);
        showToast(copiedMessage, { tone: "success" });
      } catch {
        if (linkInput) {
          linkInput.focus();
          linkInput.select();
        }
        showToast("Couldn’t copy automatically. Select the link and copy it manually.", {
          tone: "error",
        });
      }
    };
  }

  if (nativeButton) {
    nativeButton.hidden = false;
    nativeButton.disabled = false;
    nativeButton.onclick = async () => {
      try {
        const result = await shareLink({
          title: `${bottle.title} - WAVELY`,
          text: `Open ${bottle.ownerName}’s New Year 2027 WAVELY bottle and leave a little wish.`,
          url: link,
        });
        if (result === "copied") {
          showToast("Link copied - paste it wherever you’d like to share.", { tone: "success" });
        } else if (result === "shared") {
          showToast("Shared.", { tone: "success" });
        }
      } catch {
        showToast("Couldn’t share automatically. Copy the link instead.", { tone: "error" });
      }
    };
  }

  if (captionButton) {
    captionButton.onclick = async () => {
      try {
        await copyText(buildShareCaption(link));
        showToast("Share caption copied.", { tone: "success" });
      } catch {
        showToast("Couldn’t copy the caption. Please try again.", { tone: "error" });
      }
    };
  }

  if (storyDownloadButton) {
    storyDownloadButton.onclick = async () => {
      if (!storyPreview) {
        storyPreview = renderStoryPreview(cardPreview, bottle, link);
      }
      if (!storyPreview?.canvas) {
        showToast("Couldn’t prepare the story card. Please try again.", { tone: "error" });
        return;
      }
      try {
        await downloadStoryCardPng(storyPreview.canvas, storyCardFilename(bottle.id));
      } catch {
        showToast("Couldn’t download the story card. Please try again.", { tone: "error" });
      }
    };
  }

  if (storyRegenerateButton) {
    storyRegenerateButton.onclick = () => {
      storyPreview = renderStoryPreview(cardPreview, bottle, link);
      if (meta) {
        meta.textContent = `${bottle.title} · by ${bottle.ownerName}`;
      }
      showToast("Story card refreshed.", { tone: "success" });
    };
  }

  wireDialog(dialog);
  openDialog(dialog);
}

export function initShare({ onNotify } = {}) {
  const buttons = document.querySelectorAll("[data-share-page]");
  if (buttons.length === 0) {
    return;
  }

  buttons.forEach((button) => {
    button.addEventListener("click", async () => {
      const payload = {
        title: "WAVELY - New Year 2027",
        text: "A new year. A thousand wishes. Let your wishes find their way.",
        url: window.location.href.split("#")[0],
      };

      try {
        const result = await shareLink(payload);
        if (result === "copied") {
          const message = "Link copied. Share WAVELY with someone you love.";
          if (typeof onNotify === "function") {
            onNotify(message);
          } else {
            showToast(message, { tone: "success" });
          }
        }
      } catch {
        const message = "Couldn’t share automatically. Copy the address from your browser.";
        if (typeof onNotify === "function") {
          onNotify(message);
        } else {
          showToast(message, { tone: "error" });
        }
      }
    });
  });
}
