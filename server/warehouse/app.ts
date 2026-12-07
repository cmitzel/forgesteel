import { AccessConfig, checkSecret, checkToken, getAccessEmail, hashSecret, parseApiKey, signToken } from './auth';
import { LIST_KINDS, ListKind, SINGLE_KINDS, SingleKind, User, WarehouseStore } from './store';
import { Context } from 'hono';
import { D1Database } from '../d1';
import { Hono } from 'hono';
import { cors } from 'hono/cors';

export interface WarehouseEnv {
	DB: D1Database;
	// A secret: npx wrangler secret put WAREHOUSE_JWT_SECRET
	WAREHOUSE_JWT_SECRET?: string;
	ACCESS_TEAM_DOMAIN?: string;
	ACCESS_AUD?: string;
}

interface Options {
	// Who Cloudflare Access signed in (replaceable in tests)
	getAccessEmail?: (request: Request, env: WarehouseEnv) => Promise<string | null>;
}

type Env = { Bindings: WarehouseEnv, Variables: { user: User } };

export const WAREHOUSE_VERSION = '1.0.0-worker';

const isListKind = (kind: string): kind is ListKind => (LIST_KINDS as readonly string[]).includes(kind);
const isSingleKind = (kind: string): kind is SingleKind => (SINGLE_KINDS as readonly string[]).includes(kind);
const NAMES: Record<ListKind, string> = { 'forgesteel-heroes': 'Hero', 'forgesteel-homebrew-settings': 'Homebrew' };

const accessConfig = (env: WarehouseEnv): AccessConfig | null => {
	return env.ACCESS_TEAM_DOMAIN && env.ACCESS_AUD ? { teamDomain: env.ACCESS_TEAM_DOMAIN, audience: env.ACCESS_AUD } : null;
};

const bearerChallenge = { 'WWW-Authenticate': 'Bearer realm="Authorization required"' };

/**
 * The Forge Steel Warehouse's API (the Python forgesteel-warehouse's contract: routes, request and response shapes,
 * status codes and CORS), served by the Worker at /api/warehouse from D1. docs/live-sessions/DESIGN.md → Phase 1.
 */
