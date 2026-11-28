import { Children, Fragment, ReactElement, ReactNode, isValidElement, useLayoutEffect, useRef, useState } from 'react';
import { Masonry } from 'antd';

import './sheet-card.scss';

export const Card = (props: { title?: ReactNode, children: ReactNode, wide?: boolean, className?: string }) => {
	const className = [ 'nu-sheet-card', props.wide ? 'nu-sheet-card--wide' : '', props.className ?? '' ].filter(c => c).join(' ');
	return (
		<div className={className}>
			{props.title ? <div className='nu-sheet-card-title'>{props.title}</div> : null}
			{props.children}
		</div>
	);
};

// A name that opens its description
export const Link = (props: { children: ReactNode, onClick: () => void }) => (
	<button type='button' className='nu-sheet-link' onClick={props.onClick}>{props.children}</button>
);

export const Empty = (props: { text: string, action?: string, onAction?: () => void }) => (
	<div className='nu-sheet-empty'>
		{props.text}
		{props.action && props.onAction ? <> · <Link onClick={props.onAction}>{props.action}</Link></> : null}
	</div>
);

// A component whose cards SheetGrid lays out one by one (it renders a fragment of cards): mark it with
// `Component.inSheetGrid = true`
type GridGroup = ((props: never) => ReactNode) & { inSheetGrid?: boolean };

// Card columns: as many ~340px columns as fit (abilities ~300px), like the old auto-fill grid
const GRID_GAP = 8;

/**
 * Cards laid out as a masonry (Ant Design's Masonry): columns as wide as fit, each card dropping into the
 * shortest column, so tall and short cards pack without the gaps a strict grid leaves.
 * Feature card lists are flattened into single cards; a wide card breaks the masonry and spans the full width.
 */
export const SheetGrid = (props: { children: ReactNode, minWidth?: number, className?: string }) => {
	const ref = useRef<HTMLDivElement>(null);
	const [ width, setWidth ] = useState<number>(0);
	useLayoutEffect(() => {
		const el = ref.current;
		if (!el) {
			return;
		}
		setWidth(el.clientWidth);
		const observer = new ResizeObserver(() => setWidth(el.clientWidth));
		observer.observe(el);
		return () => observer.disconnect();
	}, []);

	const min = props.minWidth ?? 340;
	const columns = width > 0 ? Math.max(1, Math.floor((width + GRID_GAP) / (Math.min(min, width) + GRID_GAP))) : 1;

	// Flatten arrays, fragments and marked groups (e.g. FeatureCards) into a list of cards
	const flatten = (node: ReactNode): ReactElement[] => Children.toArray(node).flatMap(child => {
		if (!isValidElement(child)) {
			return [];
		}
		if (child.type === Fragment) {
			return flatten((child.props as { children?: ReactNode }).children);
		}
		const group = child.type as GridGroup;
		if ((typeof group === 'function') && group.inSheetGrid) {
			return flatten((group as (props: unknown) => ReactNode)(child.props));
		}
		return [ child ];
	});

	// Runs of ordinary cards become masonries; a wide card sits between them on its own
	const runs: { wide: boolean, cards: ReactElement[] }[] = [];
	flatten(props.children).forEach(card => {
		const wide = !!(card.props as { wide?: boolean }).wide;
		const last = runs[runs.length - 1];
		if (!wide && last && !last.wide) {
			last.cards.push(card);
		} else {
			runs.push({ wide: wide, cards: [ card ] });
		}
	});

	return (
		<div ref={ref} className={[ 'nu-sheet-grid', props.className ?? '' ].filter(c => c).join(' ')}>
			{
				runs.map((run, n) => (
					run.wide ?
						<div key={n} className='nu-sheet-grid-wide'>{run.cards}</div>
						:
						<Masonry
							key={n}
							columns={columns}
							gutter={GRID_GAP}
							items={run.cards.map((card, i) => ({ key: card.key ?? i, data: null, children: card }))}
						/>
				))
			}
		</div>
	);
};
