import { Modal as AntModal, Drawer } from 'antd';
import { PointerEvent, ReactNode, useEffect, useRef, useState } from 'react';
import { CloseOutlined } from '@ant-design/icons';
import { useLayout } from '@/hooks/use-layout';

import './sheet.scss';

interface Props {
	open: boolean;
	onClose: () => void;
	children: ReactNode;
	// sheet: the usual bottom / side sheet. dialog: for views too big for a sheet (Reference) -
	// a large centred dialog from medium up, full height on compact
	variant?: 'sheet' | 'dialog';
	// The sheet's own head row: a title (with an eyebrow above it), or a control of its own in place of the title
	// (e.g. a search field). Sheets showing a classic view leave these out; the view's own toolbar row is the head.
	title?: ReactNode;
	eyebrow?: ReactNode;
	head?: ReactNode;
	// Pinned under the scrolling content, e.g. a Done or Save button
	foot?: ReactNode;
}

interface Frame {
	children: ReactNode;
	title?: ReactNode;
	eyebrow?: ReactNode;
	head?: ReactNode;
	foot?: ReactNode;
}

// How far (px) or how fast (px/ms) a downward drag on the head has to be to close the sheet
const CLOSE_DISTANCE = 100;
const CLOSE_VELOCITY = 0.6;

// One popstate listener for all sheets, installed once and never removed, so that the
// history.back() a sheet makes when it closes some other way is always seen and skipped
// (including after that sheet has unmounted), and only a real Back closes the top open sheet.
// Sheets can open over sheets (a picker over a vitals sheet), so the open ones are a stack.
let ignoredPops = 0;
const openSheets: (() => void)[] = [];
let listening = false;
const onPopState = () => {
	if (ignoredPops > 0) {
		ignoredPops--;
		return;
	}
	openSheets.pop()?.();
};

/**
 * A closer look at one thing without leaving the page (docs/new-ui/DESIGN.md → Sheet).
 *
 * A bottom sheet on compact, a 440px side sheet from medium up. Ant's Drawer provides the
 * portal, mask, focus trap, scroll lock, Escape and open/close motion; this adds the grip,
 * swipe-down to close, the close button (in the view's toolbar row), Back-button support and the look.
 */
