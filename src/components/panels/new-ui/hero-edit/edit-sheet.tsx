import { ArrowDownOutlined, SearchOutlined, ThunderboltOutlined, UnorderedListOutlined, UserAddOutlined } from '@ant-design/icons';
import { Button, Input } from 'antd';
import { CurrentSectionBar, ScrollPageRail } from '@/components/controls/new-ui/scroll-page/scroll-page-nav';
import { EditFolderButton, EditPortrait, EditableName } from '@/components/panels/new-ui/hero-edit/edit-identity';
import { EditProjects, EditTitles, EditTreasures } from '@/components/panels/new-ui/hero-edit/edit-possessions';
import { ElementFlow, FlowBlock } from '@/components/panels/new-ui/hero-edit/element-flow';
import { HeroSheetMenuAction, JumpSection, SectionJump } from '@/components/panels/new-ui/elements/section-jump/section-jump';
import { PickDialog, PickPrompt } from '@/components/panels/new-ui/hero-edit/pick-prompt';
import { PickKey, PickSetters, getPickGroups, getPickedIDs } from '@/components/panels/new-ui/hero-edit/edit-pick-groups';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { getPregenGroups, hasPicks } from '@/components/panels/new-ui/hero-edit/edit-pregens';
import { usePinnedHeight, useScrollSpy } from '@/hooks/use-scroll-spy';
import { Ancestry } from '@/models/ancestry';
import { BackgroundParts } from '@/components/panels/new-ui/hero-edit/edit-background';
import { Career } from '@/models/career';
import { Characteristic } from '@/enums/characteristic';
import { ClassParts } from '@/components/panels/new-ui/hero-edit/edit-class';
import { Complication } from '@/models/complication';
import { Culture } from '@/models/culture';
import { EditCustomizations } from '@/components/panels/new-ui/hero-edit/edit-customizations';
import { EditSkills } from '@/components/panels/new-ui/hero-edit/edit-skills';
import { EditSourcebooks } from '@/components/panels/new-ui/hero-edit/edit-options';
import { EditStatus } from '@/components/panels/new-ui/hero-edit/edit-marks';
import { Element } from '@/models/element';
import { Empty } from '@/components/controls/new-ui/sheet-card/sheet-card';
import { FeatureData } from '@/models/feature';
import { FeatureLogic } from '@/logic/feature-logic';
import { FindSheet } from '@/components/panels/new-ui/elements/find-sheet/find-sheet';
import { Hero } from '@/models/hero';
import { HeroClass } from '@/models/class';
import { HeroState } from '@/models/hero-state';
import { PickerGroup } from '@/components/panels/new-ui/hero-edit/element-picker';
import { Pregen } from '@/models/pregen';
import { QuickActions } from '@/components/controls/new-ui/quick-actions/quick-actions';
import { RandomizeCategory } from '@/logic/hero-logic';
import { RandomizeSheet } from '@/components/panels/new-ui/hero-edit/edit-randomize';
import { SectionHead } from '@/components/controls/new-ui/section-head/section-head';
import { Sourcebook } from '@/models/sourcebook';
import { StatusMark } from '@/components/panels/new-ui/hero-edit/edit-part';
import { SubClass } from '@/models/subclass';
import { TutorialMode } from '@/enums/tutorial-mode';
import { Utils } from '@/utils/utils';
import { scrollBehavior } from '@/utils/motion';
import { useLayout } from '@/hooks/use-layout';
import { useMediaQuery } from '@/hooks/use-media-query';

import '@/components/controls/new-ui/scroll-page/scroll-page.scss';
import './edit-sheet.scss';

// Each section's heading and prompt, and its pick's dialog title
const PICK_TITLES: Record<PickKey, string> = {
	ancestry: 'Choose an ancestry',
	culture: 'Choose a culture',
	career: 'Choose a career',
	class: 'Choose a class',
	complication: 'Choose a complication'
};

