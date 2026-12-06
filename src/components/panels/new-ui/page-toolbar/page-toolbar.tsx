import { Button, Dropdown, Popover } from 'antd';
import { DownOutlined, EllipsisOutlined } from '@ant-design/icons';
import { ReactNode, useEffect, useState, useSyncExternalStore } from 'react';
import { ActionSheet } from '@/components/panels/new-ui/page-toolbar/action-sheet';
import { ToolbarAction } from '@/components/panels/new-ui/nav-types';
import { createPortal } from 'react-dom';
import { useLayout } from '@/hooks/use-layout';
import { usePageChrome } from '@/components/main/new-ui/page-chrome-context';
import { useToolbarActions } from '@/components/panels/new-ui/page-toolbar/use-toolbar-actions';

import './page-toolbar.scss';

interface Props {
	// Section and context, e.g. "Heroes · Party"
	eyebrow: string;
	title: string;
	// Shown as buttons on wide; on compact and medium they move to the header bar's icons and "..." menu
	secondary?: ToolbarAction[];
	// Exactly one. On compact and medium it becomes a full-width foot button under the content
	primary?: ToolbarAction;
	// Shown under "..."; on compact and medium they join the header bar's menu
	menu?: ToolbarAction[];
	// Anything else the page has up here, such as a search box. Always inline under the title row
	extra?: ReactNode;
	// Identity, for pages about one thing (a hero): a picture before the title and a line under it.
	// On compact and medium they sit at the top of the page.
	leading?: ReactNode;
	details?: ReactNode;
	// Replaces the title text with a control, e.g. an inline name field. On compact and medium it sits with the identity
	titleEditor?: ReactNode;
	// The header bar's title on compact and medium, when the title itself is shown below it (e.g. "Edit Hero" above the name field)
	barTitle?: string;
	// Compact and medium: the primary action sits at the right of the header bar, as a text button, instead of in the foot
	primaryInHeader?: boolean;
}

