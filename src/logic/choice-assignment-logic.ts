import { FeatureData, FeatureLanguageChoice, FeatureSkillChoice } from '@/models/feature';
import { FeatureType } from '@/enums/feature-type';
import { Hero } from '@/models/hero';
import { HeroLogic } from '@/logic/hero-logic';
import { LanguageType } from '@/enums/language-type';
import { SkillList } from '@/enums/skill-list';
import { Sourcebook } from '@/models/sourcebook';
import { SourcebookLogic } from '@/logic/sourcebook-logic';

export interface ChoiceSlot {
	id: string;
	// -1 means unlimited
	capacity: number;
	selected: string[];
	// Lower rank = more restricted, so it is filled first
	rank: number;
	accepts: (name: string) => boolean;
}

// One skill or language a pool can offer
export interface ChoiceItem {
	name: string;
	description: string;
	group: string;
}

/**
 * Every skill (or language) choice a hero makes when building, pooled so they can be picked from one list: the
 * choices as slots, where each comes from, everything they could take (grouped), what the hero already knows from
 * elsewhere, and what they can't take (lost skills).
 */
export interface ChoicePool {
	features: (FeatureSkillChoice | FeatureLanguageChoice)[];
	slots: ChoiceSlot[];
	sources: Record<string, string>;
	items: ChoiceItem[];
	groups: string[];
	known: string[];
	disabled: string[];
}

export class ChoiceAssignmentLogic {
	static getSkillPool = (hero: Hero, sourcebooks: Sourcebook[]): ChoicePool => {
		const features = HeroLogic.getFeatures(hero);
		const allSkills = SourcebookLogic.getSkills(sourcebooks);
		const choices = features.filter(f => (f.feature.type === FeatureType.SkillChoice) && (f.feature.data.selectAt === 'build')) as { feature: FeatureSkillChoice, source: string }[];
		const slots: ChoiceSlot[] = choices.map(f => {
			const data = f.feature.data;
			const accepts = (name: string) => {
				if (data.options.includes(name)) {
					return true;
				}
				const skill = allSkills.find(s => s.name === name);
				return !!skill && data.listOptions.includes(skill.list);
			};
			return {
				id: f.feature.id,
				capacity: data.count,
				selected: data.selected,
				rank: allSkills.filter(s => accepts(s.name)).length + data.options.filter(o => !allSkills.some(s => s.name === o)).length,
				accepts: accepts
			};
		});
		return {
			features: choices.map(f => f.feature),
			slots: slots,
			sources: Object.fromEntries(choices.map(f => [ f.feature.id, f.source ])),
			items: allSkills.filter(s => slots.some(slot => slot.accepts(s.name))).map(s => ({ name: s.name, description: s.description, group: s.list })),
			groups: [ SkillList.Crafting, SkillList.Exploration, SkillList.Interpersonal, SkillList.Intrigue, SkillList.Lore, SkillList.Custom ],
			known: features.map(f => f.feature).flatMap(f => ((f.type === FeatureType.SkillChoice) && (f.data.selectAt !== 'build')) ? f.data.selected : []),
			disabled: HeroLogic.getCancelledSkillNames(hero)
		};
	};

	static getLanguagePool = (hero: Hero, sourcebooks: Sourcebook[]): ChoicePool => {
		const features = HeroLogic.getFeatures(hero);
		const allLanguages = SourcebookLogic.getLanguages(sourcebooks);
		const choices = features.filter(f => (f.feature.type === FeatureType.LanguageChoice) && (f.feature.data.selectAt === 'build')) as { feature: FeatureLanguageChoice, source: string }[];
		const slots: ChoiceSlot[] = choices.map(f => {
			const data = f.feature.data;
			const accepts = (name: string) => {
				const language = allLanguages.find(l => l.name === name);
				return !!language && data.allowedTypes.includes(language.type);
			};
			return {
				id: f.feature.id,
				capacity: data.count,
				selected: data.selected,
				rank: allLanguages.filter(l => accepts(l.name)).length,
				accepts: accepts
			};
		});
		const known = features.map(f => f.feature).flatMap(f => {
			if (f.type === FeatureType.Language) {
				return [ f.data.language ];
			}
			if ((f.type === FeatureType.LanguageChoice) && (f.data.selectAt !== 'build')) {
				return f.data.selected;
			}
			return [];
		});
		// Granted languages are always listed, even if no choice feature could pick them
		const items: ChoiceItem[] = allLanguages
			.filter(l => known.includes(l.name) || slots.some(slot => slot.accepts(l.name)))
			.map(l => ({ name: l.name, description: l.description, group: l.type }));
		known.filter(name => !items.some(i => i.name === name)).forEach(name => items.push({ name: name, description: '', group: LanguageType.Custom }));
		return {
			features: choices.map(f => f.feature),
			slots: slots,
			sources: Object.fromEntries(choices.map(f => [ f.feature.id, f.source ])),
			items: items,
			groups: [ LanguageType.Common, LanguageType.Regional, LanguageType.Cultural, LanguageType.Dead, LanguageType.Custom ],
			known: known,
			disabled: []
		};
	};

