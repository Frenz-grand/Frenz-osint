const ALLOWED_MODULES = new Set([
  "UNYI",
  "Blindspot Finder",
  "Auto Investigation",
  "Username Search",
]);

const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

async function tokenMatches(provided, expected) {
  if (!provided || !expected) return false;
  const encoder = new TextEncoder();
  const [left, right] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(provided)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  const a = new Uint8Array(left);
  const b = new Uint8Array(right);
  let difference = 0;
  for (let i = 0; i < a.length; i += 1) difference |= a[i] ^ b[i];
  return difference === 0;
}

async function authorized(request, env) {
  const expected = env.API_TOKEN;
  const header = request.headers.get("authorization") || "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  return Boolean(expected && match && await tokenMatches(match[1], expected));
}

function cleanText(value, max = 4000) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function validRecord(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return false;
  if (!ALLOWED_MODULES.has(input.module)) return false;
  if (!cleanText(input.kind, 80) || !cleanText(input.title, 240)) return false;
  if (input.url) {
    try {
      const url = new URL(input.url);
      if (!["http:", "https:"].includes(url.protocol)) return false;
    } catch {
      return false;
    }
  }
  return true;
}

async function handleApi(request, env) {
  const url = new URL(request.url);
  if (url.pathname === "/api/health" && request.method === "GET") {
    if (!env.DB) {
      return json({ ok: true, service: "FRENZ GRAND OSINT API", databaseConfigured: false, databaseReady: false });
    }
    // Read-only production check: confirms the migrated table is reachable.
    await env.DB.prepare("SELECT 1 FROM workspace_records LIMIT 1").all();
    return json({ ok: true, service: "FRENZ GRAND OSINT API", databaseConfigured: true, databaseReady: true });
  }

  if (!url.pathname.startsWith("/api/")) return null;
  if (!env.DB) return json({ error: "Database binding is not configured." }, 503);
  if (!env.API_TOKEN) return json({ error: "API authentication is not configured." }, 503);
  if (!await authorized(request, env)) return json({ error: "Unauthorized." }, 401);

  if (url.pathname === "/api/records" && request.method === "GET") {
    const result = await env.DB.prepare(
      "SELECT payload_json FROM workspace_records ORDER BY created_at DESC LIMIT 500"
    ).all();
    const records = (result.results || []).map((row) => {
      try { return JSON.parse(row.payload_json); } catch { return null; }
    }).filter(Boolean);
    return json({ records });
  }

  if (url.pathname === "/api/records" && request.method === "POST") {
    const length = Number(request.headers.get("content-length") || 0);
    if (length > 32768) return json({ error: "Request body is too large." }, 413);
    let input;
    try {
      const raw = await request.text();
      if (raw.length > 32768) return json({ error: "Request body is too large." }, 413);
      input = JSON.parse(raw);
    } catch {
      return json({ error: "A valid JSON body is required." }, 400);
    }
    if (!validRecord(input)) return json({ error: "Invalid record or unsupported module." }, 400);

    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const record = {
      id,
      createdAt,
      module: input.module,
      kind: cleanText(input.kind, 80),
      title: cleanText(input.title, 240),
      detail: cleanText(input.detail, 4000),
      url: cleanText(input.url, 2048),
      host: cleanText(input.host, 255),
      note: cleanText(input.note, 4000),
      sourceType: cleanText(input.sourceType, 100),
      confidence: cleanText(input.confidence, 80),
      status: cleanText(input.status, 120),
    };
    await env.DB.prepare(
      "INSERT INTO workspace_records (id, module, created_at, payload_json) VALUES (?, ?, ?, ?)"
    ).bind(id, record.module, createdAt, JSON.stringify(record)).run();
    return json({ record }, 201);
  }

  const deleteMatch = url.pathname.match(/^\/api\/records\/([0-9a-f-]{36})$/i);
  if (deleteMatch && request.method === "DELETE") {
    const result = await env.DB.prepare("DELETE FROM workspace_records WHERE id = ?")
      .bind(deleteMatch[1]).run();
    if (!result.meta?.changes) return json({ error: "Record not found." }, 404);
    return json({ ok: true });
  }

  return json({ error: "Not found." }, 404);
}

export default {
  async fetch(request, env) {
    try {
      const apiResponse = await handleApi(request, env);
      if (apiResponse) return apiResponse;
      if (!env.ASSETS) return json({ error: "Static asset binding is not configured." }, 503);
      return env.ASSETS.fetch(request);
    } catch {
      return json({ error: "The request could not be completed." }, 500);
    }
  },
};

export { handleApi, tokenMatches, validRecord };