export const PageToolbar = (props: Props) => {
	const layout = useLayout();
	const chrome = usePageChrome();
	const headerNode = useSyncExternalStore(chrome.subscribe, chrome.getHeader);
	const footNode = useSyncExternalStore(chrome.subscribe, chrome.getFoot);
	const actions = useToolbarActions();
	// Compact: the "..." menu opens as a bottom sheet of the same actions
	const [ sheetOpen, setSheetOpen ] = useState<boolean>(false);
	const stacked = layout !== 'wide';
	// Tablet and desktop: a page about one thing (a hero) shows its name beside the picture, and the header bar names the area
	const showIdentityTitle = (layout !== 'compact') && !!props.leading && !props.titleEditor;
	const secondary = props.secondary ?? [];
	// The page's own menu, then what its floating button (QuickActions) didn't show
	const quickMenu = useSyncExternalStore(chrome.subscribe, chrome.getMenu);
	const menu = [ ...(props.menu ?? []), ...quickMenu ];

	// Compact and medium: this page's header slot and foot are used, so the shell shows the page's title
	useEffect(() => {
		chrome.addPage();
		return () => chrome.removePage();
	}, [ chrome ]);

	const renderButton = (action: ToolbarAction) => {
		// A control of its own (e.g. a view switch), shown as given
		if (action.control) {
			return <div key={action.key} className='nu-page-toolbar-control'>{action.control}</div>;
		}

		const button = (
			<Button
				key={action.key}
				className={action.accent ? 'nu-toolbar-accent' : undefined}
				icon={action.icon}
				disabled={action.disabled}
				danger={action.danger}
				onClick={() => actions.run(action)}
			>
				{action.label}
				{action.children ? <DownOutlined /> : null}
			</Button>
		);

		if (action.children) {
			return (
				<Dropdown key={action.key} trigger={[ 'click' ]} menu={{ items: actions.toMenuItems(action.children) }}>
					{button}
				</Dropdown>
			);
		}

		return button;
	};

	const renderPrimary = () => {
		const primary = props.primary;
		if (!primary) {
			return null;
		}
		if (primary.control) {
			return primary.control;
		}

		const button = (
			<Button
				type='primary'
				icon={primary.icon}
				disabled={primary.disabled}
				onClick={primary.popover ? undefined : () => actions.run(primary)}
			>
				{primary.label}
				{primary.popover ? <DownOutlined /> : null}
			</Button>
		);

		if (primary.popover) {
			return (
				<Popover trigger='click' content={primary.popover}>
					{button}
				</Popover>
			);
		}

		return button;
	};

	// The header bar's "..." menu holds the page's menu on every layout. Compact and medium: the bar also has the title and
	// icon actions (the first two secondary actions that have one), and the other secondary actions join the menu.
	// Desktop keeps the secondary and primary actions as buttons on the page, under the bar
	const iconActions = stacked ? secondary.filter(a => a.icon && !a.children).slice(0, 2) : [];
	const menuActions = stacked ? [ ...secondary.filter(a => !iconActions.includes(a)), ...menu ] : menu;

	const headerContent = (
		<>
			{
				// Tablet and desktop, on a hero: the bar names the area, and the page's h1 is the name beside the picture
				showIdentityTitle ?
					<div className='nu-header-title'>{props.barTitle ?? props.eyebrow}</div>
					: <h1 className='nu-header-title'>{props.barTitle ?? props.title}</h1>
			}
			<div className='nu-header-actions'>
				{
					stacked && props.primaryInHeader && props.primary ?
						<button
							type='button'
							className='nu-header-action nu-header-primary'
							disabled={props.primary.disabled}
							onClick={() => actions.run(props.primary!)}
						>
							{props.primary.label}
						</button>
						: null
				}
				{
					iconActions.map(action => (
						<button key={action.key} type='button' className='nu-header-action' aria-label={action.label} title={action.label} disabled={action.disabled} onClick={() => actions.run(action)}>
							{action.icon}
						</button>
					))
				}
				{
					menuActions.length > 0 ?
						(
							layout === 'compact' ?
								<button type='button' className='nu-header-action' aria-label='More actions' title='More actions' aria-haspopup='dialog' onClick={() => setSheetOpen(true)}>
									<EllipsisOutlined aria-hidden='true' />
								</button>
								:
								<Dropdown trigger={[ 'click' ]} placement='bottomRight' menu={{ items: actions.toMenuItems(menuActions) }}>
									<button type='button' className='nu-header-action' aria-label='More actions' title='More actions'>
										<EllipsisOutlined aria-hidden='true' />
									</button>
								</Dropdown>
						)
						: null
				}
			</div>
		</>
	);

	if (stacked) {
		return (
			<>
				{headerNode ? createPortal(headerContent, headerNode) : null}
				{
					props.leading || props.details || props.titleEditor ?
						<div className={showIdentityTitle ? 'nu-page-toolbar-identity nu-page-toolbar-identity--titled' : 'nu-page-toolbar-identity'}>
							{props.leading ? <div className='nu-page-toolbar-leading'>{props.leading}</div> : null}
							{props.titleEditor ? <div className='nu-page-toolbar-title-editor'>{props.titleEditor}</div> : null}
							{
								showIdentityTitle ?
									<div className='nu-page-toolbar-heading'>
										<h1 className='nu-page-toolbar-title'>{props.title}</h1>
										{props.details ? <div className='nu-page-toolbar-details'>{props.details}</div> : null}
									</div>
									: (props.details ? <div className='nu-page-toolbar-details'>{props.details}</div> : null)
							}
						</div>
						: null
				}
				{props.extra ? <div className='nu-page-toolbar-extra'>{props.extra}</div> : null}
				{
					footNode && props.primary && !props.primaryInHeader ?
						createPortal(<div className='nu-page-toolbar-foot'>{renderPrimary()}</div>, footNode)
						: null
				}
				<ActionSheet open={sheetOpen} title={props.title} actions={menuActions} onRun={actions.run} onClose={() => setSheetOpen(false)} />
				{actions.confirmDialog}
			</>
		);
	}

	// Desktop: the header bar above shows the title (or, on a hero, the area); this row has the hero's picture and name,
	// the name field, and the page's buttons
	const showHeading = showIdentityTitle || !!props.titleEditor || !!props.details;
	const showButtons = (secondary.length > 0) || !!props.primary;

	return (
		<>
			{headerNode ? createPortal(headerContent, headerNode) : null}
			{
				showHeading || showButtons || props.extra ?
					<div className='nu-page-toolbar'>
						{
							showHeading || showButtons ?
								<div className='nu-page-toolbar-row'>
									{props.leading ? <div className='nu-page-toolbar-leading'>{props.leading}</div> : null}
									<div className='nu-page-toolbar-heading'>
										{
											props.titleEditor ?
												<div className='nu-page-toolbar-title-row'>{props.titleEditor}</div>
												: (showIdentityTitle ? <h1 className='nu-page-toolbar-title'>{props.title}</h1> : null)
										}
										{props.details ? <div className='nu-page-toolbar-details'>{props.details}</div> : null}
									</div>
									<div className='nu-page-toolbar-actions'>
										{secondary.map(renderButton)}
										{renderPrimary()}
									</div>
								</div>
								: null
						}
						{props.extra ? <div className='nu-page-toolbar-extra'>{props.extra}</div> : null}
					</div>
					: null
			}
			{actions.confirmDialog}
		</>
	);
};