export const Sheet = (props: Props) => {
	const layout = useLayout();
	const bottom = layout === 'compact';
	const dialog = props.variant === 'dialog';

	// Keep showing the last content (and its head) while the sheet animates closed, so it doesn't collapse mid-slide
	const [ lastFrame, setLastFrame ] = useState<Frame | null>(null);
	if (props.children && (props.children !== lastFrame?.children || props.title !== lastFrame?.title || props.eyebrow !== lastFrame?.eyebrow || props.head !== lastFrame?.head || props.foot !== lastFrame?.foot)) {
		setLastFrame({ children: props.children, title: props.title, eyebrow: props.eyebrow, head: props.head, foot: props.foot });
	}
	const frame: Frame | null = props.children ? { children: props.children, title: props.title, eyebrow: props.eyebrow, head: props.head, foot: props.foot } : lastFrame;
	const framed = !!frame && ((frame.title !== undefined) || (frame.head !== undefined));

	const [ dragY, setDragY ] = useState<number>(0);
	const [ dragging, setDragging ] = useState<boolean>(false);
	const drag = useRef<{ startY: number, lastY: number, lastT: number, velocity: number } | null>(null);

	const onCloseRef = useRef(props.onClose);
	useEffect(() => {
		onCloseRef.current = props.onClose;
	}, [ props.onClose ]);

	// The Back button (or gesture) closes the sheet rather than leaving the page under it
	useEffect(() => {
		if (!props.open) {
			return;
		}

		if (!listening) {
			window.addEventListener('popstate', onPopState);
			listening = true;
		}

		window.history.pushState({ ...window.history.state, nuSheet: true }, '');
		let closedByBack = false;
		const close = () => {
			closedByBack = true;
			onCloseRef.current();
		};
		openSheets.push(close);

		return () => {
			const index = openSheets.indexOf(close);
			if (index !== -1) {
				openSheets.splice(index, 1);
			}
			// Closed some other way: drop the entry we pushed, unless something has navigated on top of it
			if (!closedByBack && window.history.state?.nuSheet) {
				ignoredPops++;
				window.history.back();
			}
		};
	}, [ props.open ]);

	const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
		if (!bottom) {
			return;
		}
		e.currentTarget.setPointerCapture(e.pointerId);
		drag.current = { startY: e.clientY, lastY: e.clientY, lastT: e.timeStamp, velocity: 0 };
		setDragging(true);
	};

	const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
		const d = drag.current;
		if (!d) {
			return;
		}
		const dt = e.timeStamp - d.lastT;
		if (dt > 0) {
			d.velocity = (e.clientY - d.lastY) / dt;
		}
		d.lastY = e.clientY;
		d.lastT = e.timeStamp;
		setDragY(Math.max(0, e.clientY - d.startY));
	};

	const onPointerUp = () => {
		const d = drag.current;
		drag.current = null;
		setDragging(false);
		if (!d) {
			return;
		}
		const distance = d.lastY - d.startY;
		if (distance > CLOSE_DISTANCE || d.velocity > CLOSE_VELOCITY) {
			props.onClose();
		} else {
			setDragY(0);
		}
	};

	const afterOpenChange = (open: boolean) => {
		if (!open) {
			setLastFrame(null);
			setDragY(0);
		}
	};

	const content = (
		<div
			className={dragging ? 'nu-sheet nu-sheet--dragging' : 'nu-sheet'}
			style={dragY > 0 ? { transform: `translateY(${dragY}px)` } : undefined}
		>
			{
				bottom ?
					<div
						className='nu-sheet-grip-row'
						onPointerDown={onPointerDown}
						onPointerMove={onPointerMove}
						onPointerUp={onPointerUp}
						onPointerCancel={onPointerUp}
					>
						<div className='nu-sheet-grip' aria-hidden='true' />
					</div>
					: null
			}
			<div className='nu-sheet-body'>
				{
					framed ?
						<>
							<div className='nu-sheet-head'>
								{
									frame.head ??
										<div className='nu-sheet-title'>
											{frame.eyebrow ? <span className='nu-sheet-eyebrow'>{frame.eyebrow}</span> : null}
											<h2 className='nu-sheet-name'>{frame.title}</h2>
										</div>
								}
							</div>
							<div className='nu-sheet-content'>{frame.children}</div>
							{frame.foot ? <div className='nu-sheet-foot'>{frame.foot}</div> : null}
						</>
						: frame?.children
				}
				{/* Sits in the head row, top right */}
				<button type='button' className='nu-sheet-close' aria-label='Close' title='Close' onClick={props.onClose}>
					<CloseOutlined />
				</button>
			</div>
		</div>
	);

	if (dialog && !bottom) {
		return (
			<AntModal
				open={props.open}
				onCancel={props.onClose}
				afterOpenChange={afterOpenChange}
				centered={true}
				closable={false}
				footer={null}
				width='min(1100px, 92vw)'
				rootClassName='nu-sheet-root nu-sheet-root--dialog'
			>
				{content}
			</AntModal>
		);
	}

	let rootClassName = 'nu-sheet-root nu-sheet-root--side';
	if (bottom) {
		rootClassName = dialog ? 'nu-sheet-root nu-sheet-root--bottom nu-sheet-root--full' : 'nu-sheet-root nu-sheet-root--bottom';
	}

	return (
		<Drawer
			open={props.open}
			onClose={props.onClose}
			afterOpenChange={afterOpenChange}
			placement={bottom ? 'bottom' : 'right'}
			size={bottom ? 'auto' : 440}
			closeIcon={null}
			push={false}
			rootClassName={rootClassName}
		>
			{content}
		</Drawer>
	);
};
