import { Alert, Button, Divider, Segmented } from 'antd';
import { AppFooter, FooterParams } from '@/components/panels/app-footer/app-footer';
import { ArrowUpOutlined, CloseOutlined, CopyOutlined, DeleteOutlined, EditOutlined, UploadOutlined } from '@ant-design/icons';
import { ElementSheet, ElementViewTarget } from '@/components/panels/new-ui/elements/element-view/element-view';
import { PlaceholderInfo, PlaceholderSheet } from '@/components/controls/new-ui/placeholder/placeholder';
import { ReactNode, useEffect, useMemo, useState } from 'react';
import { TutorialModeDialog, getTutorialModeName } from '@/components/panels/new-ui/hero-sheet/tutorial-mode-dialog';
import { useHeroes, useOptions } from '@/contexts/data-context';
import { Ability } from '@/models/ability';
import { Ancestry } from '@/models/ancestry';
import { AppHeader } from '@/components/panels/app-header/app-header';
import { ButtonGroup } from '@/components/controls/button-group/button-group';
import { Career } from '@/models/career';
import { Characteristic } from '@/enums/characteristic';
import { Complication } from '@/models/complication';
import { ConditionalSheet } from '@/components/panels/new-ui/hero-sheet/conditional-sheet';
import { Culture } from '@/models/culture';
import { Domain } from '@/models/domain';
import { EncounterSlot } from '@/models/encounter';
import { ErrorBoundary } from '@/components/controls/error-boundary/error-boundary';
import { ExtensionLogic } from '@/logic/extension-logic';
import { Feature } from '@/models/feature';
import { Fixture } from '@/models/fixture';
import { Follower } from '@/models/follower';
import { Hero } from '@/models/hero';
import { HeroClass } from '@/models/class';
import { HeroIdentityLine } from '@/components/panels/new-ui/hero-identity/hero-identity';
import { HeroLogic } from '@/logic/hero-logic';
import { HeroModalType } from '@/enums/hero-modal-type';
import { HeroPanel } from '@/components/panels/hero/hero-panel';
import { HeroSheet } from '@/components/panels/new-ui/hero-sheet/hero-sheet';
import { HeroSheetPage } from '@/components/pages/heroes/hero-sheet/hero-sheet-page';
import { Kit } from '@/models/kit';
import { Monster } from '@/models/monster';
import { NamePanel } from '@/components/panels/hero/name/name-panel';
import { PageToolbar } from '@/components/panels/new-ui/page-toolbar/page-toolbar';
import { Portrait } from '@/components/controls/new-ui/portrait/portrait';
import { RecentLogic } from '@/logic/recent-logic';
import { ReferenceSheet } from '@/components/panels/new-ui/elements/reference-sheet/reference-sheet';
import { RulesPage } from '@/enums/rules-page';
import { Sourcebook } from '@/models/sourcebook';
import { StandardAbilitiesPage } from '@/components/pages/heroes/hero-sheet/standard-abilities-page';
import { SummoningInfo } from '@/models/summon';
import { Title } from '@/models/title';
import { TokenLogic } from '@/logic/token-logic';
import { ToolbarAction } from '@/components/panels/new-ui/nav-types';
import { Utils } from '@/utils/utils';
import { ViewSelector } from '@/components/panels/view-selector/view-selector';
import { useIsSmall } from '@/hooks/use-is-small';
import { useLayout } from '@/hooks/use-layout';
import { useNavigation } from '@/hooks/use-navigation';
import { useNewUI } from '@/hooks/use-new-ui';
import { useOptimisticHero } from '@/components/panels/new-ui/hero-sheet/use-optimistic-hero';
import { useParams } from 'react-router';
import { useTitle } from '@/hooks/use-title';

import './hero-view-page.scss';

