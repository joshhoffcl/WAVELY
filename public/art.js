let artworkCounter = 0;

const BOTTLE_PALETTES = Object.freeze({
  crystal: {
    top: "#F7FBFE",
    mid: "#BFD7E8",
    bottom: "#4F86A8",
    stroke: "#EAF2F8",
    glow: "#EAF2F8",
    noteGlow: "#D9B46A",
  },
  ocean: {
    top: "#7BB8D9",
    mid: "#174867",
    bottom: "#0A2A45",
    stroke: "#BFE0F4",
    glow: "#4E9BC7",
    noteGlow: "#D9B46A",
  },
  midnight: {
    top: "#456B92",
    mid: "#102B46",
    bottom: "#071A33",
    stroke: "#91A9BD",
    glow: "#3B6B96",
    noteGlow: "#D9B46A",
  },
  champagne: {
    top: "#F7E6BC",
    mid: "#D9B46A",
    bottom: "#8C6A2E",
    stroke: "#F6E7C4",
    glow: "#D9B46A",
    noteGlow: "#FFF4DA",
  },
  frosted: {
    top: "#FFFFFF",
    mid: "#D7E6F0",
    bottom: "#91A9BD",
    stroke: "#FFFFFF",
    glow: "#EAF2F8",
    noteGlow: "#D9B46A",
  },
});

const NOTE_PALETTES = Object.freeze({
  classic: {
    paper: "#FFF4DA",
    paperDeep: "#EAD7B4",
    ink: "#102B46",
    accent: "#D9B46A",
    seal: "#D9B46A",
  },
  midnight: {
    paper: "#173B5E",
    paperDeep: "#0F2B47",
    ink: "#EAF2F8",
    accent: "#D9B46A",
    seal: "#D9B46A",
  },
  champagne: {
    paper: "#E8C98A",
    paperDeep: "#D9B46A",
    ink: "#102B46",
    accent: "#FFF4DA",
    seal: "#FFF4DA",
  },
  starlight: {
    paper: "#EAF2F8",
    paperDeep: "#D7E6F0",
    ink: "#102B46",
    accent: "#D9B46A",
    seal: "#D9B46A",
  },
  ocean: {
    paper: "#BFD7E8",
    paperDeep: "#9FC4DC",
    ink: "#102B46",
    accent: "#174867",
    seal: "#174867",
  },
});

const NOTE_LAYOUTS = Object.freeze([
  { x: -22, y: 34, rotation: -10, scale: 1.0 },
  { x: 24, y: 44, rotation: 8, scale: 0.95 },
  { x: -8, y: 74, rotation: 4, scale: 1.05 },
  { x: 30, y: 92, rotation: -7, scale: 0.9 },
  { x: -34, y: 98, rotation: 9, scale: 0.9 },
  { x: 4, y: 112, rotation: -4, scale: 0.95 },
  { x: -20, y: 62, rotation: 12, scale: 0.85 },
  { x: 38, y: 68, rotation: -12, scale: 0.8 },
  { x: -42, y: 68, rotation: -6, scale: 0.8 },
  { x: 18, y: 124, rotation: 6, scale: 0.8 },
  { x: -18, y: 128, rotation: -8, scale: 0.8 },
  { x: 42, y: 112, rotation: 10, scale: 0.75 },
]);

const ATMOSPHERE_CONFIG = Object.freeze({
  midnight: {
    stars: 34,
    moonOpacity: 0.95,
    moonHalo: 0.95,
    fireworks: ["#D9B46A", "#EAF2F8", "#D9B46A"],
    particles: 6,
    reflection: 0.55,
  },
  starlit: {
    stars: 64,
    moonOpacity: 0.55,
    moonHalo: 0.5,
    fireworks: ["#EAF2F8"],
    particles: 4,
    reflection: 0.35,
  },
  golden: {
    stars: 24,
    moonOpacity: 0.8,
    moonHalo: 1.1,
    fireworks: ["#D9B46A", "#E8C98A", "#EAF2F8"],
    particles: 10,
    reflection: 0.6,
  },
  moonlit: {
    stars: 20,
    moonOpacity: 1,
    moonHalo: 1.15,
    fireworks: [],
    particles: 4,
    reflection: 0.75,
  },
});

function escapeXml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" };
    return entities[character];
  });
}

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function sparkle(x, y, size, color, opacity = 1) {
  const inner = size * 0.28;
  return `<path d="M ${x} ${y - size} L ${x + inner} ${y - inner} L ${x + size} ${y} L ${x + inner} ${y + inner} L ${x} ${y + size} L ${x - inner} ${y + inner} L ${x - size} ${y} L ${x - inner} ${y - inner} Z" fill="${color}" opacity="${opacity}"/>`;
}

function createStars(count, width, height, seed = 2027) {
  const random = seededRandom(seed);
  const stars = [];

  for (let index = 0; index < count; index += 1) {
    const x = (random() * width).toFixed(1);
    const y = (random() * height * 0.72).toFixed(1);
    const radius = (0.6 + random() * 1.5).toFixed(1);
    const opacity = (0.25 + random() * 0.55).toFixed(2);
    const delay = Math.round(random() * 6000);
    const twinkle = index % 4 === 0 ? " star--twinkle" : "";
    stars.push(
      `<circle class="star${twinkle}" cx="${x}" cy="${y}" r="${radius}" fill="#EAF2F8" opacity="${opacity}" style="--twinkle-delay: -${delay}ms"/>`,
    );
  }

  return stars.join("");
}

