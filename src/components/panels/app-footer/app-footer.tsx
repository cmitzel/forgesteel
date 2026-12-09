import { BookOutlined, DatabaseFilled, InfoCircleOutlined, PlayCircleOutlined, QuestionCircleOutlined, ReadOutlined, SettingOutlined, TeamOutlined, WarningFilled } from '@ant-design/icons';
import { Button, Divider, Flex, Space, Tag } from 'antd';
import { ButtonConfig, ButtonGroup } from '@/components/controls/button-group/button-group';
import { ConnectionSettings } from '@/models/connection-settings';
import { CookieConsent } from '@/components/panels/cookie-consent/cookie-consent';
import { HelpLogic } from '@/logic/help-logic';
import { Hero } from '@/models/hero';
import shield from '@/assets/shield.png';
import { useIsSmall } from '@/hooks/use-is-small';
import { useLocation } from 'react-router';
import { useNavigation } from '@/hooks/use-navigation';
import { useNewUI } from '@/hooks/use-new-ui';
import { useOptions } from '@/contexts/data-context';

import './app-footer.scss';

import patreon from '@/assets/icons/patreon.svg';

// Shared with the new UI shell, which offers the same link
export const openPatreon = () => {
	window.open('https://www.patreon.com/cw/andyaiken', '_blank');
};

export interface FooterParams {
	errorsExist: boolean;
	showReference: (hero: Hero | null) => void;
	showAbout: () => void;
	showSettings: () => void;
	showErrors: () => void;
	connectionSettings: ConnectionSettings;
}

interface Props {
	page: 'welcome' | 'heroes' | 'library' | 'session' | 'player-view' | 'clocktower' | 'help';
	hero: Hero | null;
	params: FooterParams;
}

export const AppFooter = (props: Props) => {
	const isSmall = useIsSmall();
	const newUI = useNewUI();
	const navigation = useNavigation();
	const location = useLocation();
	const options = useOptions();

	// The new UI shell replaces the footer on every page
	if (newUI) {
		return null;
	}

	const actions: ButtonConfig[] = [
		// Opens on the topic for whatever screen this is
		{ type: 'button', label: isSmall ? undefined : 'Help', icon: <QuestionCircleOutlined />, tooltip: 'Help', onClick: () => navigation.goToHelp(HelpLogic.getTopicIDForPath(location.pathname)) },
		{ type: 'button', label: isSmall ? undefined : 'Reference', icon: <ReadOutlined />, tooltip: 'Reference', onClick: () => props.params.showReference(props.hero) },
		{ type: 'button', label: isSmall ? undefined : 'Settings', icon: <SettingOutlined />, tooltip: 'Settings', onClick: props.params.showSettings },
		{ type: 'button', label: isSmall ? undefined : 'About', icon: <InfoCircleOutlined />, tooltip: 'About', onClick: props.params.showAbout },
		{ type: 'button', label: isSmall ? undefined : 'Patreon', icon: <img className='patreon-logo' src={patreon} style={{ width: '14px', height: '14px' }} />, tooltip: 'Patreon', onClick: openPatreon }
	];
	if (props.params.errorsExist) {
		actions.push({ type: 'button', icon: <WarningFilled className='danger' />, tooltip: 'Errors', onClick: props.params.showErrors });
	}

	return (
		<>
			<div className={isSmall ? 'app-footer compact' : 'app-footer'}>
				{
					(props.page === 'player-view') ?
						<div />
						:
						<Flex className='navigation-buttons-panel' align='center' gap={2}>
							<Button type='text' className={props.page === 'welcome' ? 'selected' : ''} icon={<img className='logo-icon' src={shield} />} onClick={() => navigation.goToWelcome()} />
							<Divider orientation='vertical' />
							<Button type='text' className={props.page === 'heroes' ? 'selected' : ''} icon={<TeamOutlined />} onClick={() => navigation.goToHeroList()}>
								{isSmall ? null : 'Heroes'}
							</Button>
							<Divider orientation='vertical' />
							<Button type='text' className={props.page === 'library' ? 'selected' : ''} icon={<BookOutlined />} onClick={() => navigation.goToLibrary('ancestry')}>
								{isSmall ? null : 'Library'}
							</Button>
							<Divider orientation='vertical' />
							<Button type='text' className={props.page === 'session' ? 'selected' : ''} icon={<PlayCircleOutlined />} onClick={() => navigation.goToSession()}>
								{isSmall ? null : 'Session'}
							</Button>
						</Flex>
				}
				<CookieConsent variant='footer' />
				<Space>
					{
						options.showDataSource && props.params.connectionSettings.dataSource && !isSmall ?
							<Tag
								icon={<DatabaseFilled />}
								variant='outlined'
								color='blue'
							>
								{props.params.connectionSettings.dataSource}
							</Tag>
							: null
					}
					<ButtonGroup buttons={actions} />
				</Space>
			</div>
		</>
	);
};
