import { ArrowLeftOutlined, EllipsisOutlined } from '@ant-design/icons';
import { Dropdown } from 'antd';
import { NavAction } from '@/components/panels/new-ui/nav-types';
import shield from '@/assets/forgesteel-shield-gold.png';

import './header-bar.scss';

interface Props {
	title: string;
	// Top-level pages show the shield (home); anything else shows a back arrow
	isTopLevel: boolean;
	onHome: () => void;
	onBack: () => void;
	// Up to two are shown as icons; the rest go in the "..." menu
	actions: NavAction[];
}

export const HeaderBar = (props: Props) => {
	const iconActions = props.actions.slice(0, 2);
	const menuActions = props.actions.slice(2);

	return (
		<header className='nu-header'>
			{
				props.isTopLevel ?
					<button type='button' className='nu-header-home' aria-label='Forge Steel, home' onClick={props.onHome}>
						<img className='nu-header-shield' src={shield} alt='' />
					</button>
					:
					<button type='button' className='nu-header-action' aria-label='Back' onClick={props.onBack}>
						<ArrowLeftOutlined aria-hidden='true' />
					</button>
			}

			<h1 className='nu-header-title'>{props.title}</h1>

			<div className='nu-header-actions'>
				{
					iconActions.map(action => (
						<button key={action.key} type='button' className='nu-header-action' aria-label={action.label} title={action.label} onClick={action.onClick}>
							{action.icon}
						</button>
					))
				}
				{
					menuActions.length > 0 ?
						<Dropdown
							trigger={[ 'click' ]}
							placement='bottomRight'
							menu={{
								items: menuActions.map(action => ({
									key: action.key,
									label: action.label,
									icon: action.icon,
									onClick: action.onClick
								}))
							}}
						>
							<button type='button' className='nu-header-action' aria-label='More actions' title='More actions'>
								<EllipsisOutlined aria-hidden='true' />
							</button>
						</Dropdown>
						: null
				}
			</div>
		</header>
	);
};