function createFireworkBurst({
  cx,
  cy,
  radius,
  rays,
  color,
  opacity = 0.8,
  className = "",
}) {
  const parts = [];
  const offset = (rays % 2) * 0.12;

  for (let index = 0; index < rays; index += 1) {
    const angle = (index / rays) * Math.PI * 2 + offset;
    const inner = radius * (0.24 + (index % 3) * 0.05);
    const outer = radius * (0.76 + (index % 4) * 0.06);
    const x1 = (cx + Math.cos(angle) * inner).toFixed(1);
    const y1 = (cy + Math.sin(angle) * inner).toFixed(1);
    const x2 = (cx + Math.cos(angle) * outer).toFixed(1);
    const y2 = (cy + Math.sin(angle) * outer).toFixed(1);
    const dotX = (cx + Math.cos(angle) * (outer + 5)).toFixed(1);
    const dotY = (cy + Math.sin(angle) * (outer + 5)).toFixed(1);

    parts.push(
      `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${index % 3 === 0 ? 1.8 : 1.2}" stroke-linecap="round" opacity="${opacity}"/>`,
    );

    if (index % 2 === 0) {
      parts.push(
        `<circle cx="${dotX}" cy="${dotY}" r="${index % 4 === 0 ? 2.2 : 1.5}" fill="${color}" opacity="${opacity}"/>`,
      );
    }
  }

  parts.push(
    `<circle cx="${cx}" cy="${cy}" r="${Math.max(2.5, radius * 0.06)}" fill="${color}" opacity="${opacity}"/>`,
  );

  return `<g class="firework ${className}">${parts.join("")}</g>`;
}

function createWavePath(width, height, y, amplitude, segments = 5) {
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

  path += ` L ${endX} ${height + 20} L ${startX} ${height + 20} Z`;
  return path;
}

function normalizeNoteStyle(note) {
  const style = typeof note === "string" ? note : note?.noteStyle;
  return NOTE_PALETTES[style] ? style : "classic";
}

function createMiniNote({
  style = "classic",
  x = 0,
  y = 0,
  rotation = 0,
  scale = 1,
  className = "",
}) {
  const palette = NOTE_PALETTES[style] ?? NOTE_PALETTES.classic;
  return `<g class="mini-note ${className}" transform="translate(${x} ${y}) rotate(${rotation}) scale(${scale})">
    <rect x="-26" y="-18" width="52" height="36" rx="4" fill="${palette.paper}" stroke="${palette.accent}" stroke-opacity=".55" stroke-width="1.2"/>
    <path d="M 10 -18 L 26 -18 L 26 -2 Z" fill="${palette.paperDeep}" opacity=".9"/>
    <path d="M 10 -18 L 10 -2 L 26 -2" fill="none" stroke="${palette.accent}" stroke-opacity=".45" stroke-width="1"/>
    <path d="M -16 -5 H 6 M -16 3 H 10 M -16 11 H 2" fill="none" stroke="${palette.ink}" stroke-opacity=".5" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="17" cy="10" r="4" fill="${palette.seal}"/>
    <path d="M 17 7.6 L 17.8 9.2 L 19.4 10 L 17.8 10.8 L 17 12.4 L 16.2 10.8 L 14.6 10 L 16.2 9.2 Z" fill="${palette.ink}" opacity=".75"/>
  </g>`;
}

function createFoldedLetter({
  style = "classic",
  x = 0,
  y = 50,
  rotation = 7,
  scale = 1,
  className = "",
}) {
  const palette = NOTE_PALETTES[style] ?? NOTE_PALETTES.classic;
  return `<g class="bottle-note ${className}" transform="translate(${x} ${y}) rotate(${rotation}) scale(${scale})">
    <rect x="-44" y="-46" width="88" height="96" rx="9" fill="${palette.paper}" stroke="${palette.accent}" stroke-opacity=".55" stroke-width="1.5"/>
    <path d="M 22 -46 L 44 -46 L 44 -24 Z" fill="${palette.paperDeep}" opacity=".9"/>
    <path d="M 22 -46 L 22 -24 L 44 -24" fill="none" stroke="${palette.accent}" stroke-opacity=".45" stroke-width="1.2"/>
    <path d="M -44 -14 C -30 -22 -18 -8 -4 -16 C 10 -24 22 -10 44 -18" fill="none" stroke="${palette.accent}" stroke-opacity=".45" stroke-width="1.2"/>
    <path d="M -28 0 H 28 M -28 14 H 20 M -28 28 H 30 M -28 42 H 12" fill="none" stroke="${palette.ink}" stroke-opacity=".55" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="22" cy="36" r="8" fill="${palette.seal}"/>
    <path d="M 22 31.5 L 23.2 34.8 L 26.5 36 L 23.2 37.2 L 22 40.5 L 20.8 37.2 L 17.5 36 L 20.8 34.8 Z" fill="${palette.ink}" opacity=".75"/>
  </g>`;
}

function createStopper(stopper, uid) {
  if (stopper === "gold" || stopper === "silver") {
    const gradient = stopper === "gold" ? `url(#${uid}-gold)` : `url(#${uid}-silver)`;
    const highlight = stopper === "gold" ? "#FFF3D0" : "#FFFFFF";
    return `<g class="bottle-stopper">
      <rect x="-24" y="-180" width="48" height="36" rx="11" fill="${gradient}" stroke="${highlight}" stroke-opacity=".45" stroke-width="1.2"/>
      <ellipse cx="0" cy="-180" rx="24" ry="7" fill="${highlight}" opacity=".55"/>
      <path d="M -18 -172 H 18" fill="none" stroke="${highlight}" stroke-opacity=".55" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M -18 -158 H 18" fill="none" stroke="#071A33" stroke-opacity=".18" stroke-width="1.2" stroke-linecap="round"/>
      <circle cx="-10" cy="-168" r="2" fill="${highlight}" opacity=".7"/>
    </g>`;
  }

  return `<g class="bottle-stopper">
    <rect x="-18" y="-174" width="36" height="28" rx="8" fill="#D9B46A"/>
    <rect x="-18" y="-174" width="36" height="10" rx="5" fill="#E8C98A" opacity=".8"/>
    <path d="M -12 -162 H 12" fill="none" stroke="#B58E45" stroke-width="1.5" opacity=".6"/>
    <circle cx="-9" cy="-168" r="1.5" fill="#F6E7C4" opacity=".7"/>
  </g>`;
}

