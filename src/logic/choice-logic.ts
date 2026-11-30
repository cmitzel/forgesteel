import { Feature, FeatureAncestryFeatureChoiceData, FeatureChoiceData, FeatureClassAbilityData, FeatureDomainData, FeatureDomainFeatureData, FeatureItemChoiceData, FeatureKitData, FeatureLanguageChoiceData, FeaturePerkData, FeatureSkillCancelChoiceData, FeatureSkillChoiceData, FeatureTaggedFeatureChoiceData } from '@/models/feature';
import { Ancestry } from '@/models/ancestry';
import { Characteristic } from '@/enums/characteristic';
import { Collections } from '@/utils/collections';
import { CreatureLogic } from '@/logic/creature-logic';
import { Domain } from '@/models/domain';
import { FactoryLogic } from '@/logic/factory-logic';
import { FeatureLogic } from '@/logic/feature-logic';
import { FeatureType } from '@/enums/feature-type';
import { Hero } from '@/models/hero';
import { HeroLogic } from '@/logic/hero-logic';
import { ImbuedItemData } from '@/data/items/imbued-item-data';
import { ItemType } from '@/enums/item-type';
import { Project } from '@/models/project';
import { Sourcebook } from '@/models/sourcebook';
import { SourcebookLogic } from '@/logic/sourcebook-logic';
import { Utils } from '@/utils/utils';

/**
 * What a choice feature can offer a hero: the options still open to them, sorted by name. Shared by the classic
 * choice panels and the new UI's choice controls, so both offer the same things.
 */
export class ChoiceLogic {
	// Skills from the feature's named skills and lists, less the ones the hero has or has lost (never learned again)
	static getSkillOptions = (data: FeatureSkillChoiceData, hero: Hero, sourcebooks: Sourcebook[]) => {
		const current = [ ...HeroLogic.getSkills(hero, sourcebooks).map(s => s.name), ...HeroLogic.getCancelledSkillNames(hero) ];
		const skills = SourcebookLogic.getSkills(sourcebooks)
			.filter(skill => data.options.includes(skill.name) || data.listOptions.includes(skill.list))
			.filter(skill => !current.includes(skill.name));
		return Collections.sort(Collections.distinct(skills, s => s.name), s => s.name);
	};

	// Languages from the feature's named languages (or else its language types), less the ones the hero speaks
	static getLanguageOptions = (data: FeatureLanguageChoiceData, hero: Hero, sourcebooks: Sourcebook[]) => {
		const current = HeroLogic.getLanguages(hero, sourcebooks).map(l => l.name);
		const languages = SourcebookLogic.getLanguages(sourcebooks)
			.filter(l => !current.includes(l.name))
			.filter(l => (data.options.length > 0) ? data.options.includes(l.name) : data.allowedTypes.includes(l.type));
		return Collections.sort(Collections.distinct(languages, l => l.name), l => l.name);
	};

	// Perks from the feature's lists, less the ones the hero already has
	static getPerkOptions = (data: FeaturePerkData, hero: Hero, sourcebooks: Sourcebook[]) => {
		const current = HeroLogic.getFeatures(hero)
			.map(f => f.feature)
			.filter(f => f.type === FeatureType.Perk)
			.flatMap(f => f.data.selected)
			.map(p => p.id);
		const perks = SourcebookLogic.getPerks(sourcebooks)
			.filter(p => data.lists.includes(p.list))
			.filter(p => !current.includes(p.id));
		return Collections.sort(perks, p => p.name);
	};

	// Kits of the feature's types (standard kits when it names none), less the ones the hero has
	static getKitOptions = (data: FeatureKitData, hero: Hero, sourcebooks: Sourcebook[]) => {
		const current = HeroLogic.getKits(hero).map(k => k.id);
		const types = data.types.length > 0 ? data.types : [ '' ];
		const kits = SourcebookLogic.getKits(sourcebooks)
			.filter(k => types.includes(k.type))
			.filter(k => !current.includes(k.id));
		return Collections.sort(kits, k => k.name);
	};

	/**
	 * The class the abilities come from (the hero's, or another class the feature names), every ability the feature
	 * draws from (so an earlier pick can still be shown and removed if the rules changed), and the ones the hero can
	 * pick now (not ones they already have). Null when there's no class.
	 */
	static getClassAbilityOptions = (data: FeatureClassAbilityData, hero: Hero, sourcebooks: Sourcebook[]) => {
		const heroClass = data.classID ? (SourcebookLogic.getClasses(sourcebooks).find(c => c.id === data.classID) || null) : hero.class;
		if (!heroClass) {
			return null;
		}
		const current = HeroLogic.getAbilities(hero, sourcebooks, []).map(a => a.ability.id);
		const options = SourcebookLogic.getClassAbilityOptions(heroClass, data).filter(a => !current.includes(a.id));
		return {
			heroClass: heroClass,
			source: SourcebookLogic.getClassAbilitySource(heroClass, data),
			options: Collections.sort(Collections.distinct(options, a => a.name), a => a.name)
		};
	};

