import { Children, Fragment, ReactElement, ReactNode, isValidElement, useLayoutEffect, useRef, useState } from 'react';
import { Masonry } from 'antd';

import './sheet-card.scss';

interface CardProps {
	// Small-caps label at the top
	title?: ReactNode;
	// A dark band across the top, e.g. an ability's name and cost; its bottom rule takes the card's accent colour
	// (--nu-card-accent, set by a class)
	band?: ReactNode;
	children?: ReactNode;
	// Actions at the bottom, e.g. a Roll button
	foot?: ReactNode;
	// SheetGrid: spans the full width
	wide?: boolean;
	// No box: in a reading column (the editor)
	bare?: boolean;
	// The whole card opens something (its details); label it for screen readers
	onOpen?: () => void;
	openLabel?: string;
	className?: string;
}

/**
 * The one card frame: features, abilities, kits, titles, items, projects. Content components (FeatureCard,
 * AbilityCard) fill its slots; the frame, its title, band, foot and tap-to-open behaviour live here.
 */
export const Card = (props: CardProps) => {
	const className = [
		'nu-sheet-card',
		props.wide ? 'nu-sheet-card--wide' : '',
		props.bare ? 'nu-sheet-card--bare' : '',
		props.band ? 'nu-sheet-card--banded' : '',
		props.onOpen ? 'nu-sheet-card--open' : '',
		props.className ?? ''
	].filter(c => c).join(' ');
	const foot = props.foot ? <div className='nu-sheet-card-foot'>{props.foot}</div> : null;

	return (
		<div
			className={className}
			role={props.onOpen ? 'button' : undefined}
			tabIndex={props.onOpen ? 0 : undefined}
			aria-label={props.onOpen ? props.openLabel : undefined}
			onClick={props.onOpen}
			onKeyDown={e => {
				if (props.onOpen && ((e.key === 'Enter') || (e.key === ' ')) && (e.target === e.currentTarget)) {
					e.preventDefault();
					props.onOpen();
				}
			}}
		>
			{props.band ? <div className='nu-sheet-card-band'>{props.band}</div> : null}
			{props.title ? <h3 className='nu-sheet-card-title'>{props.title}</h3> : null}
			{
				props.band ?
					<div className='nu-sheet-card-body'>
						{props.children}
						{foot}
					</div>
					:
					<>
						{props.children}
						{foot}
					</>
			}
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
