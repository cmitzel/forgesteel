import { Kit, KitDamageBonus } from '@/models/kit';
import { Ability } from '@/models/ability';
import { Ancestry } from '@/models/ancestry';
import { Card } from '@/components/controls/new-ui/sheet-card/sheet-card';
import { Career } from '@/models/career';
import { Collections } from '@/utils/collections';
import { Complication } from '@/models/complication';
import { Culture } from '@/models/culture';
import { CultureType } from '@/enums/culture-type';
import { Domain } from '@/models/domain';
import { Element } from '@/models/element';
import { Feature } from '@/models/feature';
import { FeatureCard } from '@/components/panels/new-ui/elements/feature-card/feature-card';
import { Format } from '@/utils/format';
import { Hero } from '@/models/hero';
import { HeroAbilityCard } from '@/components/panels/new-ui/elements/ability-card/ability-card';
import { HeroClass } from '@/models/class';
import { Markdown } from '@/components/controls/markdown/markdown';
import { ReactNode } from 'react';
import { Sheet } from '@/components/controls/new-ui/sheet/sheet';
import { Sourcebook } from '@/models/sourcebook';
import { SubClass } from '@/models/subclass';
import { Title } from '@/models/title';

import './element-view.scss';

// What the view shows: one of the hero's (or a sourcebook's) elements, by kind
export type ElementViewTarget =
	| { kind: 'ancestry', element: Ancestry }
	| { kind: 'culture', element: Culture }
	| { kind: 'career', element: Career }
	| { kind: 'class', element: HeroClass }
	| { kind: 'subclass', element: SubClass, subclassName?: string }
	| { kind: 'complication', element: Complication }
	| { kind: 'kit', element: Kit }
	| { kind: 'title', element: Title }
	| { kind: 'domain', element: Domain }
	// Anything with only a name and description, e.g. an inciting incident; label is its kind ("Inciting incident")
	| { kind: 'other', element: Element, label: string };

export const getElementKindLabel = (target: ElementViewTarget) => {
	switch (target.kind) {
		case 'subclass':
			return target.subclassName || 'Subclass';
		case 'other':
			return target.label;
		default:
			return Format.capitalize(target.kind);
	}
};

interface Fact {
	label: string;
	value: ReactNode;
}

interface Group {
	// A small heading over the group, e.g. "Level 2"
	label?: string;
	// A line under the heading, e.g. "Choose one benefit."
	note?: string;
	features?: Feature[];
	abilities?: Ability[];
	// Cards of their own (e.g. inciting incidents)
	cards?: ReactNode[];
}

const signed = (value: number) => `${value >= 0 ? '+' : ''}${value}`;
const tiers = (bonus: KitDamageBonus) => `${signed(bonus.tier1)} / ${signed(bonus.tier2)} / ${signed(bonus.tier3)}`;

// A class's or subclass's features, level by level, then its abilities by cost
const levelGroups = (featuresByLevel: { level: number, features: Feature[] }[], abilities: Ability[]): Group[] => {
	const groups: Group[] = featuresByLevel
		.filter(lvl => lvl.features.length > 0)
		.map(lvl => ({ label: `Level ${lvl.level}`, features: lvl.features }));
	const costs = Collections.distinct(abilities.map(a => a.cost), c => c);
	costs.forEach(cost => {
		groups.push({
			label: cost === 'signature' ? 'Signature abilities' : `${cost}pt abilities`,
			abilities: abilities.filter(a => a.cost === cost)
		});
	});
	return groups;
};

