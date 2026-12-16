const ALLOWED_MODULES = new Set([
  "UNYI",
  "Blindspot Finder",
  "Auto Investigation",
  "Username Search",
  "FRENZ Core",
]);

const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "pragma": "no-cache",
  "x-content-type-options": "nosniff",
};

const SECURITY_HEADERS = {
  "content-security-policy": "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self'; upgrade-insecure-requests",
  "strict-transport-security": "max-age=31536000; includeSubDomains",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
  "cross-origin-opener-policy": "same-origin",
  "cross-origin-resource-policy": "same-origin",
};

function applySecurityHeaders(response) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) headers.set(name, value);
  headers.set("x-content-type-options", "nosniff");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), { status, headers: { ...JSON_HEADERS, ...extraHeaders } });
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


const SESSION_COOKIE = "__Host-frenz_admin";
const SESSION_DAYS = 7;
const encoder = new TextEncoder();
const toBase64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const fromBase64 = (value) => Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
async function sha256(value) {
  return toBase64(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
}

// Atomic D1-backed limits shared across Worker isolates.
async function consumeRateLimit(env, scope, identity, limit, windowMs) {
  if (!env.DB) return { allowed: false, remaining: 0, retryAfter: Math.ceil(windowMs / 1000) };
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const cutoffIso = new Date(now - windowMs).toISOString();
  const keyHash = await sha256(String(identity || "unknown"));
  const row = await env.DB.prepare(
    "INSERT INTO api_rate_limits (scope, key_hash, attempts, window_started_at) VALUES (?, ?, 1, ?) " +
    "ON CONFLICT(scope, key_hash) DO UPDATE SET " +
    "attempts = CASE WHEN api_rate_limits.window_started_at <= ? THEN 1 ELSE api_rate_limits.attempts + 1 END, " +
    "window_started_at = CASE WHEN api_rate_limits.window_started_at <= ? THEN excluded.window_started_at ELSE api_rate_limits.window_started_at END " +
    "RETURNING attempts, window_started_at"
  ).bind(scope, keyHash, nowIso, cutoffIso, cutoffIso).first();
  const attempts = Number(row?.attempts || (limit + 1));
  const startedAt = Date.parse(row?.window_started_at || nowIso);
  const retryAfter = Math.max(1, Math.ceil((windowMs - (now - (Number.isFinite(startedAt) ? startedAt : now))) / 1000));
  return { allowed: attempts <= limit, remaining: Math.max(0, limit - attempts), retryAfter };
}
async function readLimitedRequestJson(request, maxBytes = 16 * 1024) {
  const declaredLength = Number(request.headers.get("content-length") || 0);
  if (declaredLength > maxBytes) return { ok: false, tooLarge: true };
  if (!request.body) return { ok: false, tooLarge: false };
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    total += part.value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      return { ok: false, tooLarge: true };
    }
    chunks.push(part.value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return { ok: true, value: JSON.parse(new TextDecoder().decode(bytes)) };
  } catch {
    return { ok: false, tooLarge: false };
  }
}