function createRibbonBow({ x, y, scale = 1, rotation = 0, color = "#D9B46A", opacity = 1 }) {
  return `<g transform="translate(${x} ${y}) rotate(${rotation}) scale(${scale})" opacity="${opacity}">
    <path d="M 0 0 C -18 -18 -36 -10 -30 4 C -26 14 -10 10 0 0 Z" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 0 0 C 18 -18 36 -10 30 4 C 26 14 10 10 0 0 Z" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 0 0 C -8 18 -18 28 -24 38 M 0 0 C 8 18 18 28 24 38" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="0" cy="0" r="4" fill="#E8C98A"/>
  </g>`;
}

function createDecoration(decoration) {
  if (decoration === "minimal") {
    return `<g class="bottle-decoration bottle-decoration--minimal">
      <circle cx="-96" cy="-40" r="2" fill="#EAF2F8" opacity=".35"/>
      <circle cx="102" cy="60" r="1.6" fill="#D9B46A" opacity=".4"/>
    </g>`;
  }

  if (decoration === "ribbons") {
    return `<g class="bottle-decoration bottle-decoration--ribbons">
      ${createRibbonBow({ x: 0, y: -118, scale: 0.72, rotation: 0, color: "#D9B46A" })}
      ${createRibbonBow({ x: -104, y: 34, scale: 0.55, rotation: -18, color: "#EAF2F8", opacity: 0.7 })}
      ${createRibbonBow({ x: 106, y: 86, scale: 0.5, rotation: 16, color: "#D9B46A", opacity: 0.75 })}
    </g>`;
  }

  if (decoration === "sparkles") {
    const positions = [
      { x: -108, y: -76, s: 9, c: "#D9B46A", o: 0.9 },
      { x: 98, y: -98, s: 7, c: "#EAF2F8", o: 0.75 },
      { x: 116, y: 18, s: 8, c: "#D9B46A", o: 0.8 },
      { x: -118, y: 42, s: 6, c: "#EAF2F8", o: 0.65 },
      { x: 82, y: 120, s: 6, c: "#D9B46A", o: 0.7 },
      { x: -88, y: 128, s: 5, c: "#EAF2F8", o: 0.6 },
      { x: 54, y: -142, s: 5, c: "#D9B46A", o: 0.65 },
      { x: -64, y: -128, s: 4, c: "#EAF2F8", o: 0.55 },
    ];
    return `<g class="bottle-decoration bottle-decoration--sparkles">${positions
      .map(
        (position, index) =>
          `<g class="bottle-sparkle" style="--sparkle-delay: -${(index * 0.6).toFixed(1)}s">${sparkle(position.x, position.y, position.s, position.c, position.o)}</g>`,
      )
      .join("")}</g>`;
  }

  if (decoration === "confetti") {
    const pieces = [
      { x: -108, y: -64, r: 18, c: "#D9B46A", w: 8, h: 4 },
      { x: 96, y: -88, r: -24, c: "#EAF2F8", w: 6, h: 6 },
      { x: 112, y: 12, r: 36, c: "#E8C98A", w: 9, h: 4 },
      { x: -116, y: 34, r: -32, c: "#91A9BD", w: 7, h: 4 },
      { x: 84, y: 108, r: 14, c: "#D9B46A", w: 8, h: 4 },
      { x: -86, y: 122, r: -18, c: "#EAF2F8", w: 6, h: 6 },
      { x: 58, y: -132, r: 42, c: "#E8C98A", w: 7, h: 4 },
      { x: -62, y: -120, r: -40, c: "#D9B46A", w: 6, h: 6 },
      { x: 126, y: 64, r: 22, c: "#91A9BD", w: 8, h: 4 },
      { x: -128, y: 82, r: -12, c: "#D9B46A", w: 7, h: 4 },
      { x: 24, y: -152, r: 30, c: "#EAF2F8", w: 5, h: 5 },
      { x: -30, y: 158, r: -20, c: "#E8C98A", w: 8, h: 4 },
    ];
    return `<g class="bottle-decoration bottle-decoration--confetti">${pieces
      .map((piece, index) => {
        const shape =
          piece.w === piece.h
            ? `<circle cx="${piece.x}" cy="${piece.y}" r="${piece.w / 2}" fill="${piece.c}" opacity=".8"/>`
            : `<rect x="${piece.x - piece.w / 2}" y="${piece.y - piece.h / 2}" width="${piece.w}" height="${piece.h}" rx="2" fill="${piece.c}" opacity=".82"/>`;
        return `<g class="bottle-confetti" style="--confetti-delay: -${(index * 0.45).toFixed(1)}s; transform-origin: ${piece.x}px ${piece.y}px; transform: rotate(${piece.r}deg)">${shape}</g>`;
      })
      .join("")}</g>`;
  }

  const starPositions = [
    { x: -104, y: -70, s: 9, c: "#D9B46A", o: 0.85 },
    { x: 96, y: -96, s: 7, c: "#EAF2F8", o: 0.7 },
    { x: 112, y: 24, s: 6, c: "#D9B46A", o: 0.75 },
    { x: -116, y: 44, s: 5, c: "#EAF2F8", o: 0.6 },
    { x: 78, y: 118, s: 5, c: "#D9B46A", o: 0.65 },
    { x: -84, y: 132, s: 4, c: "#EAF2F8", o: 0.55 },
  ];

  return `<g class="bottle-decoration bottle-decoration--stars">${starPositions
    .map(
      (position, index) =>
        `<g class="bottle-sparkle" style="--sparkle-delay: -${(index * 0.7).toFixed(1)}s">${sparkle(position.x, position.y, position.s, position.c, position.o)}</g>`,
    )
    .join("")}</g>`;
}