// The facts and feature groups for each kind of element
const getContent = (target: ElementViewTarget): { facts: Fact[], groups: Group[] } => {
	switch (target.kind) {
		case 'ancestry': {
			const ancestry = target.element;
			return {
				facts: ancestry.ancestryPoints > 0 ? [ { label: 'Ancestry points', value: ancestry.ancestryPoints } ] : [],
				groups: [ { features: ancestry.features } ]
			};
		}
		case 'culture': {
			const culture = target.element;
			const aspects = [ culture.environment, culture.organization, culture.upbringing ].filter(f => !!f) as Feature[];
			return {
				facts: [ { label: 'Type', value: culture.type } ],
				groups: [
					{ features: [ culture.language, ...aspects ] },
					...((culture.type === CultureType.Bespoke) && (aspects.length < 3) ? [ { note: 'You choose this culture\'s environment, organization and upbringing when you build your hero.' } ] : [])
				]
			};
		}
		case 'career': {
			const career = target.element;
			const incident = career.incitingIncidents.selected;
			const incidents = incident ? [ incident ] : career.incitingIncidents.options;
			return {
				facts: [],
				groups: [
					{ features: career.features },
					{
						label: incident ? 'Inciting incident' : 'Inciting incidents',
						note: incident ? undefined : 'Choose one, or roll for it.',
						cards: incidents.map(e => (
							<Card key={e.id} title={e.name}>
								<Markdown text={e.description} />
							</Card>
						))
					}
				]
			};
		}
		case 'class': {
			const heroClass = target.element;
			const primary = heroClass.primaryCharacteristics.length > 0 ?
				heroClass.primaryCharacteristics.join(', ')
				: heroClass.primaryCharacteristicsOptions.map(options => options.join(', ')).join(' or ');
			const facts: Fact[] = [];
			if (primary) {
				facts.push({ label: 'Primary characteristics', value: primary });
			}
			if (heroClass.subclassCount > 0) {
				facts.push({ label: Format.pluralize(heroClass.subclassName) || 'Subclasses', value: heroClass.subclasses.map(sc => sc.name).join(', ') });
			}
			return { facts: facts, groups: levelGroups(heroClass.featuresByLevel, heroClass.abilities) };
		}
		case 'subclass':
			return { facts: [], groups: levelGroups(target.element.featuresByLevel, target.element.abilities) };
		case 'complication':
			return { facts: [], groups: [ { features: target.element.features } ] };
		case 'kit': {
			const kit = target.element;
			const facts: Fact[] = [];
			const add = (label: string, value: ReactNode, show: boolean) => {
				if (show) {
					facts.push({ label: label, value: value });
				}
			};
			add('Armor', kit.armor.join(', '), kit.armor.length > 0);
			add('Weapons', kit.weapon.join(', '), kit.weapon.length > 0);
			add('Stamina', signed(kit.stamina), kit.stamina !== 0);
			add('Speed', signed(kit.speed), kit.speed !== 0);
			add('Stability', signed(kit.stability), kit.stability !== 0);
			add('Disengage', signed(kit.disengage), kit.disengage !== 0);
			add('Melee damage', kit.meleeDamage ? tiers(kit.meleeDamage) : '', !!kit.meleeDamage);
			add('Ranged damage', kit.rangedDamage ? tiers(kit.rangedDamage) : '', !!kit.rangedDamage);
			add('Melee distance', signed(kit.meleeDistance), kit.meleeDistance !== 0);
			add('Ranged distance', signed(kit.rangedDistance), kit.rangedDistance !== 0);
			return { facts: facts, groups: [ { features: kit.features } ] };
		}
		case 'domain':
			return { facts: [], groups: [ { features: target.element.defaultFeatures }, ...levelGroups(target.element.featuresByLevel, []) ] };
		case 'title': {
			const title = target.element;
			const selected = title.features.find(f => f.id === title.selectedFeatureID);
			const facts: Fact[] = [ { label: 'Echelon', value: title.echelon } ];
			if (title.prerequisites) {
				facts.push({ label: 'Prerequisites', value: title.prerequisites });
			}
			return {
				facts: facts,
				groups: [
					selected ?
						{ label: 'Benefit', features: [ selected ] }
						: { label: 'Benefits', note: 'Choose one benefit.', features: title.features }
				]
			};
		}
		case 'other':
			return { facts: [], groups: [] };
	}
};

interface Props {
	target: ElementViewTarget;
	hero: Hero;
	sourcebooks: Sourcebook[];
	// Its name as a heading, where nothing else names it (a picker's preview); a sheet's head already does
	showName?: boolean;
	// Opens an ability among its features; without it, ability cards are shown, not opened
	onSelectAbility?: (ability: Ability) => void;
}

/**
 * Any element (ancestry, culture, career, class, subclass, complication, kit, title, ...) the same way: its
 * description, its key facts, then its features and abilities as cards. Used for the hero sheet's links (in a sheet)
 * and the editor's picker previews.
 */
export const ElementView = (props: Props) => {
	const element = props.target.element;
	const content = getContent(props.target);

	return (
		<div className='nu-element-view'>
			{props.showName ? <h3 className='nu-element-view-name'>{element.name || 'Unnamed'}</h3> : null}
			{element.description ? <Markdown className='nu-element-view-description' text={element.description} /> : null}
			{
				content.facts.length > 0 ?
					<dl className='nu-element-facts'>
						{
							content.facts.map(f => (
								<div key={f.label} className='nu-element-fact'>
									<dt>{f.label}</dt>
									<dd>{f.value}</dd>
								</div>
							))
						}
					</dl>
					: null
			}
			{
				content.groups.map((g, n) => (
					<div key={n} className='nu-element-group'>
						{g.label ? <div className='nu-element-group-label'>{g.label}</div> : null}
						{g.note ? <div className='nu-element-group-note'>{g.note}</div> : null}
						{(g.features ?? []).map(f => <FeatureCard key={f.id} feature={f} hero={props.hero} sourcebooks={props.sourcebooks} onSelectAbility={props.onSelectAbility} />)}
						{(g.abilities ?? []).map(a => <HeroAbilityCard key={a.id} ability={a} hero={props.hero} onOpen={props.onSelectAbility ? () => props.onSelectAbility!(a) : undefined} />)}
						{g.cards}
					</div>
				))
			}
		</div>
	);
};

/**
 * An element in a sheet: its kind over its name in the head, the view below.
 */
export const ElementSheet = (props: Omit<Props, 'target' | 'showName'> & { target: ElementViewTarget | null, onClose: () => void }) => (
	<Sheet
		open={!!props.target}
		onClose={props.onClose}
		eyebrow={props.target ? getElementKindLabel(props.target) : undefined}
		title={props.target ? props.target.element.name || 'Unnamed' : undefined}
	>
		{
			props.target ?
				<div className='nu-element-sheet'>
					<ElementView target={props.target} hero={props.hero} sourcebooks={props.sourcebooks} onSelectAbility={props.onSelectAbility} />
				</div>
				: null
		}
	</Sheet>
);
