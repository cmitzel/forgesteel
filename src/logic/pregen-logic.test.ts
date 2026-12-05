import { describe, expect, test } from 'vitest';
import { FactoryLogic } from '@/logic/factory-logic';
import { PregenData } from '@/data/pregen-data';
import { PregenLogic } from '@/logic/pregen-logic';
import { core } from '@/data/sourcebooks/official/core';
import { orden } from '@/data/sourcebooks/official/orden';

describe('PregenLogic.fillHero', () => {
	const sourcebooks = [ core, orden ];
	const pregen = PregenData.getPregens()[0];

	test('fills in what the example decides', () => {
		const hero = FactoryLogic.createHero();
		const filled = PregenLogic.fillHero(hero, pregen, sourcebooks, FactoryLogic.createOptions());

		expect(filled.ancestry?.id).toBe(pregen.ancestryID);
		expect(filled.class?.id).toBe(pregen.classID);
		expect(filled.class?.level).toBe(pregen.level);
		expect(filled.name).toBe(pregen.name);
	});

	test('keeps what is the player\'s own', () => {
		const hero = FactoryLogic.createHero();
		hero.name = 'Mine';
		hero.folder = 'Campaign';
		hero.picture = 'data:image/png;base64,AAAA';
		hero.state.notes = 'A note';
		hero.sourcebookIDs = [ 'core', 'summoner' ];

		const filled = PregenLogic.fillHero(hero, pregen, sourcebooks, FactoryLogic.createOptions());

		expect(filled.id).toBe(hero.id);
		expect(filled.name).toBe('Mine');
		expect(filled.folder).toBe('Campaign');
		expect(filled.picture).toBe(hero.picture);
		expect(filled.state.notes).toBe('A note');
		expect(filled.sourcebookIDs).toEqual(expect.arrayContaining([ 'core', 'summoner', ...pregen.sourcebookIDs.filter(id => !!id) ]));
		expect(filled.sourcebookIDs).not.toContain('');
	});
});