function createFloatingNotes(notes) {
  if (!notes.length) {
    return "";
  }

  const positions = [
    { x: -132, y: 30, rotation: -14, scale: 0.82 },
    { x: 128, y: 88, rotation: 12, scale: 0.76 },
    { x: 104, y: -54, rotation: 8, scale: 0.68 },
  ];

  return `<g class="floating-notes">${positions
    .map((position, index) =>
      createMiniNote({
        style: normalizeNoteStyle(notes[index % notes.length]),
        x: position.x,
        y: position.y,
        rotation: position.rotation,
        scale: position.scale,
        className: `note-float note-float--${index + 1}`,
      }),
    )
    .join("")}</g>`;
}

function createParticles(count, width, height, seed = 2027) {
  const random = seededRandom(seed);
  const particles = [];

  for (let index = 0; index < count; index += 1) {
    const x = (80 + random() * (width - 160)).toFixed(1);
    const y = (80 + random() * (height * 0.62)).toFixed(1);
    const radius = (1.2 + random() * 1.8).toFixed(1);
    const color = index % 3 === 0 ? "#EAF2F8" : "#D9B46A";
    const delay = Math.round(random() * 5000);
    const opacity = (0.3 + random() * 0.45).toFixed(2);
    particles.push(
      `<circle class="particle" cx="${x}" cy="${y}" r="${radius}" fill="${color}" opacity="${opacity}" style="--particle-delay: -${delay}ms"/>`,
    );
  }

  return particles.join("");
}

function createMoon(cx, cy, radius, uid, haloColor, opacity, haloOpacity) {
  return `<g class="art-moon" opacity="${opacity}">
    <circle cx="${cx}" cy="${cy}" r="${(radius * 2.7).toFixed(1)}" fill="url(#${uid}-moon-halo)" opacity="${haloOpacity}"/>
    <circle cx="${cx}" cy="${cy}" r="${radius}" fill="url(#${uid}-moon)"/>
    <circle cx="${(cx - radius * 0.32).toFixed(1)}" cy="${(cy - radius * 0.32).toFixed(1)}" r="${(radius * 0.18).toFixed(1)}" fill="#91A9BD" opacity=".16"/>
    <circle cx="${(cx + radius * 0.32).toFixed(1)}" cy="${(cy + radius * 0.3).toFixed(1)}" r="${(radius * 0.12).toFixed(1)}" fill="#91A9BD" opacity=".14"/>
    <circle cx="${(cx + radius * 0.26).toFixed(1)}" cy="${(cy - radius * 0.4).toFixed(1)}" r="${(radius * 0.07).toFixed(1)}" fill="#91A9BD" opacity=".12"/>
  </g>`;
}