const ANCESTRY_TEXT = 'Your ancestry is the people you come from. It gives you traits that every hero of that ancestry shares.';
const CLASS_TEXT = 'Your class is what your hero does in a fight and beyond. It gives you characteristics, Stamina, abilities, and features as you level up.';
const COMPLICATION_TEXT = 'An optional complication gives your hero a benefit and a drawback: a trouble that follows them into play.';
const THINK_QUESTIONS = [
	'Do you fight with weapons, magic, psionics, or some combination of these?',
	'Outside of combat, what do you want your hero to do well?',
	'What did you do before becoming a hero?',
	'Why did you choose to become a hero?',
	'What is your personality like?',
	'What people, places, and objects are important to you?',
	'How will your hero complement the other heroes in your party?'
];

// Which section or part each URL page opens, scrolled to its heading
const URL_TARGETS: Record<string, string> = {
	ancestry: 'ancestry',
	background: 'background',
	culture: 'culture',
	career: 'career',
	class: 'class',
	complication: 'complication',
	selections: 'skills',
	finish: 'skills',
	titles: 'titles',
	treasures: 'treasures',
	projects: 'projects',
	customizations: 'customizations',
	details: 'general'
};

interface SectionDef {
	id: string;
	label: string;
	// The pick's name, shown after the label
	pick?: string;
	status?: EditStatus;
	onChange?: () => void;
	// Parts listed under the section in the rail and the jump menu
	parts?: { id: string, label: string, status: EditStatus }[];
	content: ReactNode;
}

interface Props {
	hero: Hero;
	// Every sourcebook, and the hero's own with its approved extensions applied
	sourcebooks: Sourcebook[];
	heroSourcebooks: Sourcebook[];
	// The page from the URL, which scrolls the sheet to its section or part
	urlPage: string | undefined;
	// The status of a section, part or level, by key, from the page
	getStatus: (key: string) => EditStatus;
	setName: (value: string) => void;
	setPicture: (value: string | null) => void;
	setFolder: (value: string) => void;
	setNotes: (value: string) => void;
	// Several of the hero's state values in one change (titles, inventory, projects)
	setHeroState: (changes: Partial<HeroState>) => void;
	// Customizations: a change made on a copy of the hero
	changeCustomizations: (change: (hero: Hero) => void) => void;
	setAncestry: (ancestry: Ancestry | null) => void;
	setCulture: (culture: Culture | null) => void;
	setEnvironment: (id: string | null) => void;
	setOrganization: (id: string | null) => void;
	setUpbringing: (id: string | null) => void;
	setCareer: (career: Career | null) => void;
	setIncitingIncident: (value: Element | null) => void;
	setClass: (heroClass: HeroClass | null) => void;
	setLevel: (level: number) => void;
	// With primary, the class's primary characteristics are set in the same change
	setCharacteristics: (array: { characteristic: Characteristic, value: number }[], primary?: Characteristic[]) => void;
	addSubclass: (subclass: SubClass) => void;
	removeSubclass: (subclassID: string) => void;
	replaceSubclass: (subclassID: string, subclass: SubClass) => void;
	setComplication: (complication: Complication | null) => void;
	setFeatureData: (featureID: string, data: FeatureData) => void;
	setFeaturesData: (updates: { featureID: string, data: FeatureData }[]) => void;
	setExtensionIDs: (extensionIDs: string[]) => void;
	setSourcebookIDs: (sourcebookIDs: string[]) => void;
	importSourcebook: (sourcebook: Sourcebook) => void;
	// A hero being created: it can start from a premade example, which fills it in
	isNewHero: boolean;
	fillFromPregen: (pregen: Pregen) => void;
	// Randomize: the hero's unlocked parts drawn at random
	randomize: (locked: RandomizeCategory[], rerollChoiceIDs: string[]) => void;
}

/**
 * The hero editor's page body: every part of the hero in book order, as one scrolling sheet.
 * It reads and navigates like the hero sheet, so the rail, the sticky headings and the Jump menu are shared with it.
 * Reference: docs/new-ui/PLAN.md → Hero editor.
 */
