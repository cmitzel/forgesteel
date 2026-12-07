import { beforeEach, describe, expect, test } from 'vitest';
import { hashSecret, makeApiKey, signToken } from './auth';
import { argon2id } from 'hash-wasm';
import { createTestD1 } from '../test/sqlite-d1';
import { createWarehouseApp } from './app';

const SECRET = 'test-jwt-secret';
const BASE = 'http://localhost/api/warehouse';

describe('warehouse API', () => {
	let db: ReturnType<typeof createTestD1>;
	let accessEmail: string | null;
	// The paths that asked who's signed in to Access
	let accessChecks: string[];
	const app = createWarehouseApp({
		getAccessEmail: async request => {
			accessChecks.push(new URL(request.url).pathname);
			return accessEmail;
		}
	});
	const env = () => ({ DB: db, WAREHOUSE_JWT_SECRET: SECRET });
	const call = (path: string, init: RequestInit = {}) => app.request(`${BASE}${path}`, init, env());
	const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
	const json = (method: string, token: string, body: unknown) => ({
		method: method,
		headers: { ...bearer(token), 'Content-Type': 'application/json' },
		body: JSON.stringify(body)
	});

	const addUser = async (id: number, secret: string) => {
		db.sqlite.prepare('INSERT INTO users (id, name, key_hash) VALUES (?, ?, ?)').run(id, `User ${id}`, await hashSecret(secret));
		return makeApiKey(id, secret);
	};

	const connect = async (apiKey: string) => {
		const response = await call('/connect', { method: 'POST', headers: bearer(apiKey) });
		expect(response.status).toBe(200);
		return await response.json() as { access_token: string, refresh_token: string };
	};

	beforeEach(() => {
		db = createTestD1();
		accessEmail = null;
		accessChecks = [];
	});

	describe('/connect', () => {
		test('exchanges an API key for an access token and a refresh token', async () => {
			const tokens = await connect(await addUser(7, 'abc123'));
			expect(tokens.access_token).toBeTruthy();
			expect(tokens.refresh_token).toBeTruthy();
		});

		test('needs a token, and a valid one', async () => {
			await addUser(7, 'abc123');
			const none = await call('/connect', { method: 'POST' });
			expect(none.status).toBe(400);
			expect(await none.json()).toEqual({ message: 'Token required' });
			expect(none.headers.get('WWW-Authenticate')).toContain('Bearer');

			for (const key of [ makeApiKey(7, 'wrong'), makeApiKey(8, 'abc123'), 'not-a-key' ]) {
				const bad = await call('/connect', { method: 'POST', headers: bearer(key) });
				expect(bad.status).toBe(401);
				expect(await bad.json()).toEqual({ message: 'Invalid token' });
			}
		});

		test('accepts an argon2 key from the Python warehouse once, then stores it as SHA-256', async () => {
			const hash = await argon2id({ password: 'legacy', salt: crypto.getRandomValues(new Uint8Array(16)), iterations: 1, memorySize: 64, parallelism: 1, hashLength: 32, outputType: 'encoded' });
			db.sqlite.prepare('INSERT INTO users (id, name, key_hash) VALUES (?, ?, ?)').run(3, 'Legacy', hash);

			await connect(makeApiKey(3, 'legacy'));
			const row = db.sqlite.prepare('SELECT key_hash FROM users WHERE id = 3').get() as { key_hash: string };
			expect(row.key_hash).toBe(await hashSecret('legacy'));
			await connect(makeApiKey(3, 'legacy'));
		});

		test('signs in the Access user without a key, creating them the first time', async () => {
			accessEmail = 'Player@Example.com';
			const first = await call('/connect', { method: 'POST', headers: bearer('') });
			expect(first.status).toBe(200);
			const second = await call('/connect', { method: 'POST' });
			expect(second.status).toBe(200);

			const users = db.sqlite.prepare('SELECT email FROM users').all() as { email: string }[];
			expect(users).toEqual([ { email: 'player@example.com' } ]);
		});
	});

	test('only /connect trusts the Access sign-in: everything else needs a token', async () => {
		// The warehouse answers any origin with credentials, so an endpoint that trusted a cookie could be used by any site
		accessEmail = 'player@example.com';
		const signedIn = { Cookie: 'CF_Authorization=signed-in', Origin: 'http://localhost' };
		const attempts: [ string, RequestInit ][] = [
			[ '/me', { headers: signedIn } ],
			[ '/data', { headers: signedIn } ],
			[ '/data/forgesteel-heroes', { headers: signedIn } ],
			[ '/data/forgesteel-heroes/h1', { method: 'PUT', headers: { ...signedIn, 'Content-Type': 'application/json' }, body: '{"id":"h1"}' } ],
			[ '/data/forgesteel-heroes/h1', { method: 'DELETE', headers: signedIn } ],
			[ '/refresh', { method: 'POST', headers: signedIn } ]
		];
		for (const [ path, init ] of attempts) {
			expect((await call(path, init)).status, path).toBe(401);
		}
		expect(accessChecks).toEqual([]);

		expect((await call('/connect', { method: 'POST', headers: signedIn })).status).toBe(200);
		expect(accessChecks).toEqual([ '/api/warehouse/connect' ]);
	});

	describe('tokens', () => {
		test('data needs an access token, as flask-jwt-extended answers', async () => {
			const missing = await call('/data');
			expect(missing.status).toBe(401);
			expect(await missing.json()).toEqual({ msg: 'Missing Authorization Header' });

			const tokens = await connect(await addUser(1, 's'));
			const refreshAsAccess = await call('/data', { headers: bearer(tokens.refresh_token) });
			expect(refreshAsAccess.status).toBe(422);

			const garbage = await call('/data', { headers: bearer('nonsense') });
			expect(garbage.status).toBe(422);
		});

		test('an expired access token says so, so the app refreshes it', async () => {
			await addUser(1, 's');
			const { SignJWT } = await import('jose');
			const expired = await new SignJWT({ type: 'access' })
				.setProtectedHeader({ alg: 'HS256' })
				.setSubject('1')
				.setExpirationTime(Math.floor(Date.now() / 1000) - 60)
				.sign(new TextEncoder().encode(SECRET));
			const response = await call('/data', { headers: bearer(expired) });
			expect(response.status).toBe(401);
			expect(await response.json()).toEqual({ msg: 'Token has expired' });
		});

		test('/refresh gives a new access token for a refresh token', async () => {
			const tokens = await connect(await addUser(1, 's'));
			const response = await call('/refresh', { method: 'POST', headers: bearer(tokens.refresh_token) });
			expect(response.status).toBe(200);
			const { access_token } = await response.json() as { access_token: string };
			expect((await call('/me', { headers: bearer(access_token) })).status).toBe(200);

			const withAccess = await call('/refresh', { method: 'POST', headers: bearer(tokens.access_token) });
			expect(withAccess.status).toBe(422);
		});

		test('a token for a user that no longer exists is refused', async () => {
			const token = await signToken(99, 'access', SECRET);
			const response = await call('/me', { headers: bearer(token) });
			expect(response.status).toBe(401);
		});
	});

	describe('data', () => {
		let token: string;
		beforeEach(async () => {
			token = (await connect(await addUser(1, 's'))).access_token;
		});

		test('/me and /data', async () => {
			expect(await (await call('/me', { headers: bearer(token) })).json()).toEqual({ logged_in_as: 'User 1' });
			expect(await (await call('/data', { headers: bearer(token) })).json()).toEqual({
				keys: [ 'forgesteel-heroes', 'forgesteel-homebrew-settings', 'forgesteel-session', 'forgesteel-hidden-setting-ids' ]
			});
		});

		test('heroes: save, list, get, update, delete', async () => {
			const hero = { id: 'h1', name: 'Keth', folder: 'A', class: { level: 1 } };
			expect((await call('/data/forgesteel-heroes/h1', json('PUT', token, hero))).status).toBe(204);
			expect(await (await call('/data/forgesteel-heroes', { headers: bearer(token) })).json()).toEqual({ data: [ hero ] });
			expect(await (await call('/data/forgesteel-heroes/h1', { headers: bearer(token) })).json()).toEqual({ data: hero });

			const renamed = { ...hero, name: 'Keth II' };
			expect((await call('/data/forgesteel-heroes/h1', json('PUT', token, renamed))).status).toBe(204);
			expect(await (await call('/data/forgesteel-heroes/h1', { headers: bearer(token) })).json()).toEqual({ data: renamed });

			expect((await call('/data/forgesteel-heroes/h1', { method: 'DELETE', headers: bearer(token) })).status).toBe(204);
			expect((await call('/data/forgesteel-heroes/h1', { headers: bearer(token) })).status).toBe(404);
			expect((await call('/data/forgesteel-heroes/h1', { method: 'DELETE', headers: bearer(token) })).status).toBe(404);
		});

		test('heroes can be listed with only some fields', async () => {
			await call('/data/forgesteel-heroes/h1', json('PUT', token, { id: 'h1', name: 'Keth', folder: 'A', notes: 'long' }));
			const response = await call('/data/forgesteel-heroes?fields=name,missing', { headers: bearer(token) });
			expect(await response.json()).toEqual({ data: [ { id: 'h1', name: 'Keth' } ] });
		});

		test('a saved document\'s ID has to match the URL', async () => {
			const response = await call('/data/forgesteel-heroes/h1', json('PUT', token, { id: 'other' }));
			expect(response.status).toBe(400);
			expect(await response.text()).toBe('Hero id must be present and match the url');
			const homebrew = await call('/data/forgesteel-homebrew-settings/b1', json('PUT', token, { name: 'no id' }));
			expect(await homebrew.text()).toBe('Homebrew id must be present and match the url');
		});

		test('homebrew sourcebooks', async () => {
			const book = { id: 'b1', name: 'Mine' };
			await call('/data/forgesteel-homebrew-settings/b1', json('PUT', token, book));
			expect(await (await call('/data/forgesteel-homebrew-settings', { headers: bearer(token) })).json()).toEqual({ data: [ book ] });
		});

		test('the session and hidden sourcebooks are one document each, null until saved', async () => {
			expect(await (await call('/data/forgesteel-session', { headers: bearer(token) })).json()).toEqual({ data: null });
			await call('/data/forgesteel-session', json('PUT', token, { encounters: [ 1 ] }));
			expect(await (await call('/data/forgesteel-session', { headers: bearer(token) })).json()).toEqual({ data: { encounters: [ 1 ] } });

			await call('/data/forgesteel-hidden-setting-ids', json('PUT', token, [ 'a', 'b' ]));
			expect(await (await call('/data/forgesteel-hidden-setting-ids', { headers: bearer(token) })).json()).toEqual({ data: [ 'a', 'b' ] });
		});

		test('unknown keys', async () => {
			const response = await call('/data/nothing', { headers: bearer(token) });
			expect(response.status).toBe(404);
			expect(await response.json()).toEqual({ message: 'Unknown data key: nothing' });
			expect((await call('/data/forgesteel-heroes', json('PUT', token, {}))).status).toBe(404);
		});

		test('each user sees only their own documents', async () => {
			await call('/data/forgesteel-heroes/h1', json('PUT', token, { id: 'h1' }));
			const other = (await connect(await addUser(2, 't'))).access_token;
			expect(await (await call('/data/forgesteel-heroes', { headers: bearer(other) })).json()).toEqual({ data: [] });
			expect((await call('/data/forgesteel-heroes/h1', { headers: bearer(other) })).status).toBe(404);
		});
	});

	test('CORS: any origin, reflected, with credentials', async () => {
		const preflight = await call('/data', {
			method: 'OPTIONS',
			headers: { 'Origin': 'https://forgesteel.example', 'Access-Control-Request-Method': 'PUT', 'Access-Control-Request-Headers': 'authorization,content-type' }
		});
		expect(preflight.status).toBe(204);
		expect(preflight.headers.get('Access-Control-Allow-Origin')).toBe('https://forgesteel.example');
		expect(preflight.headers.get('Access-Control-Allow-Credentials')).toBe('true');
		expect(preflight.headers.get('Access-Control-Allow-Headers')?.toLowerCase()).toContain('authorization');
	});

	test('/healthz', async () => {
		expect((await call('/healthz')).status).toBe(200);
	});
});
