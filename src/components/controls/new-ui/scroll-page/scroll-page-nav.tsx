import { ReactNode } from 'react';

export interface RailItem {
	id: string;
	label: string;
	// After the label, e.g. the editor's status mark
	extra?: ReactNode;
	// Indented beneath the section (the editor's parts)
	parts?: RailItem[];
}

interface RailProps {
	// Above the links, e.g. "On this sheet"
	caption: string;
	items: RailItem[];
	currentID?: string;
	// Sections link to #nu-section-<id>, parts to #nu-part-<id>; both scroll there instead of following the link
	onJump: (id: string) => void;
	// Buttons under the rail, e.g. Next open choice
	actions?: { key: string, label: string, onClick: () => void }[];
}

/**
 * The scrolling page's section rail (wide layouts): a notched, gold-edged list of the page's sections, with the
 * current one marked. Shared by the hero sheet and the hero editor.
 */
export const ScrollPageRail = (props: RailProps) => {
	const link = (item: RailItem, part: boolean) => {
		const current = !part && (item.id === props.currentID);
		const classes = [ 'nu-hero-rail-link', current ? 'nu-hero-rail-link--current' : '', part ? 'nu-hero-rail-part' : '' ].filter(c => !!c).join(' ');
		return (
			<a
				key={item.id}
				href={part ? `#nu-part-${item.id}` : `#nu-section-${item.id}`}
				className={classes}
				aria-current={current ? 'location' : undefined}
				onClick={e => {
					e.preventDefault();
					props.onJump(item.id);
				}}
			>
				{part ? null : <span className='nu-hero-diamond' aria-hidden='true'>◆</span>}
				<span className='nu-hero-rail-label'>{item.label}</span>
				{item.extra}
			</a>
		);
	};

	return (
		<nav className='nu-hero-rail' aria-label='Sections'>
			<span className='nu-ornament nu-ornament--top' aria-hidden='true'>◆</span>
			<div className='nu-notched'>
				<div className='nu-notched-in'>
					<div className='nu-hero-rail-caption'>{props.caption}</div>
					{
						props.items.map(item => (
							item.parts && item.parts.length > 0 ?
								<div key={item.id}>
									{link(item, false)}
									{item.parts.map(p => link(p, true))}
								</div>
								: link(item, false)
						))
					}
				</div>
			</div>
			<span className='nu-ornament nu-ornament--bottom' aria-hidden='true'>◆</span>
			{
				props.actions && props.actions.length > 0 ?
					<div className='nu-hero-rail-actions'>
						{props.actions.map(a => <button key={a.key} type='button' className='nu-hero-rail-action' onClick={a.onClick}>{a.label}</button>)}
					</div>
					: null
			}
		</nav>
	);
};

/**
 * Phone and tablet: the bar under the pinned block naming the section in view; tapping it opens the section list.
 */
export const CurrentSectionBar = (props: { label?: string, onOpen: () => void }) => (
	<button type='button' className='nu-hero-current' aria-label={`Current section: ${props.label}. Jump to a section`} onClick={props.onOpen}>
		<span className='nu-hero-diamond' aria-hidden='true'>◆</span>
		<span>{props.label}</span>
	</button>
);
