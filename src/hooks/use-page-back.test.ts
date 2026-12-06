import { describe, expect, it } from 'vitest';
import { isTopLevelPage } from '@/hooks/use-page-back';

describe('isTopLevelPage', () => {
	it('treats the welcome page, the hero list and the session as roots', () => {
		expect(isTopLevelPage([])).toBe(true);
		expect(isTopLevelPage([ 'hero' ])).toBe(true);
		expect(isTopLevelPage([ 'session', 'director' ])).toBe(true);
	});

	it('gives a hero, its editor and its sheet a way back', () => {
		expect(isTopLevelPage([ 'hero', 'view', 'h1' ])).toBe(false);
		expect(isTopLevelPage([ 'hero', 'edit', 'h1', 'start' ])).toBe(false);
		expect(isTopLevelPage([ 'hero', 'sheet', 'h1' ])).toBe(false);
	});

	it('treats a Library list as a root and an entry inside it as not', () => {
		expect(isTopLevelPage([ 'library', 'ancestry' ])).toBe(true);
		expect(isTopLevelPage([ 'library', 'edit', 'ancestry', 's1', 'a1' ])).toBe(false);
	});

	it('gives other pages a way back', () => {
		expect(isTopLevelPage([ 'settings' ])).toBe(false);
	});
});
