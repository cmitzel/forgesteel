import { AppstoreOutlined, CloseOutlined, DownOutlined } from '@ant-design/icons';
import { CSSProperties, KeyboardEvent, ReactElement, RefObject, useEffect, useRef, useState } from 'react';
import { useDataManager, useOptions } from '@/contexts/data-context';
import { ToolbarAction } from '@/components/panels/new-ui/nav-types';
import { Tooltip } from 'antd';
import { useLayout } from '@/hooks/use-layout';
import { usePageChrome } from '@/components/main/new-ui/page-chrome-context';
import { useToolbarActions } from '@/components/panels/new-ui/page-toolbar/use-toolbar-actions';

import './quick-actions.scss';

export interface QuickAction extends ToolbarAction {
	// A single key that runs the action from anywhere on the page, e.g. '/' for Find (ignored while typing in a field)
	shortcut?: string;
}

interface Props {
	// The page's quick actions, most important first; the first sits nearest the button
	actions: QuickAction[];
	// Everything else the page can do; shown in the header bar's "..." menu, after any quick actions that didn't fit
	menu?: ToolbarAction[];
	// Somewhere inside the page's scroller: the button's ring shows how far down the page is
	scrollRef?: RefObject<HTMLElement | null>;
}

// How long the dial takes to animate away; matches nu-quick-out in quick-actions.scss
const CLOSE_MS = 120;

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
 * The page's floating action button, on every layout (docs/new-ui/DESIGN.md → Quick actions). Its actions sit above it; what doesn't fit, and the
 * page's other actions (props.menu), go in the header bar's "..." menu. A page with one action runs it straight from the button.
 * On phones they open as a dial of labelled actions (four places) and close
 * once one runs. On tablets the labelled dial stays open (six places), and on desktop it's a strip of icon buttons with tooltips (eight places);
 * there the button folds them away or brings them back, remembered in options.quickActionsCollapsed.
 * Its ring shows how far down the page is. Keys: a shortcut runs its action; among the actions, arrows move and Esc goes back to the button.
 */
