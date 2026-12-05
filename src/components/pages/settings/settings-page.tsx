import { Button, Input, InputNumber, Popconfirm, Segmented, Select, Spin, Switch } from 'antd';
import { CloudServerOutlined, FlagFilled, LeftOutlined, SaveOutlined } from '@ant-design/icons';
import { ReactNode, useEffect, useMemo, useState } from 'react';
import { useDataManager, useHeroes, useOptions } from '@/contexts/data-context';
import { AbilityData } from '@/data/ability-data';
import { Collections } from '@/utils/collections';
import { ConnectionSettings } from '@/models/connection-settings';
import { ErrorBoundary } from '@/components/controls/error-boundary/error-boundary';
import { FeatureFlags } from '@/utils/feature-flags';
import { HeroAbilityCard } from '@/components/panels/new-ui/elements/ability-card/ability-card';
import { Options } from '@/models/options';
import { PageToolbar } from '@/components/panels/new-ui/page-toolbar/page-toolbar';
import { PanelWidth } from '@/enums/panel-width';
import { PatreonService } from '@/services/patreon-service';
import { PatreonSession } from '@/models/patreon-connection';
import { PickDialog } from '@/components/panels/new-ui/hero-edit/pick-prompt';
import { SheetPageSize } from '@/enums/sheet-page-size';
import { Stepper } from '@/components/controls/new-ui/stepper/stepper';
import { ThemeMode } from '@/utils/theme';
import { Utils } from '@/utils/utils';
import { WarehouseConnectionLogic } from '@/logic/warehouse-connection-logic';
import { applySheetTextColor } from '@/utils/sheet-text-color';
import { useLayout } from '@/hooks/use-layout';
import { useNavigation } from '@/hooks/use-navigation';
import { useParams } from 'react-router';
import { useTheme } from '@/hooks/use-theme';
import { useTitle } from '@/hooks/use-title';

import './settings-page.scss';

export type SettingsCategory = 'appearance' | 'heroes' | 'print' | 'director' | 'homebrew' | 'sync' | 'advanced' | 'classic';

interface Props {
	connectionSettings: ConnectionSettings;
	setConnectionSettings: (settings: ConnectionSettings) => Promise<void>;
}

const categories: { key: SettingsCategory, label: string }[] = [
	{ key: 'appearance', label: 'Appearance' },
	{ key: 'heroes', label: 'Heroes' },
	{ key: 'print', label: 'Print & PDF' },
	{ key: 'director', label: 'Director' },
	{ key: 'homebrew', label: 'Homebrew' },
	{ key: 'sync', label: 'Sync' },
	{ key: 'advanced', label: 'Advanced' },
	{ key: 'classic', label: 'Classic UI' }
];

const themeLabels: Record<ThemeMode, string> = { light: 'Light', system: 'System', dark: 'Dark' };

// One setting: what it is (and a line about it), and its control at the right; on phones the control goes under it
const Row = (props: { label: ReactNode, note?: ReactNode, children: ReactNode, stacked?: boolean }) => (
	<div className={props.stacked ? 'nu-setting nu-setting--stacked' : 'nu-setting'}>
		<div className='nu-setting-text'>
			<div className='nu-setting-label'>{props.label}</div>
			{props.note ? <div className='nu-setting-note'>{props.note}</div> : null}
		</div>
		<div className='nu-setting-control'>{props.children}</div>
	</div>
);

const Group = (props: { title?: string, note?: ReactNode, children: ReactNode }) => (
	<section className='nu-settings-group'>
		{props.title ? <h2 className='nu-settings-group-title'>{props.title}</h2> : null}
		{props.note ? <p className='nu-setting-note nu-settings-group-note'>{props.note}</p> : null}
		{props.children}
	</section>
);