async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: fromBase64(salt), iterations: 100000, hash: "SHA-256" }, key, 256);
  return toBase64(bits);
}
function getCookie(request, name) {
  const raw = request.headers.get("cookie") || "";
  for (const part of raw.split(";")) {
    const index = part.indexOf("=");
    if (index > 0 && part.slice(0, index).trim() === name) return part.slice(index + 1).trim();
  }
  return "";
}
function cookieHeader(value, maxAge) {
  return `${SESSION_COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
}
function sameOrigin(request) {
  const origin = request.headers.get("origin");
  return !origin || origin === new URL(request.url).origin;
}
async function currentAdmin(request, env) {
  const token = getCookie(request, SESSION_COOKIE);
  if (!token || !env.DB) return null;
  const tokenHash = await sha256(token);
  const row = await env.DB.prepare(
    "SELECT admin_users.id, admin_users.username FROM admin_sessions JOIN admin_users ON admin_users.id = admin_sessions.admin_id WHERE admin_sessions.token_hash = ? AND admin_sessions.expires_at > ?"
  ).bind(tokenHash, new Date().toISOString()).first();
  return row || null;
}

async function readLimitedText(response, maxBytes = 512 * 1024) {
  const declaredLength = Number(response.headers.get("content-length") || 0);
  if (declaredLength > maxBytes) throw new Error("Upstream response exceeded size limit.");
  if (!response.body) return "";
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let total = 0;
  let output = "";
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    total += part.value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new Error("Upstream response exceeded size limit.");
    }
    output += decoder.decode(part.value, { stream: true });
  }
  return output + decoder.decode();
}

async function publicSearch(query) {
  const q = encodeURIComponent(query);
  const headers = { "user-agent": "FRENZ-GRAND-OSINT/0.5 (public-source research)" };
  const requests = [
    ["Wikipedia", "https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=" + q + "&format=json&utf8=1&srlimit=8"],
    ["Crossref", "https://api.crossref.org/works?query=" + q + "&rows=8&select=title,URL,published,container-title,DOI,type"],
    ["OpenAlex", "https://api.openalex.org/works?search=" + q + "&per-page=8&select=title,doi,publication_date,primary_location"],
    ["Hacker News", "https://hn.algolia.com/api/v1/search?query=" + q + "&tags=story"],
    ["Stack Exchange", "https://api.stackexchange.com/2.3/search/advanced?order=desc&sort=relevance&q=" + q + "&site=stackoverflow&pagesize=8"],
    ["GDELT News", "https://api.gdeltproject.org/api/v2/doc/doc?query=" + q + "&mode=ArtList&format=json&maxrecords=8&sort=HybridRel"],
    ["arXiv", "https://export.arxiv.org/api/query?search_query=all:" + q + "&start=0&max_results=8"],
  ];
  const responses = await Promise.all(requests.map(async ([name, endpoint]) => {
    try {
      const response = await fetch(endpoint, { headers, signal: AbortSignal.timeout(8000), redirect: "manual" });
      if (!response.ok) return [name, null];
      return [name, await readLimitedText(response)];
    } catch { return [name, null]; }
  }));
  const results = [];
  const add = (source, title, url, snippet = "", published = "") => {
    if (!title || !url) return;
    try { const parsed = new URL(url); if (!["http:", "https:"].includes(parsed.protocol)) return; } catch { return; }
    results.push({
      source,
      title: String(title).replace(/<[^>]*>/g, " ").slice(0, 240),
      url: String(url).slice(0, 2048),
      snippet: String(snippet || "").replace(/<[^>]*>/g, " ").replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/&amp;/g, "&").slice(0, 500),
      published: String(published || "").slice(0, 40),
    });
  };
  for (const [source, body] of responses) {
    if (!body) continue;
    try {
      if (source === "Wikipedia") {
        const data = JSON.parse(body);
        for (const x of data?.query?.search || []) add(source, x.title, "https://en.wikipedia.org/?curid=" + x.pageid, x.snippet);
      } else if (source === "Crossref") {
        const data = JSON.parse(body);
        for (const x of data?.message?.items || []) add(source, x.title?.[0], x.URL, [x["container-title"]?.[0], x.type, x.DOI ? "DOI: " + x.DOI : ""].filter(Boolean).join(" · "), x.published?.["date-parts"]?.[0]?.join("-"));
      } else if (source === "OpenAlex") {
        const data = JSON.parse(body);
        for (const x of data?.results || []) add(source, x.title, x.doi || x.primary_location?.landing_page_url, x.primary_location?.source?.display_name || "OpenAlex scholarly record", x.publication_date);
      } else if (source === "Hacker News") {
        const data = JSON.parse(body);
        for (const x of data?.hits || []) add(source, x.title, x.url || (x.objectID ? "https://news.ycombinator.com/item?id=" + x.objectID : ""), x.story_text || "Hacker News public discussion", x.created_at);
      } else if (source === "Stack Exchange") {
        const data = JSON.parse(body);
        for (const x of data?.items || []) add(source, x.title, x.link, "Stack Overflow public Q&A", x.creation_date ? new Date(x.creation_date * 1000).toISOString().slice(0, 10) : "");
      } else if (source === "GDELT News") {
        const data = JSON.parse(body);
        for (const x of data?.articles || []) add(source, x.title, x.url, [x.domain, x.language, x.sourcecountry].filter(Boolean).join(" · "), x.seendate);
      } else if (source === "arXiv") {
        const entries = body.match(/<entry>[\s\S]*?<\/entry>/g) || [];
        for (const entry of entries) {
          const title = entry.match(/<title>([\s\S]*?)<\/title>/)?.[1]?.replace(/\s+/g, " ").trim();
          const link = entry.match(/<id>(https?:[^<]+)<\/id>/)?.[1];
          const summary = entry.match(/<summary>([\s\S]*?)<\/summary>/)?.[1]?.replace(/\s+/g, " ").trim();
          const date = entry.match(/<published>([^<]+)<\/published>/)?.[1];
          add(source, title, link, summary, date);
        }
      }
    } catch { /* A failed provider must not stop other sources. */ }
  }
  const seen = new Set();
  const unique = results.filter(item => {
    const key = item.url.toLowerCase().replace(/[?#].*$/, "");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 50);
  return { results: unique, providers: requests.map(([name]) => name), respondingProviders: [...new Set(unique.map(x => x.source))] };
}
async function handleApi(request, env) {
  const url = new URL(request.url);
  if (url.pathname === "/api/search" && request.method === "GET") {
    if (!env.DB) return json({ error: "Search is temporarily unavailable." }, 503);
    const searchLimit = await consumeRateLimit(env, "public-search", request.headers.get("cf-connecting-ip") || "unknown", 8, 15 * 60 * 1000);
    if (!searchLimit.allowed) {
      return json({ error: "Arama sınırına ulaşıldı. 15 dakika sonra tekrar dene." }, 429, { "retry-after": String(searchLimit.retryAfter) });
    }
    const query = cleanText(url.searchParams.get("q"), 160);
    if (query.length < 3) return json({ error: "Arama için en az 3 karakter gir." }, 400);
    if (/^(https?:\/\/)?(www\.)?(instagram|facebook|tiktok|x|twitter|snapchat)\.com\//i.test(query)) return json({ error: "Bu arama yalnızca kurum, proje, teknoloji ve kamuya açık doküman konuları içindir." }, 400);
    const search = await publicSearch(query);
    return json({ query, providers: search.providers, respondingProviders: search.respondingProviders, results: search.results, searchedAt: new Date().toISOString(), note: "Bu arama birden fazla herkese açık kaynağı birleştirir; tüm internetin eksiksiz taraması değildir. Sonuçlar ayrıca doğrulanmalıdır." });
  }
  if (url.pathname === "/api/health" && request.method === "GET") {
    if (!env.DB) {
      return json({ ok: true, service: "FRENZ GRAND OSINT API", databaseConfigured: false, databaseReady: false });
    }
    // Read-only production check: confirms the migrated table is reachable.
    await env.DB.prepare("SELECT 1 FROM workspace_records LIMIT 1").all();
    return json({ ok: true, service: "FRENZ GRAND OSINT API", databaseConfigured: true, databaseReady: true });
  }


  if (url.pathname === "/api/setup/status" && request.method === "GET") {
    if (!env.DB) return json({ configured: false, error: "Database unavailable." }, 503);
    const row = await env.DB.prepare("SELECT COUNT(*) AS count FROM admin_users").first();
    return json({ setupRequired: Number(row?.count || 0) === 0 });
  }

  if (url.pathname === "/api/setup" && request.method === "POST") {
    if (!sameOrigin(request)) return json({ error: "Cross-origin request rejected." }, 403);
    if (!env.DB || !env.ADMIN_BOOTSTRAP_SECRET) return json({ error: "Administrator setup is not configured." }, 503);
    const count = await env.DB.prepare("SELECT COUNT(*) AS count FROM admin_users").first();
    if (Number(count?.count || 0) !== 0) return json({ error: "Administrator already exists." }, 409);
    const setupLimit = await consumeRateLimit(env, "admin-setup", request.headers.get("cf-connecting-ip") || "unknown", 5, 15 * 60 * 1000);
    if (!setupLimit.allowed) {
      return json({ error: "Too many setup attempts. Try again later." }, 429, { "retry-after": String(setupLimit.retryAfter) });
    }
    const parsedBody = await readLimitedRequestJson(request, 16 * 1024);
    if (!parsedBody.ok) return json({ error: parsedBody.tooLarge ? "Request body is too large." : "Invalid JSON." }, parsedBody.tooLarge ? 413 : 400);
    const input = parsedBody.value;
    if (!await tokenMatches(String(input?.setupSecret || ""), env.ADMIN_BOOTSTRAP_SECRET)) return json({ error: "Invalid setup key." }, 401);
    const password = typeof input?.password === "string" ? input.password : "";
    if (password.length < 12 || password.length > 128) return json({ error: "Password must be 12–128 characters." }, 400);
    const salt = toBase64(crypto.getRandomValues(new Uint8Array(16)));
    const hash = await passwordHash(password, salt);
    const id = crypto.randomUUID();
    await env.DB.prepare("INSERT INTO admin_users (id, username, password_salt, password_hash, created_at) VALUES (?, ?, ?, ?, ?)")
      .bind(id, "admin", salt, hash, new Date().toISOString()).run();
    return json({ ok: true, message: "Administrator created. Sign in to continue." }, 201);
  }

  if (url.pathname === "/api/login" && request.method === "POST") {
    if (!sameOrigin(request)) return json({ error: "Cross-origin request rejected." }, 403);
    if (!env.DB) return json({ error: "Database unavailable." }, 503);
    const loginLimit = await consumeRateLimit(env, "admin-login", request.headers.get("cf-connecting-ip") || "unknown", 8, 15 * 60 * 1000);
    if (!loginLimit.allowed) {
      return json({ error: "Too many sign-in attempts. Try again in 15 minutes." }, 429, { "retry-after": String(loginLimit.retryAfter) });
    }
    const parsedBody = await readLimitedRequestJson(request, 16 * 1024);
    if (!parsedBody.ok) return json({ error: parsedBody.tooLarge ? "Request body is too large." : "Invalid JSON." }, parsedBody.tooLarge ? 413 : 400);
    const input = parsedBody.value;
    const username = cleanText(input?.username, 40);
    const password = typeof input?.password === "string" ? input.password : "";
    const now = new Date();
    const nowIso = now.toISOString();
    const ipHash = await sha256(request.headers.get("cf-connecting-ip") || "unknown");
    const attempts = await env.DB.prepare("SELECT attempts, window_started_at FROM admin_login_attempts WHERE ip_hash = ?").bind(ipHash).first();
    const windowStart = attempts?.window_started_at ? Date.parse(attempts.window_started_at) : 0;
    const withinWindow = Number.isFinite(windowStart) && now.getTime() - windowStart < 15 * 60 * 1000;
    if (withinWindow && Number(attempts?.attempts || 0) >= 8) {
      return json({ error: "Too many sign-in attempts. Try again in 15 minutes." }, 429);
    }
    const row = await env.DB.prepare("SELECT id, password_salt, password_hash FROM admin_users WHERE username = ?").bind(username).first();
    if (!row || !await tokenMatches(await passwordHash(password, row.password_salt), row.password_hash)) {
      await env.DB.prepare(
        "INSERT INTO admin_login_attempts (ip_hash, attempts, window_started_at) VALUES (?, 1, ?) ON CONFLICT(ip_hash) DO UPDATE SET attempts = CASE WHEN admin_login_attempts.window_started_at <= ? THEN 1 ELSE admin_login_attempts.attempts + 1 END, window_started_at = CASE WHEN admin_login_attempts.window_started_at <= ? THEN excluded.window_started_at ELSE admin_login_attempts.window_started_at END"
      ).bind(ipHash, nowIso, new Date(now.getTime() - 15 * 60 * 1000).toISOString(), new Date(now.getTime() - 15 * 60 * 1000).toISOString()).run();
      return json({ error: "Invalid username or password." }, 401);
    }
    await env.DB.prepare("DELETE FROM admin_login_attempts WHERE ip_hash = ?").bind(ipHash).run();
    const token = toBase64(crypto.getRandomValues(new Uint8Array(32)));
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
    await env.DB.prepare("INSERT INTO admin_sessions (token_hash, admin_id, expires_at, created_at) VALUES (?, ?, ?, ?)")
      .bind(await sha256(token), row.id, expiresAt, new Date().toISOString()).run();
    return new Response(JSON.stringify({ ok: true, username }), {
      headers: { ...JSON_HEADERS, "set-cookie": cookieHeader(token, SESSION_DAYS * 86400) },
    });
  }

  if (url.pathname === "/api/session" && request.method === "GET") {
    const admin = await currentAdmin(request, env);
    return admin ? json({ authenticated: true, username: admin.username }) : json({ authenticated: false }, 401);
  }

  if (url.pathname === "/api/logout" && request.method === "POST") {
    if (!sameOrigin(request)) return json({ error: "Cross-origin request rejected." }, 403);
    const token = getCookie(request, SESSION_COOKIE);
    if (token && env.DB) await env.DB.prepare("DELETE FROM admin_sessions WHERE token_hash = ?").bind(await sha256(token)).run();
    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...JSON_HEADERS, "set-cookie": cookieHeader("", 0) },
    });
  }

  if (!url.pathname.startsWith("/api/")) return null;
  if (!env.DB) return json({ error: "Database binding is not configured." }, 503);
  const admin = await currentAdmin(request, env);
  if (!admin && !env.API_TOKEN) return json({ error: "API authentication is not configured." }, 503);
  if (!admin && !await authorized(request, env)) return json({ error: "Unauthorized." }, 401);
  if (admin && ["POST", "DELETE", "PUT", "PATCH"].includes(request.method) && !sameOrigin(request)) {
    return json({ error: "Cross-origin request rejected." }, 403);
  }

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
  async scheduled(_controller, env) {
    if (!env.DB) return;
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const now = new Date().toISOString();
    await env.DB.prepare("DELETE FROM api_rate_limits WHERE window_started_at < ?").bind(cutoff).run();
    await env.DB.prepare("DELETE FROM admin_login_attempts WHERE window_started_at < ?").bind(cutoff).run();
    await env.DB.prepare("DELETE FROM admin_sessions WHERE expires_at <= ?").bind(now).run();
  },
  async fetch(request, env) {
    try {
      const apiResponse = await handleApi(request, env);
      if (apiResponse) return applySecurityHeaders(apiResponse);
      if (!env.ASSETS) return applySecurityHeaders(json({ error: "Static asset binding is not configured." }, 503));
      return applySecurityHeaders(await env.ASSETS.fetch(request));
    } catch (error) {
      const url = new URL(request.url);
      const errorId = crypto.randomUUID();
      console.error("FRENZ GRAND OSINT request failed", {
        errorId,
        path: url.pathname,
        method: request.method,
        message: error instanceof Error ? error.message : String(error),
      });
      return applySecurityHeaders(json({
        error: "The request could not be completed.",
        errorId,
      }, 500));
    }
  },
};

export { handleApi, tokenMatches, validRecord, consumeRateLimit, applySecurityHeaders, readLimitedText, readLimitedRequestJson };
