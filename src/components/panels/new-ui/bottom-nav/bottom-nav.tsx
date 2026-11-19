import { NavAction } from '@/components/panels/new-ui/nav-types';

import './bottom-nav.scss';

interface Props {
	items: NavAction[];
	more: NavAction;
}

export const BottomNav = (props: Props) => {
	return (
		<nav className='nu-bottom-nav' aria-label='Main'>
			{
				props.items.map(item => (
					<button
						key={item.key}
						type='button'
						className='nu-bottom-nav-item'
						aria-current={item.active ? 'page' : undefined}
						onClick={item.onClick}
					>
						<span className='nu-bottom-nav-icon' aria-hidden='true'>{item.icon}</span>
						<span className='nu-bottom-nav-label'>{item.label}</span>
					</button>
				))
			}
			<button
				type='button'
				className='nu-bottom-nav-item'
				aria-haspopup='dialog'
				onClick={props.more.onClick}
			>
				<span className='nu-bottom-nav-icon' aria-hidden='true'>{props.more.icon}</span>
				<span className='nu-bottom-nav-label'>{props.more.label}</span>
			</button>
		</nav>
	);
};
