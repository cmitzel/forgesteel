import { ElementView, ElementViewTarget, getElementKindLabel } from '@/components/panels/new-ui/elements/element-view/element-view';
import { PickerGroup, PickerItem, summarise } from '@/components/panels/new-ui/hero-edit/element-picker';
import { Ancestry } from '@/models/ancestry';
import { Career } from '@/models/career';
import { Complication } from '@/models/complication';
import { Culture } from '@/models/culture';
import { CultureData } from '@/data/culture-data';
import { CultureType } from '@/enums/culture-type';
import { Hero } from '@/models/hero';
import { HeroClass } from '@/models/class';
import { Sourcebook } from '@/models/sourcebook';
import { SourcebookLogic } from '@/logic/sourcebook-logic';
import { Utils } from '@/utils/utils';

// The picks a part or section can make, each with its dialog
export type PickKey = 'ancestry' | 'culture' | 'career' | 'class' | 'complication';

export interface PickSetters {
	setAncestry: (ancestry: Ancestry) => void;
	setCulture: (culture: Culture) => void;
	setCareer: (career: Career) => void;
	setClass: (heroClass: HeroClass) => void;
	setComplication: (complication: Complication) => void;
}

// A row in a picker, previewed in the element view
const toItem = <T extends ElementViewTarget>(target: T, hero: Hero, sourcebooks: Sourcebook[], choose: (element: T['element']) => void): PickerItem => ({
	id: target.element.id,
	element: target.element,
	kind: getElementKindLabel(target),
	name: target.element.name,
	summary: summarise(target.element.description),
	preview: <ElementView target={target} hero={hero} sourcebooks={sourcebooks} showName={true} />,
	onChoose: () => choose(target.element)
});

// The hero's current pick for a key, so its picker shows it as picked (Change)
export const getPickedIDs = (key: PickKey, hero: Hero): string[] => {
	const current = {
		ancestry: hero.ancestry,
		culture: hero.culture,
		career: hero.career,
		class: hero.class,
		complication: hero.complication
	}[key];
	return current ? [ current.id ] : [];
};

/**
 * The culture groups: the hero's ancestry culture first, then each type. Shared by the culture part's prompt and its dialog.
 */
export const getCultureGroups = (hero: Hero, sourcebooks: Sourcebook[], setCulture: (culture: Culture) => void): PickerGroup[] => {
	const cultures = [ CultureData.bespoke, ...SourcebookLogic.getCultures(sourcebooks, true) ].map(Utils.copy);
	const cultureItem = (c: Culture) => toItem({ kind: 'culture', element: c }, hero, sourcebooks, setCulture);
	return [
		{ label: 'Your Ancestry', items: cultures.filter(c => c.id === (hero.ancestry?.culture?.id || '')).map(cultureItem) },
		{ label: 'Ancestral Cultures', items: cultures.filter(c => c.type === CultureType.Ancestral).map(cultureItem) },
		{ label: 'Professional Cultures', items: cultures.filter(c => c.type === CultureType.Professional).map(cultureItem) },
		{ label: 'Bespoke Cultures', items: cultures.filter(c => c.type === CultureType.Bespoke).map(cultureItem) }
	].filter(group => group.items.length > 0);
};

/**
 * The lists a pick draws from, for its prompt or its dialog.
 */
export const getPickGroups = (key: PickKey, hero: Hero, sourcebooks: Sourcebook[], setters: PickSetters): PickerGroup[] => {
	switch (key) {
		case 'ancestry':
			return [ {
				items: SourcebookLogic.getAncestries(sourcebooks).map(Utils.copy)
					.map(a => toItem({ kind: 'ancestry', element: a }, hero, sourcebooks, setters.setAncestry))
			} ];
		case 'culture':
			return getCultureGroups(hero, sourcebooks, setters.setCulture);
		case 'career':
			return [ {
				items: SourcebookLogic.getCareers(sourcebooks).map(Utils.copy)
					.map(c => toItem({ kind: 'career', element: c }, hero, sourcebooks, setters.setCareer))
			} ];
		case 'class':
			return [ {
				items: SourcebookLogic.getClasses(sourcebooks).map(Utils.copy)
					.map(c => toItem({ kind: 'class', element: c }, hero, sourcebooks, setters.setClass))
			} ];
		case 'complication':
			return [ {
				items: SourcebookLogic.getComplications(sourcebooks).map(Utils.copy)
					.map(c => toItem({ kind: 'complication', element: c }, hero, sourcebooks, setters.setComplication))
			} ];
	}
};