export function createBottleArtwork(options = {}) {
  const {
    layout = "stage",
    color = "ocean",
    stopper = "gold",
    decoration = "stars",
    atmosphere = "midnight",
    notes = [],
    noteCount,
    glow,
    floatingNotes = false,
    idPrefix,
    className = "",
    ariaLabel = "A glass bottle of New Year wishes floating on a moonlit ocean.",
    decorative = false,
  } = options;

  const isHero = layout === "hero";
  const width = isHero ? 920 : 640;
  const height = isHero ? 680 : 640;
  const uid = String(idPrefix ?? `wavely-art-${++artworkCounter}`).replace(/[^a-zA-Z0-9_-]/g, "") || `wavely-art-${++artworkCounter}`;
  const palette = BOTTLE_PALETTES[color] ?? BOTTLE_PALETTES.ocean;
  const atmosphereConfig = ATMOSPHERE_CONFIG[atmosphere] ?? ATMOSPHERE_CONFIG.midnight;
  const noteList = Array.isArray(notes) ? notes : [];
  const totalNotes = Number.isFinite(noteCount) ? noteCount : noteList.length;
  const glowLevel = Math.max(
    0,
    Math.min(1, Number.isFinite(glow) ? glow : 0.25 + totalNotes * 0.08),
  );

  const bottle = isHero
    ? { cx: 460, cy: 356, scale: 1.08, rotate: -8 }
    : { cx: 320, cy: 326, scale: 1, rotate: -9 };
  const moon = isHero ? { cx: 724, cy: 124, r: 46 } : { cx: 500, cy: 112, r: 44 };
  const waveY = isHero ? 512 : 474;
  const moonHaloColor = atmosphere === "golden" ? "#D9B46A" : "#EAF2F8";
  const fireworkPositions = isHero
    ? [
        { cx: 170, cy: 150, radius: 82, rays: 20 },
        { cx: 760, cy: 250, radius: 52, rays: 14 },
        { cx: 330, cy: 92, radius: 44, rays: 14 },
      ]
    : [
        { cx: 132, cy: 138, radius: 72, rays: 18 },
        { cx: 366, cy: 86, radius: 46, rays: 14 },
        { cx: 574, cy: 252, radius: 38, rays: 12 },
      ];

  const stars = createStars(atmosphereConfig.stars, width, height, isHero ? 2027 : 2028);
  const fireworks = fireworkPositions
    .slice(0, atmosphereConfig.fireworks.length)
    .map((position, index) =>
      createFireworkBurst({
        ...position,
        color: atmosphereConfig.fireworks[index],
        opacity: index === 0 ? 0.82 : 0.55,
        className: `firework--${index + 1}`,
      }),
    )
    .join("");

  const backWave = createWavePath(width, height, waveY, 22, 5);
  const midWave = createWavePath(width, height, waveY + 26, 20, 4);
  const frontWave = createWavePath(width, height, waveY + 74, 24, 5);
  const maskX = -80;
  const maskY = Math.round(height * 0.62);
  const maskWidth = width + 160;
  const maskHeight = height - maskY + 20;

  const notesInside =
    noteList.length === 0
      ? `<g class="bottle-empty-glow">
          <circle cx="0" cy="70" r="34" fill="url(#${uid}-note-glow)" opacity=".35"/>
          ${sparkle(0, 70, 9, "#D9B46A", 0.55)}
        </g>`
      : noteList.length === 1
        ? createFoldedLetter({ style: normalizeNoteStyle(noteList[0]), x: 0, y: 50, rotation: 7, scale: 1 })
        : noteList
            .slice(0, NOTE_LAYOUTS.length)
            .map((note, index) =>
              createMiniNote({
                style: normalizeNoteStyle(note),
                ...NOTE_LAYOUTS[index],
              }),
            )
            .join("");

  const floating = floatingNotes || noteList.length > 1 ? createFloatingNotes(noteList) : "";
  const reflectionOpacity = atmosphereConfig.reflection;
  const reflectionEllipses = Array.from({ length: 6 }, (_, index) => {
    const y = waveY + 38 + index * 18;
    const rx = 34 - index * 4;
    const color = index % 2 === 0 ? "#EAF2F8" : "#D9B46A";
    const opacity = (0.45 - index * 0.05).toFixed(2);
    return `<ellipse cx="${moon.cx}" cy="${y}" rx="${rx}" ry="${3.5 - index * 0.25}" fill="${color}" opacity="${opacity}"/>`;
  }).join("");

  const ariaAttributes = decorative
    ? 'aria-hidden="true"'
    : `role="img" aria-label="${escapeXml(ariaLabel)}"`;

  return `<svg class="bottle-svg ${className}" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid meet" ${ariaAttributes} focusable="false">
    <defs>
      <radialGradient id="${uid}-moon-halo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${moonHaloColor}" stop-opacity=".32"/>
        <stop offset="45%" stop-color="${moonHaloColor}" stop-opacity=".12"/>
        <stop offset="100%" stop-color="${moonHaloColor}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="${uid}-moon" cx="38%" cy="34%" r="70%">
        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="55%" stop-color="#EAF2F8"/>
        <stop offset="100%" stop-color="#B9CBD9"/>
      </radialGradient>
      <radialGradient id="${uid}-bottle-halo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${palette.glow}" stop-opacity=".34"/>
        <stop offset="55%" stop-color="${palette.glow}" stop-opacity=".1"/>
        <stop offset="100%" stop-color="${palette.glow}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="${uid}-note-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${palette.noteGlow}" stop-opacity=".55"/>
        <stop offset="55%" stop-color="${palette.noteGlow}" stop-opacity=".16"/>
        <stop offset="100%" stop-color="${palette.noteGlow}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="${uid}-glass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${palette.top}" stop-opacity=".78"/>
        <stop offset="38%" stop-color="${palette.mid}" stop-opacity=".55"/>
        <stop offset="72%" stop-color="${palette.bottom}" stop-opacity=".72"/>
        <stop offset="100%" stop-color="${palette.bottom}" stop-opacity=".9"/>
      </linearGradient>
      <linearGradient id="${uid}-glass-shine" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity=".55"/>
        <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="${uid}-gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#F6E7C4"/>
        <stop offset="45%" stop-color="#D9B46A"/>
        <stop offset="100%" stop-color="#9C7735"/>
      </linearGradient>
      <linearGradient id="${uid}-silver" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="45%" stop-color="#C9D8E4"/>
        <stop offset="100%" stop-color="#7E98AD"/>
      </linearGradient>
      <linearGradient id="${uid}-water-back" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#174867" stop-opacity=".55"/>
        <stop offset="100%" stop-color="#071A33" stop-opacity=".1"/>
      </linearGradient>
      <linearGradient id="${uid}-water-front" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#102B46" stop-opacity=".9"/>
        <stop offset="100%" stop-color="#071A33" stop-opacity=".95"/>
      </linearGradient>
      <linearGradient id="${uid}-water-fade-h" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#000000"/>
        <stop offset="10%" stop-color="#000000"/>
        <stop offset="22%" stop-color="#FFFFFF"/>
        <stop offset="78%" stop-color="#FFFFFF"/>
        <stop offset="90%" stop-color="#000000"/>
        <stop offset="100%" stop-color="#000000"/>
      </linearGradient>
      <linearGradient id="${uid}-water-fade-v" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#000000" stop-opacity="0"/>
        <stop offset="58%" stop-color="#000000" stop-opacity="0"/>
        <stop offset="100%" stop-color="#000000" stop-opacity="1"/>
      </linearGradient>
      <mask id="${uid}-water-mask" maskUnits="userSpaceOnUse" x="${maskX}" y="${maskY}" width="${maskWidth}" height="${maskHeight}">
        <rect x="${maskX}" y="${maskY}" width="${maskWidth}" height="${maskHeight}" fill="url(#${uid}-water-fade-h)"/>
        <rect x="${maskX}" y="${maskY}" width="${maskWidth}" height="${maskHeight}" fill="url(#${uid}-water-fade-v)"/>
      </mask>
      <clipPath id="${uid}-bottle-clip">
        <path d="M -22 -132 L -22 -78 C -22 -58 -78 -52 -78 8 L -78 112 C -78 142 -52 158 0 158 C 52 158 78 142 78 112 L 78 8 C 78 -52 22 -58 22 -78 L 22 -132 Z"/>
      </clipPath>
    </defs>

    <g class="art-stars">${stars}</g>
    ${createMoon(moon.cx, moon.cy, moon.r, uid, moonHaloColor, atmosphereConfig.moonOpacity, atmosphereConfig.moonHalo)}
    <g class="art-fireworks">${fireworks}</g>

    <g mask="url(#${uid}-water-mask)">
      <path class="wave-layer wave-layer--back" d="${backWave}" fill="url(#${uid}-water-back)"/>
    </g>

    <circle cx="${bottle.cx}" cy="${bottle.cy + 18}" r="${isHero ? 210 : 170}" fill="url(#${uid}-bottle-halo)" opacity="${(0.35 + glowLevel * 0.45).toFixed(2)}"/>

    <g class="bottle-float">
      <g transform="translate(${bottle.cx} ${bottle.cy}) rotate(${bottle.rotate}) scale(${bottle.scale})">
        <ellipse cx="0" cy="176" rx="92" ry="16" fill="#071A33" opacity=".5"/>

        ${createStopper(stopper, uid)}

        <rect x="-29" y="-148" width="58" height="17" rx="8.5" fill="url(#${uid}-glass)" stroke="${palette.stroke}" stroke-opacity=".55" stroke-width="2"/>

        <path d="M -22 -132 L -22 -78 C -22 -58 -78 -52 -78 8 L -78 112 C -78 142 -52 158 0 158 C 52 158 78 142 78 112 L 78 8 C 78 -52 22 -58 22 -78 L 22 -132 Z" fill="url(#${uid}-glass)" stroke="${palette.stroke}" stroke-opacity=".62" stroke-width="2.4"/>
        ${color === "frosted" ? `<path d="M -22 -132 L -22 -78 C -22 -58 -78 -52 -78 8 L -78 112 C -78 142 -52 158 0 158 C 52 158 78 142 78 112 L 78 8 C 78 -52 22 -58 22 -78 L 22 -132 Z" fill="#FFFFFF" opacity=".12"/>` : ""}
        <path d="M 22 -120 C 44 -104 58 -82 61 -54" fill="none" stroke="#FFFFFF" stroke-opacity=".26" stroke-width="3.2" stroke-linecap="round"/>

        <g clip-path="url(#${uid}-bottle-clip)">
          <ellipse cx="0" cy="52" rx="92" ry="112" fill="url(#${uid}-note-glow)" opacity="${(0.35 + glowLevel * 0.55).toFixed(2)}"/>
          ${notesInside}
          <path d="M -58 12 C -58 -28 -30 -42 -30 -72" fill="none" stroke="url(#${uid}-glass-shine)" stroke-width="7" stroke-linecap="round" opacity=".7"/>
          <path d="M -64 76 C -64 100 -60 118 -48 132" fill="none" stroke="#FFFFFF" stroke-opacity=".22" stroke-width="4" stroke-linecap="round"/>
          <path d="M 58 30 C 62 54 62 86 54 112" fill="none" stroke="#FFFFFF" stroke-opacity=".12" stroke-width="3" stroke-linecap="round"/>
        </g>

        <path d="M -22 -132 L -22 -78 C -22 -58 -78 -52 -78 8" fill="none" stroke="#FFFFFF" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/>

        <path d="M -23 -122 C -8 -114 8 -114 23 -122" fill="none" stroke="#D9B46A" stroke-width="3" stroke-linecap="round"/>
        <path d="M -23 -116 C -8 -108 8 -108 23 -116" fill="none" stroke="#D9B46A" stroke-opacity=".65" stroke-width="2" stroke-linecap="round"/>

        <path d="M 22 -120 C 28 -122 32 -118 36 -112" fill="none" stroke="#D9B46A" stroke-width="1.6" stroke-linecap="round"/>
        <g transform="translate(34 -112) rotate(12)">
          <path d="M 0 0 L 14 -8 L 34 4 L 34 34 L 14 42 L 0 30 Z" fill="#D9B46A" stroke="#F0D596" stroke-width="1.2"/>
          <circle cx="10" cy="6" r="2.2" fill="#071A33" opacity=".7"/>
          <text x="17" y="26" text-anchor="middle" font-family="'Instrument Sans', sans-serif" font-size="12" font-weight="700" fill="#071A33" letter-spacing=".1">2027</text>
        </g>

        ${createDecoration(decoration)}
        ${floating}
      </g>
    </g>

    <ellipse cx="${bottle.cx}" cy="${waveY + 32}" rx="${isHero ? 100 : 92}" ry="13" fill="#071A33" opacity=".45"/>

    <g mask="url(#${uid}-water-mask)">
      <path class="wave-layer wave-layer--mid" d="${midWave}" fill="#102B46" opacity=".72"/>
      <g class="moon-reflection" opacity="${reflectionOpacity}">
        ${reflectionEllipses}
      </g>
      <g class="wave-glints" aria-hidden="true">
        ${sparkle(width * 0.18, waveY + 52, 5, "#EAF2F8", 0.55)}
        ${sparkle(width * 0.72, waveY + 44, 4, "#D9B46A", 0.55)}
        ${sparkle(width * 0.84, waveY + 86, 4.5, "#EAF2F8", 0.4)}
      </g>
      <path class="wave-layer wave-layer--front" d="${frontWave}" fill="url(#${uid}-water-front)"/>
      <g fill="none" stroke="#EAF2F8" stroke-linecap="round" opacity=".22">
        <path d="M ${width * 0.11} ${waveY + 38} C ${width * 0.19} ${waveY + 26} ${width * 0.25} ${waveY + 46} ${width * 0.33} ${waveY + 36}" stroke-width="1.5"/>
        <path d="M ${width * 0.67} ${waveY + 58} C ${width * 0.75} ${waveY + 46} ${width * 0.83} ${waveY + 66} ${width * 0.92} ${waveY + 52}" stroke-width="1.5"/>
        <path d="M ${width * 0.23} ${waveY + 100} C ${width * 0.33} ${waveY + 84} ${width * 0.41} ${waveY + 106} ${width * 0.5} ${waveY + 92}" stroke-width="1.2"/>
      </g>
    </g>

    <g class="art-particles">${createParticles(atmosphereConfig.particles, width, height, isHero ? 2027 : 2028)}</g>
  </svg>`;
}

