import { ConditionEndType, ConditionType } from '@/enums/condition-type';
import { FeatureSkillCancelChoice, FeatureSkillChoice } from '@/models/feature';
import { FactoryLogic } from '@/logic/factory-logic';
import { FeatureType } from '@/enums/feature-type';
import { Hero } from '@/models/hero';
import { HeroLogic } from '@/logic/hero-logic';
import { Sourcebook } from '@/models/sourcebook';
import { Utils } from '@/utils/utils';

// The hero customizations the new UI's hero sheet keeps its skill changes in, so the builder's own choices are never edited
export const SHEET_SKILLS_ID = 'nu-sheet-skills';
export const SHEET_LOST_SKILLS_ID = 'nu-sheet-lost-skills';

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

	static hasSkill = (hero: Hero, skill: string, sourcebooks: Sourcebook[]) => {
		return HeroLogic.getSkills(hero, sourcebooks).some(s => s.name === skill);
	};

	/**
	 * Gives the hero a skill they don't have, or takes away one they do.
	 * Kept as two customizations (skills added, skills lost), so the builder's choices stay as they were:
	 * taking away a skill the builder gave records it as lost, and giving it back removes that record.
	 */
	static toggleSkill = (hero: Hero, skill: string, sourcebooks: Sourcebook[]) => {
		const added = HeroSheetUILogic.getSheetFeature(hero, SHEET_SKILLS_ID) as FeatureSkillChoice | undefined;
		const lost = HeroSheetUILogic.getSheetFeature(hero, SHEET_LOST_SKILLS_ID) as FeatureSkillCancelChoice | undefined;

		if (HeroSheetUILogic.hasSkill(hero, skill, sourcebooks)) {
			if (added && added.data.selected.includes(skill)) {
				added.data.selected = added.data.selected.filter(s => s !== skill);
			}
			if (HeroSheetUILogic.hasSkill(hero, skill, sourcebooks)) {
				// The builder gave it, so it's recorded as lost
				HeroSheetUILogic.ensureLostSkills(hero).data.selected.push(skill);
			}
		} else {
			if (lost && lost.data.selected.includes(skill)) {
				lost.data.selected = lost.data.selected.filter(s => s !== skill);
			}
			if (!HeroSheetUILogic.hasSkill(hero, skill, sourcebooks)) {
				HeroSheetUILogic.ensureAddedSkills(hero).data.selected.push(skill);
			}
		}

		HeroSheetUILogic.tidySkillFeatures(hero);
	};

	private static getSheetFeature = (hero: Hero, id: string) => {
		return hero.features.find(f => f.id === id);
	};

	private static ensureAddedSkills = (hero: Hero) => {
		let feature = HeroSheetUILogic.getSheetFeature(hero, SHEET_SKILLS_ID) as FeatureSkillChoice | undefined;
		if (!feature) {
			feature = FactoryLogic.feature.createSkillChoice({ id: SHEET_SKILLS_ID, name: 'Skills Added', description: 'Skills added on the hero sheet.', selectAt: 'play' });
			hero.features.push(feature);
		}
		return feature;
	};

	private static ensureLostSkills = (hero: Hero) => {
		let feature = HeroSheetUILogic.getSheetFeature(hero, SHEET_LOST_SKILLS_ID) as FeatureSkillCancelChoice | undefined;
		if (!feature) {
			feature = FactoryLogic.feature.createSkillCancelChoice({ id: SHEET_LOST_SKILLS_ID, name: 'Skills Removed', description: 'Skills removed on the hero sheet.', knownSkillsOnly: false });
			hero.features.push(feature);
		}
		return feature;
	};

	// Counts follow the selections, and an empty customization is removed
	private static tidySkillFeatures = (hero: Hero) => {
		hero.features.forEach(f => {
			if ((f.id === SHEET_SKILLS_ID && f.type === FeatureType.SkillChoice) || (f.id === SHEET_LOST_SKILLS_ID && f.type === FeatureType.SkillCancelChoice)) {
				f.data.count = Math.max(1, f.data.selected.length);
			}
		});
		hero.features = hero.features.filter(f => {
			if ((f.id === SHEET_SKILLS_ID) || (f.id === SHEET_LOST_SKILLS_ID)) {
				return (f.type === FeatureType.SkillChoice || f.type === FeatureType.SkillCancelChoice) && f.data.selected.length > 0;
			}
			return true;
		});
	};
}
