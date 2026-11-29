import { Drawer, Segmented } from 'antd';
import { ExportOutlined } from '@ant-design/icons';
import { NavAction } from '@/components/panels/new-ui/nav-types';

import './more-drawer.scss';

interface Props {
	open: boolean;
	onClose: () => void;
	actions: NavAction[];
	statusLabel?: string;
}

// Temporary: still an Ant drawer; should become a Sheet (PLAN.md → To do)
export const MoreDrawer = (props: Props) => {
	return (
		<Drawer
			open={props.open}
			placement='bottom'
			title='More'
			size='auto'
			onClose={props.onClose}
			className='nu-more-drawer'
		>
			<ul className='nu-more-list'>
				{
					props.actions.map(action => action.picker ?
						<li key={action.key} className='nu-more-picker'>
							<span className='nu-more-icon' aria-hidden='true'>{action.icon}</span>
							<span className='nu-more-picker-label'>{action.label}</span>
							<Segmented
								value={action.picker.selected}
								options={action.picker.choices.map(c => ({ value: c.key, label: c.label }))}
								onChange={value => action.picker?.onSelect(value)}
							/>
						</li>
						:
						<li key={action.key}>
							<button
								type='button'
								className='nu-more-item'
								onClick={() => {
									props.onClose();
									action.onClick();
								}}
							>
								<span className='nu-more-icon' aria-hidden='true'>{action.icon}</span>
								<span>{action.label}</span>
								{action.external ? <ExportOutlined className='nu-more-external' aria-label='(opens in a new tab)' /> : null}
							</button>
						</li>
					)
				}
			</ul>
			{
				props.statusLabel ?
					<div className='nu-more-status'>{props.statusLabel}</div>
					: null
			}
		</Drawer>
	);
};
