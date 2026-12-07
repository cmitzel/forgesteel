import { describe, expect, test } from 'vitest';
import { getAccessToken } from './auth';

const SITE = 'https://forgesteel.example.com';
const CONNECT = `${SITE}/api/warehouse/connect`;

const request = (headers: Record<string, string>) => new Request(CONNECT, { method: 'POST', headers: headers });

describe('getAccessToken', () => {
	test('takes the header Access adds, from any origin', () => {
		expect(getAccessToken(request({ 'Cf-Access-Jwt-Assertion': 'from-access' }))).toBe('from-access');
		expect(getAccessToken(request({ 'Cf-Access-Jwt-Assertion': 'from-access', 'Origin': 'https://forgesteel.net' }))).toBe('from-access');
	});

	test('takes the Access cookie on a request from this site', () => {
		expect(getAccessToken(request({ Cookie: 'theme=dark; CF_Authorization=signed-in', Origin: SITE }))).toBe('signed-in');
	});

	test('ignores the Access cookie on a request from any other site', () => {
		for (const origin of [
			'https://evil.example',
			'https://forgesteel.net',
			// A sibling subdomain is the same site to the browser, so the cookie is sent even when it's SameSite=Lax
			'https://other.example.com',
			'https://forgesteel.example.com.evil.example',
			'http://forgesteel.example.com',
			'null'
		]) {
			expect(getAccessToken(request({ Cookie: 'CF_Authorization=signed-in', Origin: origin })), origin).toBeNull();
		}
	});

	test('ignores the Access cookie when the request says nothing of where it came from', () => {
		expect(getAccessToken(request({ Cookie: 'CF_Authorization=signed-in' }))).toBeNull();
	});

	test('finds nothing without the header or the cookie', () => {
		expect(getAccessToken(request({ Origin: SITE }))).toBeNull();
		expect(getAccessToken(request({ Cookie: 'theme=dark', Origin: SITE }))).toBeNull();
	});
});