export function createHeroScene() {
  return createBottleArtwork({
    layout: "hero",
    color: "crystal",
    stopper: "gold",
    decoration: "stars",
    atmosphere: "midnight",
    notes: [{ noteStyle: "classic" }],
    floatingNotes: true,
    glow: 0.65,
    idPrefix: "wavely-hero",
    ariaLabel:
      "A glass bottle carrying a folded handwritten letter floats above a moonlit ocean beneath golden fireworks.",
  });
}

export function createBottleScene() {
  return createHeroScene();
}

export function createOceanBackdrop() {
  const stars = createStars(54, 1440, 900, 2027);

  return `<svg class="ocean-svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <g class="backdrop-stars">${stars}</g>
    <g class="backdrop-waves" opacity=".55">
      <path class="wave-layer wave-layer--back" d="M -100 760 C 120 720 260 800 480 760 C 700 720 860 800 1080 760 C 1240 730 1380 770 1540 744 L 1540 920 L -100 920 Z" fill="#102B46" opacity=".55"/>
      <path class="wave-layer wave-layer--front" d="M -100 812 C 140 776 300 850 540 812 C 780 774 940 850 1180 812 C 1320 790 1440 816 1540 800 L 1540 920 L -100 920 Z" fill="#071A33" opacity=".8"/>
    </g>
  </svg>`;
}

