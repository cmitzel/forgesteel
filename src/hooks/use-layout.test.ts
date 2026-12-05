import { describe, expect, test } from 'vitest';
import { getLayout } from '@/hooks/use-layout';

describe('getLayout', () => {
	test('phone widths are compact, whatever the pointer', () => {
		expect(getLayout(0, false)).toBe('compact');
		expect(getLayout(390, false)).toBe('compact');
		expect(getLayout(599.9, false)).toBe('compact');
		expect(getLayout(599.9, true)).toBe('compact');
	});

	test('600px starts medium', () => {
		expect(getLayout(600, false)).toBe('medium');
		expect(getLayout(834, false)).toBe('medium');
		expect(getLayout(1023.9, true)).toBe('medium');
	});

	test('1024px and up is wide with a mouse or trackpad', () => {
		expect(getLayout(1024, true)).toBe('wide');
		expect(getLayout(1440, true)).toBe('wide');
	});

	test('a touch screen stays medium however wide it is (tablets in landscape)', () => {
		expect(getLayout(1024, false)).toBe('medium');
		expect(getLayout(1366, false)).toBe('medium');
	});
});
