import { BookOutlined, DesktopOutlined, InfoCircleOutlined, MoonOutlined, PlayCircleOutlined, ReadOutlined, SettingOutlined, SunOutlined, TeamOutlined, WarningFilled } from '@ant-design/icons';
import { FooterParams, openPatreon } from '@/components/panels/app-footer/app-footer';
import { NavAction, NavSection } from '@/components/panels/new-ui/nav-types';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { ReactNode, useState, useSyncExternalStore } from 'react';
import { useDataManager, useOptions, useSourcebooks } from '@/contexts/data-context';
import { BottomNav } from '@/components/panels/new-ui/bottom-nav/bottom-nav';
import { CookieConsent } from '@/components/panels/cookie-consent/cookie-consent';
import { HeaderBar } from '@/components/panels/new-ui/header-bar/header-bar';
import { LibraryCategoryLogic } from '@/logic/library-category-logic';
import { MoreDrawer } from '@/components/panels/new-ui/more-drawer/more-drawer';
import { ReferenceSheet } from '@/components/panels/new-ui/elements/reference-sheet/reference-sheet';
import { Sidebar } from '@/components/panels/new-ui/sidebar/sidebar';
import { ThemeMode } from '@/utils/theme';
import { useLayout } from '@/hooks/use-layout';
import { useNavigation } from '@/hooks/use-navigation';
import { usePageChrome } from '@/components/main/new-ui/page-chrome-context';
import { useTheme } from '@/hooks/use-theme';

import './app-shell.scss';

// Inline so it takes the text colour (currentColor) on the dark sidebar and in menus, in both themes
const PatreonIcon = () => (
	<svg className='nu-patreon-logo' viewBox='0 0 512 512' fill='currentColor' aria-hidden='true'>
		<path d='M490 153.8c-.1-65.4-51-119-110.7-138.3-74.2-24-172-20.5-242.9 12.9-85.8 40.5-112.8 129.3-113.8 217.8-.8 72.8 6.4 264.4 114.6 265.8 80.3 1 92.3-102.5 129.5-152.3 26.4-35.5 60.5-45.5 102.4-55.9 72-17.8 121.1-74.7 121-150l-.1 0z' />
	</svg>
);

interface Props {
	footerParams: FooterParams;
}

// Pages that are an area's root (the shield shows) rather than a page inside one (the back arrow shows)
const isTopLevel = (segments: string[]): boolean => {
	if (segments.length === 0 || segments[0] === 'session') {
		return true;
	}
	if (segments[0] === 'hero') {
		return !([ 'view', 'edit', 'sheet' ].includes(segments[1]));
	}
	if (segments[0] === 'library') {
		return segments.length <= 2;
	}
	return false;
};

const getTitle = (segments: string[], libraryLabels: Map<string, string>): string => {
	switch (segments[0]) {
		case undefined:
			return 'Welcome';
		case 'hero':
			switch (segments[1]) {
				case 'view':
					return 'Hero';
				case 'edit':
					return 'Edit Hero';
				case 'sheet':
					return 'Hero Sheet';
				default:
					return 'Heroes';
			}
		case 'library':
			if (segments[1] === 'edit') {
				return 'Edit Entry';
			}
			if (segments[1] === 'print') {
				return 'Print';
			}
			return libraryLabels.get(segments[1]) ?? 'Library';
		case 'session':
			return segments[1] === 'player' ? 'Player View' : 'Session';
		case 'backup':
			return 'Backup';
		case 'transfer':
			return 'Warehouse';
		case 'clocktower':
			return 'Clocktower';
		case 'oauth-redirect':
			return 'Connecting';
		case 'settings':
			return 'Settings';
		default:
			return 'Forge Steel';
	}
};

