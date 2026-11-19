import { ConditionEndType, ConditionType } from '@/enums/condition-type';
import { HeroSheetUILogic, SHEET_LOST_SKILLS_ID, SHEET_SKILLS_ID } from '@/logic/hero-sheet-ui-logic';
import { describe, expect, it } from 'vitest';
import { FactoryLogic } from '@/logic/factory-logic';
import { HeroLogic } from '@/logic/hero-logic';

const skills = (hero: ReturnType<typeof FactoryLogic.createHero>) => HeroLogic.getSkills(hero, []).map(s => s.name);
// Ignores the features a new hero starts with
const sheetIDs = (hero: ReturnType<typeof FactoryLogic.createHero>) => hero.features.map(f => f.id).filter(id => id !== 'default-language');

describe('HeroSheetUILogic.toggleSkill', () => {
	it('adds a skill the hero does not have, as a customization', () => {
		const hero = FactoryLogic.createHero();

		HeroSheetUILogic.toggleSkill(hero, 'Alchemy', []);

		expect(skills(hero)).toEqual([ 'Alchemy' ]);
		expect(sheetIDs(hero)).toEqual([ SHEET_SKILLS_ID ]);
	});

	it('removes a skill it added, leaving no empty customization behind', () => {
		const hero = FactoryLogic.createHero();

		HeroSheetUILogic.toggleSkill(hero, 'Alchemy', []);
		HeroSheetUILogic.toggleSkill(hero, 'Alchemy', []);

		expect(skills(hero)).toEqual([]);
		expect(sheetIDs(hero)).toEqual([]);
	});

	it('records a builder-given skill as lost rather than editing the builder choice, and can give it back', () => {
		const hero = FactoryLogic.createHero();
		const builderChoice = FactoryLogic.feature.createSkillChoice({ id: 'builder', selected: [ 'Climb' ] });
		hero.features.push(builderChoice);

		HeroSheetUILogic.toggleSkill(hero, 'Climb', []);

		expect(skills(hero)).toEqual([]);
		expect(builderChoice.data.selected).toEqual([ 'Climb' ]);
		expect(sheetIDs(hero)).toEqual([ 'builder', SHEET_LOST_SKILLS_ID ]);

		HeroSheetUILogic.toggleSkill(hero, 'Climb', []);

		expect(skills(hero)).toEqual([ 'Climb' ]);
		expect(sheetIDs(hero)).toEqual([ 'builder' ]);
	});
});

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