export const EditSheet = (props: Props) => {
	const { hero, heroSourcebooks } = props;
	const layout = useLayout();
	const wide = layout === 'wide';
	// The section rail, on desktop when there's room for it beside the content (about 720px); otherwise Jump, as on touch layouts
	const roomForRail = useMediaQuery('(width >= 1200px)');
	const rail = wide && roomForRail;
	const phone = layout === 'compact';
	const rootRef = useRef<HTMLDivElement>(null);
	const pinnedRef = useRef<HTMLDivElement>(null);
	const lastOpenRef = useRef<HTMLElement | null>(null);
	const contentRef = useRef<HTMLDivElement>(null);
	const [ menuOpen, setMenuOpen ] = useState<boolean>(false);
	const [ findOpen, setFindOpen ] = useState<boolean>(false);
	const [ pickKey, setPickKey ] = useState<PickKey>('ancestry');
	const [ pickOpen, setPickOpen ] = useState<boolean>(false);
	// The lists as they were when the dialog opened, so they don't empty while it closes
	const [ pickGroups, setPickGroups ] = useState<PickerGroup[]>([]);
	const [ pregenOpen, setPregenOpen ] = useState<boolean>(false);
	const [ randomizeOpen, setRandomizeOpen ] = useState<boolean>(false);
	const pregenGroups = getPregenGroups(props.sourcebooks, props.fillFromPregen);

	usePinnedHeight(rootRef, pinnedRef);
	const currentID = useScrollSpy(rootRef, pinnedRef, [ wide ]);

	// The URL's section or part is scrolled to once per URL, after the sheet has rendered
	useEffect(() => {
		const root = rootRef.current;
		if (!root) {
			return;
		}
		const frame = window.requestAnimationFrame(() => {
			const target = props.urlPage ? URL_TARGETS[props.urlPage] : undefined;
			const el = target ? root.querySelector<HTMLElement>(`[data-section='${target}'], #nu-part-${target}`) : null;
			if (el) {
				el.scrollIntoView({ block: 'start' });
			} else {
				root.closest('.nu-hero-scroll')?.scrollTo({ top: 0 });
			}
		});
		return () => window.cancelAnimationFrame(frame);
	}, [ props.urlPage ]);

	const setters: PickSetters = {
		setAncestry: props.setAncestry,
		setCulture: props.setCulture,
		setCareer: props.setCareer,
		setClass: props.setClass,
		setComplication: props.setComplication
	};
	const getGroups = (key: PickKey): PickerGroup[] => getPickGroups(key, hero, heroSourcebooks, setters);
	const openPick = (key: PickKey) => {
		setPickKey(key);
		setPickGroups(getGroups(key));
		setPickOpen(true);
	};

	// A pick with nothing chosen: its prompt, or the no-match message if there are no elements to offer
	const renderPrompt = (key: PickKey, label: string, text: string) => {
		const groups = getGroups(key);
		if (groups.every(group => group.items.length === 0)) {
			return <Empty text={'Nothing to choose from. If it\'s third-party or homebrew, make sure you\'ve included its sourcebook.'} action='Sourcebooks' onAction={() => jumpTo('options')} />;
		}
		return <PickPrompt label={label} text={text} chooseLabel={PICK_TITLES[key]} groups={groups} />;
	};

	const setCultureName = (value: string) => {
		const copy = Utils.copy(hero.culture)!;
		if (value !== copy.name) {
			copy.name = value;
			props.setCulture(copy);
		}
	};

	const getFeatures = (kind: 'ancestry' | 'complication'): ReactNode => {
		const level = hero.class?.level || 1;
		if (kind === 'ancestry' && hero.ancestry) {
			const features = FeatureLogic.withoutNested(FeatureLogic.getFeaturesFromAncestry(hero.ancestry, level, TutorialMode.Complete), level, TutorialMode.Complete).map(f => f.feature);
			return <ElementFlow description={hero.ancestry.description} features={features} hero={hero} sourcebooks={heroSourcebooks} setFeatureData={props.setFeatureData} />;
		}
		if (kind === 'complication' && hero.complication) {
			const features = FeatureLogic.withoutNested(FeatureLogic.getFeaturesFromComplication(hero.complication, level, TutorialMode.Complete), level, TutorialMode.Complete).map(f => f.feature);
			return <ElementFlow description={hero.complication.description} features={features} hero={hero} sourcebooks={heroSourcebooks} setFeatureData={props.setFeatureData} />;
		}
		return null;
	};

	const sections: SectionDef[] = [];

	if (phone) {
		sections.push({
			id: 'hero',
			label: 'Name & portrait',
			content: (
				<div className='nu-flow nu-start-identity'>
					<EditPortrait hero={hero} size={64} setPicture={props.setPicture} />
					<div className='nu-start-identity-text'>
						<EditableName hero={hero} setName={props.setName} />
						<EditFolderButton hero={hero} setFolder={props.setFolder} />
					</div>
				</div>
			)
		});
	}

	// General: the books the hero draws on (they decide what every later step offers), then thinking about the hero
	sections.push({
		id: 'general',
		label: 'General',
		content: (
			<div className='nu-flow'>
				{
					// A new hero with nothing picked yet can start from one of the book's examples
					props.isNewHero && !hasPicks(hero) ?
						<PickPrompt
							label='Premade example'
							text='Start from one of the example heroes, then change anything you like. Or build your own, from Ancestry down.'
							chooseLabel='Choose an example'
							groups={pregenGroups}
						/>
						: null
				}
				<EditSourcebooks
					hero={hero}
					sourcebooks={props.sourcebooks}
					heroSourcebooks={heroSourcebooks}
					setSourcebookIDs={props.setSourcebookIDs}
					importSourcebook={props.importSourcebook}
					setExtensionIDs={props.setExtensionIDs}
				/>
				<FlowBlock title='Think about your hero'>
					<p className='nu-think-intro'>Before you choose anything, think about the hero you want to make.</p>
					<ul className='nu-think-questions'>
						{THINK_QUESTIONS.map(question => <li key={question}>{question}</li>)}
					</ul>
					<div className='nu-think-notes'>
						<label className='nu-think-label' htmlFor='nu-hero-notes'>Notes</label>
						<Input.TextArea
							id='nu-hero-notes'
							autoSize={{ minRows: 4 }}
							value={hero.state.notes}
							onChange={e => props.setNotes(e.target.value)}
						/>
						<div className='nu-think-helper'>Saved to your hero's notes.</div>
					</div>
				</FlowBlock>
			</div>
		)
	});

	sections.push({
		id: 'ancestry',
		label: 'Ancestry',
		pick: hero.ancestry?.name,
		status: props.getStatus('ancestry'),
		onChange: hero.ancestry ? () => openPick('ancestry') : undefined,
		content: <div className='nu-flow'>{hero.ancestry ? getFeatures('ancestry') : renderPrompt('ancestry', 'Ancestry', ANCESTRY_TEXT)}</div>
	});

	sections.push({
		id: 'background',
		label: 'Background',
		status: props.getStatus('background'),
		parts: [
			{ id: 'culture', label: 'Culture', status: props.getStatus('culture') },
			{ id: 'career', label: 'Career', status: props.getStatus('career') }
		],
		content: (
			<div className='nu-flow'>
				<BackgroundParts
					hero={hero}
					sourcebooks={heroSourcebooks}
					cultureStatus={props.getStatus('culture')}
					careerStatus={props.getStatus('career')}
					cultureGroups={hero.culture ? [] : getGroups('culture')}
					careerGroups={hero.career ? [] : getGroups('career')}
					onChangeCulture={() => openPick('culture')}
					onChangeCareer={() => openPick('career')}
					setEnvironment={props.setEnvironment}
					setOrganization={props.setOrganization}
					setUpbringing={props.setUpbringing}
					setCultureName={setCultureName}
					setIncitingIncident={props.setIncitingIncident}
					setFeatureData={props.setFeatureData}
				/>
			</div>
		)
	});

	sections.push({
		id: 'class',
		label: 'Class',
		pick: hero.class?.name,
		status: props.getStatus('class'),
		onChange: hero.class ? () => openPick('class') : undefined,
		content: (
			<div className='nu-flow'>
				{
					hero.class ?
						<ClassParts
							hero={hero}
							sourcebooks={heroSourcebooks}
							getStatus={props.getStatus}
							setLevel={props.setLevel}
							setCharacteristics={props.setCharacteristics}
							addSubclass={props.addSubclass}
							removeSubclass={props.removeSubclass}
							replaceSubclass={props.replaceSubclass}
							setFeatureData={props.setFeatureData}
						/>
						: renderPrompt('class', 'Class', CLASS_TEXT)
				}
			</div>
		)
	});

	sections.push({
		id: 'complication',
		label: 'Complication',
		pick: hero.complication?.name,
		status: props.getStatus('complication'),
		onChange: hero.complication ? () => openPick('complication') : undefined,
		content: (
			<div className='nu-flow'>
				{hero.complication ? getFeatures('complication') : renderPrompt('complication', 'Complication · Optional', COMPLICATION_TEXT)}
			</div>
		)
	});

	sections.push({
		id: 'skills',
		label: 'Skills & languages',
		status: props.getStatus('skills'),
		content: (
			<div className='nu-flow nu-skills-part'>
				<div className='nu-skills-intro'>
					The skills and languages your hero can pick, from every step, in one place, so you can see what you already have before you choose.
				</div>
				<EditSkills hero={hero} sourcebooks={heroSourcebooks} setFeaturesData={props.setFeaturesData} setFeatureData={props.setFeatureData} />
			</div>
		)
	});

	sections.push({
		id: 'titles',
		label: 'Titles',
		content: <EditTitles hero={hero} sourcebooks={heroSourcebooks} setHeroState={props.setHeroState} />
	});

	sections.push({
		id: 'treasures',
		label: 'Treasures',
		content: <EditTreasures hero={hero} sourcebooks={heroSourcebooks} setHeroState={props.setHeroState} />
	});

	sections.push({
		id: 'projects',
		label: 'Projects',
		content: <EditProjects hero={hero} sourcebooks={heroSourcebooks} setHeroState={props.setHeroState} />
	});

	sections.push({
		id: 'customizations',
		label: 'Customizations',
		status: props.getStatus('customizations'),
		content: <EditCustomizations hero={hero} sourcebooks={heroSourcebooks} changeHero={props.changeCustomizations} setFeatureData={props.setFeatureData} />
	});

	// Choices still open anywhere in the sheet, for the Next open choice action
	const totalOpen = sections.reduce((sum, s) => sum + (s.status?.open ?? 0), 0);
	const current = sections.find(s => s.id === currentID) ?? sections[0];

	// Moves to the next open choice below the top of the screen, wrapping to the first. Never the one just reached.
	const nextOpen = () => {
		const root = rootRef.current;
		const scroller = root?.closest<HTMLElement>('.nu-hero-scroll');
		if (!root || !scroller) {
			return;
		}
		const targets = Array.from(root.querySelectorAll<HTMLElement>('.nu-flow-mark--open, .nu-pick-prompt, .nu-edit-part-head .nu-edit-status--open'));
		if (targets.length === 0) {
			return;
		}
		// Below the pinned headings
		const line = scroller.getBoundingClientRect().top + (pinnedRef.current?.offsetHeight ?? 0) + 96;
		const last = lastOpenRef.current;
		const next = targets.find(el => el !== last && el.getBoundingClientRect().top > line)
			?? targets.find(el => el !== last)
			?? targets[0];
		lastOpenRef.current = next;
		next.scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
	};

	const jumpTo = (id: string) => {
		setMenuOpen(false);
		const el = rootRef.current?.querySelector<HTMLElement>(`[data-section='${id}'], #nu-part-${id}`);
		el?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
		el?.querySelector<HTMLElement>('.nu-hero-section-heading')?.focus({ preventScroll: true });
	};

	const renderHead = (s: SectionDef) => (
		<SectionHead
			id={s.id}
			label={
				<>
					<span className='nu-edit-head-label'>{s.label}</span>
					{s.pick ? <span className='nu-edit-head-pick'>· {s.pick}</span> : null}
				</>
			}
		>
			{s.status ? <StatusMark status={s.status} /> : null}
			{s.onChange ? <Button size='small' onClick={s.onChange}>Change</Button> : null}
		</SectionHead>
	);

	const rootClassName = wide ? 'nu-hero-sheet nu-edit-sheet nu-hero-sheet--wide' : 'nu-hero-sheet nu-edit-sheet nu-hero-sheet--stacked';
	const nextAction: HeroSheetMenuAction[] = totalOpen > 0 ? [ { key: 'next', label: `Next open choice (${totalOpen})`, onClick: nextOpen } ] : [];

	// The jump list: each section, and a section's parts beneath it
	const navItems: JumpSection[] = sections.flatMap(s => [
		{ id: s.id, label: s.label, extra: s.status ? <StatusMark status={s.status} /> : undefined },
		...(s.parts ?? []).map(p => ({ id: p.id, label: p.label, extra: <StatusMark status={p.status} />, indent: true }))
	]);

	return (
		<div className='nu-hero-scroll nu-edit-scroll'>
			<div ref={rootRef} className={rootClassName}>
				{/* The pinned block is the same element in both layouts, so its height stays observed; wide has none */}
				<div ref={pinnedRef} className={wide ? 'nu-edit-pinned-line' : 'nu-hero-pinned'}>
					{
						wide ?
							null
							: (
								<CurrentSectionBar label={current?.label} onOpen={() => setMenuOpen(true)} />
							)
					}
				</div>
				<div className='nu-hero-body'>
					{
						rail ?
							// The rail: the same sections, with each section's parts indented beneath it (the phone sections are not on it)
							<ScrollPageRail
								caption='Building'
								items={sections.filter(s => s.id !== 'hero').map(s => ({
									id: s.id,
									label: s.label,
									extra: s.status ? <StatusMark status={s.status} /> : undefined,
									parts: (s.parts ?? []).map(p => ({ id: p.id, label: p.label, extra: <StatusMark status={p.status} /> }))
								}))}
								currentID={current?.id}
								onJump={jumpTo}
								actions={nextAction}
							/>
							: null
					}
					<div ref={contentRef} className='nu-hero-sections nu-fab-clear'>
						{
							sections.map((s, n) => (
								<section
									key={s.id}
									id={`nu-section-${s.id}`}
									data-section={s.id}
									className='nu-hero-section'
									aria-labelledby={`nu-section-${s.id}-heading`}
								>
									{n > 0 ? <div className='nu-divider' role='separator'><span aria-hidden='true'>◇</span></div> : null}
									{renderHead(s)}
									{s.content}
								</section>
							))
						}
					</div>
				</div>
				{
					rail ?
						null
						: (
							<SectionJump
								open={menuOpen}
								onClose={() => setMenuOpen(false)}
								caption='Building'
								sections={navItems}
								currentID={current?.id}
								onJump={jumpTo}
								actions={nextAction}
							/>
						)
				}
				<FindSheet open={findOpen} onClose={() => setFindOpen(false)} root={contentRef} />
				<QuickActions
					title={props.hero.name || 'Unnamed Hero'}
					scrollRef={rootRef}
					actions={[
						{ key: 'find', label: 'Find', icon: <SearchOutlined />, shortcut: '/', onClick: () => setFindOpen(true) },
						...(rail ? [] : [ { key: 'jump', label: 'Jump', icon: <UnorderedListOutlined />, onClick: () => setMenuOpen(true) } ]),
						...(totalOpen > 0 ? [ { key: 'next', label: `Next choice (${totalOpen})`, icon: <ArrowDownOutlined />, onClick: nextOpen } ] : [])
					]}
					menu={[
						{ key: 'randomize', label: 'Randomize', icon: <ThunderboltOutlined />, onClick: () => setRandomizeOpen(true) },
						...(props.isNewHero ? [ { key: 'pregen', label: 'Premade example', icon: <UserAddOutlined />, onClick: () => setPregenOpen(true) } ] : [])
					]}
				/>
				<RandomizeSheet open={randomizeOpen} hero={hero} sourcebooks={heroSourcebooks} onRandomize={props.randomize} onClose={() => setRandomizeOpen(false)} />
				<PickDialog
					open={pregenOpen}
					title='Choose an example'
					groups={pregenGroups}
					description={hasPicks(hero) ? 'Replaces everything you\'ve chosen so far. Your name, portrait, folder and notes stay.' : undefined}
					onClose={() => setPregenOpen(false)}
				/>
				<PickDialog open={pickOpen} title={PICK_TITLES[pickKey]} groups={pickGroups} pickedIDs={getPickedIDs(pickKey, hero)} onClose={() => setPickOpen(false)} />
			</div>
		</div>
	);
};
