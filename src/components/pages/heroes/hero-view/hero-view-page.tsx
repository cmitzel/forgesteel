import { Alert, Button, Divider } from 'antd';
import { AppFooter, FooterParams } from '@/components/panels/app-footer/app-footer';
import { ArrowUpOutlined, CloseOutlined, CopyOutlined, DeleteOutlined, EditOutlined, UploadOutlined } from '@ant-design/icons';
import { useHeroes, useOptions } from '@/contexts/data-context';
import { useMemo, useState } from 'react';
import { Ability } from '@/models/ability';
import { Ancestry } from '@/models/ancestry';
import { AppHeader } from '@/components/panels/app-header/app-header';
import { ButtonGroup } from '@/components/controls/button-group/button-group';
import { Career } from '@/models/career';
import { Characteristic } from '@/enums/characteristic';
import { Complication } from '@/models/complication';
import { Culture } from '@/models/culture';
import { Domain } from '@/models/domain';
import { EncounterSlot } from '@/models/encounter';
import { ErrorBoundary } from '@/components/controls/error-boundary/error-boundary';
import { Feature } from '@/models/feature';
import { Fixture } from '@/models/fixture';
import { Follower } from '@/models/follower';
import { Hero } from '@/models/hero';
import { HeroClass } from '@/models/class';
import { HeroLogic } from '@/logic/hero-logic';
import { HeroModalType } from '@/enums/hero-modal-type';
import { HeroPanel } from '@/components/panels/hero/hero-panel';
import { HeroSheetPage } from '@/components/pages/heroes/hero-sheet/hero-sheet-page';
import { Kit } from '@/models/kit';
import { Monster } from '@/models/monster';
import { NamePanel } from '@/components/panels/hero/name/name-panel';
import { PageToolbar } from '@/components/panels/new-ui/page-toolbar/page-toolbar';
import { RulesPage } from '@/enums/rules-page';
import { Sourcebook } from '@/models/sourcebook';
import { StandardAbilitiesPage } from '@/components/pages/heroes/hero-sheet/standard-abilities-page';
import { SummoningInfo } from '@/models/summon';
import { Title } from '@/models/title';
import { ToolbarAction } from '@/components/panels/new-ui/nav-types';
import { ViewSelector } from '@/components/panels/view-selector/view-selector';
import { useIsSmall } from '@/hooks/use-is-small';
import { useNavigation } from '@/hooks/use-navigation';
import { useNewUI } from '@/hooks/use-new-ui';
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
	exportHeroPdf: (hero: Hero, resolution: 'standard' | 'high') => void;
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
	const newUI = useNewUI();
	const options = useOptions();
	const heroes = useHeroes();
	const hero = useMemo(
		() => heroes.find(h => h.id === heroID),
		[ heroID, heroes ]
	);
	useTitle(hero?.name || 'Unnamed Hero');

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

	// New UI: Export offers what the Export popover offers, for the current view
	const exportActions: ToolbarAction[] = [
		...(![ 'classic', 'abilities' ].includes(view) ? [ { key: 'classic-view', label: 'Switch to Classic view for PDF', onClick: () => setView('classic') } ] : []),
		...(view === 'classic'
			? [
				{ key: 'pdf', label: 'Export as PDF', onClick: () => props.exportHeroPdf(hero, 'standard') },
				{ key: 'pdf-high', label: 'Export as PDF (high res)', onClick: () => props.exportHeroPdf(hero, 'high') }
			]
			: []),
		...(view === 'abilities' ? [ { key: 'abilities-pdf', label: 'Export as PDF', onClick: () => props.exportStandardAbilities() } ] : []),
		{ key: 'data', label: 'Export as Data', onClick: () => props.exportHeroData(hero) }
	];

	// Level Up lives in the resources modal, which the stats panel's arrow also opens
	const levelUp: ToolbarAction | undefined = HeroLogic.canLevelUp(hero, options) ?
		{ key: 'level-up', label: 'Level Up', icon: <ArrowUpOutlined />, onClick: () => props.showHeroState(hero, HeroModalType.Resources) }
		: undefined;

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
						onChangeHero={props.updateHero}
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

	return (
		<ErrorBoundary>
			<div className='hero-view-page'>
				{
					newUI ?
						<PageToolbar
							eyebrow={hero.folder ? `Heroes · ${hero.folder}` : 'Heroes'}
							title={hero.name || 'Unnamed Hero'}
							secondary={[
								{ key: 'edit', label: 'Edit', icon: <EditOutlined />, onClick: () => navigation.goToHeroEdit(heroID!, 'details') },
								{ key: 'export', label: 'Export', icon: <UploadOutlined />, children: exportActions }
							]}
							primary={levelUp}
							menu={[
								{ key: 'copy', label: 'Copy', icon: <CopyOutlined />, onClick: () => props.copyHero(hero) },
								{ key: 'close', label: 'Close', icon: <CloseOutlined />, onClick: () => navigation.goToHeroList(hero.folder) },
								{ key: 'delete', label: 'Delete', icon: <DeleteOutlined />, danger: true, onClick: () => props.deleteHero(hero) }
							]}
							extra={<ViewSelector value={view} mode='hero' onChange={setView} />}
						/>
						:
						<AppHeader subheader='Hero'>
							<ButtonGroup
								buttons={[
									{ type: 'button', label: isSmall ? undefined : 'Edit', icon: <EditOutlined />, onClick: () => navigation.goToHeroEdit(heroID!, 'details') },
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
				}
				<ErrorBoundary>
					<div className={isSmall ? 'hero-view-page-content compact' : 'hero-view-page-content'}>
						{getContent()}
					</div>
				</ErrorBoundary>
				<AppFooter
					page='heroes'
					hero={hero}
					params={props.params}
				/>
			</div>
		</ErrorBoundary>
	);
};
