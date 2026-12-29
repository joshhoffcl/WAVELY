import { readFile, access } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CONTENT_SECURITY_POLICY } from "../lib/http.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const env = process.env;
const repoOnly = process.argv.includes("--repo-only");
const results = [];

function record(ok, label, detail = "") {
  results.push({ ok: Boolean(ok), label, detail });
}

async function exists(relativePath) {
  try {
    await access(path.join(ROOT, relativePath));
    return true;
  } catch {
    return false;
  }
}

async function checkEnvironment() {
  if (repoOnly) {
    record(true, "Environment check skipped (--repo-only)");
    return;
  }

  const url = typeof env.UPSTASH_REDIS_REST_URL === "string" ? env.UPSTASH_REDIS_REST_URL.trim() : "";
  const token = typeof env.UPSTASH_REDIS_REST_TOKEN === "string" ? env.UPSTASH_REDIS_REST_TOKEN.trim() : "";

  if (!url) {
    record(false, "UPSTASH_REDIS_REST_URL is missing", "Set it in Vercel Production/Preview env or local .env");
  } else {
    let parsed = null;
    try {
      parsed = new URL(url);
    } catch {
      parsed = null;
    }
    record(
      Boolean(parsed && parsed.protocol === "https:"),
      "UPSTASH_REDIS_REST_URL is a valid HTTPS URL",
      parsed ? "URL must use https://" : "URL is not parseable",
    );
  }

  record(Boolean(token), "UPSTASH_REDIS_REST_TOKEN is configured (value hidden)", "Set it in Vercel Production/Preview env or local .env");

  const optionalPositiveIntegers = [
    "WAVELY_BOTTLE_CREATE_LIMIT",
    "WAVELY_BOTTLE_CREATE_WINDOW_SECONDS",
    "WAVELY_MESSAGE_RATE_LIMIT",
    "WAVELY_MESSAGE_RATE_WINDOW_SECONDS",
    "WAVELY_MESSAGE_LIMIT_PER_BOTTLE",
  ];
  for (const name of optionalPositiveIntegers) {
    const value = typeof env[name] === "string" ? env[name].trim() : "";
    if (!value) continue;
    const numeric = Number(value);
    record(Number.isInteger(numeric) && numeric > 0, `${name} is a positive integer`, "Optional override must be a positive integer when set");
  }
}

async function checkVercelConfig() {
  let config;
  try {
    config = JSON.parse(await readFile(path.join(ROOT, "vercel.json"), "utf8"));
  } catch (error) {
    record(false, "vercel.json is valid JSON", error instanceof Error ? error.message : "Invalid JSON");
    return;
  }

  record(config.outputDirectory === "public", "Vercel output directory is public");
  record(config.cleanUrls === true, "Vercel cleanUrls is enabled");
  record(Array.isArray(config.regions) && config.regions.length > 0, "Vercel function region is configured", "Expected regions such as [\"sin1\"]");
  record(!config.buildCommand, "No unnecessary build command is configured");
  record(!config.installCommand, "No unnecessary install command is configured");

  const rewrite = (config.rewrites ?? []).find((entry) => entry.source === "/b/:id");
  record(
    Boolean(rewrite && rewrite.destination === "/api/page?id=:id"),
    "Vercel /b/:id rewrite targets /api/page?id=:id",
  );

  const allHeaders = Object.fromEntries(
    (config.headers ?? [])
      .filter((entry) => entry.source === "/(.*)")
      .flatMap((entry) => entry.headers ?? [])
      .map((header) => [header.key, header.value]),
  );
  const requiredHeaders = [
    "X-Content-Type-Options",
    "Referrer-Policy",
    "X-Frame-Options",
    "Permissions-Policy",
    "Strict-Transport-Security",
    "Content-Security-Policy",
    "Cross-Origin-Opener-Policy",
  ];
  for (const name of requiredHeaders) {
    record(Boolean(allHeaders[name]), `Vercel header ${name} is configured`);
  }
  record(
    allHeaders["Content-Security-Policy"] === CONTENT_SECURITY_POLICY,
    "Vercel CSP matches lib/http.js CONTENT_SECURITY_POLICY",
  );
}

async function checkEnvExample() {
  let content;
  try {
    content = await readFile(path.join(ROOT, ".env.example"), "utf8");
  } catch {
    record(false, ".env.example exists");
    return;
  }
  for (const name of ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"]) {
    const line = content.split(/\r?\n/).find((entry) => entry.startsWith(`${name}=`));
    record(Boolean(line), `.env.example documents ${name}`);
    if (line) {
      const value = line.slice(name.length + 1).trim();
      record(value === "", `.env.example keeps ${name} as a placeholder`, "Do not commit real credentials");
    }
  }
}

async function checkProjectFiles() {
  const requiredFiles = [
    "public/index.html",
    "public/style.css",
    "public/app.js",
    "public/countdown.js",
    "public/legal-content.js",
    "public/assets/images/og-wavely.png",
    "api/bottles.js",
    "api/messages.js",
    "api/page.js",
    "lib/store.js",
    "lib/security.js",
  ];
  for (const file of requiredFiles) {
    record(await exists(file), `Required file present: ${file}`);
  }

  try {
    const pkg = JSON.parse(await readFile(path.join(ROOT, "package.json"), "utf8"));
    record(pkg.type === "module", "package.json uses ESM");
    record(!pkg.dependencies || Object.keys(pkg.dependencies).length === 0, "No runtime dependencies added");
    record(Boolean(pkg.engines && pkg.engines.node), "package.json declares Node engine");
  } catch {
    record(false, "package.json is valid JSON");
  }
}

await checkVercelConfig();
await checkEnvExample();
await checkProjectFiles();
await checkEnvironment();

for (const result of results) {
  console.log(`${result.ok ? "[OK]" : "[FAIL]"} ${result.label}${result.ok || !result.detail ? "" : ` — ${result.detail}`}`);
}

const failures = results.filter((result) => !result.ok);
console.log(`\n${results.length - failures.length}/${results.length} preflight checks passed.`);
if (failures.length > 0) {
  console.error("Preflight failed. Fix the [FAIL] items above before deploying.");
  process.exitCode = 1;
}
