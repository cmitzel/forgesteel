import { Button, Switch } from 'antd';
import { Card, Empty } from '@/components/controls/new-ui/sheet-card/sheet-card';
import { Feature, FeatureData } from '@/models/feature';
import { PickerGroup, PickerItem, summarise } from '@/components/panels/new-ui/hero-edit/element-picker';
import { ReactNode, useState } from 'react';
import { Ability } from '@/models/ability';
import { AbilityLogic } from '@/logic/ability-logic';
import { Ancestry } from '@/models/ancestry';
import { ChoiceLogic } from '@/logic/choice-logic';
import { Collections } from '@/utils/collections';
import { Complication } from '@/models/complication';
import { Domain } from '@/models/domain';
import { ElementView } from '@/components/panels/new-ui/elements/element-view/element-view';
import { FeatureCard } from '@/components/panels/new-ui/elements/feature-card/feature-card';
import { FeatureLogic } from '@/logic/feature-logic';
import { FeatureType } from '@/enums/feature-type';
import { Hero } from '@/models/hero';
import { HeroAbilityCard } from '@/components/panels/new-ui/elements/ability-card/ability-card';
import { HeroLogic } from '@/logic/hero-logic';
import { Item } from '@/models/item';
import { ItemType } from '@/enums/item-type';
import { Kit } from '@/models/kit';
import { Language } from '@/models/language';
import { Markdown } from '@/components/controls/markdown/markdown';
import { Perk } from '@/models/perk';
import { PickDialog } from '@/components/panels/new-ui/hero-edit/pick-prompt';
import { PickedRow } from '@/components/panels/new-ui/elements/choice-control/picked-row';
import { Sheet } from '@/components/controls/new-ui/sheet/sheet';
import { Skill } from '@/models/skill';
import { Sourcebook } from '@/models/sourcebook';
import { SourcebookLogic } from '@/logic/sourcebook-logic';
import { Stepper } from '@/components/controls/new-ui/stepper/stepper';
import { Title } from '@/models/title';
import { Utils } from '@/utils/utils';
import { withRulesGlyphs } from '@/components/controls/new-ui/glyph/glyph-text';

import './choice-control.scss';

// The choice types the new UI can make so far; the rest keep a placeholder
const supported = [
	FeatureType.SkillChoice,
	FeatureType.LanguageChoice,
	FeatureType.Perk,
	FeatureType.Kit,
	FeatureType.ClassAbility,
	FeatureType.Choice,
	FeatureType.AncestryChoice,
	FeatureType.AncestryFeatureChoice,
	FeatureType.Complication,
	FeatureType.Domain,
	FeatureType.DomainFeature,
	FeatureType.ItemChoice,
	FeatureType.SkillCancelChoice,
	FeatureType.TaggedFeatureChoice,
	FeatureType.TitleChoice,
	FeatureType.Toggle
];
export const isSupportedChoice = (feature: Feature) => supported.includes(feature.type);

// A pick already made: its name and a line about it, how to take it back, and any choices of its own
interface Chosen {
	id: string;
	name: string;
	summary: string;
	cost?: number;
	warning?: string;
	onRemove: () => void;
	nested?: Feature[];
	setNestedData?: (featureID: string, data: FeatureData) => void;
	// Its full card, when the picker's list doesn't hold it (a pick that's a copy, with an ID of its own)
	preview?: ReactNode;
	// Under the row, e.g. how many of it
	below?: ReactNode;
}

interface Model {
	// "Choose 2 skills · 1 left", "3 of 5 points left"
	status: string;
	chosen: Chosen[];
	canAdd: boolean;
	addLabel: string;
	items: PickerItem[];
	// The items in groups (titles by title, items by type); otherwise one list
	groups?: PickerGroup[];
}

const CONSUMABLES = [ ItemType.Consumable1st, ItemType.Consumable2nd, ItemType.Consumable3rd, ItemType.Consumable4th ];

const plain = (name: string, description: string) => ({ id: name, name: name, description: description });

// A short preview for things that are only a name and a description (skills, languages, sourcebooks)
export const TextPreview = (props: { name: string, description: string, meta?: string }) => (
	<Card title={props.meta}>
		<div className='nu-choice-preview-name'>{props.name}</div>
		{props.description ? <Markdown text={props.description} /> : null}
	</Card>
);