interface Props {
	sourcebooks: Sourcebook[];
	params: FooterParams;
	// New UI: saves a change made in place on the hero sheet (steppers)
	updateHero?: (hero: Hero) => void;
	exportHeroData: (hero: Hero) => void;
	exportHeroImage: (hero: Hero) => void;
	exportHeroPdf: (hero: Hero, resolution: 'standard' | 'high') => Promise<unknown>;
	exportStandardAbilities: () => void;
	copyHero: (hero: Hero) => void;
	deleteHero: (hero: Hero) => void;
	showAncestry: (ancestry: Ancestry) => void;
	showCulture: (culture: Culture) => void;
	showCareer: (career: Career) => void;
	showClass: (heroClass: HeroClass) => void;
	showComplication: (complication: Complication) => void;
	showDomain: (domain: Domain) => void;
	showKit: (kit: Kit) => void;
	showTitle: (title: Title) => void;
	showMonster: (hero: Hero, monster: Monster, summon?: SummoningInfo) => void;
	showFollower: (hero: Hero, follower: Follower) => void;
	showFixture: (fixture: Fixture) => void;
	showCharacteristic: (characteristic: Characteristic, hero: Hero) => void;
	showFeature: (feature: Feature, hero: Hero) => void;
	showAbility: (ability: Ability, hero: Hero) => void;
	showHeroState: (hero: Hero, type: HeroModalType) => void;
	showHeroReference: (hero: Hero, page: RulesPage) => void;
	setNotes: (hero: Hero, value: string) => void;
	onAddSquad: (hero: Hero, monster: Monster, count: number) => void;
	onRemoveSquad: (hero: Hero, slotID: string) => void;
	onAddMonsterToSquad: (hero: Hero, slotID: string) => void;
	onRemoveMonsterFromSquad: (hero: Hero, slotID: string, monsterID: string) => void;
	onSelectControlledMonster: (hero: Hero, monster: Monster) => void;
	onSelectControlledSquad: (hero: Hero, slot: EncounterSlot) => void;
	onSetControlledMonsterDefeated: (hero: Hero, monster: Monster, value: boolean) => void;
	onSetControlledMonsterHidden: (hero: Hero, monster: Monster, value: boolean) => void;
}

