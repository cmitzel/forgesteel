import { describe, expect, it } from 'vitest';
import { ReferenceLogic } from '@/logic/reference-logic';

describe('ReferenceLogic', () => {
	it('finds rules topics by name or text, sorted', () => {
		const all = ReferenceLogic.getRules('');
		expect(all.length).toBe(ReferenceLogic.rules.length);
		expect(all.map(r => r.label)).toEqual([ ...all.map(r => r.label) ].sort((a, b) => a.localeCompare(b)));
		expect(ReferenceLogic.getRules('flank').map(r => r.label)).toContain('Flanking');
	});

	it('lists the standard abilities by kind, none empty', () => {
		const groups = ReferenceLogic.getStandardAbilities();
		expect(groups.map(g => g.key)).toEqual([ 'mains', 'maneuvers', 'moves', 'triggers', 'free' ]);
		groups.forEach(g => expect(g.abilities.length).toBeGreaterThan(0));
	});

	it('gives no skill modifiers without a hero', () => {
		const modifiersFor = ReferenceLogic.getSkillModifiers(null);
		expect(modifiersFor({ name: 'Climb', description: '', list: ReferenceLogic.skillLists[1] } as never)).toEqual([]);
	});
});