/**
 * Settings, in the new UI (docs/new-ui/PLAN.md → Settings): a page of categories. Wide and medium: the categories down
 * the left, the chosen one's settings beside them. Compact: the categories as a list, each opening as its own page
 * (`/settings/:category`). Every option the classic Settings dialog has is here, grouped by where it takes effect;
 * the classic dialog stays as it is for the classic UI.
 */
export const SettingsPage = (props: Props) => {
	const { category } = useParams<{ category?: SettingsCategory }>();
	const navigation = useNavigation();
	const compact = useLayout() === 'compact';
	const { themeMode, setTheme } = useTheme();
	const heroes = useHeroes();
	const dataManager = useDataManager();
	// A working copy, so quick changes (a stepper held down) build on each other before the saved options come back
	const [ options, setOptions ] = useState<Options>(Utils.copy(useOptions()));
	useTitle('Settings');

	const current = categories.find(c => c.key === category) ?? (compact ? null : categories[0]);

	const set = <K extends keyof Options>(key: K, value: Options[K]) => {
		const copy = Utils.copy(options);
		copy[key] = value;
		setOptions(copy);
		dataManager.saveOptions(copy);
	};

	const parties = Collections.distinct(heroes.map(h => h.folder), f => f).filter(f => !!f).sort();

	const getSummary = (key: SettingsCategory) => {
		switch (key) {
			case 'appearance':
				return `${themeLabels[themeMode]} theme · New UI ${options.newUI ? 'on' : 'off'}`;
			case 'heroes':
				return `${options.xpPerLevel} XP per level`;
			case 'print':
				return `${options.classicSheetPageSize} · ${options.pageOrientation} · ${options.colorSheet ? 'colour' : 'black and white'}`;
			case 'director':
				return 'Encounters, difficulty, maps, monster builder';
			case 'homebrew':
				return `Clipboard buttons ${options.showClipboardOptions ? 'on' : 'off'}`;
			case 'sync':
				return props.connectionSettings.dataSource === 'Local' || !props.connectionSettings.dataSource ? 'This device only' : `${props.connectionSettings.dataSource} warehouse`;
			case 'advanced':
				return FeatureFlags.active().length === 1 ? '1 feature flag' : `${FeatureFlags.active().length} feature flags`;
			case 'classic':
				return 'Settings only the classic screens use';
		}
	};

	const getContent = (key: SettingsCategory) => {
		switch (key) {
			case 'appearance':
				return (
					<Group>
						<Row label='Theme'>
							<Segmented
								aria-label='Theme'
								value={themeMode}
								onChange={value => setTheme(value as ThemeMode)}
								options={([ 'light', 'system', 'dark' ] as ThemeMode[]).map(m => ({ value: m, label: themeLabels[m] }))}
							/>
						</Row>
						<Row label='Use new UI (preview)' note='Turn off to go back to the classic screens.'>
							<Switch aria-label='Use new UI' checked={options.newUI} onChange={value => set('newUI', value)} />
						</Row>
						<Row label='Show data source' note='Shows where your data is kept (this device, or a warehouse) in the sidebar.'>
							<Switch aria-label='Show data source' checked={options.showDataSource} onChange={value => set('showDataSource', value)} />
						</Row>
					</Group>
				);
			case 'heroes':
				return (
					<Group>
						<Row label='XP per level' note='How much experience a hero needs to reach each new level.'>
							<Stepper size='small' label='XP per level' value={options.xpPerLevel} min={1} onChange={value => set('xpPerLevel', value)} />
						</Row>
					</Group>
				);
			case 'print':
				return <PrintSettings options={options} set={set} />;
			case 'director':
				return (
					<>
						<Group title='Encounter runner'>
							<Row label='Show defeated combatants'>
								<Switch aria-label='Show defeated combatants' checked={options.showDefeatedCombatants} onChange={value => set('showDefeatedCombatants', value)} />
							</Row>
							{
								parties.length > 0 ?
									<Row label='Start encounters with' note='The folder of heroes added to an encounter when it starts.'>
										<Select
											aria-label='Start encounters with'
											className='nu-setting-select'
											value={options.party}
											options={[ '', ...parties ].map(p => ({ value: p, label: p || 'No heroes' }))}
											onChange={value => set('party', value || '')}
										/>
									</Row>
									: null
							}
						</Group>
						<Group title='Encounter and montage difficulty'>
							<Row label='Work out difficulty for' note='A folder of heroes, or a party you describe.'>
								<Select
									aria-label='Work out difficulty for'
									className='nu-setting-select'
									value={options.heroParty}
									options={[ ...parties, '' ].map(p => ({ value: p, label: p || 'A custom party' }))}
									onChange={value => set('heroParty', value || '')}
								/>
							</Row>
							{
								options.heroParty === '' ?
									<>
										<Row label='Number of heroes'>
											<Stepper size='small' label='Number of heroes' value={options.heroCount} min={1} onChange={value => set('heroCount', value)} />
										</Row>
										<Row label='Hero level'>
											<Stepper size='small' label='Hero level' value={options.heroLevel} min={1} max={10} onChange={value => set('heroLevel', value)} />
										</Row>
										<Row label='Victories'>
											<Stepper size='small' label='Victories' value={options.heroVictories} min={0} onChange={value => set('heroVictories', value)} />
										</Row>
									</>
									: null
							}
						</Group>
						<Group title='Tactical maps'>
							<Row label='Director map grid size' note='Pixels per square, in fives.'>
								<InputNumber aria-label='Director map grid size' min={5} step={5} value={options.gridSize} onChange={value => set('gridSize', value ?? 5)} />
							</Row>
							<Row label='Player map grid size' note='Pixels per square, in fives.'>
								<InputNumber aria-label='Player map grid size' min={5} step={5} value={options.playerGridSize} onChange={value => set('playerGridSize', value ?? 5)} />
							</Row>
						</Group>
						<Group title='Monster builder' note='Show data from similar monsters, matched on these:'>
							<Row label='Level'>
								<Switch aria-label='Match monster level' checked={options.similarLevel} onChange={value => set('similarLevel', value)} />
							</Row>
							<Row label='Role'>
								<Switch aria-label='Match monster role' checked={options.similarRole} onChange={value => set('similarRole', value)} />
							</Row>
							<Row label='Organization'>
								<Switch aria-label='Match monster organization' checked={options.similarOrganization} onChange={value => set('similarOrganization', value)} />
							</Row>
							<Row label='Size'>
								<Switch aria-label='Match monster size' checked={options.similarSize} onChange={value => set('similarSize', value)} />
							</Row>
						</Group>
					</>
				);
			case 'homebrew':
				return (
					<Group>
						<Row label='Show clipboard buttons' note='Copy and paste buttons in the homebrew editors.'>
							<Switch aria-label='Show clipboard buttons' checked={options.showClipboardOptions} onChange={value => set('showClipboardOptions', value)} />
						</Row>
					</Group>
				);
			case 'sync':
				return <SyncSettings connectionSettings={props.connectionSettings} setConnectionSettings={props.setConnectionSettings} onTransfer={navigation.goToTransfer} />;
			case 'advanced':
				return <FeatureFlagSettings />;
			case 'classic':
				return (
					<Group note='These change the classic interactive hero view only; the new UI doesn’t use them.'>
						<Row label='Show skills in groups'>
							<Switch aria-label='Show skills in groups' checked={options.showSkillsInGroups} onChange={value => set('showSkillsInGroups', value)} />
						</Row>
						<Row label='Show feature and ability sources'>
							<Switch aria-label='Show feature and ability sources' checked={options.showSources} onChange={value => set('showSources', value)} />
						</Row>
						<Row label='Ability card width' note={options.compactView ? 'Not used in the compact view.' : undefined}>
							<Select
								aria-label='Ability card width'
								className='nu-setting-select'
								disabled={options.compactView}
								value={options.abilityWidth}
								options={[
									{ value: PanelWidth.Narrow, label: 'Small' },
									{ value: PanelWidth.Medium, label: 'Medium' },
									{ value: PanelWidth.Wide, label: 'Large' },
									{ value: PanelWidth.ExtraWide, label: 'Extra large' }
								]}
								onChange={value => set('abilityWidth', value)}
							/>
						</Row>
						<Row label='Single page'>
							<Switch aria-label='Single page' checked={options.singlePage} onChange={value => set('singlePage', value)} />
						</Row>
						<Row label='Compact'>
							<Switch aria-label='Compact' checked={options.compactView} onChange={value => set('compactView', value)} />
						</Row>
					</Group>
				);
		}
	};

	const getNav = () => (
		<nav className='nu-settings-nav' aria-label='Settings categories'>
			{
				categories.map(c => (
					<button
						key={c.key}
						type='button'
						className={c.key === current?.key ? 'nu-settings-nav-item nu-settings-nav-item--active' : 'nu-settings-nav-item'}
						aria-current={c.key === current?.key ? 'page' : undefined}
						onClick={() => navigation.goToSettings(c.key)}
					>
						<span className='nu-settings-nav-label'>{c.label}</span>
						{compact ? <span className='nu-settings-nav-summary'>{getSummary(c.key)}</span> : null}
					</button>
				))
			}
		</nav>
	);

	return (
		<ErrorBoundary>
			<div className='nu-settings-page'>
				<PageToolbar eyebrow={current && compact ? 'Settings' : 'Forge Steel'} title={current && compact ? current.label : 'Settings'} />
				<div className='nu-settings-scroll'>
					<div className={compact ? 'nu-settings nu-settings--compact' : 'nu-settings'}>
						{!compact || !current ? getNav() : null}
						{
							current ?
								<div className='nu-settings-content'>
									{
										compact ?
											<Button type='link' className='nu-settings-back' icon={<LeftOutlined />} onClick={() => navigation.goToSettings()}>
												All settings
											</Button>
											: <h1 className='nu-settings-title'>{current.label}</h1>
									}
									<ErrorBoundary>
										{getContent(current.key)}
									</ErrorBoundary>
								</div>
								: null
						}
					</div>
				</div>
			</div>
		</ErrorBoundary>
	);
};

