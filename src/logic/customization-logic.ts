import { Feature, FeaturePotencyResistanceData } from '@/models/feature';
import { Characteristic } from '@/enums/characteristic';
import { ConditionType } from '@/enums/condition-type';
import { DamageModifierType } from '@/enums/damage-modifier-type';
import { DamageType } from '@/enums/damage-type';
import { FactoryLogic } from '@/logic/factory-logic';
import { FeatureField } from '@/enums/feature-field';
import { FeatureLogic } from '@/logic/feature-logic';
import { FeatureType } from '@/enums/feature-type';
import { FollowerType } from '@/enums/follower-type';
import { FormatLogic } from '@/logic/format-logic';
import { Hero } from '@/models/hero';
import { KitArmor } from '@/enums/kit-armor';
import { KitWeapon } from '@/enums/kit-weapon';
import { PerkList } from '@/enums/perk-list';
import { RollModifierType } from '@/enums/roll-modifier-type';
import { Utils } from '@/utils/utils';

// One kind of thing a hero can be given beyond the rules
export interface CustomizationKind {
	id: string;
	group: string;
	name: string;
	description: string;
	create: () => Feature;
}

/**
 * Customizing a hero: features added to the hero on top of what the rules give (an extra ability, a bonus, a skill,
 * a follower...), kept in `hero.features`. Both UIs' customize views use this.
 */
export class CustomizationLogic {
	// The hero's own features, apart from the language every hero has
	static getCustomizations = (hero: Hero) => hero.features.filter(f => f.id !== 'default-language');

	static add = (hero: Hero, feature: Feature) => {
		hero.features.push(feature);
	};

	static remove = (hero: Hero, featureID: string) => {
		hero.features = hero.features.filter(f => f.id !== featureID);
	};

	// Puts the changed feature in place, renamed to match its values where its name says what it does
	static replace = (hero: Hero, feature: Feature) => {
		const index = hero.features.findIndex(f => f.id === feature.id);
		if (index !== -1) {
			hero.features[index] = CustomizationLogic.withName(feature);
		}
	};

	static getPotencyResistanceName = (data: FeaturePotencyResistanceData) => {
		const characteristics = data.characteristics.length > 0 ? data.characteristics.join(', ') : 'All characteristics';
		return `Resisting potencies: ${characteristics} +${data.value}`;
	};

	// A copy whose name follows its values ("Might + 2", "Stamina +6"), for the kinds named that way
	static withName = (feature: Feature): Feature => {
		const copy = Utils.copy(feature);
		switch (copy.type) {
			case FeatureType.CharacteristicBonus:
				copy.name = `${copy.data.characteristic} + ${copy.data.value}`;
				break;
			case FeatureType.Bonus:
				copy.name = `${copy.data.field} ${FormatLogic.getModifier(copy.data)}`;
				break;
			case FeatureType.DamageModifier:
				if (copy.data.modifiers.length > 0) {
					copy.name = FormatLogic.getDamageModifier(copy.data.modifiers[0]);
				}
				break;
			case FeatureType.PotencyResistance:
				copy.name = CustomizationLogic.getPotencyResistanceName(copy.data);
				break;
			case FeatureType.RollModifier:
				copy.name = `${copy.data.modifier}: ${FeatureLogic.getRollModifierScope(copy.data)}`;
				break;
			case FeatureType.Ability:
				copy.name = copy.data.ability.name || 'Unnamed Ability';
				break;
		}
		return copy;
	};

