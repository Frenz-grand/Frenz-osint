# FRENZ GRAND OSINT

A standalone, privacy-conscious workspace for research using public sources and assets you are authorized to assess.

## Modules
- **UNYI** — Universal Intelligence Engine
- **Blindspot Finder** — investigation coverage and gap review
- **Auto Investigation** — guided research planning and reporting
- **Username Search** — public profile URL candidates for accounts you own or are authorized to review
- **FRENZ Core** — unified workspace, filtering, and export

## Stack
- React + Vite
- Cloudflare Workers (API)
- Cloudflare D1 (application data)
- GitHub Actions (tests and build)

## Local development
```bash
npm install
npm run dev
npm test
npm run build
```

## Cloudflare backend setup

The repository includes a protected Worker API, a D1 migration, and a Wrangler configuration template. It is not deployed or connected to the browser UI yet.

1. Create a D1 database:
   ```bash
   npx wrangler d1 create frenz-grand-osint
   ``
2. Copy the database ID returned by Cloudflare into `database_id` in `wrangler.toml`. Do not commit credentials or API tokens.
3. Apply the schema:
   ```bash
   npx wrangler d1 migrations apply frenz-grand-osint --remote
   ``
4. Set a long, randomly generated API token as a Worker secret:
   ```bash
   npx wrangler secret put API_TOKEN
   ``
5. Build and deploy only after reviewing the Cloudflare account, D1 binding, and secret:
   ```bash
   npm run build
   npx wrangler deploy
   ``

### API routes
- `GET /api/health` — public service status; does not expose records.
- `GET /api/records` — list up to 500 records; requires `Authorization: Bearer <API_TOKEN>`.
- `POST /api/records` — add a validated record; requires the same authorization.
- `DELETE /api/records/:id` — delete a record; requires the same authorization.

The Worker fails closed when the D1 binding or API token is missing. Record routes are not public. The current React UI still uses browser-local storage; do not assume records sync to D1 until a secure sign-in/session flow is implemented and connected.

## Safety and data handling
Use public, lawful sources and systems you own or have permission to assess. A matching username is not proof that profiles belong to the same person. Do not use this project to identify, track, or expose private individuals. Avoid storing sensitive personal data or secrets in research notes.


## Administrator panel

The administrator interface uses a one-time bootstrap secret and a server-side password hash. Set `ADMIN_BOOTSTRAP_SECRET` as a Cloudflare Worker secret before first setup; never place it in frontend code or commit it. Apply migration `0002_admin_sessions.sql` to the production D1 database before enabling the panel. The first administrator chooses a password of at least 12 characters in the panel. Login creates an expiring HttpOnly, Secure, SameSite=Strict session cookie. There is no public registration route.

When an administrator signs in, the UI attempts to migrate compatible existing local workspace records into D1 without silently discarding records that fail to upload. The browser-facing admin session is separate from the legacy service Bearer token. Keep `API_TOKEN` server-side only; never embed it in Vite variables or browser JavaScript.

**Deployment is not automatic from this repository's build workflow.** After review, apply the D1 migration to the production database, set the Worker secret, build the assets, and deploy the Worker through the authorized Cloudflare account. Verify setup status, login, record create/list/delete, and logout on the live domain before treating the feature as production-ready.
