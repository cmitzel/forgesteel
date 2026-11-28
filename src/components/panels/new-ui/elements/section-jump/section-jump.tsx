import { SearchOutlined, UnorderedListOutlined } from '@ant-design/icons';
import { Modal } from '@/components/modals/modal/modal';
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
	onOpen: () => void;
	onClose: () => void;
	caption: string;
	sections: JumpSection[];
	currentID: string | undefined;
	onJump: (id: string) => void;
	actions?: HeroSheetMenuAction[];
	// Find on page: a second floating button above Jump
	onFind?: () => void;
}

/**
 * The phone and tablet section menu: a Jump button (with Find on page above it, when given), and a sheet listing the sections, then the sheet's actions.
 */
export const SectionJump = (props: Props) => {
	return (
		<>
			<div className='nu-hero-fabs'>
				{
					props.onFind ?
						<button type='button' className='nu-hero-jump nu-hero-jump--find' aria-label='Find on page' onClick={props.onFind}>
							<SearchOutlined aria-hidden='true' />
							<span>Find</span>
						</button>
						: null
				}
				<button type='button' className='nu-hero-jump' aria-label='Jump to a section' onClick={props.onOpen}>
					<UnorderedListOutlined aria-hidden='true' />
					<span>Jump</span>
				</button>
			</div>
			<Sheet open={props.open} onClose={props.onClose}>
				{
					props.open ?
						<Modal
							toolbar={<span className='nu-vsheet-name'>Jump to</span>}
							content={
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
							}
							onClose={props.onClose}
						/>
						: null
				}
			</Sheet>
		</>
	);
};