	// The choices offered when changing a customization
	static bonusFields = [ FeatureField.AncestryPoints, FeatureField.Disengage, FeatureField.ForcedMovementPush, FeatureField.ForcedMovementPull, FeatureField.ForcedMovementSlide, FeatureField.ProjectPoints, FeatureField.Recoveries, FeatureField.RecoveryValue, FeatureField.Renown, FeatureField.RolledDamage, FeatureField.Save, FeatureField.Speed, FeatureField.Stability, FeatureField.Stamina, FeatureField.Wealth ];
	static characteristics = [ Characteristic.Might, Characteristic.Agility, Characteristic.Reason, Characteristic.Intuition, Characteristic.Presence ];
	static conditions = [ ConditionType.Bleeding, ConditionType.Dazed, ConditionType.Frightened, ConditionType.Grabbed, ConditionType.Prone, ConditionType.Restrained, ConditionType.Slowed, ConditionType.Taunted, ConditionType.Weakened ];
	static damageTypes = [ DamageType.Damage, DamageType.Acid, DamageType.Cold, DamageType.Corruption, DamageType.Fire, DamageType.Holy, DamageType.Lightning, DamageType.Poison, DamageType.Psychic, DamageType.Sonic ];
	static weapons = [ KitWeapon.Bow, KitWeapon.Ensnaring, KitWeapon.Heavy, KitWeapon.Light, KitWeapon.Medium, KitWeapon.Polearm, KitWeapon.Unarmed, KitWeapon.Whip ];
	static armor = [ KitArmor.Heavy, KitArmor.Light, KitArmor.Medium, KitArmor.Shield ];
	static perkLists = [ PerkList.Crafting, PerkList.Exploration, PerkList.Interpersonal, PerkList.Intrigue, PerkList.Lore, PerkList.Supernatural, PerkList.Special ];
	static abilityCosts: { value: number | 'signature', label: string }[] = [
		{ value: 'signature', label: 'Signature' },
		{ value: 3, label: '3pts' },
		{ value: 5, label: '5pts' },
		{ value: 7, label: '7pts' },
		{ value: 9, label: '9pts' },
		{ value: 11, label: '11pts' },
		{ value: 0, label: 'Other' }
	];