export const createWarehouseApp = (options: Options = {}) => {
	const findAccessEmail = options.getAccessEmail ?? ((request: Request, env: WarehouseEnv) => getAccessEmail(request, accessConfig(env)));
	const app = new Hono<Env>().basePath('/api/warehouse');

	// As flask-cors with supports_credentials: any origin, reflected, with credentials. The official app (forgesteel.net)
	// needs credentials: its Test connection sends /connect withCredentials. So no endpoint may trust a cookie from
	// another site: only /connect reads one (Access's, from this site only: auth.ts getAccessToken); the rest take the
	// Authorization header alone
	app.use('*', cors({ origin: origin => origin, credentials: true }));

	const store = (c: Context<Env>) => new WarehouseStore(c.env.DB);
	const jwtSecret = (c: Context<Env>) => {
		if (!c.env.WAREHOUSE_JWT_SECRET) {
			throw new Error('WAREHOUSE_JWT_SECRET is not set');
		}
		return c.env.WAREHOUSE_JWT_SECRET;
	};

	const readJson = async (c: Context<Env>): Promise<{ ok: true, data: unknown } | { ok: false }> => {
		try {
			return { ok: true, data: await c.req.json() };
		} catch {
			return { ok: false };
		}
	};

	const noContent = (c: Context<Env>) => c.body(null, 204);
	const notFound = (c: Context<Env>) => c.json({ message: 'Not found' }, 404);

	app.get('/healthz', c => c.json({ version: WAREHOUSE_VERSION }));

	// An API key (or, in the browser, the Access sign-in) for an access token and a refresh token
	app.post('/connect', async c => {
		const authorization = c.req.header('Authorization') ?? '';
		const token = /^Bearer\s+(.*)$/i.exec(authorization.trim())?.[1]?.trim() ?? '';
		const users = store(c);

		let user: User | null = null;
		if (token) {
			const parsed = parseApiKey(token);
			const candidate = parsed ? await users.getUser(parsed.userID) : null;
			if (parsed && candidate) {
				const check = await checkSecret(parsed.secret, candidate.key_hash);
				if (check.ok) {
					user = candidate;
					if (check.upgrade) {
						await users.setKeyHash(candidate.id, await hashSecret(parsed.secret));
					}
				}
			}
		}
		if (!user) {
			const email = await findAccessEmail(c.req.raw, c.env);
			if (email) {
				user = await users.getOrCreateUserByEmail(email);
			}
		}
		if (!user) {
			return token ?
				c.json({ message: 'Invalid token' }, 401, bearerChallenge)
				: c.json({ message: 'Token required' }, 400, bearerChallenge);
		}

		const secret = jwtSecret(c);
		return c.json({
			access_token: await signToken(user.id, 'access', secret),
			refresh_token: await signToken(user.id, 'refresh', secret)
		});
	});

	app.post('/refresh', async c => {
		const check = await checkToken(c.req.header('Authorization') ?? null, 'refresh', jwtSecret(c));
		if (!check.ok) {
			return c.json({ msg: check.msg }, check.status);
		}
		if (!await store(c).getUser(check.userID)) {
			return c.json({ msg: `Error loading the user ${check.userID}` }, 401);
		}
		return c.json({ access_token: await signToken(check.userID, 'access', jwtSecret(c)) });
	});

	// Everything else needs an access token
	const requireUser = async (c: Context<Env>, next: () => Promise<void>) => {
		const check = await checkToken(c.req.header('Authorization') ?? null, 'access', jwtSecret(c));
		if (!check.ok) {
			return c.json({ msg: check.msg }, check.status);
		}
		const user = await store(c).getUser(check.userID);
		if (!user) {
			return c.json({ msg: `Error loading the user ${check.userID}` }, 401);
		}
		c.set('user', user);
		await next();
	};
	app.use('/me', requireUser);
	app.use('/data', requireUser);
	app.use('/data/*', requireUser);

	app.get('/me', c => c.json({ logged_in_as: c.get('user').name }));

	app.get('/data', c => c.json({ keys: [ ...LIST_KINDS, ...SINGLE_KINDS ] }));

	app.get('/data/:key', async c => {
		const key = c.req.param('key');
		const userID = c.get('user').id;
		if (isListKind(key)) {
			let data = await store(c).list(userID, key) as Record<string, unknown>[];
			// Heroes can be listed with only some of their fields (?fields=name,folder), always with their ID
			const fields = c.req.query('fields');
			if ((key === 'forgesteel-heroes') && (fields !== undefined)) {
				const names = fields.split(',');
				data = data.map(doc => {
					const reduced: Record<string, unknown> = { id: doc.id };
					names.filter(name => name in doc).forEach(name => reduced[name] = doc[name]);
					return reduced;
				});
			}
			return c.json({ data: data });
		}
		if (isSingleKind(key)) {
			const data = await store(c).get(userID, key, '');
			return c.json({ data: data ?? null });
		}
		return c.json({ message: `Unknown data key: ${key}` }, 404);
	});

	app.put('/data/:key', async c => {
		const key = c.req.param('key');
		if (!isSingleKind(key)) {
			return c.json({ message: `Unknown data key: ${key}` }, 404);
		}
		const body = await readJson(c);
		if (!body.ok) {
			return c.json({ message: 'Invalid JSON' }, 400);
		}
		await store(c).put(c.get('user').id, key, '', body.data);
		return noContent(c);
	});

	app.get('/data/:kind/:id', async c => {
		const kind = c.req.param('kind');
		if (!isListKind(kind)) {
			return notFound(c);
		}
		const data = await store(c).get(c.get('user').id, kind, c.req.param('id'));
		return data === undefined ? notFound(c) : c.json({ data: data });
	});

	app.put('/data/:kind/:id', async c => {
		const kind = c.req.param('kind');
		const id = c.req.param('id');
		if (!isListKind(kind)) {
			return notFound(c);
		}
		const body = await readJson(c);
		const doc = body.ok ? body.data as Record<string, unknown> | null : null;
		if (!doc || (typeof doc !== 'object') || (doc.id !== id)) {
			return c.text(`${NAMES[kind]} id must be present and match the url`, 400);
		}
		await store(c).put(c.get('user').id, kind, id, doc);
		return noContent(c);
	});

	app.delete('/data/:kind/:id', async c => {
		const kind = c.req.param('kind');
		if (!isListKind(kind)) {
			return notFound(c);
		}
		const deleted = await store(c).delete(c.get('user').id, kind, c.req.param('id'));
		return deleted ? noContent(c) : notFound(c);
	});

	app.notFound(c => notFound(c));

	return app;
};