	// The feature data changes that new selections (by slot ID, from select / deselect) make
	static getUpdates = (pool: ChoicePool, selections: Record<string, string[]>) => {
		const updates: { featureID: string, data: FeatureData }[] = [];
		pool.slots.forEach(slot => {
			const next = selections[slot.id];
			const feature = pool.features.find(f => f.id === slot.id);
			if (feature && next && ((next.length !== slot.selected.length) || next.some((n, i) => n !== slot.selected[i]))) {
				updates.push({ featureID: slot.id, data: { ...feature.data, selected: next } });
			}
		});
		return updates;
	};

	static hasSpace = (slot: ChoiceSlot, selected: string[]) => {
		return slot.capacity === -1 || selected.length < slot.capacity;
	};

	// Returns the new selections (by slot ID) after adding `name`, or null if it can't be placed anywhere.
	// Prefers the most restricted slot which has space; if every suitable slot is full,
	// it tries to move existing selections to other slots to make room.
	static select = (slots: ChoiceSlot[], name: string): Record<string, string[]> | null => {
		const ordered = [ ...slots ].sort((a, b) => a.rank - b.rank);
		const current: Record<string, string[]> = {};
		ordered.forEach(s => current[s.id] = [ ...s.selected ]);

		if (ordered.some(s => current[s.id].includes(name))) {
			return null;
		}

		const place = (skill: string, visited: Set<string>): boolean => {
			const candidates = ordered.filter(s => s.accepts(skill) && !visited.has(s.id));

			const free = candidates.find(s => ChoiceAssignmentLogic.hasSpace(s, current[s.id]));
			if (free) {
				current[free.id].push(skill);
				return true;
			}

			for (const slot of candidates) {
				visited.add(slot.id);
				for (const other of [ ...current[slot.id] ]) {
					if (!slot.accepts(other)) {
						continue;
					}
					current[slot.id] = current[slot.id].filter(o => o !== other);
					if (place(other, visited)) {
						current[slot.id].push(skill);
						return true;
					}
					current[slot.id].push(other);
				}
			}

			return false;
		};

		return place(name, new Set<string>()) ? current : null;
	};

	// Removes `name`, then reassigns every remaining selection from scratch so that
	// restricted slots are used first and the flexible slots stay as free as possible.
	static deselect = (slots: ChoiceSlot[], name: string): Record<string, string[]> => {
		const remaining = slots.flatMap(s => s.selected).filter(n => n !== name);
		const acceptCount = (n: string) => slots.filter(s => s.accepts(n)).length;
		// Most constrained selections are placed first
		const ordered = [ ...remaining ].sort((a, b) => acceptCount(a) - acceptCount(b));

		let current: Record<string, string[]> = {};
		slots.forEach(s => current[s.id] = []);

		ordered.forEach(n => {
			const placed = ChoiceAssignmentLogic.select(slots.map(s => ({ ...s, selected: current[s.id] })), n);
			if (placed) {
				current = placed;
			} else {
				// Can't be re-placed (e.g. a custom entry), so keep it where it was
				const original = slots.find(s => s.selected.includes(n));
				if (original) {
					current[original.id].push(n);
				}
			}
		});

		return current;
	};
}
