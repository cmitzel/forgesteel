import { describe, expect, it } from 'vitest';
import { Characteristic } from '@/enums/characteristic';
import { CustomizationLogic } from '@/logic/customization-logic';
import { FactoryLogic } from '@/logic/factory-logic';
import { FeatureCharacteristicBonus } from '@/models/feature';
import { FeatureType } from '@/enums/feature-type';

describe('CustomizationLogic', () => {
	it('adds, replaces and removes the hero’s own features, leaving its default language alone', () => {
		const hero = FactoryLogic.createHero();
		const before = hero.features.length;
		const bonus = CustomizationLogic.kinds.find(k => k.id === 'characteristic-bonus')!.create() as FeatureCharacteristicBonus;

		CustomizationLogic.add(hero, bonus);
		expect(CustomizationLogic.getCustomizations(hero).map(f => f.id)).toContain(bonus.id);
		expect(CustomizationLogic.getCustomizations(hero).some(f => f.id === 'default-language')).toBe(false);

		CustomizationLogic.replace(hero, { ...bonus, data: { ...bonus.data, characteristic: Characteristic.Agility, value: 2 } });
		expect(hero.features.find(f => f.id === bonus.id)?.name).toBe('Agility + 2');

		CustomizationLogic.remove(hero, bonus.id);
		expect(hero.features.length).toBe(before);
	});

	it('names a bonus after its values', () => {
		const resistance = CustomizationLogic.kinds.find(k => k.id === 'potency-resistance')!.create();
		expect(resistance.name).toBe('Resisting potencies: All characteristics +1');
		expect(CustomizationLogic.withName(FactoryLogic.feature.createCharacteristicBonus({ id: 'c', characteristic: Characteristic.Might, value: 3 })).name).toBe('Might + 3');
	});

	it('makes a new feature with its own ID each time, grouped by kind', () => {
		const kind = CustomizationLogic.kinds.find(k => k.id === 'kit')!;
		const a = kind.create();
		const b = kind.create();
		expect(a.type).toBe(FeatureType.Kit);
		expect(a.id).not.toBe(b.id);
		expect(CustomizationLogic.getKindGroups().map(g => g.group)).toEqual([ 'Abilities', 'Bonuses', 'Game Content', 'NPCs', 'Skills', 'Miscellaneous' ]);
	});
});
