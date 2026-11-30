import { ReactNode } from 'react';

import './mark-list.scss';

export interface MarkItem {
	key: string;
	name: string;
	// on: ◆ (has it); off: ◇; lost: ◇ struck through (can never have it)
	state: 'on' | 'off' | 'lost';
	// Can't be changed here, though it could be in principle (e.g. a skill with no room left to place it)
	unavailable?: boolean;
	// A tooltip, e.g. the skill's description
	title?: string;
	// After the name, e.g. a RollMark
	extra?: ReactNode;
	// Tapping toggles it; without this the item is read-only
	onToggle?: () => void;
}

export interface MarkGroup {
	label: string;
	items: MarkItem[];
}

/**
 * Names in groups, each marked ◆ (has it) or ◇ (doesn't), the way the character sheet lists skills. Read-only on the
 * hero sheet; in the editor, items toggle. Each group's names run on along the line, so long lists stay short.
 */
export const MarkList = (props: { groups: MarkGroup[] }) => (
	<div className='nu-skills'>
		{
			props.groups.filter(g => g.items.length > 0).map(group => (
				<div key={group.label} className='nu-skills-list'>
					<div className='nu-sheet-card-title'>{group.label}</div>
					{
						group.items.map(item => {
							const className = [
								'nu-skill',
								item.state === 'on' ? 'nu-skill--on' : '',
								item.state === 'lost' ? 'nu-skill--lost' : '',
								item.unavailable ? 'nu-skill--unavailable' : '',
								item.onToggle && !item.unavailable ? 'nu-skill--toggle' : ''
							].filter(c => !!c).join(' ');
							const content = (
								<>
									<span className='nu-sr-only'>{item.state === 'lost' ? 'Lost: ' : ''}</span>
									<span className='nu-skill-mark' aria-hidden='true'>{item.state === 'on' ? '◆' : '◇'}</span>
									<span>{item.name}{item.extra ? <span className='nu-skill-extra'>{item.extra}</span> : null}</span>
								</>
							);
							return item.onToggle ?
								<button
									key={item.key}
									type='button'
									className={className}
									title={item.title}
									aria-pressed={item.state === 'on'}
									disabled={item.unavailable}
									onClick={item.onToggle}
								>
									{content}
								</button>
								:
								<div key={item.key} className={className} title={item.title}>
									<span className='nu-sr-only'>{item.state === 'on' ? 'Known: ' : ''}</span>
									{content}
								</div>;
						})
					}
				</div>
			))
		}
	</div>
);
