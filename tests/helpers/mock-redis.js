export const TEST_ENV = Object.freeze({
  UPSTASH_REDIS_REST_URL: "https://example.upstash.io/",
  UPSTASH_REDIS_REST_TOKEN: "test-token",
});

function ok(payload) {
  return {
    ok: true,
    status: 200,
    async text() {
      return JSON.stringify(payload);
    },
  };
}

export function createMockRedis({ initialHashes = {}, initialStrings = {} } = {}) {
  const hashes = new Map();
  const strings = new Map();
  const expiresAt = new Map();
  const calls = [];

  for (const [key, value] of Object.entries(initialHashes)) {
    hashes.set(key, new Map(Object.entries(value).map(([k, v]) => [k, String(v)])));
  }
  for (const [key, value] of Object.entries(initialStrings)) {
    strings.set(key, String(value));
  }

  function wrongType(command) {
    throw new Error(`WRONGTYPE Operation against a key holding the wrong kind of value (${command[0]})`);
  }

  function execute(command, nowMs) {
    const [nameRaw, ...args] = command;
    const name = String(nameRaw).toUpperCase();

    switch (name) {
      case "HSETNX": {
        const [key, field, value] = args;
        if (strings.has(key)) {
          wrongType(command);
        }
        const hash = hashes.get(key) ?? new Map();
        if (hash.has(field)) {
          return 0;
        }
        hash.set(field, String(value));
        hashes.set(key, hash);
        return 1;
      }
      case "HSET": {
        const [key, ...pairs] = args;
        if (strings.has(key)) {
          wrongType(command);
        }
        if (pairs.length === 0 || pairs.length % 2 !== 0) {
          throw new Error("ERR wrong number of arguments for 'hset' command");
        }
        const hash = hashes.get(key) ?? new Map();
        let added = 0;
        for (let index = 0; index < pairs.length; index += 2) {
          const field = pairs[index];
          const value = pairs[index + 1];
          if (!hash.has(field)) {
            added += 1;
          }
          hash.set(field, String(value));
        }
        hashes.set(key, hash);
        return added;
      }
      case "HGETALL": {
        const [key] = args;
        if (strings.has(key)) {
          wrongType(command);
        }
        const hash = hashes.get(key);
        if (!hash) {
          return [];
        }
        const result = [];
        for (const [field, value] of hash.entries()) {
          result.push(field, value);
        }
        return result;
      }
      case "HGET": {
        const [key, field] = args;
        if (strings.has(key)) {
          wrongType(command);
        }
        const hash = hashes.get(key);
        return hash && hash.has(field) ? hash.get(field) : null;
      }
      case "HEXISTS": {
        const [key, field] = args;
        if (strings.has(key)) {
          wrongType(command);
        }
        const hash = hashes.get(key);
        return hash && hash.has(field) ? 1 : 0;
      }
      case "HLEN": {
        const [key] = args;
        if (strings.has(key)) {
          wrongType(command);
        }
        const hash = hashes.get(key);
        return hash ? hash.size : 0;
      }
      case "HDEL": {
        const [key, ...fields] = args;
        if (strings.has(key)) {
          wrongType(command);
        }
        const hash = hashes.get(key);
        if (!hash) {
          return 0;
        }
        let removed = 0;
        for (const field of fields) {
          if (hash.delete(field)) {
            removed += 1;
          }
        }
        if (hash.size === 0) {
          hashes.delete(key);
        }
        return removed;
      }
      case "HINCRBY": {
        const [key, field, increment] = args;
        if (strings.has(key)) {
          wrongType(command);
        }
        const hash = hashes.get(key) ?? new Map();
        const current = Number.parseInt(hash.get(field) ?? "0", 10);
        const delta = Number.parseInt(increment, 10);
        if (!Number.isFinite(current) || !Number.isFinite(delta)) {
          throw new Error("ERR hash value is not an integer");
        }
        const next = current + delta;
        hash.set(field, String(next));
        hashes.set(key, hash);
        return next;
      }
      case "EVAL": {
        const [script, numkeysRaw, ...rest] = args;
        const numkeys = Number.parseInt(numkeysRaw, 10);
        const keys = rest.slice(0, numkeys);
        const argv = rest.slice(numkeys);
        const scriptText = String(script);

        if (scriptText.includes("-- wavely:message-create")) {
          const [bottleKey, messagesKey] = keys;
          const [messageId, capacityRaw, messageJson, nowIso] = argv;
          const capacity = Number.parseInt(capacityRaw, 10);
          if (!hashes.has(bottleKey)) {
            return ["not_found"];
          }
          if (strings.has(bottleKey) || strings.has(messagesKey)) {
            wrongType(command);
          }
          const bottle = hashes.get(bottleKey);
          if (bottle.get("acceptingMessages") !== "1") {
            return ["paused"];
          }
          const messages = hashes.get(messagesKey) ?? new Map();
          if (messages.size >= capacity) {
            return ["full"];
          }
          if (messages.has(messageId)) {
            return ["collision"];
          }
          messages.set(messageId, messageJson);
          hashes.set(messagesKey, messages);
          bottle.set("messageCount", String(messages.size));
          bottle.set("updatedAt", nowIso);
          return ["ok", String(messages.size)];
        }

        if (scriptText.includes("-- wavely:message-update")) {
          const [bottleKey, messagesKey] = keys;
          const [messageId, updatesJson] = argv;
          if (!hashes.has(bottleKey)) {
            return ["not_found"];
          }
          if (strings.has(messagesKey)) {
            wrongType(command);
          }
          const messages = hashes.get(messagesKey);
          if (!messages || !messages.has(messageId)) {
            return ["not_found"];
          }
          const message = JSON.parse(messages.get(messageId));
          const updates = JSON.parse(updatesJson);
          if (Object.hasOwn(updates, "isRead") && typeof updates.isRead === "boolean") {
            message.isRead = updates.isRead;
          }
          if (Object.hasOwn(updates, "isSaved") && typeof updates.isSaved === "boolean") {
            message.isSaved = updates.isSaved;
          }
          const encoded = JSON.stringify(message);
          messages.set(messageId, encoded);
          return ["ok", encoded];
        }

        if (scriptText.includes("-- wavely:message-delete")) {
          const [bottleKey, messagesKey] = keys;
          const [messageId, nowIso] = argv;
          if (!hashes.has(bottleKey)) {
            return ["bottle_not_found"];
          }
          if (strings.has(messagesKey)) {
            wrongType(command);
          }
          const messages = hashes.get(messagesKey);
          if (!messages || !messages.has(messageId)) {
            return ["message_not_found"];
          }
          messages.delete(messageId);
          const newCount = messages.size;
          if (newCount === 0) {
            hashes.delete(messagesKey);
          }
          const bottle = hashes.get(bottleKey);
          bottle.set("messageCount", String(newCount));
          bottle.set("updatedAt", nowIso);
          return ["ok", String(newCount)];
        }

        throw new Error("ERR unknown EVAL script");
      }
      case "DEL": {
        let deleted = 0;
        for (const key of args) {
          if (hashes.delete(key)) {
            deleted += 1;
          }
          if (strings.delete(key)) {
            deleted += 1;
          }
          expiresAt.delete(key);
        }
        return deleted;
      }
      case "INCR": {
        const [key] = args;
        if (hashes.has(key)) {
          wrongType(command);
        }
        const current = Number.parseInt(strings.get(key) ?? "0", 10);
        if (!Number.isFinite(current)) {
          throw new Error("ERR value is not an integer or out of range");
        }
        const next = current + 1;
        strings.set(key, String(next));
        return next;
      }
      case "TTL": {
        const [key] = args;
        if (!hashes.has(key) && !strings.has(key)) {
          return -2;
        }
        if (!expiresAt.has(key)) {
          return -1;
        }
        return Math.max(0, Math.ceil((expiresAt.get(key) - nowMs) / 1000));
      }
      case "EXPIRE": {
        const [key, seconds] = args;
        if (!hashes.has(key) && !strings.has(key)) {
          return 0;
        }
        expiresAt.set(key, nowMs + Number(seconds) * 1000);
        return 1;
      }
      case "GET": {
        const [key] = args;
        if (hashes.has(key)) {
          wrongType(command);
        }
        return strings.has(key) ? strings.get(key) : null;
      }
      default:
        throw new Error(`ERR unknown command '${name}'`);
    }
  }

  let now = Date.now;

  const mock = {
    calls,
    hashes,
    strings,
    fetchImpl: async (url, init) => {
      const parsed = JSON.parse(init.body);
      calls.push({ url, body: parsed });
      try {
        if (url.endsWith("/pipeline")) {
          const results = parsed.map((command) => ({ result: execute(command, now()) }));
          return ok(results);
        }
        return ok({ result: execute(parsed, now()) });
      } catch (error) {
        return {
          ok: false,
          status: 400,
          async text() {
            return JSON.stringify({ error: error.message });
          },
        };
      }
    },
    setClock(fn) {
      now = fn;
    },
    getHash(key) {
      const hash = hashes.get(key);
      return hash ? Object.fromEntries(hash.entries()) : null;
    },
    getString(key) {
      return strings.get(key);
    },
    dump() {
      return {
        hashes: Object.fromEntries(
          [...hashes.entries()].map(([key, hash]) => [key, Object.fromEntries(hash.entries())]),
        ),
        strings: Object.fromEntries(strings.entries()),
      };
    },
  };

  return mock;
}

export function createResponse() {
  const headers = {};
  return {
    statusCode: 0,
    headers,
    body: "",
    setHeader(name, value) {
      headers[name.toLowerCase()] = value;
    },
    end(chunk = "") {
      this.body = chunk;
    },
  };
}

export function createRequest({
  method = "GET",
  headers = {},
  query = {},
  url = "/",
  body,
} = {}) {
  const request = { method, headers, query, url };
  if (body !== undefined) {
    request.body = body;
  }
  return request;
}

export async function invoke(handler, request, options) {
  const res = createResponse();
  await handler(request, res, options);
  return res;
}
