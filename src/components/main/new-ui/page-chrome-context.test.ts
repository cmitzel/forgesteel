import { describe, expect, test, vi } from 'vitest';
import { PageChromeStore } from '@/components/main/new-ui/page-chrome-context';

describe('PageChromeStore', () => {
	test('a page is active while at least one is mounted', () => {
		const store = new PageChromeStore();
		expect(store.getPageActive()).toBe(false);

		store.addPage();
		expect(store.getPageActive()).toBe(true);

		store.addPage();
		store.removePage();
		expect(store.getPageActive()).toBe(true);

		store.removePage();
		expect(store.getPageActive()).toBe(false);
	});

	test('subscribers hear about page and slot changes', () => {
		const store = new PageChromeStore();
		const listener = vi.fn();
		const unsubscribe = store.subscribe(listener);

		store.addPage();
		expect(listener).toHaveBeenCalledTimes(1);

		const node = {} as HTMLElement;
		store.setHeader(node);
		expect(store.getHeader()).toBe(node);
		expect(listener).toHaveBeenCalledTimes(2);

		// Setting the same node again changes nothing, so nothing re-renders
		store.setHeader(node);
		expect(listener).toHaveBeenCalledTimes(2);

		unsubscribe();
		store.setFoot({} as HTMLElement);
		expect(listener).toHaveBeenCalledTimes(2);
	});
});