export const HeroViewPage = (props: Props) => {
	const isSmall = useIsSmall();
	const navigation = useNavigation();
	const { heroID } = useParams<{ heroID: string }>();
	const [ view, setView ] = useState<string>('modern');
	const [ findOpen, setFindOpen ] = useState<boolean>(false);
	// New UI sheet: what a not-yet-built part would have opened (never the classic dialog)
	const [ placeholder, setPlaceholder ] = useState<PlaceholderInfo | null>(null);
	const [ tutorialOpen, setTutorialOpen ] = useState<boolean>(false);
	const [ conditionalOpen, setConditionalOpen ] = useState<boolean>(false);
	const [ referencePage, setReferencePage ] = useState<RulesPage | null>(null);
	const [ elementTarget, setElementTarget ] = useState<ElementViewTarget | null>(null);
	// New UI: a PDF asked for outside the classic view draws the classic sheet off-screen until it's saved
	const [ pdfExport, setPdfExport ] = useState<'standard' | 'high' | null>(null);
	const layout = useLayout();
	const newUI = useNewUI();
	const options = useOptions();
	const heroes = useHeroes();
	const hero = useMemo(
		() => heroes.find(h => h.id === heroID),
		[ heroID, heroes ]
	);
	useTitle(hero?.name || 'Unnamed Hero');
	// New UI sheet: shows its own changes straight away, ahead of the debounced save
	const sheetHero = useOptimisticHero(hero, props.updateHero);

	// Remembered for the welcome page's recently viewed list
	const recentID = hero?.id;
	useEffect(() => {
		if (recentID) {
			RecentLogic.add({ type: 'hero', id: recentID });
		}
	}, [ recentID ]);

	if (!hero) {
		return (
			<div className='hero-view-page'>
				{newUI ? <PageToolbar eyebrow='Heroes' title='Hero' /> : <AppHeader subheader='Hero' />}
				<ErrorBoundary>
					<div className={isSmall ? 'hero-view-page-content compact' : 'hero-view-page-content'}>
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

	// New UI: export from any view. The PDF is taken from the classic sheet, so outside the classic view it's drawn off-screen first
	const exportPdf = (resolution: 'standard' | 'high') => {
		if (view === 'classic') {
			props.exportHeroPdf(hero, resolution);
			return;
		}
		setPdfExport(resolution);
		props.exportHeroPdf(hero, resolution).finally(() => setPdfExport(null));
	};

	const exportAction: ToolbarAction = {
		key: 'export',
		label: 'Export as',
		icon: <UploadOutlined />,
		children: [
			{ key: 'pdf', label: 'PDF', onClick: () => exportPdf('standard') },
			{ key: 'pdf-high', label: 'PDF (high res)', onClick: () => exportPdf('high') },
			{ key: 'data', label: 'Data', onClick: () => props.exportHeroData(hero) }
		]
	};

	// New UI: the interactive sheet replaces the tabbed hero panel
	const useSheet = newUI && (view === 'modern') && !!props.updateHero;

	// New UI sheet: parts not built yet open a placeholder, not the classic dialog
	const pending = (title: string, comesWith?: string) => setPlaceholder({ title: title, comesWith: comesWith });
	const showState = (type: HeroModalType) => {
		if (!useSheet) {
			props.showHeroState(hero, type);
			return;
		}
		switch (type) {
			// Building the hero happens in the editor: leveling up opens its Class section, customizing its Customizations
			case HeroModalType.Resources:
				navigation.goToHeroEdit(heroID!, 'class', true);
				break;
			case HeroModalType.Inventory:
				navigation.goToHeroEdit(heroID!, 'treasures', true);
				break;
			case HeroModalType.Titles:
				navigation.goToHeroEdit(heroID!, 'titles', true);
				break;
			case HeroModalType.Projects:
				navigation.goToHeroEdit(heroID!, 'projects', true);
				break;
			case HeroModalType.Conditional:
				setConditionalOpen(true);
				break;
			case HeroModalType.Customize:
				navigation.goToHeroEdit(heroID!, 'customizations', true);
				break;
			default:
				pending(type);
		}
	};
	// New UI sheet: an element opens in the element view; elsewhere, the classic dialog
	const showAncestry = (ancestry: Ancestry) => (useSheet ? setElementTarget({ kind: 'ancestry', element: ancestry }) : props.showAncestry(ancestry));
	const showCulture = (culture: Culture) => (useSheet ? setElementTarget({ kind: 'culture', element: culture }) : props.showCulture(culture));
	const showCareer = (career: Career) => (useSheet ? setElementTarget({ kind: 'career', element: career }) : props.showCareer(career));
	const showClass = (heroClass: HeroClass) => (useSheet ? setElementTarget({ kind: 'class', element: heroClass }) : props.showClass(heroClass));
	const showComplication = (complication: Complication) => (useSheet ? setElementTarget({ kind: 'complication', element: complication }) : props.showComplication(complication));
	const showKit = (kit: Kit) => (useSheet ? setElementTarget({ kind: 'kit', element: kit }) : props.showKit(kit));
	const showTitle = (title: Title) => (useSheet ? setElementTarget({ kind: 'title', element: title }) : props.showTitle(title));

	// Level Up: the new UI opens the editor at the class (its level stepper and the new level's choices); classic, the resources modal
	const levelUp: ToolbarAction | undefined = HeroLogic.canLevelUp(hero, options) ?
		{ key: 'level-up', label: 'Level Up', icon: <ArrowUpOutlined />, onClick: () => (useSheet ? navigation.goToHeroEdit(heroID!, 'class', true) : props.showHeroState(hero, HeroModalType.Resources)) }
		: undefined;
	const stacked = layout !== 'wide';

	const editAction: ToolbarAction = { key: 'edit', label: useSheet || stacked ? 'Edit hero' : 'Edit', icon: <EditOutlined />, accent: true, onClick: () => navigation.goToHeroEdit(heroID!, 'start', true) };
	// Desktop: a two-way switch beside Edit. Phone: a menu entry naming the other view
	const viewSwitch: ToolbarAction = {
		key: 'view',
		label: 'View',
		control: (
			<Segmented
				key='view'
				className='nu-view-switch'
				aria-label='View'
				options={[ { value: 'modern', label: 'Sheet' }, { value: 'classic', label: 'Classic' } ]}
				value={view === 'classic' ? 'classic' : 'modern'}
				onChange={value => setView(value)}
			/>
		)
	};
	const viewMenuAction: ToolbarAction = view === 'classic' ?
		{ key: 'view-modern', label: 'Hero sheet view', onClick: () => setView('modern') }
		: { key: 'view-classic', label: 'Classic view', onClick: () => setView('classic') };
	const otherActions: ToolbarAction[] = [
		exportAction,
		{ key: 'copy', label: 'Copy', icon: <CopyOutlined />, onClick: () => props.copyHero(hero) },
		{ key: 'delete', label: 'Delete', icon: <DeleteOutlined />, danger: true, onClick: () => props.deleteHero(hero) }
	];

	// New UI, desktop: outside the sheet (the Classic view), the header still matches the sheet's top bar
	const getPageHeader = () => {
		if (newUI && !stacked) {
			return <div className='nu-hero-bar-header nu-hero-bar-header--standalone'>{header}</div>;
		}
		return header;
	};

	const getSheet = (sheetHeader?: ReactNode) => (
		<HeroSheet
			header={sheetHeader}
			hero={sheetHero.hero ?? hero}
			sourcebooks={props.sourcebooks}
			onChangeHero={sheetHero.update}
			onEditHero={tab => navigation.goToHeroEdit(heroID!, tab, true)}
			onShowState={showState}
			onShowReference={page => setReferencePage(page)}
			onSelectAncestry={showAncestry}
			onSelectCulture={showCulture}
			onSelectCareer={showCareer}
			onSelectClass={showClass}
			onSelectComplication={showComplication}
			onSelectKit={showKit}
			onSelectTitle={showTitle}
			onSelectMonster={(_h, monster) => pending(monster.name, 'the Library\'s monster cards')}
			onSelectFollower={(_h, follower) => pending(follower.name, 'the Library\'s monster cards')}
			onSelectFixture={fixture => pending(fixture.name, 'the Library\'s monster cards')}
			onSelectCharacteristic={characteristic => pending(`${characteristic} test`, 'the new dice roller')}
			onSelectAbility={ability => props.showAbility(ability, hero)}
			onSetNotes={value => props.setNotes(hero, value)}
			findOpen={findOpen}
			onOpenFind={() => setFindOpen(true)}
			onCloseFind={() => setFindOpen(false)}
			title={hero.name || 'Unnamed Hero'}
			quickActions={levelUp ? [ editAction, levelUp ] : [ editAction ]}
			menu={stacked ? [ viewMenuAction, ...otherActions ] : otherActions}
			actions={[
				{ key: 'pdf', label: 'Export · PDF sheet', onClick: () => exportPdf('standard') },
				{ key: 'tutorial', label: `Tutorial mode · ${getTutorialModeName((sheetHero.hero ?? hero).state.tutorialMode)}`, onClick: () => setTutorialOpen(true) }
			]}
		/>
	);

	const getContent = () => {
		switch (view) {
			case 'modern':
				return (
					<HeroPanel
						hero={hero}
						sourcebooks={props.sourcebooks}
						onSelectAncestry={props.showAncestry}
						onSelectCulture={props.showCulture}
						onSelectCareer={props.showCareer}
						onSelectClass={props.showClass}
						onSelectComplication={props.showComplication}
						onSelectDomain={props.showDomain}
						onSelectKit={props.showKit}
						onSelectTitle={props.showTitle}
						onSelectMonster={props.showMonster}
						onSelectFollower={props.showFollower}
						onSelectFixture={props.showFixture}
						onSelectCharacteristic={characteristic => props.showCharacteristic(characteristic, hero)}
						onSelectFeature={feature => props.showFeature(feature, hero)}
						onSelectAbility={ability => props.showAbility(ability, hero)}
						onShowState={page => props.showHeroState(hero, page)}
						onShowReference={page => props.showHeroReference(hero, page)}
						onAddSquad={props.onAddSquad}
						onRemoveSquad={props.onRemoveSquad}
						onAddMonsterToSquad={props.onAddMonsterToSquad}
						onRemoveMonsterFromSquad={props.onRemoveMonsterFromSquad}
						onSelectControlledMonster={props.onSelectControlledMonster}
						onSelectControlledSquad={props.onSelectControlledSquad}
						onSetControlledMonsterDefeated={props.onSetControlledMonsterDefeated}
						onSetControlledMonsterHidden={props.onSetControlledMonsterHidden}
					/>
				);
			case 'classic':
				return (
					<>
						<div style={{ padding: '10px' }}>
							<NamePanel hero={hero} onShowState={page => props.showHeroState(hero, page)} />
						</div>
						<HeroSheetPage
							hero={hero}
							sourcebooks={props.sourcebooks}
						/>
					</>
				);
			case 'abilities':
				return (
					<StandardAbilitiesPage hero={hero} />
				);
		}
	};

	const header = (
		newUI ?
			<PageToolbar
				eyebrow={hero.folder ? `Heroes · ${hero.folder}` : 'Heroes'}
				title={hero.name || 'Unnamed Hero'}
				// The sheet's actions are in its floating button (HeroSheet); the desktop toolbar keeps the view switch.
				// Outside the sheet (the Classic view) the toolbar has them all
				secondary={useSheet ? (stacked ? [] : [ viewSwitch ]) : (stacked ? [] : [ editAction, viewSwitch ])}
				primary={useSheet ? undefined : levelUp}
				menu={
					useSheet ?
						undefined
						: (stacked ? [ editAction, viewMenuAction, ...otherActions ] : otherActions)
				}
				leading={<Portrait token={TokenLogic.fromHero(hero)} size={isSmall ? 48 : 64} />}
				details={<HeroIdentityLine hero={hero} onSelectAncestry={showAncestry} onSelectClass={showClass} onSelectCareer={showCareer} />}
			/>
			:
			<AppHeader subheader='Hero'>
				<ButtonGroup
					buttons={[
						{ type: 'button', label: isSmall ? undefined : 'Edit', icon: <EditOutlined />, onClick: () => navigation.goToHeroEdit(heroID!, 'details', true) },
						{ type: 'button', label: isSmall ? undefined : 'Copy', icon: <CopyOutlined />, onClick: () => props.copyHero(hero) },
						{
							type: 'dropdown',
							label: isSmall ? undefined : 'Export',
							icon: <UploadOutlined />,
							popover: (
								<div style={{ width: '325px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
									{
										![ 'classic', 'abilities' ].includes(view) ?
											<Alert
												type='info'
												showIcon={true}
												title='If you want to export your hero as a PDF, switch to Classic view.'
												action={<Button onClick={() => setView('classic')}>Classic</Button>}
											/>
											: null
									}
									{
										view === 'classic' ?
											<>
												<Button onClick={() => props.exportHeroPdf(hero, 'standard')}>Export as PDF</Button>
												<Button onClick={() => props.exportHeroPdf(hero, 'high')}>Export as PDF (high res)</Button>
											</>
											: null
									}
									{
										view === 'abilities' ?
											<Button onClick={() => props.exportStandardAbilities()}>Export as PDF</Button>
											: null
									}
									<Divider />
									<Button onClick={() => props.exportHeroData(hero)}>Export as Data</Button>
								</div>
							)
						},
						{ type: 'danger', label: isSmall ? undefined : 'Delete', icon: <DeleteOutlined />, onClick: () => props.deleteHero(hero) },
						{ type: 'control', control: <ViewSelector value={view} mode='hero' onChange={setView} /> },
						{ type: 'button', label: isSmall ? undefined : 'Close', icon: <CloseOutlined />, onClick: () => navigation.goToHeroList(hero.folder) }
					]}
				/>
			</AppHeader>
	);

	return (
		<ErrorBoundary>
			<div className='hero-view-page'>
				{useSheet ? null : getPageHeader()}
				{
					pdfExport && (view !== 'classic') ?
						<div className='nu-pdf-offscreen' aria-hidden='true'>
							<HeroSheetPage hero={hero} sourcebooks={props.sourcebooks} />
						</div>
						: null
				}
				<ErrorBoundary>
					{
						useSheet ?
							// One scroller for the header, the pinned vitals and the sections, so the header scrolls away
							<div className='hero-view-page-content nu-hero-scroll'>
								{stacked ? header : null}
								{getSheet(stacked ? undefined : header)}
							</div>
							:
							<div className={isSmall ? 'hero-view-page-content compact' : 'hero-view-page-content'}>
								{getContent()}
							</div>
					}
				</ErrorBoundary>
				<AppFooter
					page='heroes'
					hero={hero}
					params={props.params}
				/>
				<PlaceholderSheet info={placeholder} onClose={() => setPlaceholder(null)} />
				<ReferenceSheet open={!!referencePage} page={referencePage ?? undefined} hero={sheetHero.hero ?? hero} sourcebooks={props.sourcebooks} onClose={() => setReferencePage(null)} />
				<ConditionalSheet
					open={conditionalOpen}
					hero={sheetHero.hero ?? hero}
					sourcebooks={ExtensionLogic.getHeroSourcebooks(sheetHero.hero ?? hero, props.sourcebooks)}
					onChange={sheetHero.update}
					onClose={() => setConditionalOpen(false)}
				/>
				<TutorialModeDialog
					open={tutorialOpen}
					mode={(sheetHero.hero ?? hero).state.tutorialMode}
					onChange={mode => {
						const copy = Utils.copy(sheetHero.hero ?? hero);
						copy.state.tutorialMode = mode;
						sheetHero.update(copy);
					}}
					onClose={() => setTutorialOpen(false)}
				/>
				<ElementSheet target={elementTarget} hero={sheetHero.hero ?? hero} sourcebooks={props.sourcebooks} onClose={() => setElementTarget(null)} />
			</div>
		</ErrorBoundary>
	);
};
