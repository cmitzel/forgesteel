import { ConditionEndType, ConditionType } from '@/enums/condition-type';
import { describe, expect, it } from 'vitest';
import { FactoryLogic } from '@/logic/factory-logic';
import { HeroSheetUILogic } from '@/logic/hero-sheet-ui-logic';

describe('HeroSheetUILogic.toggleCondition', () => {
	it('adds, moves and removes a condition', () => {
		const hero = FactoryLogic.createHero();

		HeroSheetUILogic.toggleCondition(hero, ConditionType.Dazed, ConditionEndType.SaveEnds);
		expect(HeroSheetUILogic.getConditionEnd(hero, ConditionType.Dazed)).toBe(ConditionEndType.SaveEnds);

		HeroSheetUILogic.toggleCondition(hero, ConditionType.Dazed, ConditionEndType.EndOfTurn);
		expect(HeroSheetUILogic.getConditionEnd(hero, ConditionType.Dazed)).toBe(ConditionEndType.EndOfTurn);
		expect(hero.state.conditions).toHaveLength(1);

		HeroSheetUILogic.toggleCondition(hero, ConditionType.Dazed, ConditionEndType.EndOfTurn);
		expect(hero.state.conditions).toEqual([]);
	});

	it('adds a named custom condition, ignoring a blank one', () => {
		const hero = FactoryLogic.createHero();

		HeroSheetUILogic.addCustomCondition(hero, '  ');
		HeroSheetUILogic.addCustomCondition(hero, 'Marked');

		expect(hero.state.conditions.map(c => [ c.type, c.text, c.ends ])).toEqual([ [ ConditionType.Custom, 'Marked', ConditionEndType.UntilRemoved ] ]);
	});
});

describe('HeroSheetUILogic.takeDamage', () => {
	it('takes damage from temporary stamina first', () => {
		const hero = FactoryLogic.createHero();
		hero.state.staminaTemp = 5;

		HeroSheetUILogic.takeDamage(hero, 8);

		expect(hero.state.staminaTemp).toBe(0);
		expect(hero.state.staminaDamage).toBe(3);
	});
});
