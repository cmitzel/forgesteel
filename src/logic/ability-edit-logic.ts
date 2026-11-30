import { Ability, AbilityDistance } from '@/models/ability';
import { AbilityDistanceType } from '@/enums/ability-distance-type';
import { Characteristic } from '@/enums/characteristic';
import { FactoryLogic } from '@/logic/factory-logic';

export type DistanceKind = 'Self' | 'Melee' | 'Ranged' | 'Area' | 'Line' | 'Summoner' | 'Special';

/**
 * Editing an ability: the kinds of distance and the values each one has, and new parts to add.
 * Both UIs' ability editors use this.
 */
export class AbilityEditLogic {
	static distanceKinds: DistanceKind[] = [ 'Self', 'Melee', 'Ranged', 'Area', 'Line', 'Summoner', 'Special' ];

	static areaTypes = [ AbilityDistanceType.Aura, AbilityDistanceType.Burst, AbilityDistanceType.Cube, AbilityDistanceType.Wall ];

	static getDistanceKind = (distance: AbilityDistance): DistanceKind => {
		switch (distance.type) {
			case AbilityDistanceType.Self:
				return 'Self';
			case AbilityDistanceType.Melee:
				return 'Melee';
			case AbilityDistanceType.Ranged:
				return 'Ranged';
			case AbilityDistanceType.Aura:
			case AbilityDistanceType.Burst:
			case AbilityDistanceType.Cube:
			case AbilityDistanceType.Wall:
				return 'Area';
			case AbilityDistanceType.Line:
				return 'Line';
			case AbilityDistanceType.Summoner:
				return 'Summoner';
			case AbilityDistanceType.Special:
				return 'Special';
		}
	};

	// A distance of this kind, with the usual values
	static createDistance = (kind: DistanceKind | null): AbilityDistance => {
		switch (kind) {
			case 'Self':
				return FactoryLogic.distance.createSelf();
			case 'Ranged':
				return FactoryLogic.distance.createRanged(10);
			case 'Area':
				return FactoryLogic.distance.create({ type: AbilityDistanceType.Burst, value: 1 });
			case 'Line':
				return FactoryLogic.distance.create({ type: AbilityDistanceType.Line, value: 1, value2: 5, within: 1 });
			case 'Summoner':
				return FactoryLogic.distance.createSummoner();
			case 'Special':
				return FactoryLogic.distance.createSpecial('');
			case 'Melee':
			case null:
			default:
				return FactoryLogic.distance.createMelee();
		}
	};

	// Which values a kind of distance has
	static getDistanceFields = (kind: DistanceKind) => ({
		value: (kind !== 'Self') && (kind !== 'Summoner') && (kind !== 'Special'),
		value2: kind === 'Line',
		within: (kind === 'Area') || (kind === 'Line'),
		special: kind === 'Special',
		areaType: kind === 'Area'
	});

	// A blank part to add to an ability (a power roll starts on Might)
	static createSection = (type: 'text' | 'field' | 'roll'): Ability['sections'][number] => {
		switch (type) {
			case 'text':
				return FactoryLogic.createAbilitySectionText('');
			case 'field':
				return FactoryLogic.createAbilitySectionField({ name: '', effect: '' });
			case 'roll':
				return FactoryLogic.createAbilitySectionRoll(FactoryLogic.createPowerRoll({ characteristic: Characteristic.Might, tier1: '', tier2: '', tier3: '' }));
		}
	};
}
