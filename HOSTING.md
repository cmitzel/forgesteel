# Hosting Forge Steel on Cloudflare

You can run your own copy of Forge Steel on a Cloudflare account. One Worker serves the app, plus a built-in **warehouse**: an API that stores heroes, homebrew and sessions in a D1 database, so they follow you between devices. Cloudflare's free plan is enough for a group.

Everything about the deployment is in the repo: `wrangler.jsonc` describes the Worker, `server/migrations` the database, and `npm run deploy` (`scripts/deploy.mjs`) creates or updates it all. Your own settings stay in a file that git ignores.

## What you need

- A Cloudflare account.
- Node.js 22.18 or later (the scripts are TypeScript, run directly), and this repo with `npm install` run in it.
- To be signed in to Cloudflare: `npx wrangler login` (or set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, e.g. in CI; the token needs Workers Scripts, D1 and, for a custom domain, Workers Routes and DNS edit permissions).

## Deploy

```sh
npx wrangler login
npm run deploy
```

That:

1. Builds the app.
2. Finds the D1 database (`forgesteel` unless you name another), or creates it.
3. Writes `wrangler.deploy.json`: `wrangler.jsonc` with your settings and the database's ID (git ignores it).
4. Applies the database migrations that haven't run yet.
5. Deploys the Worker.
6. Gives the Worker a `WAREHOUSE_JWT_SECRET` (a random value, used to sign sign-in tokens) if it doesn't have one yet. It's never printed; to replace it, run `npx wrangler secret put WAREHOUSE_JWT_SECRET --config wrangler.deploy.json`, which signs everyone out.

Run it again to deploy a new version: it only creates what's missing. `npm run deploy -- --dry-run` builds and bundles without touching your account; `--skip-build` deploys the build already in `dist/`.

Without a custom domain, the app is at `https://forgesteel.<your-subdomain>.workers.dev`.

## Settings

Put these in `.env.deploy.local` at the repo's root (git ignores it), or set them as environment variables. All are optional.

```sh
# The Worker's name, and the D1 database's (both default to forgesteel)
FORGESTEEL_WORKER_NAME=forgesteel
FORGESTEEL_DATABASE_NAME=forgesteel

# A custom domain on a zone in your account. With one, the workers.dev address is turned off
FORGESTEEL_DOMAIN=forgesteel.example.com

# For sites behind Cloudflare Access (below): what a new device starts with
FORGESTEEL_DEFAULT_UI=new
FORGESTEEL_WAREHOUSE_HOST=https://forgesteel.example.com/api/warehouse

# Cloudflare Access, so people can connect to the warehouse with their Access sign-in instead of an API key
ACCESS_TEAM_DOMAIN=https://your-team.cloudflareaccess.com
ACCESS_AUD=<the Access application's audience tag>
```

## Using the warehouse

Each person needs an API key. Add someone with:

```sh
node server/scripts/add-user.ts "Their name"
```

It prints their key once (only a hash is stored), so give it to them privately. In Forge Steel's sync settings they turn on **Manually connect with Forge Steel Warehouse** and enter:

- **Warehouse Host:** your site's address plus `/api/warehouse`, e.g. `https://forgesteel.example.com/api/warehouse`
- **Warehouse API Token:** their key

The Bruno collection in `bruno/` exercises every endpoint, for checking a deployment: set its Production environment's `host` to your site, and its `apiKey` secret to a key.

## Cloudflare Access (optional)

To keep the site to your group, put it behind [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/applications/configure-apps/self-hosted-public-app/):

1. Deploy with a custom domain (`FORGESTEEL_DOMAIN`), so the workers.dev address, which Access wouldn't cover, is off.
2. In Zero Trust → Access → Applications, add a self-hosted application for that domain, with a policy allowing your group. (Turning on Access in the Worker's settings, under Domains & Routes, makes the same kind of application.)
3. Optionally set `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` (the application's audience tag, under its settings) and deploy again. Then anyone signed in through Access can connect to the warehouse without an API key, and gets an account by their email the first time.

That's all the app itself needs: it calls the warehouse on its own domain, so the browser sends the Access sign-in along. What Access blocks is anything without that sign-in: the Bruno collection, scripts, Forge Steel on another address pointed at your warehouse, and the app's sync once someone's Access session runs out (until they reload). To let those through, add a second application for `<your domain>/api/warehouse` with a **Bypass** policy. The warehouse still checks its own API keys and tokens, and connecting by Access sign-in (step 3) keeps working: the Worker checks the Access sign-in cookie itself.

Behind Access, the Worker also answers `/api/defaults`, which a device reads on its first visit:

- `FORGESTEEL_DEFAULT_UI`: whether it starts in the new UI or the classic one.
- `FORGESTEEL_WAREHOUSE_HOST` (default: this Worker's `/api/warehouse`) and the `DEFAULT_WAREHOUSE_TOKEN` secret: a warehouse it connects to straight away. Set the secret with `npx wrangler secret put DEFAULT_WAREHOUSE_TOKEN --config wrangler.deploy.json`. Everyone behind your Access policy gets this key, so it suits a group sharing one set of heroes.

## Moving from the Python warehouse

If you ran [forgesteel-warehouse](https://github.com/andyaiken/forgesteel-warehouse), the Worker answers the same API, and existing API keys keep working:

1. Deploy as above.
2. Stop the Python warehouse taking writes, and copy its SQLite file out of its container.
3. `node server/scripts/import-warehouse.ts <warehouse.db> > warehouse-import.sql`
4. `npx wrangler d1 execute DB --remote --config wrangler.deploy.json --file warehouse-import.sql`, then delete the SQL file: it holds everyone's data.
5. In each Forge Steel install, change the warehouse host to `https://<your domain>/api/warehouse` (or set `FORGESTEEL_WAREHOUSE_HOST` and deploy again, for new devices behind Access).

## Running it locally

```sh
npm run build
npx wrangler d1 migrations apply forgesteel --local
npx wrangler dev --var WAREHOUSE_JWT_SECRET:anything
node server/scripts/add-user.ts "Me" --local
```

Use `npx wrangler`, the repo's version: an older wrangler installed globally may say the compatibility date is newer than its runtime.
