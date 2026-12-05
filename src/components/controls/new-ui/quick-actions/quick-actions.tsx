import { AppstoreOutlined, CloseOutlined, EllipsisOutlined } from '@ant-design/icons';
import { KeyboardEvent, RefObject, useEffect, useRef, useState } from 'react';
import { ActionSheet } from '@/components/panels/new-ui/page-toolbar/action-sheet';
import { Dropdown } from 'antd';
import { ToolbarAction } from '@/components/panels/new-ui/nav-types';
import { useLayout } from '@/hooks/use-layout';
import { useToolbarActions } from '@/components/panels/new-ui/page-toolbar/use-toolbar-actions';

import './quick-actions.scss';

export interface QuickAction extends ToolbarAction {
	// A single key that runs the action from anywhere on the page, e.g. '/' for Find (ignored while typing in a field)
	shortcut?: string;
}

interface Props {
	// The page's quick actions, most important first; the first sits nearest the button
	actions: QuickAction[];
	// Everything else the page can do; shown under More, after any quick actions that didn't fit
	menu?: ToolbarAction[];
	// Names the More sheet on phones, e.g. the hero's name
	title: string;
	// Somewhere inside the page's scroller: the button's ring shows how far down the page is
	scrollRef?: RefObject<HTMLElement | null>;
}

const isTyping = (target: EventTarget | null) => {
	const el = target as HTMLElement | null;
	return !!el && (el.isContentEditable || [ 'INPUT', 'TEXTAREA', 'SELECT' ].includes(el.tagName));
};

const findScroller = (el: HTMLElement | null): HTMLElement | null => {
	let node = el;
	while (node) {
		const overflow = getComputedStyle(node).overflowY;
		if ((overflow === 'auto') || (overflow === 'scroll')) {
			return node;
		}
		node = node.parentElement;
	}
	return null;
};

// How far down its scroller the page is, from 0 to 1
const useScrollProgress = (ref?: RefObject<HTMLElement | null>) => {
	const [ progress, setProgress ] = useState<number>(0);

	useEffect(() => {
		const scroller = findScroller(ref?.current ?? null);
		if (!scroller) {
			return;
		}
		const update = () => {
			const range = scroller.scrollHeight - scroller.clientHeight;
			setProgress(range > 0 ? Math.min(1, Math.max(0, scroller.scrollTop / range)) : 0);
		};
		update();
		scroller.addEventListener('scroll', update, { passive: true });
		const observer = new ResizeObserver(update);
		observer.observe(scroller);
		return () => {
			scroller.removeEventListener('scroll', update);
			observer.disconnect();
		};
	}, [ ref ]);

	return progress;
};

/**
 * The page's floating action button, on every layout (docs/new-ui/DESIGN.md → Quick actions). Tapping it opens a dial of the
 * page's quick actions (four places on phones, six elsewhere, More included), with More for the rest; a page with one action runs it straight away.
 * Its ring shows how far down the page is. Keys: a shortcut runs its action; in the dial, arrows move and Esc closes.
 */