function createMiniBottle() {
  return `
    <ellipse cx="0" cy="164" rx="66" ry="10" fill="#071A33" opacity=".35"/>
    <rect x="-17" y="-170" width="34" height="26" rx="7" fill="#D9B46A"/>
    <rect x="-17" y="-170" width="34" height="9" rx="4.5" fill="#F0D596" opacity=".8"/>
    <rect x="-27" y="-145" width="54" height="15" rx="7.5" fill="#EAF2F8" fill-opacity=".12" stroke="#EAF2F8" stroke-opacity=".65" stroke-width="2"/>
    <path d="M -21 -131 L -21 -78 C -21 -58 -72 -52 -72 8 L -72 110 C -72 138 -48 154 0 154 C 48 154 72 138 72 110 L 72 8 C 72 -52 21 -58 21 -78 L 21 -131 Z" fill="#EAF2F8" fill-opacity=".1" stroke="#EAF2F8" stroke-opacity=".7" stroke-width="2.4"/>
    <ellipse cx="0" cy="44" rx="58" ry="72" fill="#D9B46A" opacity=".18"/>
    <g transform="rotate(7 0 42)">
      <rect x="-38" y="-6" width="76" height="90" rx="8" fill="#FFF4DA" stroke="#FFFFFF" stroke-opacity=".5" stroke-width="1.4"/>
      <path d="M -24 20 H 24 M -24 34 H 16 M -24 48 H 26 M -24 62 H 10" stroke="#174867" stroke-opacity=".55" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="20" cy="72" r="7" fill="#D9B46A"/>
    </g>
    <path d="M -52 14 C -52 -24 -28 -40 -28 -70" fill="none" stroke="#FFFFFF" stroke-opacity=".35" stroke-width="6" stroke-linecap="round"/>
    <path d="M -21 -122 C -8 -115 8 -115 21 -122" fill="none" stroke="#D9B46A" stroke-width="2.8" stroke-linecap="round"/>
  `;
}

export function createBottleMark() {
  return `<svg viewBox="0 0 160 160" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="wavely-mark-halo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#D9B46A" stop-opacity=".28"/>
        <stop offset="100%" stop-color="#D9B46A" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <circle cx="80" cy="80" r="76" fill="url(#wavely-mark-halo)"/>
    <circle cx="80" cy="80" r="58" fill="none" stroke="#91A9BD" stroke-opacity=".18"/>
    <g transform="translate(80 82) rotate(-8) scale(.46)">${createMiniBottle()}</g>
    ${sparkle(34, 42, 6, "#D9B46A")}
    ${sparkle(128, 54, 4, "#EAF2F8", 0.75)}
    ${sparkle(122, 112, 3.5, "#D9B46A", 0.8)}
  </svg>`;
}

function createCreateStepArt() {
  return `<svg viewBox="0 0 180 120" aria-hidden="true" focusable="false">
    <circle cx="90" cy="60" r="46" fill="#174867" fill-opacity=".28"/>
    <circle cx="90" cy="60" r="46" fill="none" stroke="#91A9BD" stroke-opacity=".18"/>
    <g transform="translate(90 60) rotate(-8) scale(.36)">${createMiniBottle()}</g>
    ${sparkle(42, 30, 7, "#D9B46A")}
    ${sparkle(140, 38, 5, "#EAF2F8", 0.8)}
    ${sparkle(136, 86, 4, "#D9B46A")}
    <circle cx="48" cy="88" r="2" fill="#EAF2F8" opacity=".5"/>
  </svg>`;
}

function createShareStepArt() {
  return `<svg viewBox="0 0 180 120" aria-hidden="true" focusable="false">
    <circle cx="90" cy="60" r="46" fill="#174867" fill-opacity=".28"/>
    <path d="M 28 84 C 48 48 78 38 106 52" fill="none" stroke="#91A9BD" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="2 7"/>
    <path d="M 96 54 L 154 26 L 134 84 L 118 62 Z" fill="#EAF2F8" fill-opacity=".12" stroke="#EAF2F8" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M 96 54 L 118 62 L 154 26" fill="none" stroke="#D9B46A" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M 118 62 L 114 78 L 124 68" fill="none" stroke="#EAF2F8" stroke-opacity=".55" stroke-width="1.6" stroke-linejoin="round"/>
    ${sparkle(40, 34, 7, "#D9B46A")}
    ${sparkle(150, 94, 4, "#EAF2F8", 0.7)}
    <circle cx="58" cy="92" r="2" fill="#D9B46A" opacity=".7"/>
  </svg>`;
}