	/**
	 * A choice of features: every option (with a former ancestry's options standing in for "a former ancestry's
	 * trait", and, if asked, every ancestry's purchasable traits), the points to spend and left, whether options cost
	 * different amounts, and the options the hero can still afford and hasn't picked.
	 */
	static getFeatureOptions = (data: FeatureChoiceData, hero: Hero, sourcebooks: Sourcebook[], anyAncestry: boolean = false) => {
		let all = [ ...data.options ];
		if ((data.count === 'ancestry') && anyAncestry) {
			all = sourcebooks
				.flatMap(sb => sb.ancestries)
				.flatMap(a => a.features)
				.filter(f => f.type === FeatureType.Choice)
				.filter(f => f.data.count === 'ancestry')
				.flatMap(f => f.data.options);
		}
		if (all.some(opt => opt.feature.type === FeatureType.AncestryFeatureChoice)) {
			all = all.filter(opt => opt.feature.type !== FeatureType.AncestryFeatureChoice);
			all.push(...HeroLogic.getFormerAncestries(hero)
				.flatMap(a => a.features)
				.filter(f => f.type === FeatureType.Choice)
				.flatMap(f => f.data.options)
				.filter(opt => opt.feature.type !== FeatureType.AncestryFeatureChoice));
		}
		all = Collections.distinct(all, opt => opt.feature.id);

		const selectedIDs = data.selected.map(f => f.id);
		const pointsUsed = Collections.sum(selectedIDs, id => all.find(o => o.feature.id === id)?.value ?? 0);
		const pointsMax = data.count === 'ancestry' ? HeroLogic.getAncestryPoints(hero) : data.count;
		const pointsLeft = pointsMax - pointsUsed;
		const showCosts = data.options.some(opt => opt.value > 1);
		const available = all
			.filter(opt => !selectedIDs.includes(opt.feature.id))
			.filter(opt => !showCosts || (opt.value <= pointsLeft));

		return {
			all: all,
			available: Collections.sort(available, opt => opt.feature.name),
			pointsMax: pointsMax,
			pointsLeft: pointsLeft,
			showCosts: showCosts,
			costOf: (feature: Feature) => all.find(o => o.feature.id === feature.id)?.value ?? 0
		};
	};

	// Any ancestry
	static getAncestryOptions = (sourcebooks: Sourcebook[]) => Collections.sort(SourcebookLogic.getAncestries(sourcebooks), a => a.name);

	/**
	 * Purchasable traits of the given value from the feature's ancestries (a named one, or the hero's current and / or
	 * former ancestries), and which of them the hero has from elsewhere (so can't take here).
	 */
	static getAncestryFeatureOptions = (data: FeatureAncestryFeatureChoiceData, featureID: string, hero: Hero, sourcebooks: Sourcebook[]) => {
		const current = HeroLogic.getFeatures(hero).map(f => f.feature).filter(f => f.id !== featureID).map(f => f.id);
		const ancestries: Ancestry[] = [];
		if (data.source.customID) {
			const custom = SourcebookLogic.getAncestries(sourcebooks).find(a => a.id === data.source.customID);
			if (custom) {
				ancestries.push(custom);
			}
		} else {
			if (data.source.current && hero.ancestry) {
				ancestries.push(hero.ancestry);
			}
			if (data.source.former) {
				ancestries.push(...HeroLogic.getFormerAncestries(hero));
			}
		}
		const features = ancestries
			.flatMap(a => a.features)
			.filter(f => f.type === FeatureType.Choice)
			.flatMap(f => f.data.options)
			.filter(opt => opt.value === data.value)
			.filter(opt => opt.feature.type !== FeatureType.AncestryFeatureChoice)
			.map(opt => opt.feature);
		return {
			options: Collections.sort(features, f => f.name),
			takenIDs: features.filter(f => current.includes(f.id)).map(f => f.id)
		};
	};

	// Complications the hero doesn't have (taking one twice would make its features collide)
	static getComplicationOptions = (hero: Hero, sourcebooks: Sourcebook[]) => {
		const current = HeroLogic.getComplications(hero).map(c => c.id);
		return Collections.sort(SourcebookLogic.getComplications(sourcebooks).filter(c => !current.includes(c.id)), c => c.name);
	};

	// Any domain
	static getDomainOptions = (sourcebooks: Sourcebook[]) => Collections.sort(SourcebookLogic.getDomains(sourcebooks), d => d.name);

