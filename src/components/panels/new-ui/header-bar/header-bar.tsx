import { ArrowLeftOutlined } from '@ant-design/icons';
import shield from '@/assets/forgesteel-shield-gold.png';

import './header-bar.scss';

interface Props {
	// The route's title, used unless the page has its own toolbar
	title: string;
	// Top-level pages show the shield (home); anything else shows a back arrow
	isTopLevel: boolean;
	// Desktop leaves the shield (home) to the sidebar, so a top-level page's bar has only its title
	showHome?: boolean;
	onHome: () => void;
	onBack: () => void;
	// When a page has a PageToolbar, its title and actions render into this slot instead of the route title
	pageActive: boolean;
	setPageNode: (node: HTMLElement | null) => void;
}

export const HeaderBar = (props: Props) => {
	return (
		<header className='nu-header'>
			{
				props.isTopLevel ?
					(props.showHome ?? true) &&
					<button type='button' className='nu-header-home' aria-label='Forge Steel, home' onClick={props.onHome}>
						<img className='nu-header-shield' src={shield} alt='' />
					</button>
					:
					<button type='button' className='nu-header-action' aria-label='Back' onClick={props.onBack}>
						<ArrowLeftOutlined aria-hidden='true' />
					</button>
			}

			{
				props.pageActive ?
					<div className='nu-header-page' ref={props.setPageNode} />
					:
					<h1 className='nu-header-title'>{props.title}</h1>
			}
		</header>
	);
};
