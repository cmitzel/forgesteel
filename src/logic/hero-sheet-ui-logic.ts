import { ConditionEndType, ConditionType } from '@/enums/condition-type';
import { FeatureType } from '@/enums/feature-type';
import { Hero } from '@/models/hero';
import { HeroLogic } from '@/logic/hero-logic';
import { Utils } from '@/utils/utils';

export type StaminaState = 'full' | 'healthy' | 'winded' | 'dying' | 'dead';

/**
 * Changes the new UI's hero sheet makes to a hero in place. Each one changes the hero it's given.
 */
export class HeroSheetUILogic {
	static getStaminaState = (hero: Hero): StaminaState => {
		switch (HeroLogic.getCombatState(hero)) {
			case 'dead':
				return 'dead';
			case 'dying':
				return 'dying';
			case 'winded':
				return 'winded';
			case 'injured':
				return 'healthy';
		}
		return 'full';
	};

	static getStaminaStateLabel = (state: StaminaState) => {
		switch (state) {
			case 'full':
				return 'Full';
			case 'healthy':
				return 'Healthy';
			case 'winded':
				return 'Winded';
			case 'dying':
				return 'Dying';
			case 'dead':
				return 'Dead';
		}
	};

	// Temporary stamina is lost first
	static takeDamage = (hero: Hero, amount: number) => {
		const toTemp = Math.min(amount, hero.state.staminaTemp);
		hero.state.staminaTemp -= toTemp;
		hero.state.staminaDamage += amount - toTemp;
	};

	static heal = (hero: Hero, amount: number) => {
		hero.state.staminaDamage = Math.max(hero.state.staminaDamage - amount, 0);
	};

	static spendRecovery = (hero: Hero) => {
		if (hero.state.recoveriesUsed >= HeroLogic.getRecoveries(hero)) {
			return;
		}
		hero.state.recoveriesUsed += 1;
		HeroSheetUILogic.heal(hero, HeroLogic.getRecoveryValue(hero));
	};

	static setHeroicResource = (hero: Hero, featureID: string, value: number) => {
		HeroLogic.getFeatures(hero, false)
			.map(f => f.feature)
			.filter(f => f.type === FeatureType.HeroicResource)
			.filter(f => f.id === featureID)
			.forEach(f => f.data.value = value);
	};

	// The end type this standard condition currently has, if the hero has it
	static getConditionEnd = (hero: Hero, type: ConditionType) => {
		return hero.state.conditions.find(c => c.type === type)?.ends ?? null;
	};

	// Tapping an end type: adds the condition with that end, moves it to that end, or (if it's already that) removes it
	static toggleCondition = (hero: Hero, type: ConditionType, ends: ConditionEndType) => {
		const existing = hero.state.conditions.find(c => c.type === type);
		if (!existing) {
			hero.state.conditions.push({ id: Utils.guid(), type: type, text: '', ends: ends });
		} else if (existing.ends === ends) {
			hero.state.conditions = hero.state.conditions.filter(c => c.type !== type);
		} else {
			existing.ends = ends;
		}
	};

	static addCustomCondition = (hero: Hero, name: string) => {
		const text = name.trim();
		if (!text) {
			return;
		}
		hero.state.conditions.push({ id: Utils.guid(), type: ConditionType.Custom, text: text, ends: ConditionEndType.UntilRemoved });
	};

	static setConditionEnd = (hero: Hero, conditionID: string, ends: ConditionEndType) => {
		hero.state.conditions.filter(c => c.id === conditionID).forEach(c => c.ends = ends);
	};

	static removeCondition = (hero: Hero, conditionID: string) => {
		hero.state.conditions = hero.state.conditions.filter(c => c.id !== conditionID);
	};
}
