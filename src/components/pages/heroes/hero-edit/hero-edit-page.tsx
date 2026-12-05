import { Alert, Button, Modal, Segmented, Select, Space } from 'antd';
import { AppFooter, FooterParams } from '@/components/panels/app-footer/app-footer';
import { CloseOutlined, SaveOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { CultureData, EnvironmentData, OrganizationData, UpbringingData } from '@/data/culture-data';
import { EditFolderButton, EditPortrait, EditableName } from '@/components/panels/new-ui/hero-edit/edit-identity';
import { Feature, FeatureClassAbilityData, FeatureData } from '@/models/feature';
import { Hero, HeroEditTab } from '@/models/hero';
import { HeroLogic, RandomizeCategory } from '@/logic/hero-logic';
import { useEffect, useMemo, useState } from 'react';
import { useHeroes, useOptions } from '@/contexts/data-context';
import { Ancestry } from '@/models/ancestry';
import { AncestrySection } from '@/components/pages/heroes/hero-edit/ancestry-section/ancestry-section';
import { AppHeader } from '@/components/panels/app-header/app-header';
import { ButtonGroup } from '@/components/controls/button-group/button-group';
import { Career } from '@/models/career';
import { CareerSection } from '@/components/pages/heroes/hero-edit/career-section/career-section';
import { Characteristic } from '@/enums/characteristic';
import { ClassSection } from '@/components/pages/heroes/hero-edit/class-section/class-section';
import { Collections } from '@/utils/collections';
import { Complication } from '@/models/complication';
import { ComplicationSection } from '@/components/pages/heroes/hero-edit/complication-section/complication-section';
import { Culture } from '@/models/culture';
import { CultureSection } from '@/components/pages/heroes/hero-edit/culture-section/culture-section';
import { CustomizationLogic } from '@/logic/customization-logic';
import { DetailsSection } from '@/components/pages/heroes/hero-edit/details-section/details-section';
import { EditSheet } from '@/components/panels/new-ui/hero-edit/edit-sheet';
import { EditStatus } from '@/components/panels/new-ui/hero-edit/edit-marks';
import { Element } from '@/models/element';
import { ErrorBoundary } from '@/components/controls/error-boundary/error-boundary';
import { ExtensionLogic } from '@/logic/extension-logic';
import { FeatureLogic } from '@/logic/feature-logic';
import { FeatureType } from '@/enums/feature-type';
import { Format } from '@/utils/format';
import { HeroClass } from '@/models/class';
import { HeroDraftLogic } from '@/logic/hero-draft-logic';
import { HeroIdentityLine } from '@/components/panels/new-ui/hero-identity/hero-identity';
import { HeroState } from '@/models/hero-state';
import { HeroUpdateLogic } from '@/logic/update/hero-update-logic';
import { PageState } from '@/enums/page-state';
import { PageToolbar } from '@/components/panels/new-ui/page-toolbar/page-toolbar';
import { Pregen } from '@/models/pregen';
import { PregenLogic } from '@/logic/pregen-logic';
import { SearchBox } from '@/components/controls/text-input/text-input';
import { Sheet } from '@/components/controls/new-ui/sheet/sheet';
import { SkillsLanguagesSection } from '@/components/pages/heroes/hero-edit/skills-languages-section/skills-languages-section';
import { Sourcebook } from '@/models/sourcebook';
import { SourcebookLogic } from '@/logic/sourcebook-logic';
import { StartSection } from '@/components/pages/heroes/hero-edit/start-section/start-section';
import { SubClass } from '@/models/subclass';
import { TutorialMode } from '@/enums/tutorial-mode';
import { Utils } from '@/utils/utils';
import { useIsSmall } from '@/hooks/use-is-small';
import { useLayout } from '@/hooks/use-layout';
import { useNavigation } from '@/hooks/use-navigation';
import { useNewUI } from '@/hooks/use-new-ui';
import { usePageChrome } from '@/components/main/new-ui/page-chrome-context';
import { useParams } from 'react-router';
import { useTitle } from '@/hooks/use-title';

import './hero-edit-page.scss';

interface Props {
	sourcebooks: Sourcebook[];
	params: FooterParams;
	saveChanges: (hero: Hero, then?: () => void) => void;
	importSourcebook: (sourcebook: Sourcebook) => void;
}

// The classic editor's eight tabs, so a new UI URL still opens there
const toClassicTab = (tab: HeroEditTab): HeroEditTab => {
	switch (tab) {
		case 'background':
			return 'culture';
		case 'finish':
			return 'selections';
		// New-UI sections the classic editor doesn't have (it edits these from the hero view)
		case 'titles':
		case 'treasures':
		case 'projects':
		case 'customizations':
			return 'details';
		default:
			return tab;
	}
};

/**
 * The editor for the hero in the URL. Its working copy is taken when it opens, so another hero's URL opens a fresh
 * editor (keyed by the hero) rather than keeping the first hero's copy.
 */
export const HeroEditPage = (props: Props) => {
	const { heroID } = useParams<{ heroID: string }>();
	const heroes = useHeroes();
	const newUI = useNewUI();

	// A link to a hero that isn't loaded (deleted, or only on another device or data source) says so, as the hero view does
	if (!heroes.some(h => h.id === heroID) && !HeroDraftLogic.isDraft(heroID)) {
		return (
			<div className='hero-edit-page'>
				{newUI ? <PageToolbar eyebrow='Heroes' title='Hero Builder' /> : <AppHeader subheader='Hero Builder' />}
				<ErrorBoundary>
					<div className='hero-edit-page-content'>
						<Alert
							type='warning'
							showIcon={true}
							title='This hero could not be found. It may have been deleted, or the link points to a hero that only exists on another device.'
						/>
					</div>
				</ErrorBoundary>
				<AppFooter
					page='heroes'
					hero={null}
					params={props.params}
				/>
			</div>
		);
	}

	return <HeroEditor key={heroID} {...props} />;
};

const HeroEditor = (props: Props) => {
	const isSmall = useIsSmall();
	const options = useOptions();
	const heroes = useHeroes();
	const navigation = useNavigation();
	const newUI = useNewUI();
	const { heroID, page: urlPage } = useParams<{ heroID: string; page: HeroEditTab }>();
	// The classic editor's tabs. The new UI's sheet reads the URL page itself, so its old part URLs still open the right place
	const page: HeroEditTab = toClassicTab(urlPage!);
	// A new hero (new UI) is a draft until it's saved: it isn't in the hero list yet
	const isDraft = useMemo(() => HeroDraftLogic.isDraft(heroID), [ heroID ]);
	const originalHero = useMemo(() => heroes.find(h => h.id === heroID) ?? HeroDraftLogic.get(heroID)!, [ heroID, heroes ]);
	const [ hero, setHero ] = useState<Hero>(Utils.copy(originalHero));
	// A hero with nothing picked when the editor opened is being created rather than edited
	// On phones the portrait, name and folder sit at the top of the sheet, to keep the top of the screen clear
	const phone = useLayout() === 'compact';
	const isNewHero = isDraft || (!originalHero.name && !originalHero.ancestry && !originalHero.culture && !originalHero.career && !originalHero.class);
	const [ dirty, setDirty ] = useState<boolean>(false);
	const [ searchTerm, setSearchTerm ] = useState<string>('');
	useTitle('Hero Builder');

	// The hero's own sourcebooks, with the extensions the hero has approved applied - so every picker offers the extended options.
	// Keyed on the IDs themselves rather than the arrays, which are new every time the hero is copied
	const sourcebookKey = hero.sourcebookIDs.join('|');
	const extensionKey = (hero.extensionIDs || []).join('|');
	const heroSourcebooks = useMemo(
		() => ExtensionLogic.getHeroSourcebooks(hero, props.sourcebooks),
		// eslint-disable-next-line react-hooks/exhaustive-deps
		[ props.sourcebooks, sourcebookKey, extensionKey ]
	);

	// Every feature the class gives at the hero's level, including the selected subclasses'
	const getClassFeatures = (heroClass: HeroClass) => {
		const level = heroClass.level;
		const features: Feature[] = [];
		heroClass.featuresByLevel
			.filter(lvl => lvl.level <= level)
			.forEach(lvl => features.push(...lvl.features));
		heroClass.subclasses
			.filter(sc => sc.selected)
			.forEach(sc => {
				sc.featuresByLevel
					.filter(lvl => lvl.level <= level)
					.forEach(lvl => features.push(...lvl.features));
			});
		return features;
	};

	const countUnchosen = (features: Feature[]) => features.filter(f => FeatureLogic.isChoice(f) && !FeatureLogic.isChosen(f, hero, heroSourcebooks)).length;

	// The skill and language choices made when the hero is built, which Finish (and the classic Selections tab) asks for
	const getSelectionChoices = () => {
		return HeroLogic.getFeatures(hero)
			.map(f => f.feature)
			.filter(f => f.type === FeatureType.SkillChoice || f.type === FeatureType.LanguageChoice)
			.filter(f => f.data.selectAt === 'build');
	};

	const getPageState = (page: HeroEditTab): PageState => {
		switch (page) {
			case 'start':
				return PageState.Blank;
			case 'ancestry':
				if (hero.ancestry) {
					return hero.ancestry.features.filter(f => FeatureLogic.isChoice(f)).filter(f => !FeatureLogic.isChosen(f, hero, heroSourcebooks)).length > 0 ? PageState.InProgress : PageState.Completed;
				} else {
					return PageState.NotStarted;
				}
			case 'culture':
				if (hero.culture) {
					if (!hero.culture.environment || !hero.culture.organization || !hero.culture.upbringing) {
						return PageState.InProgress;
					}
					const features: Feature[] = [];
					if (hero.culture.language) {
						features.push(hero.culture.language);
					}
					if (hero.culture.environment) {
						features.push(hero.culture.environment);
					}
					if (hero.culture.organization) {
						features.push(hero.culture.organization);
					}
					if (hero.culture.upbringing) {
						features.push(hero.culture.upbringing);
					}
					return features.filter(f => FeatureLogic.isChoice(f)).filter(f => !FeatureLogic.isChosen(f, hero, heroSourcebooks)).length > 0 ? PageState.InProgress : PageState.Completed;
				} else {
					return PageState.NotStarted;
				}
			case 'career':
				if (hero.career) {
					return hero.career.features.filter(f => FeatureLogic.isChoice(f)).filter(f => !FeatureLogic.isChosen(f, hero, heroSourcebooks)).length > 0 || !hero.career.incitingIncidents.selected ? PageState.InProgress : PageState.Completed;
				} else {
					return PageState.NotStarted;
				}
			case 'class':
				if (hero.class) {
					if (hero.class.characteristics.every(ch => ch.value === 0)) {
						return PageState.InProgress;
					}
					if (hero.class.subclasses.filter(sc => sc.selected).length < hero.class.subclassCount) {
						return PageState.InProgress;
					}
					return countUnchosen(getClassFeatures(hero.class)) > 0 ? PageState.InProgress : PageState.Completed;
				} else {
					return PageState.NotStarted;
				}
			case 'complication':
				if (hero.complication) {
					return hero.complication.features.filter(f => FeatureLogic.isChoice(f)).filter(f => !FeatureLogic.isChosen(f, hero, heroSourcebooks)).length > 0 ? PageState.InProgress : PageState.Completed;
				} else {
					return PageState.Optional;
				}
			case 'selections': {
				const choices = getSelectionChoices();
				if (choices.length === 0) {
					return PageState.Optional;
				}
				return choices.every(f => FeatureLogic.isChosen(f, hero, heroSourcebooks)) ? PageState.Completed : PageState.InProgress;
			}
			case 'titles':
			case 'treasures':
			case 'projects':
				// New-UI sections with nothing to finish
				return PageState.Completed;
			case 'customizations':
				return countUnchosen(CustomizationLogic.getCustomizations(hero)) > 0 ? PageState.InProgress : PageState.Completed;
			case 'details':
				if (hero.name) {
					return PageState.Completed;
				} else {
					return PageState.NotStarted;
				}
			case 'background':
				if (!hero.culture && !hero.career) {
					return PageState.NotStarted;
				}
				return getPageState('culture') === PageState.Completed && getPageState('career') === PageState.Completed ? PageState.Completed : PageState.InProgress;
			case 'finish':
				return getPageState('selections');
		}
	};

	// How many choices the step still needs: each unmet requirement and each unchosen choice counts 1
	const getOpenChoices = (tab: HeroEditTab): number => {
		switch (tab) {
			case 'start':
			case 'details':
			case 'titles':
			case 'treasures':
			case 'projects':
				return 0;
			case 'customizations':
				return countUnchosen(CustomizationLogic.getCustomizations(hero));
			case 'ancestry':
				return hero.ancestry ? countUnchosen(hero.ancestry.features) : 0;
			case 'culture': {
				if (!hero.culture) {
					return 0;
				}
				const missing = [ hero.culture.environment, hero.culture.organization, hero.culture.upbringing ].filter(f => !f).length;
				const features = [ hero.culture.language, hero.culture.environment, hero.culture.organization, hero.culture.upbringing ].filter((f): f is Feature => !!f);
				return missing + countUnchosen(features);
			}
			case 'career':
				if (!hero.career) {
					return 0;
				}
				return countUnchosen(hero.career.features) + (hero.career.incitingIncidents.selected ? 0 : 1);
			case 'class': {
				if (!hero.class) {
					return 0;
				}
				const characteristics = hero.class.characteristics.every(ch => ch.value === 0) ? 1 : 0;
				const subclasses = Math.max(0, hero.class.subclassCount - hero.class.subclasses.filter(sc => sc.selected).length);
				return characteristics + subclasses + countUnchosen(getClassFeatures(hero.class));
			}
			case 'complication':
				return hero.complication ? countUnchosen(hero.complication.features) : 0;
			case 'selections':
				return countUnchosen(getSelectionChoices());
			case 'background':
				return getOpenChoices('culture') + getOpenChoices('career');
			case 'finish':
				return getOpenChoices('selections');
		}
	};

	// The mark and open count for a section, part or class level, by the sheet's key
	const getStatus = (key: string): EditStatus => {
		const level = /^level-(\d+)$/.exec(key);
		if (level) {
			if (!hero.class) {
				return { state: PageState.NotStarted, open: 0 };
			}
			const n = Number(level[1]);
			const open = countUnchosen(FeatureLogic.getFeaturesFromClass(hero.class, hero.class.level, TutorialMode.Complete).filter(f => f.level === n).map(f => f.feature));
			return { state: open > 0 ? PageState.InProgress : PageState.Completed, open };
		}
		switch (key) {
			case 'class-basics': {
				if (!hero.class) {
					return { state: PageState.NotStarted, open: 0 };
				}
				const characteristics = hero.class.characteristics.every(ch => ch.value === 0) ? 1 : 0;
				const subclasses = Math.max(0, hero.class.subclassCount - hero.class.subclasses.filter(sc => sc.selected).length);
				const open = characteristics + subclasses;
				return { state: open > 0 ? PageState.InProgress : PageState.Completed, open };
			}
			case 'general':
			case 'hero':
				return { state: PageState.Blank, open: 0 };
			case 'customizations': {
				// Marked only while a customization's choice is open
				const open = getOpenChoices('customizations');
				return { state: open > 0 ? PageState.InProgress : PageState.Blank, open };
			}
			case 'skills':
				return { state: getPageState('selections'), open: getOpenChoices('selections') };
		}
		return { state: getPageState(key as HeroEditTab), open: getOpenChoices(key as HeroEditTab) };
	};

	const clearRedundantSelections = (hero: Hero, features: Feature[]) => {
		const sourcebooks = heroSourcebooks;
		const knownLanguages = HeroLogic.getLanguages(hero, sourcebooks).map(language => language.name);
		// Cancelled skills can never be learned again, so they count as 'known' for this purpose
		const knownSkills = [
			...HeroLogic.getSkills(hero, sourcebooks).map(skill => skill.name),
			...HeroLogic.getCancelledSkillNames(hero)
		];
		features.forEach(feature => {
			switch (feature.type) {
				case FeatureType.LanguageChoice:
					feature.data.selected = feature.data.selected.filter(language => !knownLanguages.includes(language));
					break;
				case FeatureType.SkillChoice:
					feature.data.selected = feature.data.selected.filter(skill => !knownSkills.includes(skill));
					break;
			};
		});
	};

	const setAncestry = (ancestry: Ancestry | null) => {
		const ancestryCopy = Utils.copy(ancestry) as Ancestry | null;
		if (ancestryCopy) {
			clearRedundantSelections(hero, ancestryCopy.features);
		}
		const heroCopy = Utils.copy(hero);
		heroCopy.ancestry = ancestryCopy;
		setHero(heroCopy);
		setDirty(true);
	};

	const setCulture = (culture: Culture | null) => {
		const cultureCopy = Utils.copy(culture) as Culture | null;
		if (cultureCopy) {
			const features: Feature[] = [ cultureCopy.language ];
			if (cultureCopy.environment) {
				features.push(cultureCopy.environment);
			}
			if (cultureCopy.organization) {
				features.push(cultureCopy.organization);
			}
			if (cultureCopy.upbringing) {
				features.push(cultureCopy.upbringing);
			}
			clearRedundantSelections(hero, features);
		}
		const heroCopy = Utils.copy(hero);
		heroCopy.culture = cultureCopy;
		setHero(heroCopy);
		setDirty(true);
	};

	const setEnvironment = (id: string | null) => {
		const heroCopy = Utils.copy(hero);
		if (heroCopy.culture) {
			const env = EnvironmentData.getEnvironments().find(e => e.id === id);
			if (env) {
				const envCopy = Utils.copy(env) as Feature;
				heroCopy.culture.environment = envCopy;
			} else {
				heroCopy.culture.environment = null;
			}
		}
		setHero(heroCopy);
		setDirty(true);
	};

	const setOrganization = (id: string | null) => {
		const heroCopy = Utils.copy(hero);
		if (heroCopy.culture) {
			const org = OrganizationData.getOrganizations().find(o => o.id === id);
			if (org) {
				const orgCopy = Utils.copy(org) as Feature;
				heroCopy.culture.organization = orgCopy;
			} else {
				heroCopy.culture.organization = null;
			}
		}
		setHero(heroCopy);
		setDirty(true);
	};

	const setUpbringing = (id: string | null) => {
		const heroCopy = Utils.copy(hero);
		if (heroCopy.culture) {
			const ub = UpbringingData.getUpbringings().find(u => u.id === id);
			if (ub) {
				const ubCopy = Utils.copy(ub) as Feature;
				heroCopy.culture.upbringing = ubCopy;
			} else {
				heroCopy.culture.upbringing = null;
			}
		}
		setHero(heroCopy);
		setDirty(true);
	};

	const setCareer = (career: Career | null) => {
		const careerCopy = Utils.copy(career) as Career | null;
		if (careerCopy) {
			clearRedundantSelections(hero, careerCopy.features);
		}
		const heroCopy = Utils.copy(hero);
		heroCopy.career = careerCopy;
		setHero(heroCopy);
		setDirty(true);
	};

	const setIncitingIncident = (value: Element | null) => {
		const heroCopy = Utils.copy(hero);
		if (heroCopy.career) {
			heroCopy.career.incitingIncidents.selected = value;
		}
		setHero(heroCopy);
		setDirty(true);
	};

	const setClass = (heroClass: HeroClass | null) => {
		const classCopy = Utils.copy(heroClass) as HeroClass | null;
		if (classCopy) {
			if (classCopy.primaryCharacteristicsOptions.length === 1) {
				classCopy.primaryCharacteristics = classCopy.primaryCharacteristicsOptions[0];
			}
			classCopy.characteristics.forEach(ch => ch.value = 0);
			clearRedundantSelections(hero, classCopy.featuresByLevel.flatMap(byLevel => byLevel.features));
		}
		const heroCopy = Utils.copy(hero);
		heroCopy.class = classCopy;
		setHero(heroCopy);
		setDirty(true);
	};

	const setLevel = (level: number) => {
		const heroCopy = Utils.copy(hero);
		HeroLogic.setLevel(heroCopy, options, level);
		setHero(heroCopy);
		setDirty(true);
	};

	const setPrimaryCharacteristics = (characteristics: Characteristic[]) => {
		const heroCopy = Utils.copy(hero);
		if (heroCopy.class) {
			heroCopy.class.primaryCharacteristics = characteristics;
			heroCopy.class.characteristics.forEach(ch => ch.value = 0);
		}
		setHero(heroCopy);
		setDirty(true);
	};

	const setCharacteristics = (array: { characteristic: Characteristic, value: number }[], primary?: Characteristic[]) => {
		const heroCopy = Utils.copy(hero);
		if (heroCopy.class) {
			if (primary) {
				heroCopy.class.primaryCharacteristics = primary;
			}
			heroCopy.class.characteristics = array;
		}
		setHero(heroCopy);
		setDirty(true);
	};

	const addSubclassTo = (heroCopy: Hero, subclass: SubClass) => {
		if (heroCopy.class) {
			let selected = heroCopy.class.subclasses.find(sc => sc.id === subclass.id);
			if (!selected) {
				// This is a subclass from somewhere else
				selected = Utils.copy(subclass);
				heroCopy.class.subclasses.push(selected);
			}
			selected.selected = true;
			clearRedundantSelections(hero, selected.featuresByLevel.flatMap(byLevel => byLevel.features));
		}
	};

	const removeSubclassFrom = (heroCopy: Hero, subclassID: string) => {
		if (heroCopy.class) {
			heroCopy.class.subclasses.filter(sc => sc.id === subclassID).forEach(sc => sc.selected = false);

			// Remove any abilities that come from this subclass
			const subclass = heroCopy.class.subclasses.find(sc => sc.id === subclassID);
			if (subclass) {
				const abilityIDs = subclass.abilities.map(a => a.id);
				HeroLogic.getFeatures(heroCopy)
					.filter(f => f.feature.type === FeatureType.ClassAbility)
					.forEach(f => {
						const data = f.feature.data as FeatureClassAbilityData;
						data.selectedIDs = data.selectedIDs.filter(id => !abilityIDs.includes(id));
					});
			}
		}
	};

	const addSubclass = (subclass: SubClass) => {
		const heroCopy = Utils.copy(hero);
		addSubclassTo(heroCopy, subclass);
		setHero(heroCopy);
		setDirty(true);
	};

	const removeSubclass = (subclassID: string) => {
		const heroCopy = Utils.copy(hero);
		removeSubclassFrom(heroCopy, subclassID);
		setHero(heroCopy);
		setDirty(true);
	};

	// New UI: Change on a subclass swaps it for another in one change
	const replaceSubclass = (subclassID: string, subclass: SubClass) => {
		const heroCopy = Utils.copy(hero);
		removeSubclassFrom(heroCopy, subclassID);
		addSubclassTo(heroCopy, subclass);
		setHero(heroCopy);
		setDirty(true);
	};

	const setComplication = (complication: Complication | null) => {
		const complicationCopy = Utils.copy(complication) as Complication | null;
		if (complicationCopy) {
			clearRedundantSelections(hero, complicationCopy.features);
		}
		const heroCopy = Utils.copy(hero);
		heroCopy.complication = complicationCopy;
		setHero(heroCopy);
		setDirty(true);
	};

	const setFeatureData = (featureID: string, data: FeatureData) => {
		const heroCopy = Utils.copy(hero);
		const feature = HeroLogic.getFeatures(heroCopy)
			.map(f => f.feature)
			.find(f => f.id === featureID);
		if (feature) {
			feature.data = data;
		}
		setHero(heroCopy);
		setDirty(true);
	};

	const setFeaturesData = (updates: { featureID: string, data: FeatureData }[]) => {
		const heroCopy = Utils.copy(hero);
		const features = HeroLogic.getFeatures(heroCopy).map(f => f.feature);
		updates.forEach(update => {
			const feature = features.find(f => f.id === update.featureID);
			if (feature) {
				feature.data = update.data;
			}
		});
		setHero(heroCopy);
		setDirty(true);
	};

	// Several of the hero's state values in one change (XP, wealth, renown, titles, inventory, projects...)
	const setHeroState = (changes: Partial<HeroState>) => {
		const heroCopy = Utils.copy(hero);
		heroCopy.state = { ...heroCopy.state, ...Utils.copy(changes) };
		setHero(heroCopy);
		setDirty(true);
	};

	// Customizations: a change made on a copy of the hero
	const changeCustomizations = (change: (hero: Hero) => void) => {
		const heroCopy = Utils.copy(hero);
		change(heroCopy);
		setHero(heroCopy);
		setDirty(true);
	};

	const setNotes = (value: string) => {
		const heroCopy = Utils.copy(hero);
		heroCopy.state.notes = value;
		setHero(heroCopy);
		setDirty(true);
	};

	const setName = (value: string) => {
		const heroCopy = Utils.copy(hero);
		heroCopy.name = value;
		setHero(heroCopy);
		setDirty(true);
	};

	const setPicture = (value: string | null) => {
		const heroCopy = Utils.copy(hero);
		heroCopy.picture = value;
		setHero(heroCopy);
		setDirty(true);
	};

	const setFolder = (value: string) => {
		const heroCopy = Utils.copy(hero);
		heroCopy.folder = value;
		setHero(heroCopy);
		setDirty(true);
	};

	const setTutorialMode = (value: TutorialMode) => {
		const heroCopy = Utils.copy(hero);
		heroCopy.state.tutorialMode = value;
		setHero(heroCopy);
		setDirty(true);
	};

	const setSettingIDs = (settingIDs: string[]) => {
		const heroCopy = Utils.copy(hero);
		heroCopy.sourcebookIDs = settingIDs;
		// Rebuild the hero's elements, so that extensions from these sourcebooks are added or taken away now rather than on the next load
		HeroUpdateLogic.updateHeroData(heroCopy, props.sourcebooks);
		setHero(heroCopy);
		setDirty(true);
	};

	const setExtensionIDs = (extensionIDs: string[]) => {
		const heroCopy = Utils.copy(hero);
		heroCopy.extensionIDs = extensionIDs;
		// Rebuild the hero's elements, so that the extension is added or taken away now rather than on the next load
		HeroUpdateLogic.updateHeroData(heroCopy, props.sourcebooks);
		setHero(heroCopy);
		setDirty(true);
	};

	// New UI: a hero being created, filled in from a premade example (it keeps its ID, folder, portrait, notes and name)
	const fillFromPregen = (pregen: Pregen) => {
		setHero(PregenLogic.fillHero(hero, pregen, props.sourcebooks, options));
		setDirty(true);
	};

	// New UI: the hero's unlocked parts drawn at random from its sourcebooks
	const randomize = (locked: RandomizeCategory[], rerollChoiceIDs: string[]) => {
		setHero(HeroLogic.randomizeHero(hero, locked, heroSourcebooks, rerollChoiceIDs));
		setDirty(true);
	};

	const saveChanges = () => {
		// New UI: back to the hero's page the editor was opened from, rather than a new history entry for it
		// A draft becomes a real hero here, and opens in place of its editor
		props.saveChanges(hero, newUI ? () => { HeroDraftLogic.discard(heroID); navigation.leaveHeroEdit(heroID!); } : undefined);
		setDirty(false);
	};

	// Leaving: a draft is discarded and the list it came from shows again; an existing hero's page shows again
	const leave = () => {
		if (isDraft) {
			HeroDraftLogic.discard(heroID);
			navigation.leaveNewHero(hero.folder);
		} else {
			navigation.leaveHeroEdit(heroID!);
		}
	};

	// Leaving with unsaved changes asks first: save, discard, or keep editing
	const [ pendingLeave, setPendingLeave ] = useState<(() => void) | null>(null);
	const confirmLeave = (leave: () => void) => {
		if (dirty) {
			setPendingLeave(() => leave);
		} else {
			leave();
		}
	};

	const chrome = usePageChrome();
	const stacked = useLayout() !== 'wide';
	useEffect(() => {
		if (!newUI) {
			return;
		}
		chrome.setBackHandler(() => confirmLeave(leave));
		return () => chrome.setBackHandler(null);
	});

	const leaveDiscard = () => {
		const leave = pendingLeave;
		setDirty(false);
		setPendingLeave(null);
		leave?.();
	};

	const leaveSave = () => {
		setPendingLeave(null);
		saveChanges();
	};

	const leaveMessage = isDraft ?
		`${hero.name || 'This new hero'} hasn't been saved yet. Save it to your heroes, or discard it?`
		: `${hero.name || 'This hero'} has changes that haven't been saved.`;
	const leaveTitle = isDraft ? 'Save this hero?' : 'Save your changes?';

	// Phones: a bottom sheet with full-width choices, Save first; elsewhere a small dialog
	const getLeaveDialog = () => {
		if (phone) {
			return (
				<Sheet open={!!pendingLeave} onClose={() => setPendingLeave(null)} title={leaveTitle}>
					{
						pendingLeave ?
							<div className='nu-leave-sheet'>
								<p>{leaveMessage}</p>
								<Button type='primary' block={true} onClick={leaveSave}>Save</Button>
								<Button danger={true} block={true} onClick={leaveDiscard}>{isDraft ? 'Discard hero' : 'Discard changes'}</Button>
								<Button block={true} onClick={() => setPendingLeave(null)}>Keep editing</Button>
							</div>
							: null
					}
				</Sheet>
			);
		}

		return (
			<Modal
				open={!!pendingLeave}
				title={leaveTitle}
				onCancel={() => setPendingLeave(null)}
				footer={[
					<Button key='keep' onClick={() => setPendingLeave(null)}>Keep editing</Button>,
					<Button key='discard' danger={true} onClick={leaveDiscard}>{isDraft ? 'Discard hero' : 'Discard'}</Button>,
					<Button key='save' type='primary' onClick={leaveSave}>Save</Button>
				]}
			>
				<p>{leaveMessage}</p>
			</Modal>
		);
	};

	const selectRandom = (kind: HeroEditTab) => {
		const sourcebooks = heroSourcebooks;

		switch (kind) {
			case 'ancestry':
				setAncestry(Collections.draw(SourcebookLogic.getAncestries(sourcebooks).filter(a => Utils.textMatches([ a.name, a.description ], searchTerm))));
				break;
			case 'culture':
				setCulture(Collections.draw([ CultureData.bespoke, ...SourcebookLogic.getCultures(sourcebooks, true).filter(c => Utils.textMatches([ c.name, c.description ], searchTerm)) ]));
				break;
			case 'career':
				setCareer(Collections.draw(SourcebookLogic.getCareers(sourcebooks).filter(c => Utils.textMatches([ c.name, c.description ], searchTerm))));
				break;
			case 'class':
				setClass(Collections.draw(SourcebookLogic.getClasses(sourcebooks).filter(c => Utils.textMatches([ c.name, c.description ], searchTerm))));
				break;
			case 'complication':
				setComplication(Collections.draw(SourcebookLogic.getComplications(sourcebooks).filter(c => Utils.textMatches([ c.name, c.description ], searchTerm))));
				break;
		}
	};

	const getTabLabel = (tab: HeroEditTab) => Format.capitalize(tab, '-');

	// The five steps where one element is picked from a list
	const getPick = () => {
		switch (page) {
			case 'ancestry':
				return { pickable: true, picked: !!hero.ancestry, name: hero.ancestry?.name, unselect: hero.ancestry ? () => setAncestry(null) : undefined };
			case 'culture':
				return { pickable: true, picked: !!hero.culture, name: hero.culture?.name, unselect: hero.culture ? () => setCulture(null) : undefined };
			case 'career':
				return { pickable: true, picked: !!hero.career, name: hero.career?.name, unselect: hero.career ? () => setCareer(null) : undefined };
			case 'class':
				return { pickable: true, picked: !!hero.class, name: hero.class?.name, unselect: hero.class ? () => setClass(null) : undefined };
			case 'complication':
				return { pickable: true, picked: !!hero.complication, name: hero.complication?.name, unselect: hero.complication ? () => setComplication(null) : undefined };
		}
		return { pickable: false, picked: false, name: undefined, unselect: undefined };
	};

	const getControls = () => {
		const pick = getPick();
		const allowRandom = pick.pickable && !pick.picked;
		const unselect = pick.unselect;

		return (
			<div className='page-controls'>
				{
					isSmall ?
						<Select
							style={{ width: '100%' }}
							options={([
								'start',
								'ancestry',
								'culture',
								'career',
								'class',
								'complication',
								'selections',
								'details'
							] as const).map(tab => ({
								value: tab,
								label: <div className='ds-text'>{getTabLabel(tab)}</div>
							}))}
							value={page}
							onChange={value => navigation.goToHeroEdit(heroID!, value)}
						/>
						:
						<Segmented
							name='sections'
							style={{ flex: '1 1 0' }}
							options={([
								'start',
								'ancestry',
								'culture',
								'career',
								'class',
								'complication',
								'selections',
								'details'
							] as const).map(tab => ({
								value: tab,
								label: (
									<div className={`page-button ${getPageState(tab).toLowerCase().replace(' ', '-')}`}>
										<div className='page-button-title'>{getTabLabel(tab)}</div>
										<div className='page-button-subtitle'>{getPageState(tab)}</div>
									</div>
								)
							}))}
							block={true}
							value={page}
							onChange={value => navigation.goToHeroEdit(heroID!, value)}
						/>
				}
				<Space orientation='vertical' size={4}>
					{!isSmall ? <Button disabled={!allowRandom || !!searchTerm} icon={<ThunderboltOutlined />} onClick={() => selectRandom(page)}>Random</Button> : null}
					<Button disabled={!unselect} icon={<CloseOutlined />} onClick={unselect}>Unselect</Button>
				</Space>
			</div>
		);
	};

	const allowSearch = () => {
		switch (page) {
			case 'ancestry':
				return !hero.ancestry;
			case 'culture':
				return !hero.culture;
			case 'career':
				return !hero.career;
			case 'background':
				return !hero.culture || !hero.career;
			case 'class':
				return !hero.class;
			case 'complication':
				return !hero.complication;
		}

		return false;
	};

	const getContent = () => {
		switch (page) {
			case 'start':
				return (
					<StartSection
						sourcebookIDs={hero.sourcebookIDs}
						sourcebooks={props.sourcebooks}
						setSourcebookIDs={setSettingIDs}
						importSourcebook={props.importSourcebook}
					/>
				);
			case 'ancestry':
				return (
					<AncestrySection
						hero={hero}
						sourcebooks={heroSourcebooks}
						searchTerm={searchTerm}
						selectAncestry={setAncestry}
						setFeatureData={setFeatureData}
					/>
				);
			case 'culture':
				return (
					<CultureSection
						hero={hero}
						sourcebooks={heroSourcebooks}
						searchTerm={searchTerm}
						selectCulture={setCulture}
						selectEnvironment={setEnvironment}
						selectOrganization={setOrganization}
						selectUpbringing={setUpbringing}
						setFeatureData={setFeatureData}
					/>
				);
			case 'career':
				return (
					<CareerSection
						hero={hero}
						sourcebooks={heroSourcebooks}
						searchTerm={searchTerm}
						selectCareer={setCareer}
						selectIncitingIncident={setIncitingIncident}
						setFeatureData={setFeatureData}
					/>
				);
			case 'class':
				return (
					<ClassSection
						hero={hero}
						sourcebooks={heroSourcebooks}
						searchTerm={searchTerm}
						selectClass={setClass}
						setLevel={setLevel}
						selectPrimaryCharacteristics={setPrimaryCharacteristics}
						selectCharacteristics={setCharacteristics}
						addSubclass={addSubclass}
						removeSubclass={removeSubclass}
						setFeatureData={setFeatureData}
					/>
				);
			case 'complication':
				return (
					<ComplicationSection
						hero={hero}
						sourcebooks={heroSourcebooks}
						searchTerm={searchTerm}
						selectComplication={setComplication}
						setFeatureData={setFeatureData}
					/>
				);
			case 'selections':
				return (
					<SkillsLanguagesSection
						hero={hero}
						sourcebooks={heroSourcebooks}
						setFeaturesData={setFeaturesData}
						setFeatureData={setFeatureData}
					/>
				);
			case 'details':
				return (
					<DetailsSection
						hero={hero}
						sourcebooks={heroSourcebooks}
						setName={setName}
						setPicture={setPicture}
						setFolder={setFolder}
						setTutorialMode={setTutorialMode}
						setExtensionIDs={setExtensionIDs}
					/>
				);
		}
	};

	return (
		<ErrorBoundary>
			<div className='hero-edit-page'>
				{
					newUI ?
						<PageToolbar
							eyebrow='Heroes · Edit'
							title={hero.name || 'Unnamed Hero'}
							leading={phone ? undefined : <EditPortrait hero={hero} size={isSmall ? 48 : 64} setPicture={setPicture} />}
							titleEditor={phone ? undefined : <EditableName hero={hero} setName={setName} />}
							barTitle={isNewHero ? 'New Hero' : 'Edit Hero'}
							details={
								// On phones the identity line and folder are at the top of the sheet instead
								phone ?
									undefined
									:
									<div className='nu-edit-header-details'>
										<HeroIdentityLine
											hero={hero}
											onSelectAncestry={() => navigation.goToHeroEdit(heroID!, 'ancestry')}
											onSelectClass={() => navigation.goToHeroEdit(heroID!, 'class')}
											onSelectCareer={() => navigation.goToHeroEdit(heroID!, 'career')}
										/>
										<EditFolderButton hero={hero} setFolder={setFolder} />
									</div>
							}
							// Phone and tablet: Save sits top right and the header's Back asks about unsaved changes, so there's no Cancel
							secondary={
								stacked ?
									[]
									: [ { key: 'cancel', label: 'Cancel', icon: <CloseOutlined />, onClick: () => confirmLeave(leave) } ]
							}
							primary={{ key: 'save', label: stacked ? 'Save' : 'Save Changes', icon: <SaveOutlined />, disabled: !dirty, onClick: saveChanges }}
							primaryInHeader={true}
						/>
						:
						<AppHeader subheader='Hero Builder'>
							<ButtonGroup
								buttons={[
									{ type: 'control', control: <SearchBox disabled={!allowSearch()} searchTerm={searchTerm} setSearchTerm={setSearchTerm} /> },
									{ type: 'button', label: isSmall ? undefined : 'Save Changes', icon: <SaveOutlined />, primary: true, disabled: !dirty, onClick: saveChanges },
									{ type: 'button', label: isSmall ? undefined : 'Cancel', icon: <CloseOutlined />, onClick: () => navigation.goToHeroView(heroID!) }
								]}
							/>
						</AppHeader>
				}
				<ErrorBoundary>
					<div className={isSmall ? 'hero-edit-page-content small' : 'hero-edit-page-content'}>
						{
							newUI ?
								<EditSheet
									hero={hero}
									sourcebooks={props.sourcebooks}
									heroSourcebooks={heroSourcebooks}
									urlPage={urlPage}
									getStatus={getStatus}
									setName={setName}
									setPicture={setPicture}
									setFolder={setFolder}
									setNotes={setNotes}
									setHeroState={setHeroState}
									changeCustomizations={changeCustomizations}
									setAncestry={setAncestry}
									setCulture={setCulture}
									setEnvironment={setEnvironment}
									setOrganization={setOrganization}
									setUpbringing={setUpbringing}
									setCareer={setCareer}
									setIncitingIncident={setIncitingIncident}
									setClass={setClass}
									setLevel={setLevel}
									setCharacteristics={setCharacteristics}
									addSubclass={addSubclass}
									removeSubclass={removeSubclass}
									replaceSubclass={replaceSubclass}
									setComplication={setComplication}
									setFeatureData={setFeatureData}
									setFeaturesData={setFeaturesData}
									setExtensionIDs={setExtensionIDs}
									setSourcebookIDs={setSettingIDs}
									importSourcebook={props.importSourcebook}
									isNewHero={isNewHero}
									fillFromPregen={fillFromPregen}
									randomize={randomize}
								/>
								:
								<>
									{getControls()}
									{getContent()}
								</>
						}
					</div>
				</ErrorBoundary>
				{newUI ? getLeaveDialog() : null}
				<AppFooter
					page='heroes'
					hero={hero}
					params={props.params}
				/>
			</div>
		</ErrorBoundary>
	);
};