const featureNotes: Record<Options['featuresInclude'], string> = {
	'minimal': 'No abilities; only perks, text features and the like.',
	'no-basic': 'Leaves out bonuses, skills, languages and the like; still shows abilities.',
	'all': 'Every feature, to see where all the numbers come from.'
};

// Printing a hero (the PDF and the classic printable sheet)
const PrintSettings = (props: { options: Options, set: <K extends keyof Options>(key: K, value: Options[K]) => void }) => {
	const options = props.options;
	const [ choosing, setChoosing ] = useState<boolean>(false);
	const standard = AbilityData.standardAbilities;
	const shown = options.shownStandardAbilities;
	const mode = shown.length === 0 ? 'none' : (shown.length === standard.length ? 'all' : 'custom');

	// The classic sheet reads its text greys from CSS variables
	applySheetTextColor(options.sheetTextColor);

	const setMode = (value: string) => {
		switch (value) {
			case 'none':
				props.set('shownStandardAbilities', []);
				break;
			case 'all':
				props.set('shownStandardAbilities', standard.map(a => a.id));
				break;
			case 'custom':
				setChoosing(true);
				break;
		}
	};

	return (
		<>
			<Group title='Page'>
				<Row label='Page size'>
					<Segmented aria-label='Page size' value={options.classicSheetPageSize} options={[ SheetPageSize.Letter, SheetPageSize.A4 ]} onChange={value => props.set('classicSheetPageSize', value as SheetPageSize)} />
				</Row>
				<Row label='Orientation'>
					<Segmented aria-label='Orientation' value={options.pageOrientation} options={[ { value: 'portrait', label: 'Portrait' }, { value: 'landscape', label: 'Landscape' } ]} onChange={value => props.set('pageOrientation', value as 'portrait' | 'landscape')} />
				</Row>
				<Row label='Use colour'>
					<Switch aria-label='Use colour' checked={options.colorSheet} onChange={value => props.set('colorSheet', value)} />
				</Row>
				{
					options.colorSheet ?
						<Row label='Colour scheme'>
							<Segmented aria-label='Colour scheme' value={options.colorScheme} options={[ { value: 'community', label: 'Community' }, { value: 'classic', label: 'Classic' } ]} onChange={value => props.set('colorScheme', value as 'community' | 'classic')} />
						</Row>
						: null
				}
				<Row label='Text contrast'>
					<Segmented
						aria-label='Text contrast'
						value={options.sheetTextColor}
						options={[ { value: 'dark', label: 'Higher' }, { value: 'default', label: 'Default' }, { value: 'light', label: 'Lower' } ]}
						onChange={value => {
							applySheetTextColor(value as 'light' | 'default' | 'dark');
							props.set('sheetTextColor', value as 'light' | 'default' | 'dark');
						}}
					/>
				</Row>
			</Group>
			<Group title='Contents'>
				<Row label='Show play state' note='Current stamina, recoveries, conditions and the like, rather than a blank sheet.'>
					<Switch aria-label='Show play state' checked={options.includePlayState} onChange={value => props.set('includePlayState', value)} />
				</Row>
				<Row label='Work out power roll bonuses'>
					<Switch aria-label='Work out power roll bonuses' checked={options.showPowerRollCalculation} onChange={value => props.set('showPowerRollCalculation', value)} />
				</Row>
				<Row label='Class features' note={featureNotes[options.featuresInclude]}>
					<Select
						aria-label='Class features'
						className='nu-setting-select'
						value={options.featuresInclude}
						options={[ { value: 'minimal', label: 'Minimal' }, { value: 'no-basic', label: 'No simple' }, { value: 'all', label: 'All' } ]}
						onChange={value => props.set('featuresInclude', value)}
					/>
				</Row>
				<Row
					label='Standard abilities'
					note={mode === 'custom' ? `${shown.length} of ${standard.length} chosen` : 'Which of the standard maneuvers and actions to print.'}
				>
					<Segmented aria-label='Standard abilities' value={mode} options={[ { value: 'none', label: 'None' }, { value: 'custom', label: 'Choose' }, { value: 'all', label: 'All' } ]} onChange={value => setMode(value as string)} />
				</Row>
				{mode === 'custom' ? <Button className='nu-settings-inline-button' onClick={() => setChoosing(true)}>Choose standard abilities</Button> : null}
			</Group>
			<Group title='Troubleshooting'>
				<Row label='Debug classic sheet' note='Outlines the sheet’s boxes, for working on its layout.'>
					<Switch aria-label='Debug classic sheet' checked={options.debugClassicSheet} onChange={value => props.set('debugClassicSheet', value)} />
				</Row>
			</Group>
			<PickDialog
				open={choosing}
				title='Standard abilities'
				description='The standard abilities printed on the hero’s sheet.'
				multiple={true}
				random={false}
				pickedIDs={shown}
				groups={[
					{
						items: standard.map(a => ({
							id: a.id,
							name: a.name,
							summary: a.description,
							element: a,
							preview: <HeroAbilityCard ability={a} />,
							onChoose: () => props.set('shownStandardAbilities', shown.includes(a.id) ? shown.filter(id => id !== a.id) : [ ...shown, a.id ])
						}))
					}
				]}
				onClose={() => setChoosing(false)}
			/>
		</>
	);
};