export const QuickActions = (props: Props) => {
	const layout = useLayout();
	const actions = useToolbarActions();
	const progress = useScrollProgress(props.scrollRef);
	const [ open, setOpen ] = useState<boolean>(false);
	const [ sheetOpen, setSheetOpen ] = useState<boolean>(false);
	const mainRef = useRef<HTMLButtonElement>(null);
	const dialRef = useRef<HTMLDivElement>(null);

	const quick = props.actions.filter(a => !a.children);
	// Places in the dial, More included
	const max = layout === 'compact' ? 4 : 6;
	// More takes the last place when anything is left over
	const leftover = [ ...props.actions.filter(a => !!a.children), ...(props.menu ?? []) ];
	const fits = (quick.length + (leftover.length > 0 ? 1 : 0)) <= max;
	const shown = fits ? quick : quick.slice(0, max - 1);
	const more = [ ...(fits ? [] : quick.slice(max - 1)), ...leftover ];
	const single = (shown.length === 1) && (more.length === 0) ? shown[0] : null;

	const close = (refocus: boolean) => {
		setOpen(false);
		if (refocus) {
			mainRef.current?.focus();
		}
	};

	const run = (action: ToolbarAction) => {
		close(false);
		actions.run(action);
	};

	// Shortcuts work whether or not the dial is open. The listener is added once and reads the latest actions
	const latest = useRef({ actions: props.actions, run: actions.run });
	useEffect(() => {
		latest.current = { actions: props.actions, run: actions.run };
	});
	useEffect(() => {
		const onKey = (e: globalThis.KeyboardEvent) => {
			if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target) || document.querySelector('.ant-drawer-open, .ant-modal-wrap')) {
				return;
			}
			const action = latest.current.actions.find(a => (a.shortcut === e.key) && !a.disabled);
			if (action) {
				e.preventDefault();
				setOpen(false);
				latest.current.run(action);
			}
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, []);

	// Opening moves focus to the action nearest the button
	useEffect(() => {
		if (open) {
			dialRef.current?.querySelector<HTMLElement>('.nu-quick-item')?.focus();
		}
	}, [ open ]);

	const onDialKey = (e: KeyboardEvent<HTMLDivElement>) => {
		const items = Array.from(dialRef.current?.querySelectorAll<HTMLElement>('.nu-quick-item') ?? []);
		const index = items.indexOf(document.activeElement as HTMLElement);
		if (e.key === 'Escape') {
			e.preventDefault();
			close(true);
		} else if ((e.key === 'ArrowUp') || (e.key === 'ArrowDown')) {
			// The list is drawn bottom-up (the first item nearest the button), so Up moves to the next item
			e.preventDefault();
			const step = e.key === 'ArrowUp' ? 1 : -1;
			items[(index + step + items.length) % items.length]?.focus();
		}
	};

	const renderItem = (action: ToolbarAction) => (
		<button
			key={action.key}
			type='button'
			role='menuitem'
			className={action.danger ? 'nu-quick-item nu-quick-item--danger' : 'nu-quick-item'}
			disabled={action.disabled}
			onClick={() => run(action)}
		>
			<span className='nu-quick-item-label'>{action.label}</span>
			<span className='nu-quick-item-icon' aria-hidden='true'>{action.icon}</span>
		</button>
	);

	const moreButton = (onClick?: () => void) => (
		<button type='button' role='menuitem' className='nu-quick-item' aria-haspopup={layout === 'compact' ? 'dialog' : 'menu'} onClick={onClick}>
			<span className='nu-quick-item-label'>More</span>
			<span className='nu-quick-item-icon' aria-hidden='true'><EllipsisOutlined /></span>
		</button>
	);

	const renderMore = () => {
		if (more.length === 0) {
			return null;
		}
		if (layout === 'compact') {
			return <div key='more'>{moreButton(() => { close(false); setSheetOpen(true); })}</div>;
		}
		return (
			<Dropdown
				key='more'
				trigger={[ 'click' ]}
				placement='topRight'
				menu={{ items: actions.toMenuItems(more), onClick: () => close(false) }}
			>
				{moreButton()}
			</Dropdown>
		);
	};

	const mainLabel = single ? single.label : (open ? 'Close' : 'Actions');

	return (
		<>
			{open ? <div className='nu-quick-backdrop' onClick={() => close(false)} /> : null}
			<div className={layout === 'wide' ? 'nu-quick nu-quick--wide' : 'nu-quick'}>
				{
					open ?
						<div ref={dialRef} className='nu-quick-dial' role='menu' aria-label='Actions' onKeyDown={onDialKey}>
							{shown.map(renderItem)}
							{renderMore()}
						</div>
						: null
				}
				<button
					ref={mainRef}
					type='button'
					className={open ? 'nu-quick-main nu-quick-main--open' : 'nu-quick-main'}
					aria-label={single ? single.label : (open ? 'Close actions' : 'Actions')}
					aria-haspopup={single ? undefined : 'menu'}
					aria-expanded={single ? undefined : open}
					title={single?.shortcut ? `${single.label} (${single.shortcut})` : undefined}
					disabled={single?.disabled}
					onClick={() => (single ? actions.run(single) : setOpen(!open))}
				>
					<svg className='nu-quick-ring' viewBox='0 0 60 60' aria-hidden='true'>
						<rect className='nu-quick-ring-track' x='1.5' y='1.5' width='57' height='57' rx='4' pathLength={100} />
						<rect className='nu-quick-ring-fill' x='1.5' y='1.5' width='57' height='57' rx='4' pathLength={100} strokeDasharray={`${progress * 100} 100`} />
					</svg>
					<span className='nu-quick-main-icon' aria-hidden='true'>{single ? single.icon : (open ? <CloseOutlined /> : <AppstoreOutlined />)}</span>
					<span className='nu-quick-main-label' aria-hidden='true'>{mainLabel}</span>
				</button>
			</div>
			<ActionSheet open={sheetOpen} title={props.title} actions={more} onRun={actions.run} onClose={() => setSheetOpen(false)} />
			{actions.confirmDialog}
		</>
	);
};
