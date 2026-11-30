import { describe, expect, it, vi } from 'vitest';
import { ChoiceLogic } from '@/logic/choice-logic';
import { FactoryLogic } from '@/logic/factory-logic';
import { FeatureType } from '@/enums/feature-type';
import { HeroLogic } from '@/logic/hero-logic';
import { SkillList } from '@/enums/skill-list';
import { core } from '@/data/sourcebooks/official/core';
import { life } from '@/data/domains/life';

describe('getSkillOptions', () => {
	it('offers the list\'s skills the hero doesn\'t have, sorted', () => {
		const hero = FactoryLogic.createHero();
		const choice = FactoryLogic.feature.createSkillChoice({ id: 'sc', listOptions: [ SkillList.Lore ] });
		const known = ChoiceLogic.getSkillOptions(choice.data, hero, [ core ])[0];
		vi.spyOn(HeroLogic, 'getSkills').mockReturnValue([ known ]);

		const options = ChoiceLogic.getSkillOptions(choice.data, hero, [ core ]);
		expect(options.length).toBeGreaterThan(0);
		expect(options.every(s => s.list === SkillList.Lore)).toBe(true);
		expect(options.some(s => s.name === known.name)).toBe(false);
		expect(options.map(s => s.name)).toEqual([ ...options.map(s => s.name) ].sort((a, b) => a.localeCompare(b)));
		vi.restoreAllMocks();
	});
});

describe('getFeatureOptions', () => {
	const option = (id: string, value: number) => ({ feature: FactoryLogic.feature.create({ id: id, name: id, description: '' }), value: value });

	it('counts points spent and offers only what the hero can still afford', () => {
		const choice = FactoryLogic.feature.createChoice({ id: 'c', options: [ option('a', 1), option('b', 2), option('c', 2) ], count: 3 });
		choice.data.selected = [ choice.data.options[1].feature ];

		const options = ChoiceLogic.getFeatureOptions(choice.data, FactoryLogic.createHero(), []);
		expect(options.pointsMax).toBe(3);
		expect(options.pointsLeft).toBe(1);
		expect(options.showCosts).toBe(true);
		expect(options.available.map(o => o.feature.id)).toEqual([ 'a' ]);
		expect(options.costOf(choice.data.options[2].feature)).toBe(2);
	});

	it('offers every unpicked option when they all cost one', () => {
		const choice = FactoryLogic.feature.createChoice({ id: 'd', options: [ option('b', 1), option('a', 1) ], count: 1 });
		const options = ChoiceLogic.getFeatureOptions(choice.data, FactoryLogic.createHero(), []);
		expect(options.showCosts).toBe(false);
		expect(options.available.map(o => o.feature.id)).toEqual([ 'a', 'b' ]);
		expect(choice.type).toBe(FeatureType.Choice);
	});
});

describe('getDomainAsPicked', () => {
	it('keeps only the feature\'s levels, without changing the domain itself', () => {
		const choice = FactoryLogic.feature.createDomainChoice({ id: 'd', levels: [ 1 ] });
		const picked = ChoiceLogic.getDomainAsPicked(life, choice.data);
		expect(picked.featuresByLevel.every(lvl => lvl.level === 1)).toBe(true);
		expect(life.featuresByLevel.some(lvl => lvl.level !== 1)).toBe(true);
	});
});

describe('getTitleOptions', () => {
	it('offers titles up to the hero\'s echelon, lowest echelon first', () => {
		const hero = FactoryLogic.createHero();
		const options = ChoiceLogic.getTitleOptions(hero, [ core ]);
		expect(options.length).toBeGreaterThan(0);
		expect(options.every(t => t.echelon === 1)).toBe(true);
	});
});

describe('getProjectOptions', () => {
	it('offers a custom project first, then the sourcebooks\' projects', () => {
		const options = ChoiceLogic.getProjectOptions([ core ]);

		expect(options[0].isCustom).toBe(true);
		expect(options.length).toBeGreaterThan(1);
		expect(options.slice(1).every(p => !p.isCustom)).toBe(true);
	});
});