export const QuickActions = (props: Props) => {
	const layout = useLayout();
	const actions = useToolbarActions();
	const options = useOptions();
	const dataManager = useDataManager();
	const progress = useScrollProgress(props.scrollRef);
	// Tablets and desktop: the actions stay open until folded away, and that choice is kept
	const docked = layout !== 'compact';
	const [ phoneOpen, setPhoneOpen ] = useState<boolean>(false);
	const open = docked ? !options.quickActionsCollapsed : phoneOpen;
	// The actions stay on screen briefly after closing, while they animate away
	const [ closing, setClosing ] = useState<boolean>(false);
	// Animate only when opened by the user, not each time a page with open actions loads
	const [ animate, setAnimate ] = useState<boolean>(false);
	const closeTimer = useRef<number | undefined>(undefined);
	const focusOnOpen = useRef<boolean>(false);
	const chrome = usePageChrome();
	const mainRef = useRef<HTMLButtonElement>(null);
	const dialRef = useRef<HTMLDivElement>(null);

	const quick = props.actions.filter(a => !a.children);
	const max = layout === 'compact' ? 4 : (layout === 'medium' ? 6 : 8);
	const shown = quick.slice(0, max);
	// What didn't fit, then the page's other actions, go in the header bar's "..." menu
	const overflow = [ ...quick.slice(max), ...props.actions.filter(a => !!a.children), ...(props.menu ?? []) ];
	const single = shown.length === 1 ? shown[0] : null;

	useEffect(() => {
		chrome.setMenu(overflow);
	});
	useEffect(() => () => chrome.setMenu([]), [ chrome ]);
	const group = layout === 'wide';

	const setOpen = (value: boolean) => {
		if (docked) {
			dataManager.saveOptions({ ...options, quickActionsCollapsed: !value });
		} else {
			setPhoneOpen(value);
		}
	};

	const show = () => {
		window.clearTimeout(closeTimer.current);
		setClosing(false);
		setAnimate(true);
		focusOnOpen.current = true;
		setOpen(true);
	};

	const hide = () => {
		setOpen(false);
		setClosing(true);
		window.clearTimeout(closeTimer.current);
		closeTimer.current = window.setTimeout(() => setClosing(false), CLOSE_MS);
	};

	useEffect(() => () => window.clearTimeout(closeTimer.current), []);

	// Phones: the dial closes once an action runs or the page is tapped
	const dismiss = () => {
		if (!docked && open) {
			hide();
		}
	};

	const run = (action: ToolbarAction) => {
		dismiss();
		actions.run(action);
	};

	// Shortcuts work whether or not the actions are open. The listener is added once and reads the latest actions
	const latest = useRef({ actions: props.actions, run: actions.run, dismiss });
	useEffect(() => {
		latest.current = { actions: props.actions, run: actions.run, dismiss };
	});
	useEffect(() => {
		const onKey = (e: globalThis.KeyboardEvent) => {
			if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target) || document.querySelector('.ant-drawer-open, .ant-modal-wrap')) {
				return;
			}
			const action = latest.current.actions.find(a => (a.shortcut === e.key) && !a.disabled);
			if (action) {
				e.preventDefault();
				latest.current.dismiss();
				latest.current.run(action);
			}
		};
		window.addEventListener('keydown', onKey);
		return () => window.removeEventListener('keydown', onKey);
	}, []);

	// Opening moves focus to the action nearest the button
	useEffect(() => {
		if (open && focusOnOpen.current) {
			focusOnOpen.current = false;
			dialRef.current?.querySelector<HTMLElement>('.nu-quick-item')?.focus();
		}
	}, [ open ]);

	const onDialKey = (e: KeyboardEvent<HTMLDivElement>) => {
		const items = Array.from(dialRef.current?.querySelectorAll<HTMLElement>('.nu-quick-item') ?? []);
		const index = items.indexOf(document.activeElement as HTMLElement);
		if (e.key === 'Escape') {
			e.preventDefault();
			dismiss();
			mainRef.current?.focus();
		} else if ((e.key === 'ArrowUp') || (e.key === 'ArrowDown')) {
			// The list is drawn bottom-up (the first item nearest the button), so Up moves to the next item
			e.preventDefault();
			const step = e.key === 'ArrowUp' ? 1 : -1;
			items[(index + step + items.length) % items.length]?.focus();
		}
	};

	// Desktop's icon strip names each action in a tooltip; the dial labels them beside their icons
	const itemRole = docked ? undefined : 'menuitem';
	const withTooltip = (key: string, title: string, button: ReactElement) => (
		group ? <Tooltip key={key} title={title} placement='left'>{button}</Tooltip> : button
	);

	const renderItem = (action: QuickAction, index: number) => withTooltip(
		action.key,
		action.shortcut ? `${action.label} (${action.shortcut})` : action.label,
		<button
			key={action.key}
			type='button'
			role={itemRole}
			className={action.danger ? 'nu-quick-item nu-quick-item--danger' : 'nu-quick-item'}
			style={{ '--nu-quick-i': index } as CSSProperties}
			aria-label={group ? action.label : undefined}
			disabled={action.disabled}
			onClick={() => run(action)}
		>
			{group ? null : <span className='nu-quick-item-label'>{action.label}</span>}
			<span className='nu-quick-item-icon' aria-hidden='true'>{action.icon}</span>
		</button>
	);

	const dialClass = [
		'nu-quick-dial',
		group ? 'nu-quick-dial--group' : null,
		animate ? 'nu-quick-dial--animate' : null,
		open ? null : 'nu-quick-dial--closing'
	].filter(c => !!c).join(' ');
	const mainLabel = single ? single.label : (open ? (docked ? 'Hide' : 'Close') : 'Actions');

	return (
		<>
			{open && !docked ? <div className='nu-quick-backdrop' onClick={dismiss} /> : null}
			<div className={layout === 'wide' ? 'nu-quick nu-quick--wide' : 'nu-quick'}>
				{
					(open || closing) && !single ?
						<div
							ref={dialRef}
							className={dialClass}
							role={docked ? 'toolbar' : 'menu'}
							aria-orientation={docked ? 'vertical' : undefined}
							aria-label='Actions'
							aria-hidden={!open}
							onKeyDown={onDialKey}
						>
							{shown.map(renderItem)}
						</div>
						: null
				}
				<button
					ref={mainRef}
					type='button'
					className={open ? 'nu-quick-main nu-quick-main--open' : 'nu-quick-main'}
					aria-label={single ? single.label : (open ? 'Hide actions' : 'Actions')}
					aria-haspopup={single || docked ? undefined : 'menu'}
					aria-expanded={single ? undefined : open}
					title={single?.shortcut ? `${single.label} (${single.shortcut})` : undefined}
					disabled={single?.disabled}
					onClick={() => (single ? actions.run(single) : (open ? hide() : show()))}
				>
					<svg className='nu-quick-ring' viewBox='0 0 60 60' aria-hidden='true'>
						<rect className='nu-quick-ring-track' x='1.5' y='1.5' width='57' height='57' rx='4' pathLength={100} />
						<rect className='nu-quick-ring-fill' x='1.5' y='1.5' width='57' height='57' rx='4' pathLength={100} strokeDasharray={`${progress * 100} 100`} />
					</svg>
					<span key={single ? 'single' : (open ? 'open' : 'closed')} className='nu-quick-main-icon' aria-hidden='true'>
						{single ? single.icon : (open ? (docked ? <DownOutlined /> : <CloseOutlined />) : <AppstoreOutlined />)}
					</span>
					<span className='nu-quick-main-label' aria-hidden='true'>{mainLabel}</span>
				</button>
			</div>
			{actions.confirmDialog}
		</>
	);
};