	/**
	 * A domain as a hero takes it through this feature: a copy with only the feature's levels, and its features using
	 * the feature's characteristic in place of Intuition.
	 */
	static getDomainAsPicked = (domain: Domain, data: FeatureDomainData) => {
		const copy = Utils.copy(domain);
		copy.featuresByLevel = copy.featuresByLevel.filter(lvl => data.levels.includes(lvl.level));
		[ ...copy.defaultFeatures, ...copy.featuresByLevel.flatMap(lvl => lvl.features) ]
			.forEach(f => FeatureLogic.switchFeatureCharacteristic(f, Characteristic.Intuition, data.characteristic));
		return copy;
	};

	// The features at the feature's level from the hero's domains (none until a domain is chosen)
	static getDomainFeatureOptions = (data: FeatureDomainFeatureData, hero: Hero) => HeroLogic.getDomains(hero)
		.flatMap(d => d.featuresByLevel.filter(lvl => lvl.level === data.level).flatMap(lvl => lvl.features));

	// Items of the feature's types (imbued items included) the hero can use, by name
	static getItemOptions = (data: FeatureItemChoiceData, hero: Hero, sourcebooks: Sourcebook[]) => {
		const items = [ ...SourcebookLogic.getItems(sourcebooks), ImbuedItemData.imbuedArmor, ImbuedItemData.imbuedImplement, ImbuedItemData.imbuedWeapon ]
			.filter(item => data.types.includes(item.type))
			.filter(item => HeroLogic.canUseItem(hero, item));
		return Collections.sort(items, i => i.name);
	};

	// Skills to give up: the hero's (or any, if the feature allows), less ones already given up
	static getSkillCancelOptions = (data: FeatureSkillCancelChoiceData, hero: Hero, sourcebooks: Sourcebook[]) => {
		const cancelled = HeroLogic.getCancelledSkillNames(hero);
		const skills = (data.knownSkillsOnly ? HeroLogic.getSkills(hero, sourcebooks) : SourcebookLogic.getSkills(sourcebooks))
			.filter(skill => !cancelled.includes(skill.name));
		return Collections.sort(Collections.distinct(skills, s => s.name), s => s.name);
	};

	// The hero's features with the feature's tag, and which of them another choice with the same tag has taken
	static getTaggedFeatureOptions = (data: FeatureTaggedFeatureChoiceData, featureID: string, hero: Hero) => {
		const features = HeroLogic.getFeatures(hero).map(f => f.feature);
		const taken = features
			.filter(f => f.id !== featureID)
			.filter(f => (f.type === FeatureType.TaggedFeatureChoice) && (f.data.tag === data.tag))
			.flatMap(f => f.type === FeatureType.TaggedFeatureChoice ? f.data.selected : [])
			.map(f => f.id);
		const tagged = features.filter(f => (f.type === FeatureType.TaggedFeature) && (f.data.tag === data.tag));
		return {
			options: Collections.sort(tagged, f => f.name),
			takenIDs: tagged.filter(f => taken.includes(f.id)).map(f => f.id)
		};
	};

	// Titles up to the hero's echelon that they don't have, by echelon then name
	// The kinds of item a hero can carry as treasure (not the kit's weapons and armor)
	static inventoryItemTypes = [
		ItemType.Artifact,
		ItemType.Consumable1st,
		ItemType.Consumable2nd,
		ItemType.Consumable3rd,
		ItemType.Consumable4th,
		ItemType.ImbuedArmor,
		ItemType.ImbuedImplement,
		ItemType.ImbuedWeapon,
		ItemType.Leveled,
		ItemType.LeveledArmor,
		ItemType.LeveledImplement,
		ItemType.LeveledWeapon,
		ItemType.Trinket1st,
		ItemType.Trinket2nd,
		ItemType.Trinket3rd,
		ItemType.Trinket4th
	];

	// Projects a hero could start: a custom one first, then the sourcebooks' own and the crafting of their items and imbuements
	static getProjectOptions = (sourcebooks: Sourcebook[]): Project[] => {
		return [
			FactoryLogic.createProject({ name: 'Custom Project', isCustom: true }),
			...SourcebookLogic.getProjects(sourcebooks, true, true)
		];
	};

	static getTitleOptions = (hero: Hero, sourcebooks: Sourcebook[]) => {
		const echelon = CreatureLogic.getEchelon(hero.class ? hero.class.level : 1);
		const current = HeroLogic.getTitles(hero).map(t => t.id);
		const titles = SourcebookLogic.getTitles(sourcebooks)
			.filter(t => t.echelon <= echelon)
			.filter(t => !current.includes(t.id));
		return Collections.sort(titles, t => `${t.echelon} ${t.name}`);
	};
}
