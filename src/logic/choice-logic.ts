import { Feature, FeatureChoiceData, FeatureClassAbilityData, FeatureKitData, FeatureLanguageChoiceData, FeaturePerkData, FeatureSkillChoiceData } from '@/models/feature';
import { Collections } from '@/utils/collections';
import { FeatureType } from '@/enums/feature-type';
import { Hero } from '@/models/hero';
import { HeroLogic } from '@/logic/hero-logic';
import { Sourcebook } from '@/models/sourcebook';
import { SourcebookLogic } from '@/logic/sourcebook-logic';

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
}
