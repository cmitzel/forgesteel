import { describe, expect, it } from 'vitest';
import { FactoryLogic } from '@/logic/factory-logic';
import { MonsterRoleType } from '@/enums/monster-role-type';
import { TokenLogic } from '@/logic/token-logic';

describe('TokenLogic', () => {
	it('shows a hero\'s picture when there is one, and their monogram either way', () => {
		const hero = FactoryLogic.createHero();
		hero.name = 'Ashley of the Vale';
		hero.picture = 'data:image/png;base64,x';
		hero.state.defeated = true;

		const token = TokenLogic.fromHero(hero);
		expect(token).toEqual({ name: 'Ashley of the Vale', picture: 'data:image/png;base64,x', monogram: 'AV', kind: 'hero', role: MonsterRoleType.NoRole, defeated: true });
	});

	it('names an unnamed hero, with no picture', () => {
		const token = TokenLogic.fromHero(FactoryLogic.createHero());
		expect(token.name).toBe('Hero');
		expect(token.picture).toBeUndefined();
	});
});
