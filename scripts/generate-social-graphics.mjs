import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  DEFAULT_SITE_URL,
  SOCIAL_DESIGNS,
  SOCIAL_FORMATS,
  buildSocialGraphic,
  socialGraphicFilename,
} from "../public/social-graphics.js";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SCRIPT_DIR, "..");
const PUBLIC_DIR = path.join(ROOT, "public");
const OUTPUT_DIR = path.join(PUBLIC_DIR, "assets", "social");
const PNG_DIR = path.join(OUTPUT_DIR, "png");
const CDP_PORT = 9361;

const FONT_FILES = {
  displayRoman: "fraunces-latin-roman.woff2",
  displayItalic: "fraunces-latin-italic.woff2",
  bodyRoman: "instrument-sans-latin-roman.woff2",
};

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);
  const found = candidates.find((candidate) => existsSync(candidate));
  if (!found) {
    throw new Error("Could not find Chrome. Set CHROME_PATH to a Chromium-based browser executable.");
  }
  return found;
}

async function loadFontCss() {
  const fontsDir = path.join(PUBLIC_DIR, "assets", "fonts");
  const entries = {};
  for (const [key, filename] of Object.entries(FONT_FILES)) {
    const buffer = await readFile(path.join(fontsDir, filename));
    entries[key] = buffer.toString("base64");
  }
  return {
    relative: `@font-face{font-family:"Fraunces";font-style:normal;font-weight:500 600;src:url("../fonts/${FONT_FILES.displayRoman}") format("woff2");}
@font-face{font-family:"Fraunces";font-style:italic;font-weight:500 600;src:url("../fonts/${FONT_FILES.displayItalic}") format("woff2");}
@font-face{font-family:"Instrument Sans";font-style:normal;font-weight:400 700;src:url("../fonts/${FONT_FILES.bodyRoman}") format("woff2");}`,
    embedded: `@font-face{font-family:"Fraunces";font-style:normal;font-weight:500 600;src:url("data:font/woff2;base64,${entries.displayRoman}") format("woff2");}
@font-face{font-family:"Fraunces";font-style:italic;font-weight:500 600;src:url("data:font/woff2;base64,${entries.displayItalic}") format("woff2");}
@font-face{font-family:"Instrument Sans";font-style:normal;font-weight:400 700;src:url("data:font/woff2;base64,${entries.bodyRoman}") format("woff2");}`,
  };
}

function captionMarkdown() {
  const lines = [
    "# WAVELY 2027 Social Media Captions",
    "",
    `Website: ${DEFAULT_SITE_URL}`,
    "",
    "Ready-to-post copy for the six WAVELY 2027 promotional graphics. Each design includes a Facebook caption, a short Instagram caption, a concise call to action, and relevant hashtags.",
    "",
    "## Asset formats",
    "",
    "| Format | Dimensions | File suffix |",
    "| --- | --- | --- |",
    ...SOCIAL_FORMATS.map(
      (format) => `| ${format.label} | ${format.width} x ${format.height} | \`${format.fileSuffix}\` |`,
    ),
    "",
    "Master SVGs are stored in `public/assets/social/` at 1080 x 1350. PNG exports for every format are in `public/assets/social/png/`.",
    "",
  ];
  for (const design of SOCIAL_DESIGNS) {
    lines.push(`## ${design.number}. ${design.title}`, "");
    lines.push(`**Purpose:** ${design.purpose}`, "");
    lines.push(`**Master SVG:** \`public/assets/social/${design.slug}.svg\``, "");
    lines.push("**PNG files:**", "");
    for (const format of SOCIAL_FORMATS) {
      lines.push(`- \`public/assets/social/png/${socialGraphicFilename(design.id, format.id, "png")}\` (${format.label}, ${format.width} x ${format.height})`);
    }
    lines.push("", "### Facebook caption", "", design.captions.facebook, "");
    lines.push("### Instagram caption", "", design.captions.instagram, "");
    lines.push("### Concise call to action", "", design.captions.cta, "");
    lines.push("### Hashtags", "", design.captions.hashtags, "");
  }
  return `${lines.join("\n").trim()}\n`;
}

