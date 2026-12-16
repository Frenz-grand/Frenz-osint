// @vitest-environment node
import { describe, it, expect } from "vitest";
import { applySecurityHeaders, consumeRateLimit, readLimitedText, readLimitedRequestJson } from "./index.js";

function makeRateLimitDb() {
  const limits = new Map();
  return {
    limits,
    prepare(sql) {
      let values = [];
      return {
        bind(...args) { values = args; return this; },
        async first() {
          if (!sql.includes("INSERT INTO api_rate_limits")) throw new Error("Unexpected SQL in rate-limit test.");
          const [scope, keyHash, nowIso, cutoffIso] = values;
          const key = scope + ":" + keyHash;
          const previous = limits.get(key);
          const expired = !previous || previous.window_started_at <= cutoffIso;
          const next = expired
            ? { attempts: 1, window_started_at: nowIso }
            : { attempts: previous.attempts + 1, window_started_at: previous.window_started_at };
          limits.set(key, next);
          return { ...next };
        },
      };
    },
  };
}

describe("security hardening", () => {
  it("applies browser security headers to responses", () => {
    const response = applySecurityHeaders(new Response("ok"));
    expect(response.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(response.headers.get("strict-transport-security")).toContain("max-age=31536000");
    expect(response.headers.get("x-frame-options")).toBe("DENY");
    expect(response.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  });

  it("enforces a shared rate limit and reports retry time", async () => {
    const env = { DB: makeRateLimitDb() };
    expect((await consumeRateLimit(env, "public-search", "198.51.100.10", 2, 60000)).allowed).toBe(true);
    expect((await consumeRateLimit(env, "public-search", "198.51.100.10", 2, 60000)).allowed).toBe(true);
    const blocked = await consumeRateLimit(env, "public-search", "198.51.100.10", 2, 60000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfter).toBeGreaterThan(0);
  });

  it("fails closed if rate limiting has no D1 binding", async () => {
    const result = await consumeRateLimit({}, "public-search", "unknown", 8, 900000);
    expect(result.allowed).toBe(false);
  });

  it("bounds authentication request bodies before JSON parsing", async () => {
    const valid = new Request("https://example.test/api/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: "admin", password: "example-password" }),
    });
    const parsed = await readLimitedRequestJson(valid, 1024);
    expect(parsed.ok).toBe(true);
    expect(parsed.value.username).toBe("admin");

    const oversized = new Request("https://example.test/api/login", {
      method: "POST",
      body: JSON.stringify({ password: "x".repeat(2048) }),
    });
    expect((await readLimitedRequestJson(oversized, 128)).tooLarge).toBe(true);

    const malformed = new Request("https://example.test/api/login", {
      method: "POST",
      body: "{not-json",
    });
    expect((await readLimitedRequestJson(malformed, 128)).ok).toBe(false);
  });

  it("reads bounded upstream responses", async () => {
    expect(await readLimitedText(new Response("small"), 10)).toBe("small");
    await expect(readLimitedText(new Response("this is too large"), 4)).rejects.toThrow("size limit");
  });
});
