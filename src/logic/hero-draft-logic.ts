import { Hero } from '@/models/hero';

const drafts = new Map<string, Hero>();

/**
 * New heroes that are being built but haven't been saved yet (new UI). A hero is only created when its editor is saved:
 * until then it lives here, in memory, and leaving the editor without saving discards it.
 */
export class HeroDraftLogic {
	static add = (hero: Hero) => {
		drafts.set(hero.id, hero);
	};

	static get = (heroID: string | undefined): Hero | null => {
		return heroID ? (drafts.get(heroID) ?? null) : null;
	};

	static isDraft = (heroID: string | undefined): boolean => {
		return !!heroID && drafts.has(heroID);
	};

	static discard = (heroID: string | undefined) => {
		if (heroID) {
			drafts.delete(heroID);
		}
	};
}
