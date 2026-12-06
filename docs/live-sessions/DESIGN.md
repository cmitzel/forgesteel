# Live sessions — design

Status: proposal (2026-12-01). Details marked **Open** are decided during implementation.

## Goal

At the table, heroes' in-play state stays the same everywhere, live: the director's session and each player's hero sheet. Today an encounter holds copies of its heroes, saved separately from the heroes themselves, and nothing tells other devices that anything changed.

## Scope

- A new server on Cloudflare: Workers, D1, Durable Objects (R2 if documents outgrow D1). Free tier at our scale.
- It keeps the existing Forge Steel Warehouse API, so the app's `WarehouseService` keeps working, and adds campaigns and live updates.
- In this repo, alongside the app (e.g. `server/`), TypeScript, GPL-3.0, sharing the app's models and logic. The Python warehouse (`forgesteel-warehouse`) is the reference for API behaviour.
- Not in scope: AWS or self-hosted container targets, Patreon sign-in, abstractions for other platforms.

## Architecture

```
Forge Steel (Cloudflare Pages)
   │  HTTPS: warehouse API + campaign API
   │  WebSocket: one per open campaign
   ▼
Worker (Hono) ──► D1 (Drizzle): users, campaigns, documents, play state
   │
   └─► Durable Object, one per campaign: applies play changes, saves them to D1, broadcasts them
```

## Data

- **Documents, as today:** heroes, homebrew sourcebooks, session, hidden sourcebooks — whole JSON documents owned by a user.
- **New:** `campaigns`; `members` (user, campaign, role: director or player); `campaign_heroes` (which heroes are in a campaign).
- **Play state:** a hero's in-play fields — stamina damage, temporary stamina, recoveries used, surges, conditions, defeated, heroic resource values (by feature ID). **Open:** kept in the hero document, or its own table.

## Accounts

Each person owns their heroes; the director invites players to a campaign.

**Decided (2026-12-05): Access email plus bearer tokens.** In the browser, a person is the email Cloudflare Access signed them in with (the Worker verifies Access's JWT, from its header or cookie, against the team's keys); the first request from a new email creates their user. Anything that isn't a browser (the existing Forge Steel site's warehouse connection, scripts, later MCP clients) uses a bearer API key in the warehouse's format (`$<user id>$<key>`). Both name the same `users` row.

## Phase 1: the warehouse, on the Worker

**Decided (2026-12-05): switch over in one go, keeping the warehouse's contract.** The Worker answers the Python warehouse's API at `/api/warehouse` (`/connect`, `/refresh`, `/me`, `/healthz`, `/data/...`, same request and response shapes, same CORS), so the existing site switches by changing its warehouse host to `https://forgesteel.example.com/api/warehouse`. Its data moves with a one-off import from the warehouse's SQLite file; users keep their IDs, and their existing API keys keep working (argon2 hashes are checked once, then stored as SHA-256). Patreon sign-in (`token_handler`) is not carried over.

Cross-origin callers can't pass Access, so `/api/warehouse/*` needs its own Access application with a Bypass policy; the Worker's own auth guards it.

