import { Hero } from '@/models/hero';
import { useState } from 'react';

// What the hero sheet changes in place; enough to recognise a save of ours when it comes back
const getKey = (hero: Hero) => JSON.stringify([ hero.id, hero.state, hero.features ]);

/**
 * The hero the sheet shows, changed straight away when the sheet changes it.
 *
 * Saving is debounced (usePersistence), so the stored hero catches up a little later. Building the next change
 * on the stored hero would lose a change made in the meantime (two quick taps), so the sheet keeps its own copy.
 * When the stored hero changes: an older save of ours coming back is ignored; anything else (the latest save,
 * or a change made elsewhere, such as a modal) is taken as the hero.
 */
export const useOptimisticHero = (hero: Hero | undefined, persist: ((hero: Hero) => void) | undefined) => {
	const [ local, setLocal ] = useState<Hero | undefined>(hero);
	const [ seen, setSeen ] = useState<Hero | undefined>(hero);
	const [ sent, setSent ] = useState<string[]>([]);

	if (hero !== seen) {
		setSeen(hero);
		const index = hero ? sent.indexOf(getKey(hero)) : -1;
		const olderEcho = (index !== -1) && (index < sent.length - 1);
		if (!olderEcho) {
			setLocal(hero);
			setSent([]);
		}
	}

	const update = (changed: Hero) => {
		setLocal(changed);
		setSent(s => [ ...s.slice(-9), getKey(changed) ]);
		persist?.(changed);
	};

	return { hero: local, update: update };
};
