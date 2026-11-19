import { describe, expect, it } from 'vitest';
import { UIParamLogic } from '@/logic/ui-param-logic';

describe('UIParamLogic.read', () => {
	it('returns null and leaves the address alone when ui is absent', () => {
		const href = 'https://example.com/?foo=bar#/heroes';

		const result = UIParamLogic.read(href);

		expect(result.value).toBeNull();
		expect(result.href).toBe(href);
	});

	it('ignores values other than new and classic', () => {
		const href = 'https://example.com/?ui=maybe#/heroes';

		const result = UIParamLogic.read(href);

		expect(result.value).toBeNull();
		expect(result.href).toBe(href);
	});

	it('reads ui=new from the search and removes it', () => {
		const result = UIParamLogic.read('https://example.com/?ui=new#/heroes');

		expect(result.value).toBe('new');
		expect(result.href).toBe('https://example.com/#/heroes');
	});

	it('reads ui=classic from the search and removes it', () => {
		const result = UIParamLogic.read('https://example.com/?ui=classic');

		expect(result.value).toBe('classic');
		expect(result.href).toBe('https://example.com/');
	});

	it('reads ui=new from the query part of the hash and removes it', () => {
		const result = UIParamLogic.read('https://example.com/#/heroes?ui=new');

		expect(result.value).toBe('new');
		expect(result.href).toBe('https://example.com/#/heroes');
	});

	it('reads ui=classic from the query part of the hash', () => {
		const result = UIParamLogic.read('https://example.com/#/library/ancestry?ui=classic');

		expect(result.value).toBe('classic');
		expect(result.href).toBe('https://example.com/#/library/ancestry');
	});

	it('keeps other parameters in the search and the hash', () => {
		const search = UIParamLogic.read('https://example.com/?a=1&ui=new&b=2#/heroes?c=3');
		expect(search.value).toBe('new');
		expect(search.href).toBe('https://example.com/?a=1&b=2#/heroes?c=3');

		const hash = UIParamLogic.read('https://example.com/?a=1#/heroes?c=3&ui=classic&d=4');
		expect(hash.value).toBe('classic');
		expect(hash.href).toBe('https://example.com/?a=1#/heroes?c=3&d=4');
	});

	it('prefers the search over the hash, and only removes the one it read', () => {
		const result = UIParamLogic.read('https://example.com/?ui=new#/heroes?ui=classic');

		expect(result.value).toBe('new');
		expect(result.href).toBe('https://example.com/#/heroes?ui=classic');
	});

	it('falls back to the hash when the search has an invalid value', () => {
		const result = UIParamLogic.read('https://example.com/?ui=bogus#/heroes?ui=new');

		expect(result.value).toBe('new');
		expect(result.href).toBe('https://example.com/?ui=bogus#/heroes');
	});
});
