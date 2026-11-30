import { describe, expect, it } from 'vitest';
import { AbilityDistanceType } from '@/enums/ability-distance-type';
import { AbilityEditLogic } from '@/logic/ability-edit-logic';
import { Characteristic } from '@/enums/characteristic';

describe('AbilityEditLogic', () => {
	it('makes a distance of each kind, and reads its kind back', () => {
		AbilityEditLogic.distanceKinds.forEach(kind => {
			expect(AbilityEditLogic.getDistanceKind(AbilityEditLogic.createDistance(kind))).toBe(kind);
		});
		expect(AbilityEditLogic.createDistance('Ranged').value).toBe(10);
		expect(AbilityEditLogic.getDistanceKind({ ...AbilityEditLogic.createDistance('Area'), type: AbilityDistanceType.Cube })).toBe('Area');
	});

	it('says which values a kind of distance has', () => {
		expect(AbilityEditLogic.getDistanceFields('Line')).toEqual({ value: true, value2: true, within: true, special: false, areaType: false });
		expect(AbilityEditLogic.getDistanceFields('Self').value).toBe(false);
		expect(AbilityEditLogic.getDistanceFields('Special').special).toBe(true);
	});

	it('starts a power roll on Might', () => {
		const section = AbilityEditLogic.createSection('roll');
		expect(section.type === 'roll' ? section.roll.characteristic : []).toEqual([ Characteristic.Might ]);
	});
});
