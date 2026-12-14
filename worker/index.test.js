// @vitest-environment node
import { describe, it, expect } from "vitest";
import { handleApi, validRecord } from "./index.js";

function makeDb() {
  const rows = [];
  return {
    rows,
    prepare(sql) {
      return {
        values: [],
        bind(...values) {
          this.values = values;
          return this;
        },
        async all() {
          return { results: rows.map((payload_json) => ({ payload_json })) };
        },
        async run() {
          if (sql.startsWith("INSERT")) {
            rows.push(this.values[3]);
            return { meta: { changes: 1 } };
          }
          if (sql.startsWith("DELETE")) {
            const index = rows.findIndex((entry) => JSON.parse(entry).id === this.values[0]);
            if (index >= 0) rows.splice(index, 1);
            return { meta: { changes: index >= 0 ? 1 : 0 } };
          }
          return { meta: { changes: 0 } };
        },
      };
    },
  };
}

const baseRecord = {
  module: "UNYI",
  kind: "source",
  title: "example.org",
  url: "https://example.org",
  note: "Public documentation",
};

describe("Cloudflare Worker API", () => {
  it("exposes a minimal health check without exposing records", async () => {
    const response = await handleApi(new Request("https://example.test/api/health"), {});
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      ok: true,
      service: "FRENZ GRAND OSINT API",
      databaseConfigured: false,
      databaseReady: false,
    });
  });

  it("fails closed when a record route has no valid bearer token", async () => {
    const response = await handleApi(
      new Request("https://example.test/api/records"),
      { DB: makeDb(), API_TOKEN: "test-secret" },
    );
    expect(response.status).toBe(401);
  });

  it("stores and returns records only after bearer authentication", async () => {
    const DB = makeDb();
    const env = { DB, API_TOKEN: "test-secret" };
    const headers = { authorization: "Bearer test-secret" };
    const created = await handleApi(
      new Request("https://example.test/api/records", {
        method: "POST",
        headers: { ...headers, "content-type": "application/json" },
        body: JSON.stringify(baseRecord),
      }),
      env,
    );
    expect(created.status).toBe(201);
    const createdBody = await created.json();
    expect(createdBody.record.module).toBe("UNYI");

    const listed = await handleApi(
      new Request("https://example.test/api/records", { headers }),
      env,
    );
    expect((await listed.json()).records).toHaveLength(1);
  });

  it("rejects unsafe URL schemes and unsupported modules", () => {
    expect(validRecord({ ...baseRecord, url: "javascript:alert(1)" })).toBe(false);
    expect(validRecord({ ...baseRecord, module: "Unknown module" })).toBe(false);
    expect(validRecord(baseRecord)).toBe(true);
  });
});