	// What can be added, in groups (the labels are the classic customize menu's)
	static kinds: CustomizationKind[] = [
		{
			id: 'class-ability',
			group: 'Abilities',
			name: 'Class Ability',
			description: 'An extra ability from your class, or from another class.',
			create: () => FactoryLogic.feature.createClassAbilityChoice({ id: Utils.guid(), cost: 'signature' })
		},
		{
			id: 'custom-ability',
			group: 'Abilities',
			name: 'Custom Ability',
			description: 'An ability of your own making.',
			create: () => FactoryLogic.feature.createAbility({
				ability: FactoryLogic.createAbility({
					id: Utils.guid(),
					name: 'Unnamed Ability',
					type: FactoryLogic.type.createMain(),
					distance: [ FactoryLogic.distance.createSelf() ],
					target: 'Self',
					sections: []
				})
			})
		},
		{
			id: 'characteristic-bonus',
			group: 'Bonuses',
			name: 'Characteristic Bonus',
			description: 'Raise one of your characteristics.',
			create: () => FactoryLogic.feature.createCharacteristicBonus({ id: Utils.guid(), name: `${Characteristic.Might} + 1`, characteristic: Characteristic.Might, value: 1 })
		},
		{
			id: 'condition-immunity',
			group: 'Bonuses',
			name: 'Condition Immunity',
			description: 'Conditions that can’t affect you.',
			create: () => FactoryLogic.feature.createConditionImmunity({ id: Utils.guid(), conditions: [] })
		},
		{
			id: 'damage-modifier',
			group: 'Bonuses',
			name: 'Damage Immunity / Weakness',
			description: 'Take less, or more, of a type of damage.',
			create: () => FactoryLogic.feature.createDamageModifier({
				id: Utils.guid(),
				modifiers: [ FactoryLogic.damageModifier.create({ damageType: DamageType.Fire, modifierType: DamageModifierType.Immunity, value: 2 }) ]
			})
		},
		{
			id: 'potency-resistance',
			group: 'Bonuses',
			name: 'Potency Resistance',
			description: 'Count as having a higher characteristic against potencies.',
			create: () => FactoryLogic.feature.createPotencyResistance({ id: Utils.guid(), name: CustomizationLogic.getPotencyResistanceName({ characteristics: [], value: 1 }), characteristics: [] })
		},
		{
			id: 'roll-modifier',
			group: 'Bonuses',
			name: 'Roll Modifier',
			description: 'An edge or bane on some of your rolls.',
			create: () => FactoryLogic.feature.createRollModifier({ id: Utils.guid(), name: `${RollModifierType.Edge}: All tests`, modifier: RollModifierType.Edge })
		},
		{
			id: 'stat-bonus',
			group: 'Bonuses',
			name: 'Stat Bonus',
			description: 'More stamina, speed, recoveries, renown and so on.',
			create: () => FactoryLogic.feature.createBonus({ id: Utils.guid(), name: `${FeatureField.Stamina} + 6`, field: FeatureField.Stamina, value: 6 })
		},
		{
			id: 'ancestry-feature',
			group: 'Game Content',
			name: 'Ancestry Feature',
			description: 'A purchased trait from your ancestry, or another.',
			create: () => FactoryLogic.feature.createAncestryFeature({ id: Utils.guid(), value: 1, current: true, former: true, customID: '' })
		},
		{
			id: 'complication',
			group: 'Game Content',
			name: 'Complication',
			description: 'A further complication.',
			create: () => FactoryLogic.feature.createComplication({ id: Utils.guid() })
		},
		{
			id: 'kit',
			group: 'Game Content',
			name: 'Kit',
			description: 'A further kit.',
			create: () => FactoryLogic.feature.createKitChoice({ id: Utils.guid() })
		},
		{
			id: 'perk',
			group: 'Game Content',
			name: 'Perk',
			description: 'A perk from any list.',
			create: () => FactoryLogic.feature.createPerk({ id: Utils.guid(), lists: [ ...CustomizationLogic.perkLists ] })
		},
		{
			id: 'artisan',
			group: 'NPCs',
			name: 'Artisan',
			description: 'A follower who helps with crafting projects.',
			create: () => FactoryLogic.feature.createFollower({ id: Utils.guid(), follower: FactoryLogic.createFollower(FollowerType.Artisan) })
		},
		{
			id: 'sage',
			group: 'NPCs',
			name: 'Sage',
			description: 'A follower who helps with research projects.',
			create: () => FactoryLogic.feature.createFollower({ id: Utils.guid(), follower: FactoryLogic.createFollower(FollowerType.Sage) })
		},
		{
			id: 'retainer',
			group: 'NPCs',
			name: 'Retainer',
			description: 'A retainer who fights alongside you.',
			create: () => FactoryLogic.feature.createRetainer({ id: Utils.guid() })
		},
		{
			id: 'companion',
			group: 'NPCs',
			name: 'Companion / Mount',
			description: 'An animal companion or a mount.',
			create: () => FactoryLogic.feature.createCompanion({ id: Utils.guid() })
		},
		{
			id: 'gain-skill',
			group: 'Skills',
			name: 'Gain Skill',
			description: 'Skills from any list.',
			create: () => FactoryLogic.feature.createSkillChoice({ id: Utils.guid(), count: -1 })
		},
		{
			id: 'lose-skill',
			group: 'Skills',
			name: 'Lose Skill',
			description: 'Skills you lose and can never learn again.',
			create: () => FactoryLogic.feature.createSkillCancelChoice({ id: Utils.guid(), knownSkillsOnly: false, count: -1 })
		},
		{
			id: 'languages',
			group: 'Miscellaneous',
			name: 'Languages',
			description: 'Languages you know.',
			create: () => FactoryLogic.feature.createLanguageChoice({ id: Utils.guid(), count: -1 })
		},
		{
			id: 'movement-mode',
			group: 'Miscellaneous',
			name: 'Movement Mode',
			description: 'Fly, swim, climb, burrow or teleport.',
			create: () => FactoryLogic.feature.createMovementMode({ id: Utils.guid(), mode: 'fly' })
		},
		{
			id: 'proficiencies',
			group: 'Miscellaneous',
			name: 'Proficiencies',
			description: 'Weapons and armor you can use.',
			create: () => FactoryLogic.feature.createProficiency({ id: Utils.guid() })
		},
		{
			id: 'size',
			group: 'Miscellaneous',
			name: 'Size',
			description: 'A different size.',
			create: () => FactoryLogic.feature.createSize({ id: Utils.guid(), sizeValue: 1, sizeMod: 'M' })
		}
	];

	// The kinds in their groups, in order
	static getKindGroups = () => {
		const groups: { group: string, kinds: CustomizationKind[] }[] = [];
		CustomizationLogic.kinds.forEach(k => {
			const group = groups.find(g => g.group === k.group);
			if (group) {
				group.kinds.push(k);
			} else {
				groups.push({ group: k.group, kinds: [ k ] });
			}
		});
		return groups;
	};
}
