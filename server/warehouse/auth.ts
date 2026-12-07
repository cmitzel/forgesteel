import { SignJWT, createRemoteJWKSet, errors, jwtVerify } from 'jose';
import type { JWTPayload } from 'jose';
import { argon2Verify } from 'hash-wasm';

// API keys are '$<user id>$<secret>', as the Python warehouse issues them
export const parseApiKey = (key: string): { userID: number, secret: string } | null => {
	const parts = key.split('$');
	if ((parts.length !== 3) || (parts[0] !== '') || !/^\d+$/.test(parts[1]) || !parts[2]) {
		return null;
	}
	return { userID: Number(parts[1]), secret: parts[2] };
};

export const makeApiKey = (userID: number, secret: string) => `$${userID}$${secret}`;

export const sha256 = async (value: string) => {
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
	return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
};

export const hashSecret = async (secret: string) => `sha256:${await sha256(secret)}`;

const timingSafeEqual = (a: string, b: string) => {
	if (a.length !== b.length) {
		return false;
	}
	let diff = 0;
	for (let n = 0; n < a.length; ++n) {
		diff |= a.charCodeAt(n) ^ b.charCodeAt(n);
	}
	return diff === 0;
};

/**
 * Checks an API key's secret against its stored hash: 'sha256:<hex>' (the secrets are random, so a fast hash is enough),
 * or an argon2 hash imported from the Python warehouse. upgrade is true when an argon2 hash matched and should be replaced.
 */
export const checkSecret = async (secret: string, keyHash: string | null): Promise<{ ok: boolean, upgrade: boolean }> => {
	if (!keyHash) {
		return { ok: false, upgrade: false };
	}
	if (keyHash.startsWith('sha256:')) {
		return { ok: timingSafeEqual(keyHash, await hashSecret(secret)), upgrade: false };
	}
	if (keyHash.startsWith('$argon2')) {
		try {
			const ok = await argon2Verify({ password: secret, hash: keyHash });
			return { ok: ok, upgrade: ok };
		} catch {
			return { ok: false, upgrade: false };
		}
	}
	return { ok: false, upgrade: false };
};

// Our own tokens, shaped as flask-jwt-extended's (the app reads exp, and sends them back)
export type TokenType = 'access' | 'refresh';
export const ACCESS_SECONDS = 15 * 60;
export const REFRESH_SECONDS = 30 * 24 * 60 * 60;

const key = (secret: string) => new TextEncoder().encode(secret);

export const signToken = (userID: number, type: TokenType, secret: string) => {
	return new SignJWT({ type: type, fresh: false })
		.setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
		.setSubject(String(userID))
		.setJti(crypto.randomUUID())
		.setIssuedAt()
		.setNotBefore('0s')
		.setExpirationTime(`${type === 'access' ? ACCESS_SECONDS : REFRESH_SECONDS}s`)
		.sign(key(secret));
};

export type TokenCheck =
	| { ok: true, userID: number }
	| { ok: false, status: 401 | 422, msg: string };

// A bearer token checked as flask-jwt-extended would, with its status codes and messages (the app looks for 'Token has expired')
export const checkToken = async (authorization: string | null, type: TokenType, secret: string): Promise<TokenCheck> => {
	if (!authorization) {
		return { ok: false, status: 401, msg: 'Missing Authorization Header' };
	}
	const match = /^Bearer\s+(.+)$/i.exec(authorization.trim());
	if (!match) {
		return { ok: false, status: 422, msg: 'Missing \'Bearer\' type in \'Authorization\' header. Expected \'Authorization: Bearer <JWT>\'' };
	}
	let payload: JWTPayload;
	try {
		payload = (await jwtVerify(match[1], key(secret), { algorithms: [ 'HS256' ] })).payload;
	} catch (error) {
		if (error instanceof errors.JWTExpired) {
			return { ok: false, status: 401, msg: 'Token has expired' };
		}
		return { ok: false, status: 422, msg: 'Signature verification failed' };
	}
	if (payload.type !== type) {
		return { ok: false, status: 422, msg: type === 'access' ? 'Only non-refresh tokens are allowed' : 'Only refresh tokens are allowed' };
	}
	const userID = Number(payload.sub);
	if (!Number.isInteger(userID)) {
		return { ok: false, status: 422, msg: 'Invalid subject' };
	}
	return { ok: true, userID: userID };
};

// Cloudflare Access: the signed-in email, from Access's JWT (its header, or its cookie on paths Access bypasses)
export interface AccessConfig {
	// e.g. https://<team>.cloudflareaccess.com
	teamDomain: string;
	// The Access application's audience tag
	audience: string;
}

const keySets = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

/**
 * Access's JWT for this request: the header Access adds to requests it lets through, or, failing that, its
 * CF_Authorization cookie. The cookie counts only on a request from this site itself (Origin exactly this Worker's
 * origin): the warehouse answers any origin with credentials (the official app needs that), so a cookie on a
 * request from another site, a sibling subdomain included, could be another page acting as the signed-in user.
 */
export const getAccessToken = (request: Request) => {
	const header = request.headers.get('Cf-Access-Jwt-Assertion');
	if (header) {
		return header;
	}
	if (request.headers.get('Origin') !== new URL(request.url).origin) {
		return null;
	}
	const cookie = request.headers.get('Cookie') ?? '';
	return /(?:^|;\s*)CF_Authorization=([^;]+)/.exec(cookie)?.[1] ?? null;
};

export const getAccessEmail = async (request: Request, config: AccessConfig | null): Promise<string | null> => {
	const token = getAccessToken(request);
	if (!token || !config) {
		return null;
	}
	const teamDomain = config.teamDomain.replace(/\/$/, '');
	let keySet = keySets.get(teamDomain);
	if (!keySet) {
		keySet = createRemoteJWKSet(new URL(`${teamDomain}/cdn-cgi/access/certs`));
		keySets.set(teamDomain, keySet);
	}
	try {
		const { payload } = await jwtVerify(token, keySet, { issuer: teamDomain, audience: config.audience });
		return typeof payload.email === 'string' ? payload.email : null;
	} catch {
		return null;
	}
};
