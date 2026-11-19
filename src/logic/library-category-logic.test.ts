import { describe, expect, test } from 'vitest';
import { LibraryCategoryLogic } from '@/logic/library-category-logic';

describe('LibraryCategoryLogic.getSingularLabel', () => {
	test.each([
		[ 'Ancestries', 'Ancestry' ],
		[ 'Classes', 'Class' ],
		[ 'Subclasses', 'Subclass' ],
		[ 'Monster Groups', 'Monster Group' ],
		[ 'Tactical Maps', 'Tactical Map' ],
		[ 'Items', 'Item' ],
		[ 'Terrain', 'Terrain' ]
	])('%s → %s', (plural, singular) => {
		expect(LibraryCategoryLogic.getSingularLabel(plural)).toBe(singular);
	});

	test('every category label has a sensible singular', () => {
		const { player, director, homebrew } = LibraryCategoryLogic.getCategories(true);
		[ ...player, ...director, ...homebrew ].forEach(c => {
			const singular = LibraryCategoryLogic.getSingularLabel(c.label);
			expect(singular.length).toBeGreaterThan(0);
			expect(singular.endsWith('ie')).toBe(false);
		});
	});
});