function pngDimensions(buffer) {
  const signature = buffer.subarray(0, 8).toString("hex");
  if (signature !== "89504e470d0a1a0a") {
    throw new Error("Not a PNG file");
  }
  if (buffer.subarray(12, 16).toString("ascii") !== "IHDR") {
    throw new Error("PNG is missing IHDR chunk");
  }
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generatePngs(fontCss) {
  const server = createServer((request, response) => {
    const url = new URL(request.url, "http://127.0.0.1");
    if (url.pathname === "/favicon.ico") {
      response.writeHead(204);
      response.end();
      return;
    }
    if (url.pathname !== "/__render.svg") {
      response.writeHead(404);
      response.end("not found");
      return;
    }
    const designId = url.searchParams.get("design") ?? "introduction";
    const formatId = url.searchParams.get("format") ?? "portrait";
    const svg = buildSocialGraphic({
      designId,
      formatId,
      fontFaceCss: fontCss,
    });
    response.writeHead(200, {
      "content-type": "image/svg+xml; charset=utf-8",
      "cache-control": "no-store",
    });
    response.end(svg);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const serverPort = server.address().port;

  const profileDir = await mkdtemp(path.join(os.tmpdir(), "wavely-social-chrome-"));
  const chrome = spawn(
    findChrome(),
    [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      "--no-first-run",
      "--no-default-browser-check",
      "--force-device-scale-factor=1",
      `--remote-debugging-port=${CDP_PORT}`,
      "--remote-allow-origins=*",
      `--user-data-dir=${profileDir}`,
      "about:blank",
    ],
    { stdio: "ignore", windowsHide: true },
  );

  let ws;
  try {
    let target = null;
    for (let attempt = 0; attempt < 160; attempt += 1) {
      try {
        const response = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
        const targets = await response.json();
        target = targets.find((entry) => entry.type === "page");
        if (target) {
          break;
        }
      } catch {}
      await wait(250);
    }
    if (!target) {
      throw new Error("Chrome DevTools target did not become available.");
    }

    ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener("open", resolve, { once: true });
      ws.addEventListener("error", reject, { once: true });
    });

    let nextId = 1;
    const pending = new Map();
    ws.addEventListener("message", (event) => {
      const message = JSON.parse(event.data);
      if (!message.id) {
        return;
      }
      const entry = pending.get(message.id);
      if (!entry) {
        return;
      }
      pending.delete(message.id);
      if (message.error) {
        entry.reject(new Error(message.error.message));
      } else {
        entry.resolve(message.result);
      }
    });
    const send = (method, params = {}) => {
      const id = nextId;
      nextId += 1;
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
      });
    };
    const evaluate = async (expression) => {
      const result = await send("Runtime.evaluate", {
        expression,
        awaitPromise: true,
        returnByValue: true,
      });
      if (result.exceptionDetails) {
        throw new Error(`${result.exceptionDetails.text} ${result.exceptionDetails.exception?.description ?? ""}`);
      }
      return result.result.value;
    };

    await send("Page.enable");
    await send("Runtime.enable");
    await send("Emulation.setDeviceMetricsOverride", {
      width: 1080,
      height: 1350,
      deviceScaleFactor: 1,
      mobile: false,
    });

    for (const format of SOCIAL_FORMATS) {
      await send("Emulation.setDeviceMetricsOverride", {
        width: format.width,
        height: format.height,
        deviceScaleFactor: 1,
        mobile: false,
      });
      for (const design of SOCIAL_DESIGNS) {
        const renderUrl = `http://127.0.0.1:${serverPort}/__render.svg?design=${design.id}&format=${format.id}`;
        await send("Page.navigate", { url: renderUrl });
        for (let attempt = 0; attempt < 80; attempt += 1) {
          const ready = await evaluate("document.readyState === 'complete' && Boolean(document.documentElement)").catch(() => false);
          if (ready) {
            break;
          }
          await wait(100);
        }
        await evaluate("document.fonts && document.fonts.ready ? document.fonts.ready.then(() => true) : true");
        await wait(220);
        const shot = await send("Page.captureScreenshot", {
          format: "png",
          fromSurface: true,
          captureBeyondViewport: false,
        });
        const buffer = Buffer.from(shot.data, "base64");
        const dimensions = pngDimensions(buffer);
        if (dimensions.width !== format.width || dimensions.height !== format.height) {
          throw new Error(
            `PNG dimensions mismatch for ${design.id}/${format.id}: expected ${format.width}x${format.height}, got ${dimensions.width}x${dimensions.height}`,
          );
        }
        const filePath = path.join(PNG_DIR, socialGraphicFilename(design.id, format.id, "png"));
        await writeFile(filePath, buffer);
        console.log(`PNG ${path.relative(ROOT, filePath)} ${dimensions.width}x${dimensions.height} (${buffer.length} bytes)`);
      }
    }
  } finally {
    if (ws) {
      ws.close();
    }
    chrome.kill();
    await new Promise((resolve) => server.close(resolve));
    await wait(400);
    await rm(profileDir, { recursive: true, force: true }).catch(() => {});
  }
}

async function main() {
  await mkdir(PNG_DIR, { recursive: true });
  const fonts = await loadFontCss();

  for (const design of SOCIAL_DESIGNS) {
    const svg = buildSocialGraphic({
      designId: design.id,
      formatId: "portrait",
      fontFaceCss: fonts.relative,
    });
    const filePath = path.join(OUTPUT_DIR, `${design.slug}.svg`);
    await writeFile(filePath, svg, "utf8");
    console.log(`SVG ${path.relative(ROOT, filePath)} (${Buffer.byteLength(svg)} bytes)`);
  }

  const captionsPath = path.join(OUTPUT_DIR, "captions.md");
  await writeFile(captionsPath, captionMarkdown(), "utf8");
  console.log(`DOC ${path.relative(ROOT, captionsPath)}`);

  await generatePngs(fonts.embedded);

  const expectedPngs = SOCIAL_DESIGNS.length * SOCIAL_FORMATS.length;
  console.log(`Generated ${SOCIAL_DESIGNS.length} master SVGs and ${expectedPngs} PNG exports.`);
}

await main();