Built (`server/warehouse/`, tested against the contract and with the app's own `WarehouseService`): D1 tables `users` (id, name, email, key hash) and `documents` (user, kind, id, JSON, version); our access and refresh tokens are HS256 JWTs shaped as flask-jwt-extended's (15 minutes, 30 days), with its status codes and messages, since the app looks for `Token has expired`. `/connect` takes an API key, or, with no key, the Access sign-in (header, or the `CF_Authorization` cookie on the bypassed path, verified against the team's keys when `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` are set).

### Cutover runbook

1. `npx wrangler d1 create forgesteel`, and put its `database_id` in `wrangler.jsonc`'s `d1_databases` entry.
2. `npx wrangler d1 migrations apply forgesteel --remote`.
3. `npx wrangler secret put WAREHOUSE_JWT_SECRET` (a long random value). Optionally set `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` (the main Access application's audience tag) as vars, for sign-in by Access email.
4. In Zero Trust, add an Access application for `forgesteel.example.com/api/warehouse` with a Bypass policy, so the existing site can reach it.
5. Stop the Python warehouse taking writes; copy its SQLite file out of the container.
6. `node server/scripts/import-warehouse.ts <warehouse.db> > warehouse-import.sql`, then `npx wrangler d1 execute forgesteel --remote --file warehouse-import.sql`, then delete the SQL file (it holds everyone's data).
7. Set `DEFAULT_WAREHOUSE_HOST` to `https://forgesteel.example.com/api/warehouse`, `npm run build && npx wrangler deploy`.
8. On the existing site, change the warehouse host to the same URL. API keys don't change.

Local: `npx wrangler d1 migrations apply forgesteel --local`, then `npx wrangler dev --var WAREHOUSE_JWT_SECRET:<anything>` (add `--compatibility-date` if the local runtime is older than the config's).

## Live sync

- **Who changes what:** players their own heroes; the director any hero in the campaign (damage, conditions) and everything else in the session.
- **Changes, not documents:** clients send small operations ("hero X: take 5 damage", "add bleeding, save ends", "set Focus to 3"). The campaign's Durable Object applies them in order, saves the result, and sends it to everyone connected, so two people acting at once both count.
- **Catching up:** each change gets a sequence number; a client that reconnects asks for what it missed, or reloads the state.
- **Building stays as it is:** editing a hero (level, items, choices) still saves the whole document. **Open:** how a build save and a play change to the same hero combine.
- **Open:** the operation list, the message format, and what's shown when offline.

## App changes

- Connect to a campaign: the hero sheet and the session page subscribe to its live updates.
- Encounters take their heroes' play state from the synced state, not from copies.
- Same-device windows (the Player View) can use `BroadcastChannel`.
- Local storage stays for building heroes without an account.

## Moving existing data

Export the current warehouse's SQLite data (users, heroes, homebrew, session) and import it into D1. **Open:** a script vs a one-off import route.

## Rules content (later)

- `src/data` stays the source of truth: it follows upstream (new books, errata), and the app keeps its bundled copy for offline and account-free use.
- A build step serializes the official sourcebooks to JSON (the shape homebrew sourcebooks already have) and publishes them to the server on each deploy, tagged with the app version, since the app's logic interprets that data and the two change together.
- The server, and the MCP server below, read official content and homebrew the same way.
- **Open:** D1 vs R2 for it; whether the app ever loads content from the server instead of its bundle.

## AI tools: MCP (later, after live sync)

- A remote MCP endpoint on the Worker (`/mcp`, Streamable HTTP), signed in with OAuth (Cloudflare's `workers-oauth-provider`, or the Agents SDK's `McpAgent`). Clients add it as a connector; nothing to install.
- It acts as the signed-in user with their campaign role. Reads: campaigns, heroes, the session, rules content. Writes: the same play changes as live sync, sent through the campaign's Durable Object, so the table sees them live.
- Read-only by default; writes need their own scope, and are logged as made by an AI tool.
- **Open:** the tool list; whether hero building is in scope; whether the bundled rules content and logic fit the Worker's size limit.

## Deployment

One Worker serves the app's static build and, later, the API and `/mcp`, at `forgesteel.example.com` behind Cloudflare Access. Wrangler (`wrangler.jsonc`) deploys it, by hand for now, and will apply D1 migrations. Terraform only if Access apps, DNS and environments outgrow the dashboard. **Open:** CI deploys; environments (staging and production); Access bypass or service tokens for `/mcp` clients.

## Open questions

1. ~~Accounts~~: decided, Access email plus bearer tokens (see Accounts).
2. Play state: inside the hero document, or its own table?
3. How build saves and live play changes to the same hero merge.
4. Do players see the whole session (monsters, the Director's notes), or only a Player View of it? (Deferred.)
5. Offline play: queue changes and send them on reconnect, or read-only while offline? (Deferred.)