// Patreon, the warehouse (by hand, behind its feature flag), and moving local data to the warehouse
const SyncSettings = (props: { connectionSettings: ConnectionSettings, setConnectionSettings: (settings: ConnectionSettings) => Promise<void>, onTransfer: () => void }) => {
	const [ settings, setSettings ] = useState<ConnectionSettings>(Utils.copy(props.connectionSettings));
	const [ changed, setChanged ] = useState<boolean>(false);
	const [ reloadNeeded, setReloadNeeded ] = useState<boolean>(false);
	const [ testing, setTesting ] = useState<boolean>(false);
	const [ result, setResult ] = useState<{ success: boolean, message: string, field?: 'host' | 'token' } | null>(null);
	const [ session, setSession ] = useState<PatreonSession | null>(null);
	const [ sessionState, setSessionState ] = useState<'loading' | 'ready' | 'error'>('loading');
	const service = useMemo(() => new PatreonService(), []);

	useEffect(() => {
		service.getPatreonSession()
			.then(s => {
				setSession(s);
				setSessionState('ready');
			})
			.catch(err => {
				console.error(err);
				setSessionState('error');
			});
	}, [ service ]);

	const save = (value: ConnectionSettings) => {
		props.setConnectionSettings(value).then(() => setReloadNeeded(true));
	};

	const edit = (changes: Partial<ConnectionSettings>) => {
		setSettings({ ...settings, ...changes });
		setChanged(true);
		setResult(null);
	};

	const test = () => {
		const normalized = WarehouseConnectionLogic.normalize(settings);
		setSettings(normalized);
		setTesting(true);
		WarehouseConnectionLogic.test(normalized)
			.then(setResult)
			.finally(() => setTesting(false));
	};

	const connectPatreon = () => {
		service.getPatreonAuthUrl()
			.then(url => window.location.href = url)
			.catch(err => setResult({ success: false, message: `Error connecting with Patreon: ${Utils.getErrorMessage(err)}` }));
	};

	const disconnectPatreon = () => {
		service.logoutPatreon()
			.then(() => props.setConnectionSettings({ ...Utils.copy(props.connectionSettings), patreonConnected: false, usePatreonWarehouse: false }))
			.then(() => location.reload());
	};

	const usingWarehouse = props.connectionSettings.useManualWarehouse || props.connectionSettings.usePatreonWarehouse;

	return (
		<>
			<Group title='Patreon' note='Patrons of Forge Steel get its warehouse: their heroes and homebrew kept online, on every device they sign in on.'>
				{
					sessionState === 'loading' ?
						<div className='nu-settings-loading'><Spin size='small' /> Checking your Patreon connection…</div>
						: null
				}
				{
					sessionState === 'error' ?
						<p className='nu-setting-note'>Patreon couldn’t be reached right now.</p>
						: null
				}
				{
					sessionState === 'ready' && session?.authenticated ?
						<>
							{
								session.connections.map(c => (
									<Row
										key={c.id}
										label={c.name}
										note={c.status?.tiers?.length ? c.status.tiers.map(t => t.title).join(', ') : undefined}
									>
										<span className={c.status?.patron ? 'nu-settings-status nu-settings-status--on' : 'nu-settings-status'}>
											{c.status?.patron ? `Patron since ${new Date(c.status.start).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}` : 'Not a patron'}
										</span>
									</Row>
								))
							}
							<Popconfirm title='Disconnect from Patreon? Forge Steel will reload.' okText='Disconnect' okButtonProps={{ danger: true }} onConfirm={disconnectPatreon}>
								<Button danger={true} className='nu-settings-inline-button'>Disconnect from Patreon</Button>
							</Popconfirm>
						</>
						: null
				}
				{
					sessionState === 'ready' && !session?.authenticated ?
						<Button type='primary' className='nu-settings-inline-button' onClick={connectPatreon}>Connect with Patreon</Button>
						: null
				}
			</Group>
			{
				usingWarehouse ?
					<Group title='Your data' note={props.connectionSettings.usePatreonWarehouse ? 'You have the patron warehouse. Move the heroes and homebrew on this device into it:' : 'Move the heroes and homebrew on this device into the warehouse:'}>
						<Button className='nu-settings-inline-button' onClick={props.onTransfer}>Transfer data</Button>
					</Group>
					: null
			}
			{
				FeatureFlags.hasFlag(FeatureFlags.warehouse.code) ?
					<Group title='Warehouse' note={settings.usePatreonWarehouse ? 'You’re a patron with the patron warehouse already; you don’t need to connect to one by hand.' : 'Connect to a Forge Steel Warehouse of your own.'}>
						<Row label='Connect by hand'>
							<Switch aria-label='Connect to a warehouse by hand' checked={settings.useManualWarehouse} onChange={value => edit({ useManualWarehouse: value })} />
						</Row>
						{
							settings.useManualWarehouse ?
								<>
									<Row label='Host' stacked={true}>
										<Input
											aria-label='Warehouse host'
											placeholder='https://warehouse.example.com'
											status={result?.field === 'host' ? 'error' : undefined}
											value={settings.warehouseHost}
											onChange={e => edit({ warehouseHost: e.target.value })}
										/>
									</Row>
									<Row label='API token' stacked={true}>
										<Input.Password
											aria-label='Warehouse API token'
											placeholder='API token'
											status={result?.field === 'token' ? 'error' : undefined}
											value={settings.warehouseToken}
											onChange={e => edit({ warehouseToken: e.target.value })}
										/>
									</Row>
								</>
								: null
						}
						<div className='nu-settings-actions'>
							{settings.useManualWarehouse ? <Button icon={<CloudServerOutlined />} loading={testing} onClick={test}>Test connection</Button> : null}
							<Button
								type='primary'
								icon={<SaveOutlined />}
								disabled={!changed}
								onClick={() => {
									const normalized = WarehouseConnectionLogic.normalize(settings);
									setSettings(normalized);
									setChanged(false);
									save(normalized);
								}}
							>
								Save
							</Button>
						</div>
					</Group>
					: null
			}
			{result ? <p className={result.success ? 'nu-settings-result nu-settings-result--success' : 'nu-settings-result nu-settings-result--error'} role='status'>{result.message}</p> : null}
			{
				reloadNeeded ?
					<div className='nu-settings-reload' role='status'>
						<span>Reload Forge Steel to use the new connection.</span>
						<Button type='primary' size='small' onClick={() => location.reload()}>Reload</Button>
					</div>
					: null
			}
		</>
	);
};

