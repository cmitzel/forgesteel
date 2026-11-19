import { HeroCharacteristics, HeroSheetContext, getHeroSheetSections } from '@/components/panels/new-ui/hero-sheet/hero-sheet-sections';
import { useEffect, useRef, useState } from 'react';
import { FindBar } from '@/components/panels/new-ui/hero-sheet/find-bar';
import { HeroVitals } from '@/components/panels/new-ui/hero-sheet/hero-vitals';
import { Modal } from '@/components/modals/modal/modal';
import { RulesPage } from '@/enums/rules-page';
import { Sheet } from '@/components/controls/new-ui/sheet/sheet';
import { UnorderedListOutlined } from '@ant-design/icons';
import { useLayout } from '@/hooks/use-layout';

import './hero-sheet.scss';

export interface HeroSheetMenuAction {
	key: string;
	label: string;
	onClick: () => void;
}

interface Props extends HeroSheetContext {
	onShowReference: (page: RulesPage) => void;
	// Phone and tablet: the header's ⋯ menu opens Find on page
	findOpen: boolean;
	onCloseFind: () => void;
	// At the foot of the section rail (desktop) and the section menu (phone): Export, Hero options...
	actions: HeroSheetMenuAction[];
}

// The section a scroll position is in: the last one whose top has reached the bottom of the pinned block
const SPY_OFFSET = 24;

/**
 * The hero view as one scrolling page that reads like the printed character sheet (docs/new-ui/DESIGN.md → Hero sheet):
 * pinned vitals (and, on desktop, characteristics), then every section in the sheet's order.
 * Desktop gets a sticky section rail; phones get a current-section bar, a Jump button and Find on page.
 */
