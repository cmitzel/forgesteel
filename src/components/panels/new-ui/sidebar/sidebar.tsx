import { DatabaseFilled, DoubleLeftOutlined, DoubleRightOutlined, ExportOutlined } from '@ant-design/icons';
import { NavAction, NavSection } from '@/components/panels/new-ui/nav-types';
import { Dropdown } from 'antd';
import shield from '@/assets/forgesteel-shield-gold.png';

import './sidebar.scss';

interface Props {
	collapsed: boolean;
	sections: NavSection[];
	actions: NavAction[];
	statusLabel?: string;
	onHome: () => void;
	onToggleCollapsed: () => void;
}

const ItemButton = (props: { item: NavAction, collapsed: boolean, className: string }) => {
	const { item, collapsed, className } = props;
	const button = (
		<button
			type='button'
			className={className}
			aria-label={item.external ? `${item.label} (opens in a new tab)` : item.label}
			title={collapsed ? item.label : undefined}
			aria-current={item.active ? 'page' : undefined}
			aria-haspopup={item.picker ? 'menu' : undefined}
			onClick={item.picker ? undefined : item.onClick}
		>
			{item.icon ? <span className='nu-sidebar-icon' aria-hidden='true'>{item.icon}</span> : null}
			<span className='nu-sidebar-label'>{item.label}</span>
			{item.external ? <ExportOutlined className='nu-sidebar-external' aria-hidden='true' /> : null}
			<span className='nu-sidebar-dia' aria-hidden='true'>◆</span>
		</button>
	);

	if (!item.picker) {
		return button;
	}

	const picker = item.picker;
	return (
		<Dropdown
			trigger={[ 'click' ]}
			placement='topLeft'
			rootClassName='nu-sidebar-picker'
			menu={{
				selectable: true,
				selectedKeys: [ picker.selected ],
				items: picker.choices.map(c => ({ key: c.key, label: c.label, icon: c.icon })),
				onClick: info => picker.onSelect(info.key)
			}}
		>
			{button}
		</Dropdown>
	);
};

export const Sidebar = (props: Props) => {
	const { collapsed } = props;
	const className = collapsed ? 'nu-sidebar nu-sidebar--collapsed' : 'nu-sidebar';
	const toggleLabel = collapsed ? 'Expand sidebar' : 'Collapse sidebar';

	return (
		<nav className={className} aria-label='Main'>
			<button type='button' className='nu-sidebar-brand' aria-label='Forge Steel, home' title={collapsed ? 'Forge Steel' : undefined} onClick={props.onHome}>
				<img className='nu-sidebar-shield' src={shield} alt='' />
				<span className='nu-sidebar-wordmark'>Forge Steel</span>
			</button>

			<ul className='nu-sidebar-list'>
				{
					props.sections.map(section => (
						<li key={section.key}>
							<ItemButton item={section} collapsed={collapsed} className='nu-sidebar-item' />
						</li>
					))
				}
			</ul>

			<div className='nu-sidebar-spacer' />

			<ul className='nu-sidebar-list'>
				{
					props.actions.map(action => (
						<li key={action.key}>
							<ItemButton item={action} collapsed={collapsed} className='nu-sidebar-item' />
						</li>
					))
				}
			</ul>

			{
				props.statusLabel ?
					<div className='nu-sidebar-status' title={collapsed ? props.statusLabel : undefined}>
						<DatabaseFilled className='nu-sidebar-icon' aria-hidden='true' />
						<span className='nu-sidebar-label'>{props.statusLabel}</span>
					</div>
					: null
			}

			<button
				type='button'
				className='nu-sidebar-item nu-sidebar-toggle'
				aria-label={toggleLabel}
				aria-expanded={!collapsed}
				title={toggleLabel}
				onClick={props.onToggleCollapsed}
			>
				<span className='nu-sidebar-icon' aria-hidden='true'>{collapsed ? <DoubleRightOutlined /> : <DoubleLeftOutlined />}</span>
				<span className='nu-sidebar-label'>Collapse</span>
			</button>
		</nav>
	);
};