// Feature flags: codes that turn on features still being tried out
const FeatureFlagSettings = () => {
	const [ code, setCode ] = useState<string>('');
	const [ , setVersion ] = useState<number>(0);
	const valid = !!code && FeatureFlags.flagExists(Utils.hashCode(code)) && !FeatureFlags.hasFlag(Utils.hashCode(code));
	const active = FeatureFlags.active();

	const add = () => {
		FeatureFlags.add(Utils.hashCode(code));
		setCode('');
		setVersion(v => v + 1);
	};

	return (
		<Group title='Feature flags' note='Codes that turn on features still being tried out. You’ll be given one if you need it.'>
			<Row label='Add a code' stacked={true}>
				<div className='nu-settings-flag-add'>
					<Input aria-label='Feature flag code' placeholder='Feature flag code' allowClear={true} value={code} onChange={e => setCode(e.target.value)} onPressEnter={() => valid && add()} />
					<Button disabled={!valid} onClick={add}>Add</Button>
				</div>
			</Row>
			{
				active.length > 0 ?
					active.map(flag => (
						<Row key={flag.code} label={<><FlagFilled className='nu-settings-flag-icon' /> {flag.description}</>}>
							<Popconfirm
								title='Remove this flag? Forge Steel will reload.'
								okText='Remove'
								okButtonProps={{ danger: true }}
								onConfirm={() => {
									FeatureFlags.remove(flag.code);
									window.location.reload();
								}}
							>
								<Button danger={true} size='small'>Remove</Button>
							</Popconfirm>
						</Row>
					))
					: <p className='nu-setting-note'>No feature flags are on.</p>
			}
		</Group>
	);
};