export const HeroSheet = (props: Props) => {
	const layout = useLayout();
	const wide = layout === 'wide';
	const rootRef = useRef<HTMLDivElement>(null);
	const pinnedRef = useRef<HTMLDivElement>(null);
	const contentRef = useRef<HTMLDivElement>(null);
	const [ currentID, setCurrentID ] = useState<string>('');
	const [ menuOpen, setMenuOpen ] = useState<boolean>(false);

	const sections = getHeroSheetSections(props, !wide);
	const current = sections.find(s => s.id === currentID) ?? sections[0];

	// Sections scroll to just under the pinned block, so its height is kept in a CSS variable
	useEffect(() => {
		const root = rootRef.current;
		const pinned = pinnedRef.current;
		if (!root || !pinned) {
			return;
		}
		const observer = new ResizeObserver(() => root.style.setProperty('--nu-pinned-h', `${pinned.offsetHeight}px`));
		observer.observe(pinned);
		return () => observer.disconnect();
	}, []);

	// Scroll-spy: which section is under the pinned block
	useEffect(() => {
		const root = rootRef.current;
		const scroller = root?.closest('.nu-hero-scroll');
		if (!root || !scroller) {
			return;
		}

		let frame = 0;
		const update = () => {
			frame = 0;
			const line = (pinnedRef.current?.getBoundingClientRect().bottom ?? 0) + SPY_OFFSET;
			const elements = Array.from(root.querySelectorAll<HTMLElement>('.nu-hero-section'));
			let id = elements[0]?.dataset.section ?? '';
			elements.forEach(el => {
				if (el.getBoundingClientRect().top <= line) {
					id = el.dataset.section ?? id;
				}
			});
			// At the very bottom, the last section is current even if it's too short to reach the line
			if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2) {
				id = elements[elements.length - 1]?.dataset.section ?? id;
			}
			setCurrentID(id);
		};
		const onScroll = () => {
			if (!frame) {
				frame = window.requestAnimationFrame(update);
			}
		};

		update();
		scroller.addEventListener('scroll', onScroll, { passive: true });
		return () => {
			scroller.removeEventListener('scroll', onScroll);
			window.cancelAnimationFrame(frame);
		};
	}, [ wide ]);

	const jumpTo = (id: string) => {
		setMenuOpen(false);
		const el = rootRef.current?.querySelector<HTMLElement>(`[data-section='${id}']`);
		el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
		el?.querySelector<HTMLElement>('.nu-hero-section-heading')?.focus({ preventScroll: true });
	};

	const sectionLabel = (id: string) => {
		const s = sections.find(x => x.id === id);
		return s ? (s.navLabel ?? s.label) : '';
	};

	return (
		<div ref={rootRef} className={wide ? 'nu-hero-sheet nu-hero-sheet--wide' : 'nu-hero-sheet nu-hero-sheet--stacked'}>
			<div ref={pinnedRef} className='nu-hero-pinned'>
				{props.findOpen && !wide ? <FindBar root={contentRef} onClose={props.onCloseFind} /> : null}
				<HeroVitals
					hero={props.hero}
					sourcebooks={props.sourcebooks}
					showBar={wide}
					onChangeHero={props.onChangeHero}
					onShowState={props.onShowState}
					onShowReference={props.onShowReference}
				/>
				{wide ? <HeroCharacteristics ctx={props} showHint={false} /> : null}
				{
					!wide ?
						<button type='button' className='nu-hero-current' aria-label={`Current section: ${current?.label}. Jump to a section`} onClick={() => setMenuOpen(true)}>
							<span className='nu-hero-diamond' aria-hidden='true'>◆</span>
							<span>{current?.label}</span>
						</button>
						: null
				}
			</div>
			<div className='nu-hero-body'>
				{
					wide ?
						<nav className='nu-hero-rail' aria-label='Sections'>
							<div className='nu-hero-rail-caption'>On this sheet</div>
							{
								sections.map(s => (
									<a
										key={s.id}
										href={`#nu-section-${s.id}`}
										className={s.id === current?.id ? 'nu-hero-rail-link nu-hero-rail-link--current' : 'nu-hero-rail-link'}
										aria-current={s.id === current?.id ? 'location' : undefined}
										onClick={e => {
											e.preventDefault();
											jumpTo(s.id);
										}}
									>
										{sectionLabel(s.id)}
									</a>
								))
							}
							<div className='nu-hero-rail-actions'>
								{props.actions.map(a => <button key={a.key} type='button' className='nu-hero-rail-action' onClick={a.onClick}>{a.label}</button>)}
							</div>
						</nav>
						: null
				}
				<div ref={contentRef} className='nu-hero-sections'>
					{
						sections.map(s => (
							<section key={s.id} id={`nu-section-${s.id}`} data-section={s.id} className='nu-hero-section' aria-labelledby={`nu-section-${s.id}-heading`}>
								<h2 id={`nu-section-${s.id}-heading`} className='nu-hero-section-heading' tabIndex={-1}>
									<span className='nu-hero-diamond' aria-hidden='true'>◆</span>
									{s.label}
								</h2>
								{s.content}
							</section>
						))
					}
				</div>
			</div>
			{
				!wide ?
					<>
						<button type='button' className='nu-hero-jump' aria-label='Jump to a section' onClick={() => setMenuOpen(true)}>
							<UnorderedListOutlined aria-hidden='true' />
							<span>Jump</span>
						</button>
						<Sheet open={menuOpen} onClose={() => setMenuOpen(false)}>
							{
								menuOpen ?
									<Modal
										toolbar={<span className='nu-vsheet-name'>Jump to</span>}
										content={
											<nav className='nu-hero-menu' aria-label='Sections'>
												<div className='nu-hero-rail-caption'>Sections</div>
												{
													sections.map(s => (
														<button
															key={s.id}
															type='button'
															className={s.id === current?.id ? 'nu-hero-menu-item nu-hero-menu-item--current' : 'nu-hero-menu-item'}
															aria-current={s.id === current?.id ? 'location' : undefined}
															onClick={() => jumpTo(s.id)}
														>
															<span className='nu-hero-diamond' aria-hidden='true'>◆</span>
															{s.label}
														</button>
													))
												}
												<div className='nu-hero-menu-actions'>
													{
														props.actions.map(a => (
															<button
																key={a.key}
																type='button'
																className='nu-hero-menu-action'
																onClick={() => {
																	setMenuOpen(false);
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
										onClose={() => setMenuOpen(false)}
									/>
									: null
							}
						</Sheet>
					</>
					: null
			}
		</div>
	);
};
