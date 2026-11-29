import { describe, expect, it } from 'vitest';
import { FactoryLogic } from '@/logic/factory-logic';
import { FeatureLogic } from '@/logic/feature-logic';
import { PerkList } from '@/enums/perk-list';

const option = (id: string, value: number) => ({ feature: FactoryLogic.feature.create({ id: id, name: id, description: '' }), value: value });

describe('getChoiceInstruction', () => {
	it('asks for a number of options, or points when options cost more than one', () => {
		expect(FeatureLogic.getChoiceInstruction(FactoryLogic.feature.createChoice({ id: 'a', options: [ option('x', 1), option('y', 1) ] }))).toBe('Choose one of these options.');
		expect(FeatureLogic.getChoiceInstruction(FactoryLogic.feature.createChoice({ id: 'b', options: [ option('x', 1) ], count: 2 }))).toBe('Choose 2 of these options.');
		expect(FeatureLogic.getChoiceInstruction(FactoryLogic.feature.createChoice({ id: 'c', options: [ option('x', 2) ], count: 3 }))).toBe('You have 3 points to spend on these options.');
		expect(FeatureLogic.getChoiceInstruction(FactoryLogic.feature.createChoice({ id: 'd', options: [ option('x', 1) ], count: 'ancestry' }))).toBe('Spend your ancestry points on these options.');
	});

	it('names the cost of a class ability choice', () => {
		expect(FeatureLogic.getChoiceInstruction(FactoryLogic.feature.createClassAbilityChoice({ id: 'e', cost: 'signature' }))).toBe('Choose a signature ability.');
		expect(FeatureLogic.getChoiceInstruction(FactoryLogic.feature.createClassAbilityChoice({ id: 'f', cost: 5, count: 2 }))).toBe('Choose 2 5pt abilities.');
	});

	it('names the lists a perk comes from', () => {
		expect(FeatureLogic.getChoiceInstruction(FactoryLogic.feature.createPerk({ id: 'g', lists: [ PerkList.Lore, PerkList.Crafting ] }))).toBe('Choose a perk from Lore or Crafting.');
		expect(FeatureLogic.getChoiceInstruction(FactoryLogic.feature.createPerk({ id: 'h' }))).toMatch(/^Choose a perk/);
	});

	it('has nothing to add for other features', () => {
		expect(FeatureLogic.getChoiceInstruction(FactoryLogic.feature.create({ id: 'i', name: 'Text', description: 'Words' }))).toBeNull();
	});
});