// Every skill the hero has picked across their skill choices, to spot one picked twice
const pickedSkills = (hero: Hero) => HeroLogic.getFeatures(hero)
	.map(f => f.feature)
	.filter(f => f.type === FeatureType.SkillChoice)
	.flatMap(f => f.data.selected);

// The options with the picks so far back in the list (the picker greys them out), all by name
const withPicked = (options: PickerItem[], picked: PickerItem[]) => Collections.sort([ ...options, ...picked ], item => item.name);

const countStatus = (noun: string, count: number, chosen: number) => {
	if (count === -1) {
		return `Choose any number of ${noun}s`;
	}
	// "an option", "a skill"
	const article = /^[aeiou]/i.test(noun) ? 'an' : 'a';
	const label = count === 1 ? `Choose ${article} ${noun}` : `Choose ${count} ${noun}s`;
	return chosen > 0 && chosen < count ? `${label} · ${count - chosen} left` : label;
};

// replacing: a pick being changed; a new pick takes its place (and, for points, frees its cost)
const getModel = (feature: Feature, hero: Hero, sourcebooks: Sourcebook[], update: (data: FeatureData) => void, anyAncestry: boolean, replacing: string | null): Model | null => {
	switch (feature.type) {
		case FeatureType.SkillChoice: {
			const data = feature.data;
			const all = pickedSkills(hero);
			const toItem = (skill: Skill): PickerItem => ({
				id: skill.name,
				name: skill.name,
				summary: summarise(skill.description),
				element: plain(skill.name, skill.description),
				kind: 'Skill',
				preview: <TextPreview name={skill.name} description={skill.description} meta={`${skill.list} skill`} />,
				onChoose: () => update({ ...Utils.copy(data), selected: [ ...data.selected.filter(s => s !== replacing), skill.name ] })
			});
			return {
				status: countStatus('skill', data.count, data.selected.length),
				chosen: data.selected.map(name => ({
					id: name,
					name: name,
					summary: summarise(SourcebookLogic.getSkill(name, sourcebooks)?.description ?? ''),
					warning: all.filter(s => s === name).length > 1 ? 'You already have this skill.' : undefined,
					onRemove: () => update({ ...Utils.copy(data), selected: data.selected.filter(s => s !== name) })
				})),
				canAdd: (data.count === -1) || (data.selected.length < data.count),
				addLabel: 'Choose a skill',
				items: withPicked(ChoiceLogic.getSkillOptions(data, hero, sourcebooks).map(toItem), data.selected.map(name => SourcebookLogic.getSkill(name, sourcebooks)).filter(x => !!x).map(toItem))
			};
		}
		case FeatureType.LanguageChoice: {
			const data = feature.data;
			const toItem = (language: Language): PickerItem => ({
				id: language.name,
				name: language.name,
				summary: summarise(language.description),
				element: plain(language.name, language.description),
				kind: 'Language',
				preview: <TextPreview name={language.name} description={language.description} meta={`${language.type} language`} />,
				onChoose: () => update({ ...Utils.copy(data), selected: [ ...data.selected.filter(l => l !== replacing), language.name ] })
			});
			return {
				status: countStatus('language', data.count, data.selected.length),
				chosen: data.selected.map(name => ({
					id: name,
					name: name,
					summary: summarise(SourcebookLogic.getLanguage(name, sourcebooks)?.description ?? ''),
					onRemove: () => update({ ...Utils.copy(data), selected: data.selected.filter(l => l !== name) })
				})),
				canAdd: (data.count === -1) || (data.selected.length < data.count),
				addLabel: 'Choose a language',
				items: withPicked(ChoiceLogic.getLanguageOptions(data, hero, sourcebooks).map(toItem), data.selected.map(name => SourcebookLogic.getLanguage(name, sourcebooks)).filter(x => !!x).map(toItem))
			};
		}
		case FeatureType.Perk: {
			const data = feature.data;
			const toItem = (perk: Perk): PickerItem => ({
				id: perk.id,
				name: perk.name,
				summary: `${perk.list} · ${summarise(FeatureLogic.getSummaryText(perk))}`,
				element: perk,
				kind: 'Perk',
				preview: <FeatureCard feature={perk} hero={hero} sourcebooks={sourcebooks} />,
				onChoose: () => update({ ...Utils.copy(data), selected: [ ...data.selected.filter(p => p.id !== replacing), Utils.copy(perk) ] })
			});
			return {
				status: FeatureLogic.getChoiceInstruction(feature) ?? countStatus('perk', data.count, data.selected.length),
				chosen: data.selected.map((perk, n) => ({
					id: perk.id,
					name: perk.name,
					summary: `${perk.list} · ${summarise(FeatureLogic.getSummaryText(perk))}`,
					onRemove: () => update({ ...Utils.copy(data), selected: data.selected.filter(p => p.id !== perk.id) }),
					nested: FeatureLogic.isChoice(perk) ? [ perk ] : undefined,
					setNestedData: (_id, nestedData) => {
						const copy = Utils.copy(data);
						copy.selected[n].data = Utils.copy(nestedData) as never;
						update(copy);
					}
				})),
				canAdd: data.selected.length < data.count,
				addLabel: 'Choose a perk',
				items: withPicked(ChoiceLogic.getPerkOptions(data, hero, sourcebooks).map(toItem), data.selected.map(toItem))
			};
		}
		case FeatureType.Kit: {
			const data = feature.data;
			const toItem = (kit: Kit): PickerItem => ({
				id: kit.id,
				name: kit.name,
				summary: summarise(kit.description),
				element: kit,
				kind: 'Kit',
				preview: <ElementView target={{ kind: 'kit', element: kit }} hero={hero} sourcebooks={sourcebooks} showName={true} />,
				onChoose: () => update({ ...Utils.copy(data), selected: [ ...data.selected.filter(k => k.id !== replacing), Utils.copy(kit) ] })
			});
			return {
				status: countStatus('kit', data.count, data.selected.length),
				chosen: data.selected.map((kit, n) => ({
					id: kit.id,
					name: kit.name,
					summary: summarise(kit.description),
					onRemove: () => update({ ...Utils.copy(data), selected: data.selected.filter(k => k.id !== kit.id) }),
					nested: kit.features.filter(f => FeatureLogic.isChoice(f)),
					setNestedData: (featureID, nestedData) => {
						const copy = Utils.copy(data);
						const target = copy.selected[n].features.find(f => f.id === featureID);
						if (target) {
							target.data = Utils.copy(nestedData) as never;
							update(copy);
						}
					}
				})),
				canAdd: data.selected.length < data.count,
				addLabel: 'Choose a kit',
				items: withPicked(ChoiceLogic.getKitOptions(data, hero, sourcebooks).map(toItem), data.selected.map(toItem))
			};
		}
		case FeatureType.ClassAbility: {
			const data = feature.data;
			const options = ChoiceLogic.getClassAbilityOptions(data, hero, sourcebooks);
			if (!options) {
				return null;
			}
			const toItem = (ability: Ability): PickerItem => ({
				id: ability.id,
				name: ability.name,
				summary: summarise(ability.description),
				element: ability,
				kind: 'Ability',
				preview: <HeroAbilityCard ability={ability} hero={hero} />,
				onChoose: () => update({ ...Utils.copy(data), selectedIDs: [ ...data.selectedIDs.filter(id => id !== replacing), ability.id ] })
			});
			return {
				status: FeatureLogic.getChoiceInstruction(feature) ?? '',
				chosen: data.selectedIDs
					.map(id => options.source.find(a => a.id === id))
					.filter(a => !!a)
					.map(a => ({
						id: a.id,
						name: a.name,
						summary: summarise(a.description || AbilityLogic.getKeywords(a, hero).join(', ')),
						onRemove: () => update({ ...Utils.copy(data), selectedIDs: data.selectedIDs.filter(id => id !== a.id) })
					})),
				canAdd: data.selectedIDs.length < data.count,
				addLabel: 'Choose an ability',
				items: withPicked(options.options.map(toItem), data.selectedIDs.map(id => options.source.find(a => a.id === id)).filter(x => !!x).map(toItem))
			};
		}
		case FeatureType.Choice: {
			const data = feature.data;
			// While changing a pick, its points are free again
			const options = ChoiceLogic.getFeatureOptions({ ...data, selected: data.selected.filter(f => f.id !== replacing) }, hero, sourcebooks, anyAncestry);
			const cost = (f: Feature) => (options.showCosts ? `${options.costOf(f)} ${options.costOf(f) === 1 ? 'pt' : 'pts'}` : '');
			let status = countStatus('option', options.pointsMax, data.selected.length);
			if (options.showCosts || (data.count === 'ancestry')) {
				status = `${options.pointsLeft} of ${options.pointsMax} ${options.pointsMax === 1 ? 'point' : 'points'} left`;
			}
			const toItem = (opt: { feature: Feature, value: number }): PickerItem => ({
				id: opt.feature.id,
				name: opt.feature.name,
				// The cost and the summary, either of which can be empty
				summary: [ cost(opt.feature), summarise(FeatureLogic.getSummaryText(opt.feature)) ].filter(t => !!t).join(' · '),
				element: opt.feature,
				kind: 'Feature',
				preview: <FeatureCard feature={opt.feature} hero={hero} sourcebooks={sourcebooks} kind={options.showCosts ? `${opt.value} ${opt.value === 1 ? 'pt' : 'pts'}` : undefined} />,
				onChoose: () => update({ ...Utils.copy(data), selected: [ ...data.selected.filter(f => f.id !== replacing), Utils.copy(opt.feature) ] })
			});
			return {
				status: status,
				chosen: data.selected.map((f, n) => ({
					id: f.id,
					name: f.name,
					summary: [ cost(f), summarise(FeatureLogic.getSummaryText(f)) ].filter(t => !!t).join(' · '),
					onRemove: () => update({ ...Utils.copy(data), selected: data.selected.filter(x => x.id !== f.id) }),
					nested: FeatureLogic.isChoice(f) ? [ f ] : undefined,
					setNestedData: (_id, nestedData) => {
						const copy = Utils.copy(data);
						copy.selected[n].data = Utils.copy(nestedData) as never;
						update(copy);
					}
				})),
				canAdd: options.pointsLeft > 0,
				addLabel: 'Choose an option',
				items: withPicked(options.available.map(toItem), data.selected.map(f => toItem({ feature: f, value: options.costOf(f) })))
			};
		}
		case FeatureType.AncestryChoice: {
			const data = feature.data;
			const toItem = (ancestry: Ancestry): PickerItem => ({
				id: ancestry.id,
				name: ancestry.name,
				summary: summarise(ancestry.description),
				element: ancestry,
				kind: 'Ancestry',
				preview: <ElementView target={{ kind: 'ancestry', element: ancestry }} hero={hero} sourcebooks={sourcebooks} showName={true} />,
				onChoose: () => update({ ...Utils.copy(data), selected: Utils.copy(ancestry) })
			});
			return {
				status: 'Choose an ancestry',
				chosen: data.selected ? [ { id: data.selected.id, name: data.selected.name, summary: summarise(data.selected.description), onRemove: () => update({ ...Utils.copy(data), selected: null }) } ] : [],
				canAdd: !data.selected,
				addLabel: 'Choose an ancestry',
				items: ChoiceLogic.getAncestryOptions(sourcebooks).map(toItem)
			};
		}
		case FeatureType.AncestryFeatureChoice: {
			const data = feature.data;
			const options = ChoiceLogic.getAncestryFeatureOptions(data, feature.id, hero, sourcebooks);
			const toItem = (f: Feature): PickerItem => ({
				id: f.id,
				name: f.name,
				summary: summarise(FeatureLogic.getSummaryText(f)),
				element: f,
				kind: 'Feature',
				preview: <FeatureCard feature={f} hero={hero} sourcebooks={sourcebooks} />,
				onChoose: () => update({ ...Utils.copy(data), selected: Utils.copy(f) })
			});
			return {
				status: `Choose a ${data.value}-point trait`,
				chosen: data.selected ? [ { id: data.selected.id, name: data.selected.name, summary: summarise(FeatureLogic.getSummaryText(data.selected)), onRemove: () => update({ ...Utils.copy(data), selected: null }) } ] : [],
				canAdd: !data.selected,
				addLabel: 'Choose a trait',
				// Traits the hero has from elsewhere are left out
				items: options.options.filter(f => !options.takenIDs.includes(f.id)).map(toItem)
			};
		}
		case FeatureType.Complication: {
			const data = feature.data;
			const toItem = (c: Complication): PickerItem => ({
				id: c.id,
				name: c.name,
				summary: summarise(c.description),
				element: c,
				kind: 'Complication',
				preview: <ElementView target={{ kind: 'complication', element: c }} hero={hero} sourcebooks={sourcebooks} showName={true} />,
				onChoose: () => update({ ...Utils.copy(data), selected: Utils.copy(c) })
			});
			return {
				status: 'Choose a complication',
				chosen: data.selected ? [ { id: data.selected.id, name: data.selected.name, summary: summarise(data.selected.description), onRemove: () => update({ ...Utils.copy(data), selected: null }) } ] : [],
				canAdd: !data.selected,
				addLabel: 'Choose a complication',
				items: withPicked(ChoiceLogic.getComplicationOptions(hero, sourcebooks).map(toItem), data.selected ? [ toItem(data.selected) ] : [])
			};
		}
		case FeatureType.Domain: {
			const data = feature.data;
			const toItem = (d: Domain): PickerItem => ({
				id: d.id,
				name: d.name,
				summary: summarise(d.description),
				element: d,
				kind: 'Domain',
				preview: <ElementView target={{ kind: 'domain', element: d }} hero={hero} sourcebooks={sourcebooks} showName={true} />,
				onChoose: () => update({ ...Utils.copy(data), selected: [ ...data.selected.filter(x => x.id !== replacing), ChoiceLogic.getDomainAsPicked(d, data) ] })
			});
			return {
				status: countStatus('domain', data.count, data.selected.length),
				chosen: data.selected.map(d => ({ id: d.id, name: d.name, summary: summarise(d.description), onRemove: () => update({ ...Utils.copy(data), selected: data.selected.filter(x => x.id !== d.id) }) })),
				canAdd: data.selected.length < data.count,
				addLabel: 'Choose a domain',
				items: ChoiceLogic.getDomainOptions(sourcebooks).map(toItem)
			};
		}
		case FeatureType.DomainFeature: {
			const data = feature.data;
			const toItem = (f: Feature): PickerItem => ({
				id: f.id,
				name: f.name,
				summary: summarise(FeatureLogic.getSummaryText(f)),
				element: f,
				kind: 'Feature',
				preview: <FeatureCard feature={f} hero={hero} sourcebooks={sourcebooks} />,
				onChoose: () => update({ ...Utils.copy(data), selected: [ ...data.selected.filter(x => x.id !== replacing), Utils.copy(f) ] })
			});
			const options = ChoiceLogic.getDomainFeatureOptions(data, hero);
			return {
				status: options.length > 0 ? countStatus('domain feature', data.count, data.selected.length) : 'Choose a domain first',
				chosen: data.selected.map(f => ({ id: f.id, name: f.name, summary: summarise(FeatureLogic.getSummaryText(f)), onRemove: () => update({ ...Utils.copy(data), selected: data.selected.filter(x => x.id !== f.id) }) })),
				canAdd: data.selected.length < data.count,
				addLabel: 'Choose a domain feature',
				items: options.map(toItem)
			};
		}
		case FeatureType.ItemChoice: {
			const data = feature.data;
			const toItem = (item: Item): PickerItem => ({
				id: item.id,
				name: item.name,
				summary: summarise(item.effect || item.description),
				element: item,
				kind: 'Item',
				preview: <TextPreview name={item.name} description={[ item.description, item.effect ].filter(t => !!t).join('\n\n')} meta={item.type} />,
				onChoose: () => update({ ...Utils.copy(data), selected: [ ...data.selected.filter(x => x.id !== replacing), { ...Utils.copy(item), id: Utils.guid() } ] })
			});
			const items = ChoiceLogic.getItemOptions(data, hero, sourcebooks).map(toItem);
			const setCount = (item: Item, count: number) => update({ ...Utils.copy(data), selected: data.selected.map(x => (x.id === item.id ? { ...Utils.copy(x), count: count } : x)) });
			return {
				status: countStatus('item', data.count, data.selected.length),
				chosen: data.selected.map(i => ({
					id: i.id,
					name: i.count > 1 ? `${i.name} ×${i.count}` : i.name,
					summary: summarise(i.effect || i.description),
					preview: toItem(i).preview,
					// Consumables come in numbers
					below: CONSUMABLES.includes(i.type) ? <Stepper size='small' label='How many' value={i.count} min={1} onChange={value => setCount(i, value)} /> : undefined,
					onRemove: () => update({ ...Utils.copy(data), selected: data.selected.filter(x => x.id !== i.id) })
				})),
				canAdd: (data.count === -1) || (data.selected.length < data.count),
				addLabel: 'Choose an item',
				items: items,
				groups: data.types.map(type => ({ label: type, items: items.filter(i => (i.element as Item).type === type) })).filter(g => g.items.length > 0)
			};
		}
		case FeatureType.SkillCancelChoice: {
			const data = feature.data;
			const toItem = (skill: Skill): PickerItem => ({
				id: skill.name,
				name: skill.name,
				summary: summarise(skill.description),
				element: plain(skill.name, skill.description),
				kind: 'Skill',
				preview: <TextPreview name={skill.name} description={skill.description} meta={`${skill.list} skill`} />,
				onChoose: () => update({ ...Utils.copy(data), selected: [ ...data.selected.filter(s => s !== replacing), skill.name ] })
			});
			return {
				status: data.count === -1 ? 'Choose any number of skills to give up' : countStatus('skill to give up', data.count, data.selected.length),
				chosen: data.selected.map(name => ({ id: name, name: name, summary: 'Given up: you can never learn it again', onRemove: () => update({ ...Utils.copy(data), selected: data.selected.filter(s => s !== name) }) })),
				canAdd: (data.count === -1) || (data.selected.length < data.count),
				addLabel: 'Choose a skill to give up',
				items: ChoiceLogic.getSkillCancelOptions(data, hero, sourcebooks).map(toItem)
			};
		}
		case FeatureType.TaggedFeatureChoice: {
			const data = feature.data;
			const options = ChoiceLogic.getTaggedFeatureOptions(data, feature.id, hero);
			const toItem = (f: Feature): PickerItem => ({
				id: f.id,
				name: f.name,
				summary: summarise(FeatureLogic.getSummaryText(f)),
				element: f,
				kind: 'Feature',
				preview: <FeatureCard feature={f} hero={hero} sourcebooks={sourcebooks} />,
				onChoose: () => update({ ...Utils.copy(data), selected: [ ...data.selected.filter(x => x.id !== replacing), Utils.copy(f) ] })
			});
			return {
				status: countStatus('option', data.count, data.selected.length),
				chosen: data.selected.map(f => ({ id: f.id, name: f.name, summary: summarise(FeatureLogic.getSummaryText(f)), onRemove: () => update({ ...Utils.copy(data), selected: data.selected.filter(x => x.id !== f.id) }) })),
				canAdd: data.selected.length < data.count,
				addLabel: 'Choose an option',
				// Options another choice has taken are left out
				items: options.options.filter(f => !options.takenIDs.includes(f.id) || data.selected.some(x => x.id === f.id)).map(toItem)
			};
		}
		case FeatureType.TitleChoice: {
			const data = feature.data;
			// One row per title and benefit, so a title and its benefit are picked in one go
			const idOf = (title: Title, benefitID: string) => `${title.id}:${benefitID}`;
			const toItem = (title: Title, benefit: Feature): PickerItem => ({
				id: idOf(title, benefit.id),
				name: benefit.name,
				summary: summarise(FeatureLogic.getSummaryText(benefit)),
				element: title,
				kind: 'Title',
				preview: <FeatureCard feature={benefit} hero={hero} sourcebooks={sourcebooks} kind={title.name} />,
				onChoose: () => update({ ...Utils.copy(data), selected: [ ...data.selected.filter(t => idOf(t, t.selectedFeatureID) !== replacing), { ...Utils.copy(title), selectedFeatureID: benefit.id } ] })
			});
			const titles = [ ...ChoiceLogic.getTitleOptions(hero, sourcebooks), ...data.selected ];
			const groups: PickerGroup[] = titles.map(t => ({ label: `${t.name} · Echelon ${t.echelon}`, items: t.features.map(b => toItem(t, b)) }));
			return {
				status: countStatus('title', data.count, data.selected.length),
				chosen: data.selected.map(t => {
					const benefit = t.features.find(f => f.id === t.selectedFeatureID);
					return {
						id: idOf(t, t.selectedFeatureID),
						name: t.name,
						summary: benefit ? benefit.name : 'No benefit chosen',
						onRemove: () => update({ ...Utils.copy(data), selected: data.selected.filter(x => x.id !== t.id) })
					};
				}),
				canAdd: (data.count === -1) || (data.selected.length < data.count),
				addLabel: 'Choose a title',
				items: groups.flatMap(g => g.items),
				groups: groups
			};
		}
		default:
			return null;
	}
};