export const AppShell = (props: Props) => {
	const { footerParams } = props;
	const layout = useLayout();
	const chrome = usePageChrome();
	const pageActive = useSyncExternalStore(chrome.subscribe, chrome.getPageActive);
	const location = useLocation();
	const navigate = useNavigate();
	const navigation = useNavigation();
	const { themeMode, setTheme } = useTheme();
	const options = useOptions();
	const sourcebooks = useSourcebooks();
	const [ referenceOpen, setReferenceOpen ] = useState<boolean>(false);
	const dataManager = useDataManager();
	const [ moreOpen, setMoreOpen ] = useState<boolean>(false);

	const segments = location.pathname.split('/').filter(s => s.length > 0);
	const area = segments[0];

	const categories = LibraryCategoryLogic.getCategories(false);
	const allCategories = [ ...categories.player, ...categories.director, ...categories.homebrew ];
	const libraryLabels = new Map(allCategories.map(c => [ c.kind, c.label ]));

	const sections: NavSection[] = [
		{
			key: 'heroes',
			label: 'Heroes',
			icon: <TeamOutlined />,
			active: area === 'hero',
			onClick: () => navigation.goToHeroList()
		},
		{
			key: 'library',
			label: 'Library',
			icon: <BookOutlined />,
			active: area === 'library',
			// The library page lists its own kinds, so the sidebar doesn't repeat them
			onClick: () => navigation.goToLibrary('ancestry')
		},
		{
			key: 'session',
			label: 'Session',
			icon: <PlayCircleOutlined />,
			active: area === 'session',
			onClick: () => navigation.goToSession()
		}
	];

	// Opens a Light / Dark / System picker; the same setting as the theme switch in Settings
	const themeLabels: Record<ThemeMode, string> = { light: 'Light', dark: 'Dark', system: 'System' };
	const themeIcons: Record<ThemeMode, ReactNode> = { light: <SunOutlined />, dark: <MoonOutlined />, system: <DesktopOutlined /> };
	const themeAction: NavAction = {
		key: 'theme',
		label: 'Theme',
		icon: themeIcons[themeMode],
		onClick: () => null,
		picker: {
			choices: ([ 'light', 'dark', 'system' ] as ThemeMode[]).map(mode => ({ key: mode, label: themeLabels[mode], icon: themeIcons[mode] })),
			selected: themeMode,
			onSelect: key => setTheme(key as ThemeMode)
		}
	};

	// The same handlers the footer used (Warehouse stays in Settings, behind its feature flag)
	const actions: NavAction[] = [
		{ key: 'reference', label: 'Reference', icon: <ReadOutlined />, onClick: () => setReferenceOpen(true) },
		{ key: 'settings', label: 'Settings', icon: <SettingOutlined />, active: area === 'settings', onClick: () => navigation.goToSettings() },
		themeAction,
		{ key: 'about', label: 'About', icon: <InfoCircleOutlined />, onClick: footerParams.showAbout },
		{ key: 'patreon', label: 'Patreon', icon: <PatreonIcon />, external: true, onClick: openPatreon }
	];
	if (footerParams.errorsExist) {
		actions.push({ key: 'errors', label: 'Errors', icon: <WarningFilled className='nu-danger' />, onClick: footerParams.showErrors });
	}

	const { connectionSettings } = footerParams;
	const statusLabel = options.showDataSource && connectionSettings.dataSource ? connectionSettings.dataSource : undefined;

	const topLevel = isTopLevel(segments);
	const onBack = () => {
		const handler = chrome.getBackHandler();
		if (handler) {
			handler();
			return;
		}
		// React Router stores the history index in the state; index 0 is the first page of the session
		if ((window.history.state?.idx ?? 0) > 0) {
			navigate(-1);
		} else {
			navigation.goToWelcome();
		}
	};

	const toggleCollapsed = () => {
		dataManager.saveOptions({ ...options, sidebarCollapsed: !options.sidebarCollapsed });
	};

	// Compact and medium: the foot under the content, where a page's primary action goes
	const content = (
		<div className='nu-shell-content'>
			<div className='main'>
				<Outlet />
			</div>
			{layout !== 'wide' ? <div className='nu-shell-foot' ref={chrome.setFoot} /> : null}
			<CookieConsent variant='shell' />
			<ReferenceSheet open={referenceOpen} hero={null} sourcebooks={sourcebooks} onClose={() => setReferenceOpen(false)} />
		</div>
	);

	if (layout === 'wide') {
		return (
			<div className='nu-shell nu-shell--wide'>
				<Sidebar
					collapsed={options.sidebarCollapsed}
					sections={sections}
					actions={actions}
					statusLabel={statusLabel}
					onHome={() => navigation.goToWelcome()}
					onToggleCollapsed={toggleCollapsed}
				/>
				{content}
			</div>
		);
	}

	const more: NavAction = { key: 'more', label: 'More', icon: <span className='nu-more-dots'>⋯</span>, onClick: () => setMoreOpen(true) };

	return (
		<div className='nu-shell nu-shell--stacked'>
			<HeaderBar
				title={getTitle(segments, libraryLabels)}
				isTopLevel={topLevel}
				onHome={() => navigation.goToWelcome()}
				onBack={onBack}
				pageActive={pageActive}
				setPageNode={chrome.setHeader}
			/>
			{content}
			<BottomNav items={sections} more={more} />
			<MoreDrawer
				open={moreOpen}
				onClose={() => setMoreOpen(false)}
				actions={actions}
				statusLabel={statusLabel}
			/>
		</div>
	);
};
