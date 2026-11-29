import { Hero, HeroOverview } from '@/models/hero';
import { Format } from '@/utils/format';
import { Monster } from '@/models/monster';
import { MonsterGroup } from '@/models/monster-group';
import { MonsterLogic } from '@/logic/monster-logic';
import { MonsterRoleType } from '@/enums/monster-role-type';
import { Pregen } from '@/models/pregen';

/**
 * What a creature's token shows: its name, its picture or else its monogram, whether it's a hero or a monster (and
 * the monster's role), and whether it's defeated. Drawn by the classic Token and the new UI's Portrait alike.
 */
export interface TokenInfo {
	name: string;
	picture?: string;
	monogram: string;
	kind: 'hero' | 'monster';
	role: MonsterRoleType;
	defeated: boolean;
}

export class TokenLogic {
	static fromHero = (hero: Hero): TokenInfo => TokenLogic.create(hero.name || 'Hero', hero.picture, 'hero', MonsterRoleType.NoRole, hero.state.defeated);

	static fromHeroOverview = (hero: HeroOverview): TokenInfo => TokenLogic.create(hero.name || 'Hero', hero.picture, 'hero', MonsterRoleType.NoRole, false);

	static fromPregen = (pregen: Pregen): TokenInfo => TokenLogic.create(pregen.name || 'Pregen', null, 'hero', MonsterRoleType.NoRole, false);

	static fromMonster = (monster: Monster, monsterGroup?: MonsterGroup): TokenInfo => TokenLogic.create(
		MonsterLogic.getMonsterName(monster, monsterGroup),
		monster.picture || monsterGroup?.picture,
		'monster',
		monster.role.type,
		monster.state.defeated
	);

	private static create = (name: string, picture: string | null | undefined, kind: 'hero' | 'monster', role: MonsterRoleType, defeated: boolean): TokenInfo => ({
		name: name,
		picture: picture || undefined,
		monogram: Format.getMonogram(name),
		kind: kind,
		role: role,
		defeated: !!defeated
	});
}
