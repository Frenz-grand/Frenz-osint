// @vitest-environment node
import { describe, it, expect } from "vitest";
import { handleApi } from "./index.js";

function makeDb() {
  const rows = new Map();
  return {
    rows,
    prepare(sql) {
      let values = [];
      return {
        bind(...next) { values = next; return this; },
        async all() {
          return { results: [...rows.values()].map((payload_json) => ({ payload_json })) };
        },
        async run() {
          if (sql.startsWith("INSERT")) {
            rows.set(values[0], values[3]);
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith("DELETE")) {
            const changed = rows.delete(values[0]);
            return { meta: { changes: changed ? 1 : 0 } };
          }
          return { meta: { changes: 0 } };
        },
      };
    },
  };
}

const token = "test-only-secret";
const auth = { authorization: `Bearer ${token}` };
const record = {
  module: "UNYI",
  kind: "source",
  title: "Official documentation",
  url: "https://example.org/docs",
  note: "Public documentation for an authorized review.",
};

describe("Worker API security boundaries", () => {
  it("rejects cross-origin administrator setup and login requests", async () => {
    const DB = makeDb();
    const setup = await handleApi(new Request("https://example.test/api/setup", {
      method: "POST",
      headers: { origin: "https://attacker.example", "content-type": "application/json" },
      body: JSON.stringify({ setupSecret: "x", password: "long-enough-password" }),
    }), { DB, ADMIN_BOOTSTRAP_SECRET: "setup-secret" });
    const login = await handleApi(new Request("https://example.test/api/login", {
      method: "POST",
      headers: { origin: "https://attacker.example", "content-type": "application/json" },
      body: JSON.stringify({ username: "admin", password: "password" }),
    }), { DB });
    expect(setup.status).toBe(403);
    expect(login.status).toBe(403);
  });

  it("does not reveal records to a request with a wrong token", async () => {
    const response = await handleApi(
      new Request("https://example.test/api/records", {
        headers: { authorization: "Bearer wrong-token" },
      }),
      { DB: makeDb(), API_TOKEN: token },
    );
    expect(response.status).toBe(401);
  });

  it("fails closed when the database binding is missing", async () => {
    const response = await handleApi(
      new Request("https://example.test/api/records", { headers: auth }),
      { API_TOKEN: token },
    );
    expect(response.status).toBe(503);
  });

  it("rejects malformed JSON without writing a record", async () => {
    const DB = makeDb();
    const response = await handleApi(
      new Request("https://example.test/api/records", {
        method: "POST",
        headers: { ...auth, "content-type": "application/json" },
        body: "{not-json",
      }),
      { DB, API_TOKEN: token },
    );
    expect(response.status).toBe(400);
    expect(DB.rows.size).toBe(0);
  });

  it("rejects oversized record payloads", async () => {
    const DB = makeDb();
    const response = await handleApi(
      new Request("https://example.test/api/records", {
        method: "POST",
        headers: { ...auth, "content-type": "application/json" },
        body: JSON.stringify({ ...record, note: "x".repeat(33000) }),
      }),
      { DB, API_TOKEN: token },
    );
    expect(response.status).toBe(413);
    expect(DB.rows.size).toBe(0);
  });

  it("allows deletion only with valid authentication", async () => {
    const DB = makeDb();
    const env = { DB, API_TOKEN: token };
    const created = await handleApi(
      new Request("https://example.test/api/records", {
        method: "POST",
        headers: { ...auth, "content-type": "application/json" },
        body: JSON.stringify(record),
      }),
      env,
    );
    const { record: saved } = await created.json();

    const denied = await handleApi(
      new Request(`https://example.test/api/records/${saved.id}`, {
        method: "DELETE",
        headers: { authorization: "Bearer wrong-token" },
      }),
      env,
    );
    expect(denied.status).toBe(401);
    expect(DB.rows.has(saved.id)).toBe(true);

    const deleted = await handleApi(
      new Request(`https://example.test/api/records/${saved.id}`, {
        method: "DELETE",
        headers: auth,
      }),
      env,
    );
    expect(deleted.status).toBe(200);
    expect(DB.rows.has(saved.id)).toBe(false);
  });
});