interface Props {
	feature: Feature;
	hero: Hero;
	sourcebooks: Sourcebook[];
	setData: (featureID: string, data: FeatureData) => void;
}

/**
 * Making a choice in the new UI: the feature's name and text, what to choose, the picks made so far (each with
 * Remove, and any choices of its own beneath it), then Choose, which opens the picker (list, preview, search).
 * Skill, language, perk, kit, class ability and option choices so far; other types keep a placeholder.
 */
export const ChoiceControl = (props: Props) => {
	const [ open, setOpen ] = useState<boolean>(false);
	const [ anyAncestry, setAnyAncestry ] = useState<boolean>(false);
	// A pick opened to its full card
	const [ viewID, setViewID ] = useState<string | null>(null);
	// A pick being changed for another
	const [ replacing, setReplacing ] = useState<string | null>(null);
	// A toggle isn't a list: a switch for its condition, and the feature that applies either way
	if (props.feature.type === FeatureType.Toggle) {
		const data = props.feature.data;
		const active = data.checked ? data.featureChecked : data.featureUnchecked;
		return (
			<Card bare={true} className='nu-choice' title={props.feature.name}>
				{props.feature.description ? <Markdown className='nu-feature-text' text={withRulesGlyphs(AbilityLogic.getTextEffect(props.feature.description, props.hero))} /> : null}
				<label className='nu-choice-toggle'>
					<Switch checked={data.checked} onChange={checked => props.setData(props.feature.id, { ...Utils.copy(data), checked: checked })} />
					<span>{data.condition || 'On'}</span>
				</label>
				{active ? <FeatureCard feature={active} hero={props.hero} sourcebooks={props.sourcebooks} /> : null}
			</Card>
		);
	}

	const model = getModel(props.feature, props.hero, props.sourcebooks, data => props.setData(props.feature.id, data), anyAncestry, replacing);
	if (!model) {
		return null;
	}

	// Each pick's full card is the same preview the picker shows for it (the list includes the picks, or the pick carries it)
	const viewedChosen = model.chosen.find(c => (c.id === viewID) && !!c.preview);
	const viewed = model.items.find(i => i.id === viewID) ?? (viewedChosen ? { name: viewedChosen.name, preview: viewedChosen.preview } : null);

	// Opens the picker to add a pick, or (with an id) to change that pick for another
	const openPicker = (replacingID: string | null) => {
		setReplacing(replacingID);
		setOpen(true);
	};

	const ancestryPoints = (props.feature.type === FeatureType.Choice) && (props.feature.data.count === 'ancestry');
	let add: ReactNode = null;
	if (model.canAdd) {
		add = model.items.length > 0 ?
			<Button className='nu-choice-add' onClick={() => openPicker(null)}>{model.addLabel}</Button>
			: <Empty text='Nothing left to choose from.' />;
	}

	return (
		<Card bare={true} className='nu-choice' title={props.feature.name}>
			{props.feature.description ? <Markdown className='nu-feature-text' text={withRulesGlyphs(AbilityLogic.getTextEffect(props.feature.description, props.hero))} /> : null}
			<div className='nu-choice-status'>{model.status}</div>
			{
				model.chosen.length > 0 ?
					<div className='nu-choice-picks'>
						{
							model.chosen.map(c => (
								<PickedRow
									key={c.id}
									name={c.name}
									text={c.name}
									summary={c.summary}
									warning={c.warning}
									onOpen={() => setViewID(c.id)}
									onChange={() => openPicker(c.id)}
									onRemove={c.onRemove}
								>
									{
										c.below || ((c.nested ?? []).length > 0) ?
											<>
												{c.below}
												{(c.nested ?? []).map(f => <ChoiceControl key={f.id} feature={f} hero={props.hero} sourcebooks={props.sourcebooks} setData={c.setNestedData!} />)}
											</>
											: null
									}
								</PickedRow>
							))
						}
					</div>
					: null
			}
			{add}
			{
				ancestryPoints && model.canAdd ?
					<label className='nu-choice-extended'>
						<Switch size='small' checked={anyAncestry} onChange={setAnyAncestry} />
						<span>Offer traits from any ancestry <span className='nu-choice-extended-note'>(usually against the rules)</span></span>
					</label>
					: null
			}
			<Sheet open={!!viewed} onClose={() => setViewID(null)} eyebrow={props.feature.name} title={viewed?.name}>
				{viewed ? <div className='nu-choice-view'>{viewed.preview}</div> : null}
			</Sheet>
			<PickDialog
				open={open}
				title={model.addLabel}
				groups={model.groups ?? [ { items: model.items } ]}
				pickedIDs={model.chosen.map(c => c.id)}
				onClose={() => {
					setOpen(false);
					setReplacing(null);
				}}
			/>
		</Card>
	);
};