function createReceiveStepArt() {
  return `<svg viewBox="0 0 180 120" aria-hidden="true" focusable="false">
    <circle cx="90" cy="62" r="48" fill="#174867" fill-opacity=".28"/>
    <g transform="translate(90 68) rotate(6) scale(.32)">${createMiniBottle()}</g>
    <g transform="translate(44 34) rotate(-12)">
      <rect x="-15" y="-11" width="30" height="22" rx="4" fill="#FFF4DA" stroke="#D9B46A" stroke-width="1.2"/>
      <path d="M -9 -3 H 9 M -9 3 H 5" fill="none" stroke="#174867" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/>
    </g>
    <g transform="translate(132 28) rotate(10)">
      <rect x="-14" y="-10" width="28" height="20" rx="4" fill="#FFF4DA" stroke="#D9B46A" stroke-width="1.2"/>
      <path d="M -8 -2 H 8 M -8 4 H 4" fill="none" stroke="#174867" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/>
    </g>
    <g transform="translate(142 64) rotate(-6)">
      <rect x="-12" y="-9" width="24" height="18" rx="4" fill="#FFF4DA" stroke="#D9B46A" stroke-width="1.2" opacity=".9"/>
      <path d="M -7 -2 H 7 M -7 3 H 3" fill="none" stroke="#174867" stroke-opacity=".55" stroke-width="1.4" stroke-linecap="round"/>
    </g>
    ${sparkle(36, 72, 5, "#D9B46A")}
    ${sparkle(112, 16, 4, "#EAF2F8", 0.7)}
  </svg>`;
}

export function createStepArt(kind) {
  switch (kind) {
    case "create":
      return createCreateStepArt();
    case "share":
      return createShareStepArt();
    case "receive":
      return createReceiveStepArt();
    default:
      return "";
  }
}

export function createOptionIcon(kind, id) {
  if (kind === "stopper") {
    const fill = id === "gold" ? "#D9B46A" : id === "silver" ? "#D7E6F0" : "#C99A5B";
    const highlight = id === "gold" ? "#F6E7C4" : id === "silver" ? "#FFFFFF" : "#E8C98A";
    return `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <rect x="17" y="8" width="14" height="12" rx="4" fill="${fill}"/>
      <rect x="17" y="8" width="14" height="4" rx="2" fill="${highlight}" opacity=".8"/>
      <rect x="14" y="20" width="20" height="5" rx="2.5" fill="#EAF2F8" fill-opacity=".12" stroke="#EAF2F8" stroke-opacity=".5" stroke-width="1.2"/>
      <path d="M17 25v7c0 2-1 3.4-2.6 4.8C12.6 38.4 11 40.6 11 43h26c0-2.4-1.6-4.6-3.4-6.2C32 35.4 31 34 31 32v-7" fill="#EAF2F8" fill-opacity=".08" stroke="#EAF2F8" stroke-opacity=".55" stroke-width="1.4" stroke-linejoin="round"/>
    </svg>`;
  }

  if (kind === "decoration") {
    if (id === "ribbons") {
      return `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
        <path d="M24 22C17 13 8 15 10 22c1.5 5 8 4 14 0Z" fill="none" stroke="#D9B46A" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M24 22c7-9 16-7 14 0-1.5 5-8 4-14 0Z" fill="none" stroke="#D9B46A" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M24 22c-3 7-7 11-10 16M24 22c3 7 7 11 10 16" fill="none" stroke="#D9B46A" stroke-width="2" stroke-linecap="round"/>
        <circle cx="24" cy="22" r="2.6" fill="#E8C98A"/>
      </svg>`;
    }
    if (id === "sparkles") {
      return `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
        ${sparkle(24, 24, 10, "#D9B46A", 0.95)}
        ${sparkle(12, 14, 5, "#EAF2F8", 0.8)}
        ${sparkle(37, 34, 4.5, "#EAF2F8", 0.7)}
        ${sparkle(36, 12, 3.5, "#D9B46A", 0.8)}
      </svg>`;
    }
    if (id === "confetti") {
      return `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
        <rect x="10" y="12" width="8" height="4" rx="2" fill="#D9B46A" transform="rotate(24 14 14)"/>
        <rect x="29" y="10" width="7" height="7" rx="2" fill="#EAF2F8" transform="rotate(-18 32 13)"/>
        <rect x="30" y="28" width="8" height="4" rx="2" fill="#E8C98A" transform="rotate(32 34 30)"/>
        <rect x="11" y="30" width="6" height="6" rx="2" fill="#91A9BD" transform="rotate(-28 14 33)"/>
        <circle cx="24" cy="23" r="2.4" fill="#D9B46A"/>
      </svg>`;
    }
    if (id === "minimal") {
      return `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
        <path d="M8 28c5-5 10-5 15 0s10 5 15 0 8-3 8-3" fill="none" stroke="#91A9BD" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="24" cy="16" r="2" fill="#D9B46A"/>
      </svg>`;
    }
    return `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      ${sparkle(16, 16, 7, "#D9B46A", 0.9)}
      ${sparkle(32, 20, 5, "#EAF2F8", 0.8)}
      ${sparkle(24, 34, 4, "#D9B46A", 0.75)}
    </svg>`;
  }

  return "";
}

export function renderOceanBackdrop(container) {
  if (!container) {
    return;
  }
  container.innerHTML = createOceanBackdrop();
}

export function renderHeroArt(container) {
  if (!container) {
    return;
  }
  container.innerHTML = createHeroScene();
}

export function renderStepArt(root = document) {
  const targets = root.querySelectorAll("[data-step-art]");
  targets.forEach((target) => {
    target.innerHTML = createStepArt(target.dataset.stepArt);
  });
}

export function renderBottleArtwork(container, options = {}) {
  if (!container) {
    return;
  }
  container.innerHTML = createBottleArtwork(options);
}
