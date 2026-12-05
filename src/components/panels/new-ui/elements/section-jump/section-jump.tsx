import { ReactNode } from 'react';
import { Sheet } from '@/components/controls/new-ui/sheet/sheet';

import './section-jump.scss';

export interface HeroSheetMenuAction {
	key: string;
	label: string;
	onClick: () => void;
}

export interface JumpSection {
	id: string;
	label: string;
	// Shown after the label, such as a mark and a count
	extra?: ReactNode;
	// A part within the section above it
	indent?: boolean;
}

interface Props {
	open: boolean;
	onClose: () => void;
	caption: string;
	sections: JumpSection[];
	currentID: string | undefined;
	onJump: (id: string) => void;
	actions?: HeroSheetMenuAction[];
}

/**
 * The phone and tablet section menu, opened by Jump in the page's quick actions: a sheet listing the sections, then the sheet's actions.
 */
export const SectionJump = (props: Props) => {
	return (
		<Sheet open={props.open} onClose={props.onClose} title='Jump to'>
			{
				props.open ?
					<nav className='nu-hero-menu' aria-label='Sections'>
						<div className='nu-hero-rail-caption'>{props.caption}</div>
						{
							props.sections.map(s => (
								<button
									key={s.id}
									type='button'
									className={[
										'nu-hero-menu-item',
										s.id === props.currentID ? 'nu-hero-menu-item--current' : '',
										s.indent ? 'nu-hero-menu-item--indent' : ''
									].filter(c => !!c).join(' ')}
									aria-current={s.id === props.currentID ? 'location' : undefined}
									onClick={() => props.onJump(s.id)}
								>
									{s.indent ? null : <span className='nu-hero-diamond' aria-hidden='true'>◆</span>}
									{s.label}
									{s.extra ? <span className='nu-hero-menu-extra'>{s.extra}</span> : null}
								</button>
							))
						}
						<div className='nu-hero-menu-actions'>
							{
								(props.actions ?? []).map(a => (
									<button
										key={a.key}
										type='button'
										className='nu-hero-menu-action'
										onClick={() => {
											props.onClose();
											a.onClick();
										}}
									>
										{a.label}
									</button>
								))
							}
						</div>
					</nav>
					: null
			}
		</Sheet>
	);
};
