import { Ability } from '@/models/ability';
import { AbilityData } from '@/data/ability-data';
import { AbilityUsage } from '@/enums/ability-usage';
import { ConditionType } from '@/enums/condition-type';
import { Hero } from '@/models/hero';
import { HeroLogic } from '@/logic/hero-logic';
import { LanguageType } from '@/enums/language-type';
import { RollType } from '@/enums/roll-type';
import { RulesData } from '@/data/rules-data';
import { Skill } from '@/models/skill';
import { SkillList } from '@/enums/skill-list';
import { Utils } from '@/utils/utils';

/**
 * The rules reference: its topics, the conditions, skills, languages and the standard abilities everyone has.
 * Both UIs' reference views use this.
 */
export class ReferenceLogic {
	static rules = [
		RulesData.abilityDistance,
		RulesData.abilityTarget,
		RulesData.assist,
		RulesData.burrowing,
		RulesData.climbingAndSwimming,
		RulesData.concealment,
		RulesData.cover,
		RulesData.crawling,
		RulesData.criticalHit,
		RulesData.damageAndEffect,
		RulesData.damagingTerrain,
		RulesData.difficultTerrain,
		RulesData.duringTheMove,
		RulesData.dyingAndDeath,
		RulesData.falling,
		RulesData.flanking,
		RulesData.flying,
		RulesData.forcedMovement,
		RulesData.hiding,
		RulesData.highGround,
		RulesData.hover,
		RulesData.invisibility,
		RulesData.jumping,
		RulesData.mainAction,
		RulesData.mountedCombat,
		RulesData.movement,
		RulesData.naturalRoll,
		RulesData.opportunityAttack,
		RulesData.rollVsMultipleCreatures,
		RulesData.shifting,
		RulesData.slammingCreatures,
		RulesData.slammingObjects,
		RulesData.sneaking,
		RulesData.suffocating,
		RulesData.surprise,
		RulesData.takingATurn,
		RulesData.teleporting,
		RulesData.underwaterCombat,
		RulesData.wieldingTreasures
	];

	static conditions = [
		ConditionType.Bleeding,
		ConditionType.Dazed,
		ConditionType.Frightened,
		ConditionType.Grabbed,
		ConditionType.Prone,
		ConditionType.Restrained,
		ConditionType.Slowed,
		ConditionType.Taunted,
		ConditionType.Weakened
	];

	static skillLists = [ SkillList.Crafting, SkillList.Exploration, SkillList.Interpersonal, SkillList.Intrigue, SkillList.Lore ];

	static languageTypes = [ LanguageType.Common, LanguageType.Regional, LanguageType.Cultural, LanguageType.Dead ];

	// The rules topics matching the search, by name
	static getRules = (searchTerm: string) => ReferenceLogic.rules
		.filter(r => Utils.textMatches([ r.label, r.content ], searchTerm))
		.sort((a, b) => a.label.localeCompare(b.label));

	// The abilities every hero has, by kind
	static getStandardAbilities = (): { key: string, label: string, abilities: Ability[] }[] => [
		{
			key: 'mains',
			label: 'Main Actions',
			abilities: [ AbilityData.charge, AbilityData.defend, AbilityData.freeStrike, AbilityData.heal, AbilityData.swap ].filter(a => a.type.usage === AbilityUsage.MainAction)
		},
		{
			key: 'maneuvers',
			label: 'Maneuvers',
			abilities: [ AbilityData.aidAttack, AbilityData.catchBreath, AbilityData.clawDirt, AbilityData.escapeGrab, AbilityData.goProne, AbilityData.grab, AbilityData.hide, AbilityData.knockback, AbilityData.makeAssistTest, AbilityData.search, AbilityData.standUp, AbilityData.useConsumable ].filter(a => a.type.usage === AbilityUsage.Maneuver)
		},
		{
			key: 'moves',
			label: 'Move Actions',
			abilities: [ AbilityData.advance, AbilityData.disengage, AbilityData.ride ].filter(a => a.type.usage === AbilityUsage.Move)
		},
		{
			key: 'triggers',
			label: 'Triggers',
			abilities: [ AbilityData.opportunityAttack ].filter(a => a.type.usage === AbilityUsage.Trigger)
		},
		{
			key: 'free',
			label: 'Free Strikes',
			abilities: [ AbilityData.freeStrikeMelee, AbilityData.freeStrikeRanged ]
		}
	];

	// The hero's test modifiers for a skill (an edge on Endurance tests, say), looked up once for the whole list
	static getSkillModifiers = (hero: Hero | null) => {
		const modifiers = hero ? HeroLogic.getRollModifiers(hero).filter(f => f.data.rollType === RollType.Test) : [];
		return (skill: Skill) => modifiers.filter(f => f.data.skills.includes(skill.name) || f.data.skillLists.includes(skill.list));
	};
}
