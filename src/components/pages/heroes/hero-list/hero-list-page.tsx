import { AppFooter, FooterParams } from '@/components/panels/app-footer/app-footer';
import { Button, Divider, Space, Tabs, Upload } from 'antd';
import { DownloadOutlined, PlusOutlined, SearchOutlined, TeamOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { Hero, HeroOverview } from '@/models/hero';
import { HeroList, getHeroListMeta } from '@/components/panels/new-ui/hero-list/hero-list';
import { useHeroes, useHiddenSourcebookIDs, useOptions } from '@/contexts/data-context';
import { useMemo, useRef, useState } from 'react';
import { AppHeader } from '@/components/panels/app-header/app-header';
import { ButtonGroup } from '@/components/controls/button-group/button-group';
import { Collections } from '@/utils/collections';
import { Empty } from '@/components/controls/empty/empty';
import { ErrorBoundary } from '@/components/controls/error-boundary/error-boundary';
import { Expander } from '@/components/controls/expander/expander';
import { FindSheet } from '@/components/panels/new-ui/elements/find-sheet/find-sheet';
import { HeroLogic } from '@/logic/hero-logic';
import { HeroOverviewPanel } from '@/components/panels/hero-overview/hero-overview-panel';
import { PageToolbar } from '@/components/panels/new-ui/page-toolbar/page-toolbar';
import { PartySheet } from '@/components/panels/new-ui/hero-list/party-sheet';
import { PregenData } from '@/data/pregen-data';
import { PregenInfo } from '@/components/panels/token/token';
import { PregenLogic } from '@/logic/pregen-logic';
import { QuickActions } from '@/components/controls/new-ui/quick-actions/quick-actions';
import { SearchBox } from '@/components/controls/text-input/text-input';
import { SelectablePanel } from '@/components/controls/selectable-panel/selectable-panel';
import { Sourcebook } from '@/models/sourcebook';
import { ToolbarAction } from '@/components/panels/new-ui/nav-types';
import { Utils } from '@/utils/utils';
import { useIsSmall } from '@/hooks/use-is-small';
import { useNavigation } from '@/hooks/use-navigation';
import { useNewUI } from '@/hooks/use-new-ui';
import { useParams } from 'react-router';
import { useTitle } from '@/hooks/use-title';

import './hero-list-page.scss';

interface Props {
	sourcebooks: Sourcebook[];
	params: FooterParams;
	addHero: (folder: string) => void;
	importHero: (hero: Hero, folder: string) => void;
	importHeroes: (heroes: Hero[], folder: string) => void;
	showParty: (folder: string) => void;
	onActiveChanged: (hero: Hero) => void;
}

export const HeroListPage = (props: Props) => {
	const isSmall = useIsSmall();
	const navigation = useNavigation();
	const { folder } = useParams<{ folder: string }>();
	const [ previousTab, setPreviousTab ] = useState<string | undefined>(folder);
	const [ currentTab, setCurrentTab ] = useState<string>(folder ?? '');
	const [ searchTerm, setSearchTerm ] = useState<string>('');
	// New UI: the folder whose Party sheet is open
	const [ partyFolder, setPartyFolder ] = useState<string | null>(null);
	const importInput = useRef<HTMLInputElement>(null);
	// New UI: the list's scroller (for the floating button's ring) and Find a hero
	const listRef = useRef<HTMLDivElement>(null);
	const [ findOpen, setFindOpen ] = useState<boolean>(false);
	useTitle('Heroes');
	const newUI = useNewUI();
	const options = useOptions();
	const fullHeroes = useHeroes();
	const hiddenSourcebookIDs = useHiddenSourcebookIDs();
	const heroes = useMemo(() => {
		return fullHeroes.map(HeroLogic.createOverview);
	}, [ fullHeroes ]);

	if (folder !== previousTab) {
		setCurrentTab(folder ?? '');
		setPreviousTab(folder);
	}

	const folders = Collections.distinct(heroes.map(h => h.folder).sort(), f => f);
	if (folders.length === 0) {
		folders.push('');
	}

	// Hero files chosen to import, into the current folder
	const importHeroFiles = (files: File[]) => {
		Promise.all(files.map(f => f.text()))
			.then(texts => {
				const heroes = texts.map(json => JSON.parse(json) as Hero);
				props.importHeroes(heroes, currentTab);
			});
	};

	const getHeroes = (folder: string) => {
		return heroes
			.filter(h => h.folder === folder)
			.filter(h => Utils.textMatches([
				h.name,
				h.ancestry || '',
				h.background || '',
				h.class || '',
				h.complication || ''
			], searchTerm));
	};

	// New UI: the folders with a party to show (two or more shown heroes), for the menu's Party entry
	const partyFolders = folders.filter(f => heroes.filter(h => (h.folder === f) && h.isActive).length >= 2);
	const getPartyAction = (): ToolbarAction => {
		const label = (f: string) => f || (folders.length > 1 ? 'Unfiled' : 'Heroes');
		if (partyFolders.length > 1) {
			return { key: 'party', label: 'Party', icon: <TeamOutlined />, children: partyFolders.map(f => ({ key: `party-${f}`, label: label(f), onClick: () => setPartyFolder(f) })) };
		}
		return { key: 'party', label: 'Party', icon: <TeamOutlined />, disabled: partyFolders.length === 0, onClick: () => setPartyFolder(partyFolders[0]) };
	};

	const setActive = (hero: Hero, active: boolean) => {
		const copy = Utils.copy(hero);
		copy.isActive = active;
		props.onActiveChanged(copy);
	};

	const getHeroesSection = (list: HeroOverview[]) => {
		if (list.length === 0) {
			return (
				<Empty />
			);
		}

		return (
			<div className='hero-section-row'>
				{
					list.map(hero => {
						const fullHero = fullHeroes.find(h => h.id === hero.id);

						return (
							<SelectablePanel
								key={hero.id}
								watermark={hero.picture || undefined}
								onSelect={() => navigation.goToHeroView(hero.id)}
							>
								<HeroOverviewPanel
									hero={hero}
									visibility={
										fullHero ?
											{
												visible: hero.isActive,
												onSetVisibility: visible => {
													const copy = Utils.copy(fullHero);
													copy.isActive = visible;
													props.onActiveChanged(copy);
												}
											}
											: undefined
									}
								/>
							</SelectablePanel>
						);
					})
				}
			</div>
		);
	};

	return (
		<ErrorBoundary>
			<div className='hero-list-page'>
				{
					newUI ?
						<PageToolbar eyebrow='Heroes' title='Your Heroes' />
						:
						<AppHeader subheader='Heroes'>
							<ButtonGroup
								buttons={[
									{ type: 'control', control: <SearchBox searchTerm={searchTerm} setSearchTerm={setSearchTerm} /> },
									{
										type: 'dropdown',
										label: isSmall ? undefined : 'Add',
										icon: <PlusOutlined />,
										primary: true,
										popover: (
											<Space orientation='vertical' style={{ width: '300px' }}>
												<Button type='primary' block={true} icon={<PlusOutlined />} onClick={() => props.addHero(currentTab)}>
													Create a New Hero
												</Button>
												<Divider />
												<Upload
													style={{ width: '100%' }}
													accept='.drawsteel-hero,.ds-hero'
													multiple={true}
													showUploadList={false}
													beforeUpload={(file, fileList) => {
													// This is called once for each file chosen, each time with all of them;
													// they're imported together, the first time round
														if (file.uid === fileList[0].uid) {
															importHeroFiles(fileList);
														}
														return false;
													}}
												>
													<Button block={true} icon={<DownloadOutlined />}>
														Import Hero Files
													</Button>
												</Upload>
												<Button block={true} icon={<ThunderboltOutlined />} onClick={() => props.importHero(HeroLogic.createRandomHero(props.sourcebooks.filter(sb => !hiddenSourcebookIDs.includes(sb.id))), currentTab)}>
													Generate a Random Hero
												</Button>
												<Expander title='Use a premade example'>
													<Space orientation='vertical' style={{ width: '100%', maxHeight: '220px', overflowY: 'auto' }}>
														{
															PregenData.getPregens().map(p => (
																<Button
																	key={p.id}
																	className='container-button'
																	block={true}
																	onClick={() => {
																		const hero = PregenLogic.pregenToHero(p, props.sourcebooks, options);
																		props.importHero(hero, currentTab);
																	}}
																>
																	<PregenInfo pregen={p} />
																</Button>
															))
														}
													</Space>
												</Expander>
											</Space>
										)
									},
									{
										type: 'button',
										label: isSmall ? undefined : 'Party',
										icon: <TeamOutlined />,
										disabled: getHeroes(currentTab).filter(h => h.isActive).length < 2,
										onClick: () => props.showParty(currentTab)
									}
								]}
							/>
						</AppHeader>
				}
				{
					newUI ?
						<input ref={importInput} type='file' accept='.drawsteel-hero,.ds-hero' multiple={true} hidden={true} onChange={e => { importHeroFiles(Array.from(e.target.files ?? [])); e.target.value = ''; }} />
						: null
				}
				<ErrorBoundary>
					{
						newUI ?
							<div ref={listRef} className='hero-list-page-content nu-hero-list-page nu-fab-clear'>
								<HeroList
									heroes={fullHeroes}
									searchTerm=''
									onOpen={hero => navigation.goToHeroView(hero.id)}
									onSetActive={setActive}
									onShowParty={setPartyFolder}
									onNewHero={() => props.addHero(currentTab)}
								/>
								<PartySheet folder={partyFolder} heroes={fullHeroes} sourcebooks={props.sourcebooks} onClose={() => setPartyFolder(null)} />
								<FindSheet
									open={findOpen}
									onClose={() => setFindOpen(false)}
									title='Find a hero'
									hint='Search by name, ancestry, class, career or folder.'
									noun={[ 'hero', 'heroes' ]}
									sources={
										fullHeroes.map(h => ({
											title: h.name || 'Unnamed hero',
											section: h.folder,
											text: [ getHeroListMeta(h), h.culture?.name, h.career?.name, h.complication?.name, h.folder ].filter(x => !!x).join(' · '),
											onPick: () => navigation.goToHeroView(h.id)
										}))
									}
								/>
								<QuickActions
									title='Heroes'
									scrollRef={listRef}
									actions={[
										{ key: 'find', label: 'Find', icon: <SearchOutlined />, shortcut: '/', onClick: () => setFindOpen(true) },
										{ key: 'new', label: 'New Hero', icon: <PlusOutlined />, onClick: () => props.addHero(currentTab) },
										{ key: 'import', label: 'Import', icon: <DownloadOutlined />, onClick: () => importInput.current?.click() }
									]}
									menu={[
										{
											key: 'random',
											label: 'Generate a Random Hero',
											icon: <ThunderboltOutlined />,
											onClick: () => props.importHero(HeroLogic.createRandomHero(props.sourcebooks.filter(sb => !hiddenSourcebookIDs.includes(sb.id))), currentTab)
										},
										{
											key: 'premades',
											label: 'Use a premade example',
											children: PregenData.getPregens().map((p): ToolbarAction => ({
												key: p.id,
												label: p.name,
												onClick: () => props.importHero(PregenLogic.pregenToHero(p, props.sourcebooks, options), currentTab)
											}))
										},
										getPartyAction()
									]}
								/>
							</div>
							:
							<div className='hero-list-page-content'>
								<Tabs
									activeKey={currentTab}
									items={folders.map(f => ({
										key: f,
										label: (
											<div className='section-header'>
												<div className='section-title'>
													{f || 'Heroes'}
												</div>
												<div className='section-count'>
													{
														getHeroes(f).every(h => h.isActive) ?
															`${getHeroes(f).length}`
															:
															`${getHeroes(f).filter(h => h.isActive).length} of ${getHeroes(f).length}`
													}
												</div>
											</div>
										),
										children: getHeroesSection(getHeroes(f))
									}))}
									onChange={navigation.goToHeroList}
								/>
							</div>
					}
				</ErrorBoundary>
				<AppFooter
					page='heroes'
					hero={null}
					params={props.params}
				/>
			</div>
		</ErrorBoundary>
	);
};
