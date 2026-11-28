import { HeroCharacteristicChips, HeroSheetContext, getHeroSheetSections, getStandardAbilityFindSources } from '@/components/panels/new-ui/hero-sheet/hero-sheet-sections';
import { HeroSheetMenuAction, SectionJump } from '@/components/panels/new-ui/hero-sheet/section-jump';
import { ReactNode, useRef, useState } from 'react';
import { usePinnedHeight, useScrollSpy } from '@/components/panels/new-ui/hero-sheet/use-scroll-spy';
import { Ability } from '@/models/ability';
import { AbilitySheet } from '@/components/panels/new-ui/hero-sheet/ability-sheet';
import { EditOutlined } from '@ant-design/icons';
import { FindSheet } from '@/components/panels/new-ui/hero-sheet/find-sheet';
import { HeroVitals } from '@/components/panels/new-ui/hero-sheet/hero-vitals';
import { useLayout } from '@/hooks/use-layout';

import './hero-sheet.scss';

interface Props extends HeroSheetContext {
	// Phone and tablet: the Find button above Jump opens Find on page
	findOpen: boolean;
	onOpenFind: () => void;
	onCloseFind: () => void;
	// At the foot of the section rail (desktop) and the section menu (phone): Export, Hero options...
	actions: HeroSheetMenuAction[];
	// Desktop: the page's header (portrait, name, identity line, actions), the first row of the top bar
	header?: ReactNode;
}

/**
 * The hero view as one scrolling page that reads like the printed character sheet (docs/new-ui/DESIGN.md → Hero sheet).
 * Desktop: a pinned top bar (header, vitals, characteristic chips) and a sticky section rail.
 * Phone and tablet: the vitals scroll away with the header; a current-section bar stays, with a Jump button and Find on page.
 */
export const HeroSheet = (props: Props) => {
	const layout = useLayout();
	const wide = layout === 'wide';
	const rootRef = useRef<HTMLDivElement>(null);
	const pinnedRef = useRef<HTMLDivElement>(null);
	const contentRef = useRef<HTMLDivElement>(null);
	const [ menuOpen, setMenuOpen ] = useState<boolean>(false);
	// Abilities open in the new UI's own ability sheet, not the classic dialog
	const [ ability, setAbility ] = useState<Ability | null>(null);
	const ctx: HeroSheetContext = { ...props, onSelectAbility: setAbility };

	const sections = getHeroSheetSections(ctx, !wide);

	// Sections scroll to just under the pinned block, so its height is kept in a CSS variable
	usePinnedHeight(rootRef, pinnedRef);
	const currentID = useScrollSpy(rootRef, pinnedRef, [ wide ]);
	const current = sections.find(s => s.id === currentID) ?? sections[0];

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

	const vitals = (
		<HeroVitals
			hero={props.hero}
			sourcebooks={props.sourcebooks}
			showBar={wide}
			onChangeHero={props.onChangeHero}
			onShowState={props.onShowState}
			onShowReference={props.onShowReference}
		/>
	);

	const rootClassName = wide ? 'nu-hero-sheet nu-hero-sheet--wide' : 'nu-hero-sheet nu-hero-sheet--stacked';

	const getRail = () => (
		<nav className='nu-hero-rail' aria-label='Sections'>
			<span className='nu-ornament nu-ornament--top' aria-hidden='true'>◆</span>
			<div className='nu-notched'>
				<div className='nu-notched-in'>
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
								<span className='nu-hero-diamond' aria-hidden='true'>◆</span>
								{sectionLabel(s.id)}
							</a>
						))
					}
				</div>
			</div>
			<span className='nu-ornament nu-ornament--bottom' aria-hidden='true'>◆</span>
			<div className='nu-hero-rail-actions'>
				{props.actions.map(a => <button key={a.key} type='button' className='nu-hero-rail-action' onClick={a.onClick}>{a.label}</button>)}
			</div>
		</nav>
	);

	return (
		<div ref={rootRef} className={rootClassName}>
			{!wide ? <div className='nu-hero-top'>{vitals}</div> : null}
			<div ref={pinnedRef} className='nu-hero-pinned'>
				{
					wide ?
						<>
							{props.header ? <div className='nu-hero-bar-header'>{props.header}</div> : null}
							<div className='nu-hero-ledger'>
								{vitals}
								<HeroCharacteristicChips ctx={ctx} />
							</div>
						</>
						: (
							<>
								<button type='button' className='nu-hero-current' aria-label={`Current section: ${current?.label}. Jump to a section`} onClick={() => setMenuOpen(true)}>
									<span className='nu-hero-diamond' aria-hidden='true'>◆</span>
									<span>{current?.label}</span>
								</button>
							</>
						)
				}
			</div>
			<div className='nu-hero-body'>
				{wide ? getRail() : null}
				<div ref={contentRef} className='nu-hero-sections'>
					{
						sections.map((s, n) => (
							<section
								key={s.id}
								id={`nu-section-${s.id}`}
								data-section={s.id}
								className='nu-hero-section'
								aria-labelledby={s.bare ? undefined : `nu-section-${s.id}-heading`}
								aria-label={s.bare ? s.label : undefined}
							>
								{n > 0 ? <div className='nu-divider' role='separator'><span aria-hidden='true'>◇</span></div> : null}
								{
									s.bare ?
										null
										: (
											<div className='nu-hero-section-head'>
												<h2 id={`nu-section-${s.id}-heading`} className='nu-hero-section-heading' tabIndex={-1}>
													<span className='nu-hero-diamond' aria-hidden='true'>◆</span>
													{s.label}
												</h2>
												{s.headExtra}
												{
													(s.edits ?? []).map(e => (
														<button
															key={e.label}
															type='button'
															className='nu-hero-section-edit'
															aria-label={e.label === 'Edit' ? `Edit ${s.label}` : `Edit ${e.label}`}
															onClick={e.onClick}
														>
															<EditOutlined /> {e.label}
														</button>
													))
												}
											</div>
										)
								}
								{s.content}
							</section>
						))
					}
				</div>
			</div>
			{
				!wide ?
					<SectionJump
						open={menuOpen}
						onOpen={() => setMenuOpen(true)}
						onClose={() => setMenuOpen(false)}
						caption='Sections'
						sections={sections.map(s => ({ id: s.id, label: s.label }))}
						currentID={current?.id}
						onJump={jumpTo}
						actions={props.actions}
						onFind={props.onOpenFind}
					/>
					: null
			}
			{
				!wide ?
					<FindSheet open={props.findOpen} onClose={props.onCloseFind} root={contentRef} sources={props.findOpen ? getStandardAbilityFindSources(ctx) : undefined} />
					: null
			}
			<AbilitySheet ability={ability} hero={props.hero} sourcebooks={props.sourcebooks} onChangeHero={props.onChangeHero} onClose={() => setAbility(null)} />
		</div>
	);
};
