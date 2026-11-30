import { describe, expect, it } from 'vitest';
import { FactoryLogic } from '@/logic/factory-logic';
import { FeatureLogic } from '@/logic/feature-logic';
import { PerkList } from '@/enums/perk-list';
import { TutorialMode } from '@/enums/tutorial-mode';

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

	it('says what to choose for kits, domains, items and titles', () => {
		expect(FeatureLogic.getChoiceInstruction(FactoryLogic.feature.createKitChoice({ id: 'k' }))).toBe('Choose a kit.');
		expect(FeatureLogic.getChoiceInstruction(FactoryLogic.feature.createKitChoice({ id: 'k2', types: [ 'Stormwight' ], count: 2 }))).toBe('Choose 2 Stormwight kits.');
		expect(FeatureLogic.getChoiceInstruction(FactoryLogic.feature.createDomainChoice({ id: 'd', count: 2 }))).toBe('Choose 2 domains.');
		expect(FeatureLogic.getChoiceInstruction(FactoryLogic.feature.createItemChoice({ id: 'i' }))).toBe('Choose an item.');
		expect(FeatureLogic.getChoiceInstruction(FactoryLogic.feature.createTitleChoice({ id: 't', echelon: 2 }))).toBe('Choose an echelon 2 title.');
	});
});

describe('getSummaryText', () => {
	it('uses the feature\'s own text, or else its parts\' text', () => {
		const part = FactoryLogic.feature.create({ id: 'p', name: 'Part', description: 'Part text.' });
		expect(FeatureLogic.getSummaryText(FactoryLogic.feature.create({ id: 'a', name: 'A', description: 'Own text.' }))).toBe('Own text.');
		expect(FeatureLogic.getSummaryText(FactoryLogic.feature.createMultiple({ id: 'm', name: 'M', features: [ part ] }))).toBe('Part text.');
	});
});

describe('withoutNested', () => {
	it('keeps each feature once, at the level it is written', () => {
		const partA = FactoryLogic.feature.create({ id: 'pa', name: 'Part A', description: 'A' });
		const partB = FactoryLogic.feature.create({ id: 'pb', name: 'Part B', description: 'B' });
		const multiple = FactoryLogic.feature.createMultiple({ id: 'm', name: 'M', features: [ partA, partB ] });
		const choice = FactoryLogic.feature.createChoice({ id: 'c', options: [ { feature: multiple, value: 1 } ] });
		choice.data.selected = [ multiple ];
		const plain = FactoryLogic.feature.create({ id: 'p', name: 'Plain', description: 'P' });

		const flat = FeatureLogic.simplifyFeatures([ choice, plain ].map(f => ({ feature: f, source: 'x', level: undefined })), 1, TutorialMode.Complete);
		expect(flat.map(f => f.feature.id)).toEqual([ 'c', 'm', 'pa', 'pb', 'p' ]);
		expect(FeatureLogic.withoutNested(flat, 1, TutorialMode.Complete).map(f => f.feature.id)).toEqual([ 'c', 'p' ]);
	});
});
