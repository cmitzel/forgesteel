import { PickerGroup, PickerItem, summarise } from '@/components/panels/new-ui/hero-edit/element-picker';
import { Ancestry } from '@/models/ancestry';
import { Career } from '@/models/career';
import { Complication } from '@/models/complication';
import { Culture } from '@/models/culture';
import { CultureData } from '@/data/culture-data';
import { CultureType } from '@/enums/culture-type';
import { Hero } from '@/models/hero';
import { HeroClass } from '@/models/class';
import { Markdown } from '@/components/controls/markdown/markdown';
import { Placeholder } from '@/components/controls/new-ui/placeholder/placeholder';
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

// The preview: the element's description, and a placeholder for the rest until the new element view
// (its features as cards) is built
const preview = (element: { name: string, description: string }) => (
	<div className='nu-pick-preview'>
		<h3 className='nu-pick-preview-name'>{element.name}</h3>
		<Markdown text={element.description} />
		<Placeholder inline={true} title='Full preview' comesWith='the new element view' meanwhile='none' />
	</div>
);

const toItem = <T extends { id: string, name: string, description: string }>(element: T, kind: string, choose: (copy: T) => void): PickerItem => ({
	id: element.id,
	element: element,
	kind: kind,
	name: element.name,
	summary: summarise(element.description),
	preview: preview(element),
	onChoose: () => choose(element)
});

/**
 * The culture groups: the hero's ancestry culture first, then each type. Shared by the culture part's prompt and its dialog.
 */
export const getCultureGroups = (hero: Hero, sourcebooks: Sourcebook[], setCulture: (culture: Culture) => void): PickerGroup[] => {
	const cultures = [ CultureData.bespoke, ...SourcebookLogic.getCultures(sourcebooks, true) ].map(Utils.copy);
	const cultureItem = (c: Culture) => toItem(c, 'Culture', setCulture);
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
					.map(a => toItem(a, 'Ancestry', setters.setAncestry))
			} ];
		case 'culture':
			return getCultureGroups(hero, sourcebooks, setters.setCulture);
		case 'career':
			return [ {
				items: SourcebookLogic.getCareers(sourcebooks).map(Utils.copy)
					.map(c => toItem(c, 'Career', setters.setCareer))
			} ];
		case 'class':
			return [ {
				items: SourcebookLogic.getClasses(sourcebooks).map(Utils.copy)
					.map(c => toItem(c, 'Class', setters.setClass))
			} ];
		case 'complication':
			return [ {
				items: SourcebookLogic.getComplications(sourcebooks).map(Utils.copy)
					.map(c => toItem(c, 'Complication', setters.setComplication))
			} ];
	}
};
