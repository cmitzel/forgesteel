import { ChoiceAssignmentLogic, ChoiceSlot } from '@/logic/choice-assignment-logic';
import { describe, expect, test, vi } from 'vitest';
import { FactoryLogic } from '@/logic/factory-logic';
import { HeroLogic } from '@/logic/hero-logic';
import { SkillList } from '@/enums/skill-list';
import { core } from '@/data/sourcebooks/official/core';

const slot = (id: string, rank: number, accepts: string[], selected: string[] = [], capacity = 1): ChoiceSlot => ({
	id,
	rank,
	capacity,
	selected,
	accepts: n => accepts.includes(n)
});

describe('ChoiceAssignmentLogic', () => {
	test('prefers the more restricted slot', () => {
		const slots = [ slot('lore', 10, [ 'Music', 'History' ]), slot('music', 2, [ 'Music', 'Performance' ]) ];
		expect(ChoiceAssignmentLogic.select(slots, 'Music')).toEqual({ lore: [], music: [ 'Music' ] });
	});

	test('moves an existing selection to make room', () => {
		const slots = [ slot('narrow', 2, [ 'Music', 'Performance' ], [ 'Performance' ]), slot('other', 5, [ 'Performance', 'History' ]) ];
		expect(ChoiceAssignmentLogic.select(slots, 'Music')).toEqual({ narrow: [ 'Music' ], other: [ 'Performance' ] });
	});

	test('fails when there is no room', () => {
		const slots = [ slot('narrow', 2, [ 'Music' ], [ 'Music' ]) ];
		expect(ChoiceAssignmentLogic.select(slots, 'Performance')).toBeNull();
	});

	test('deselects', () => {
		expect(ChoiceAssignmentLogic.deselect([ slot('a', 1, [], [ 'x' ]) ], 'x')).toEqual({ a: [] });
	});

	test('reassigns remaining selections after deselecting', () => {
		const slots = [ slot('narrow', 2, [ 'Music', 'Performance' ]), slot('any', 10, [ 'Music', 'Performance', 'History' ], [ 'Music', 'History' ]) ];
		slots[1].capacity = 2;
		// Removing History should move Music into the narrow slot, freeing the flexible one
		expect(ChoiceAssignmentLogic.deselect(slots, 'History')).toEqual({ narrow: [ 'Music' ], any: [] });
	});
});

describe('getSkillPool', () => {
	test('pools the build-time skill choices, with skills known from elsewhere, and turns picks into feature updates', () => {
		const atBuild = FactoryLogic.feature.createSkillChoice({ id: 'build', listOptions: [ SkillList.Lore ] });
		const later = FactoryLogic.feature.createSkillChoice({ id: 'later', listOptions: [ SkillList.Crafting ], selectAt: 'play', selected: [ 'Alchemy' ] });
		vi.spyOn(HeroLogic, 'getFeatures').mockReturnValue([ atBuild, later ].map(f => ({ feature: f, source: 'Test', level: 1 })));

		const pool = ChoiceAssignmentLogic.getSkillPool(FactoryLogic.createHero(), [ core ]);
		expect(pool.slots.map(s => s.id)).toEqual([ 'build' ]);
		expect(pool.sources).toEqual({ build: 'Test' });
		expect(pool.known).toEqual([ 'Alchemy' ]);
		expect(pool.items.every(i => i.group === SkillList.Lore)).toBe(true);

		const skill = pool.items[0].name;
		const updates = ChoiceAssignmentLogic.getUpdates(pool, ChoiceAssignmentLogic.select(pool.slots, skill)!);
		expect(updates).toEqual([ { featureID: 'build', data: { ...atBuild.data, selected: [ skill ] } } ]);
		vi.restoreAllMocks();
	});
});
