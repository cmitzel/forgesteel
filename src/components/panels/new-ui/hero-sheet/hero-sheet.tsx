import { CurrentSectionBar, ScrollPageRail } from '@/components/controls/new-ui/scroll-page/scroll-page-nav';
import { EditOutlined, SearchOutlined, UnorderedListOutlined } from '@ant-design/icons';
import { HeroCharacteristicChips, HeroSheetContext, getHeroSheetSections, getStandardAbilityFindSources } from '@/components/panels/new-ui/hero-sheet/hero-sheet-sections';
import { HeroSheetMenuAction, SectionJump } from '@/components/panels/new-ui/elements/section-jump/section-jump';
import { QuickAction, QuickActions } from '@/components/controls/new-ui/quick-actions/quick-actions';
import { ReactNode, useRef, useState } from 'react';
import { usePinnedHeight, useScrollSpy } from '@/hooks/use-scroll-spy';
import { Ability } from '@/models/ability';
import { AbilitySheet } from '@/components/panels/new-ui/elements/ability-sheet/ability-sheet';
import { FindSheet } from '@/components/panels/new-ui/elements/find-sheet/find-sheet';
import { HeroVitals } from '@/components/panels/new-ui/hero-sheet/hero-vitals';
import { SectionHead } from '@/components/controls/new-ui/section-head/section-head';
import { ToolbarAction } from '@/components/panels/new-ui/nav-types';
import { scrollBehavior } from '@/utils/motion';
import { useLayout } from '@/hooks/use-layout';
import { useMediaQuery } from '@/hooks/use-media-query';

import '@/components/controls/new-ui/scroll-page/scroll-page.scss';
import './hero-sheet.scss';

interface Props extends HeroSheetContext {
	// Find on page, from the quick actions (or /)
	findOpen: boolean;
	onOpenFind: () => void;
	onCloseFind: () => void;
	// At the foot of the section rail (desktop) and the section menu (phone): Export, Tutorial mode...
	actions: HeroSheetMenuAction[];
	// Desktop: the page's header (portrait, name, identity line, actions), the first row of the top bar
	header?: ReactNode;
	// The page's own quick actions (after Find and Jump) and its other actions, for the floating button
	quickActions: QuickAction[];
	menu: ToolbarAction[];
	title: string;
}

/**
 * The hero view as one scrolling page that reads like the printed character sheet (docs/new-ui/DESIGN.md → Hero sheet).
 * Desktop: a pinned top bar (header, vitals, characteristic chips) and a sticky section rail.
 * Phone and tablet: the vitals scroll away with the header; a current-section bar stays. Tablet uses desktop's ledger
 * (vitals in a row, characteristic chips); phones have vitals tiles and a Characteristics section. Find, Jump (not on desktop, which has
 * the rail) and the page's actions are in the floating button.
 */
export const HeroSheet = (props: Props) => {
	const layout = useLayout();
	const wide = layout === 'wide';
	// The section rail, on desktop when there's room for it beside the content (about 720px); otherwise Jump, as on touch layouts
	const roomForRail = useMediaQuery('(width >= 1200px)');
	const rail = wide && roomForRail;
	// Tablet and desktop share the ledger top (vitals in one row, characteristic chips); phones have tiles and a Characteristics section
	const compact = layout === 'compact';
	const rootRef = useRef<HTMLDivElement>(null);
	const pinnedRef = useRef<HTMLDivElement>(null);
	const contentRef = useRef<HTMLDivElement>(null);
	const [ menuOpen, setMenuOpen ] = useState<boolean>(false);
	// Abilities open in the new UI's own ability sheet, not the classic dialog
	const [ ability, setAbility ] = useState<Ability | null>(null);
	const ctx: HeroSheetContext = { ...props, onSelectAbility: setAbility };

	const sections = getHeroSheetSections(ctx, compact);

	// Sections scroll to just under the pinned block, so its height is kept in a CSS variable
	usePinnedHeight(rootRef, pinnedRef);
	const currentID = useScrollSpy(rootRef, pinnedRef, [ wide ]);
	const current = sections.find(s => s.id === currentID) ?? sections[0];

	const jumpTo = (id: string) => {
		setMenuOpen(false);
		const el = rootRef.current?.querySelector<HTMLElement>(`[data-section='${id}']`);
		el?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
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
			showBar={!compact}
			onChangeHero={props.onChangeHero}
			onShowState={props.onShowState}
			onShowReference={props.onShowReference}
		/>
	);

	const rootClassName = [
		'nu-hero-sheet',
		wide ? 'nu-hero-sheet--wide' : 'nu-hero-sheet--stacked',
		compact ? 'nu-hero-sheet--compact' : 'nu-hero-sheet--ledger'
	].join(' ');

	const ledger = (
		<div className='nu-hero-ledger'>
			{vitals}
			<HeroCharacteristicChips ctx={ctx} />
		</div>
	);

	return (
		<div ref={rootRef} className={rootClassName}>
			{!wide ? <div className='nu-hero-top'>{compact ? vitals : ledger}</div> : null}
			<div ref={pinnedRef} className='nu-hero-pinned'>
				{
					wide ?
						<>
							{props.header ? <div className='nu-hero-bar-header'>{props.header}</div> : null}
							{ledger}
						</>
						: (
							<CurrentSectionBar label={current?.label} onOpen={() => setMenuOpen(true)} />
						)
				}
			</div>
			<div className='nu-hero-body'>
				{
					rail ?
						<ScrollPageRail
							caption='On this sheet'
							items={sections.map(s => ({ id: s.id, label: sectionLabel(s.id) }))}
							currentID={current?.id}
							onJump={jumpTo}
							actions={props.actions}
						/>
						: null
				}
				<div ref={contentRef} className='nu-hero-sections nu-fab-clear'>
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
											<SectionHead id={s.id} label={s.label}>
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
											</SectionHead>
										)
								}
								{s.content}
							</section>
						))
					}
				</div>
			</div>
			{
				!rail ?
					<SectionJump
						open={menuOpen}
						onClose={() => setMenuOpen(false)}
						caption='Sections'
						sections={sections.map(s => ({ id: s.id, label: s.label }))}
						currentID={current?.id}
						onJump={jumpTo}
						actions={props.actions}
					/>
					: null
			}
			<FindSheet open={props.findOpen} onClose={props.onCloseFind} root={contentRef} sources={props.findOpen ? getStandardAbilityFindSources(ctx) : undefined} />
			<QuickActions
				title={props.title}
				scrollRef={rootRef}
				actions={[
					{ key: 'find', label: 'Find', icon: <SearchOutlined />, shortcut: '/', onClick: props.onOpenFind },
					...(rail ? [] : [ { key: 'jump', label: 'Jump', icon: <UnorderedListOutlined />, onClick: () => setMenuOpen(true) } ]),
					...props.quickActions
				]}
				menu={props.menu}
			/>
			<AbilitySheet ability={ability} hero={props.hero} sourcebooks={props.sourcebooks} onChangeHero={props.onChangeHero} onClose={() => setAbility(null)} />
		</div>
	);
};
