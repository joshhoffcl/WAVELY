import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PREFLIGHT = path.join(ROOT, "scripts", "preflight.mjs");

function runPreflight(args = [], extraEnv = {}) {
  const env = { ...process.env };
  for (const name of [
    "UPSTASH_REDIS_REST_URL",
    "UPSTASH_REDIS_REST_TOKEN",
    "WAVELY_BOTTLE_CREATE_LIMIT",
    "WAVELY_BOTTLE_CREATE_WINDOW_SECONDS",
    "WAVELY_MESSAGE_RATE_LIMIT",
    "WAVELY_MESSAGE_RATE_WINDOW_SECONDS",
    "WAVELY_MESSAGE_LIMIT_PER_BOTTLE",
  ]) {
    delete env[name];
  }
  return spawnSync(process.execPath, [PREFLIGHT, ...args], {
    cwd: ROOT,
    env: { ...env, ...extraEnv },
    encoding: "utf8",
  });
}

test("vercel.json targets the static public output, /b/:id rewrite, and Singapore region", async () => {
  const config = JSON.parse(await readFile(path.join(ROOT, "vercel.json"), "utf8"));
  assert.equal(config.outputDirectory, "public");
  assert.equal(config.regions?.[0], "sin1");
  assert.equal(config.cleanUrls, true);
  assert.deepEqual(config.regions, ["sin1"]);
  assert.equal(config.buildCommand, undefined);
  assert.equal(config.installCommand, undefined);
  assert.equal(config.framework, undefined);
  assert.ok(config.rewrites.some((entry) => entry.source === "/b/:id" && entry.destination === "/api/page?id=:id"));
});

test(".env.example contains placeholders only and documents every supported variable", async () => {
  const content = await readFile(path.join(ROOT, ".env.example"), "utf8");
  for (const name of ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"]) {
    const line = content.split(/\r?\n/).find((entry) => entry.startsWith(`${name}=`));
    assert.ok(line, `${name} line exists`);
    assert.equal(line.slice(name.length + 1).trim(), "", `${name} must remain empty`);
  }
  for (const name of [
    "WAVELY_BOTTLE_CREATE_LIMIT",
    "WAVELY_BOTTLE_CREATE_WINDOW_SECONDS",
    "WAVELY_MESSAGE_RATE_LIMIT",
    "WAVELY_MESSAGE_RATE_WINDOW_SECONDS",
    "WAVELY_MESSAGE_LIMIT_PER_BOTTLE",
  ]) {
    assert.match(content, new RegExp(`# ${name}=`));
  }
  assert.match(content, /server-side only/i);
  assert.match(content, /separate[\s\S]{0,30}staging database/i);
  assert.match(content, /sin1/);
});

test("package.json pins a Node major compatible with the Vercel project and keeps zero dependencies", async () => {
  const pkg = JSON.parse(await readFile(path.join(ROOT, "package.json"), "utf8"));
  assert.equal(pkg.engines.node, "24.x");
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
});

test("preflight --repo-only validates deployment configuration without credentials", () => {
  const result = runPreflight(["--repo-only"]);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /\[OK\] Vercel output directory is public/);
  assert.match(result.stdout, /\[OK\] Vercel function region is configured/);
  assert.match(result.stdout, /\[OK\] Vercel \/b\/:id rewrite targets \/api\/page\?id=:id/);
  assert.match(result.stdout, /\[OK\] No runtime dependencies added/);
  assert.match(result.stdout, /Environment check skipped/);
});

test("preflight passes with valid server-side env and never prints secret values", () => {
  const secret = "upstash-secret-token-value-12345";
  const result = runPreflight([], {
    UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
    UPSTASH_REDIS_REST_TOKEN: secret,
    WAVELY_MESSAGE_RATE_LIMIT: "25",
  });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /\[OK\] UPSTASH_REDIS_REST_URL is a valid HTTPS URL/);
  assert.match(result.stdout, /\[OK\] UPSTASH_REDIS_REST_TOKEN is configured \(value hidden\)/);
  assert.match(result.stdout, /\[OK\] WAVELY_MESSAGE_RATE_LIMIT is a positive integer/);
  assert.equal(result.stdout.includes(secret), false);
  assert.equal(result.stderr.includes(secret), false);
});

test("preflight fails safely when required env is missing or malformed", () => {
  const missing = runPreflight([]);
  assert.equal(missing.status, 1);
  assert.match(missing.stdout, /\[FAIL\] UPSTASH_REDIS_REST_URL is missing/);
  assert.match(missing.stdout, /\[FAIL\] UPSTASH_REDIS_REST_TOKEN is configured/);

  const insecure = runPreflight([], {
    UPSTASH_REDIS_REST_URL: "http://example.upstash.io",
    UPSTASH_REDIS_REST_TOKEN: "test-token",
    WAVELY_MESSAGE_LIMIT_PER_BOTTLE: "0",
  });
  assert.equal(insecure.status, 1);
  assert.match(insecure.stdout, /\[FAIL\] UPSTASH_REDIS_REST_URL is a valid HTTPS URL/);
  assert.match(insecure.stdout, /\[FAIL\] WAVELY_MESSAGE_LIMIT_PER_BOTTLE is a positive integer/);
  assert.equal(insecure.stdout.includes("test-token"), false);
});
