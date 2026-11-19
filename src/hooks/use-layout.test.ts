import { describe, expect, test } from 'vitest';
import { getLayoutForWidth } from '@/hooks/use-layout';

describe('getLayoutForWidth', () => {
	test('phone widths are compact', () => {
		expect(getLayoutForWidth(0)).toBe('compact');
		expect(getLayoutForWidth(390)).toBe('compact');
		expect(getLayoutForWidth(599)).toBe('compact');
		expect(getLayoutForWidth(599.9)).toBe('compact');
	});

	test('600px starts medium', () => {
		expect(getLayoutForWidth(600)).toBe('medium');
		expect(getLayoutForWidth(834)).toBe('medium');
		expect(getLayoutForWidth(1023)).toBe('medium');
		expect(getLayoutForWidth(1023.9)).toBe('medium');
	});

	test('1024px and up is wide', () => {
		expect(getLayoutForWidth(1024)).toBe('wide');
		expect(getLayoutForWidth(1440)).toBe('wide');
	});
});
