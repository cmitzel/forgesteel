import { Button, Masonry, Switch, Tooltip } from 'antd';
import { Children, Fragment, ReactElement, ReactNode, isValidElement, useLayoutEffect, useRef, useState } from 'react';
import { D10Glyph, StatTiles } from '@/components/controls/new-ui/stat-tiles/stat-tiles';
import { Feature, FeatureSkillChoice } from '@/models/feature';
import { Hero, HeroEditTab } from '@/models/hero';
import { HeroAbilityCard, characteristicGlyph } from '@/components/panels/new-ui/hero-sheet/ability-card';
import { HeroConditionDefences, HeroConditionsTable } from '@/components/panels/new-ui/hero-sheet/hero-conditions';
import { useDataManager, useOptions } from '@/contexts/data-context';
import { Ability } from '@/models/ability';
import { AbilityData } from '@/data/ability-data';
import { AbilityUsage } from '@/enums/ability-usage';
import { Ancestry } from '@/models/ancestry';
import { Career } from '@/models/career';
import { Characteristic } from '@/enums/characteristic';
import { ClassicSheetLogic } from '@/logic/classic-sheet/classic-sheet-logic';
import { Collections } from '@/utils/collections';
import { Complication } from '@/models/complication';
import { Culture } from '@/models/culture';
import { FeatureLogic } from '@/logic/feature-logic';
import { FeaturePanel } from '@/components/panels/elements/feature-panel/feature-panel';
import { FeatureType } from '@/enums/feature-type';
import { FindSource } from '@/components/panels/new-ui/hero-sheet/find-sheet';
import { Fixture } from '@/models/fixture';
import { Follower } from '@/models/follower';
import { FormatLogic } from '@/logic/format-logic';
import { HeroClass } from '@/models/class';
import { HeroLogic } from '@/logic/hero-logic';
import { HeroModalType } from '@/enums/hero-modal-type';
import { InfoCircleOutlined } from '@ant-design/icons';
import { Kit } from '@/models/kit';
import { Markdown } from '@/components/controls/markdown/markdown';
import { Modal } from '@/components/modals/modal/modal';
import { Monster } from '@/models/monster';
import { PanelMode } from '@/enums/panel-mode';
import { RetinuePanel } from '@/components/panels/hero/retinue/retinue-panel';
import { RollModifierMarker } from '@/components/controls/roll-modifier-marker/roll-modifier-marker';
import { RollType } from '@/enums/roll-type';
import { RulesData } from '@/data/rules-data';
import { RulesPage } from '@/enums/rules-page';
import { Sheet } from '@/components/controls/new-ui/sheet/sheet';
import { SkillList } from '@/enums/skill-list';
import { Sourcebook } from '@/models/sourcebook';
import { SourcebookLogic } from '@/logic/sourcebook-logic';
import { SummoningInfo } from '@/models/summon';
import { Title } from '@/models/title';

export interface HeroSheetContext {
	hero: Hero;
	sourcebooks: Sourcebook[];
	onChangeHero: (hero: Hero) => void;
	onEditHero: (tab: HeroEditTab) => void;
	onShowState: (type: HeroModalType) => void;
	onShowReference: (page: RulesPage) => void;
	onSelectAncestry: (ancestry: Ancestry) => void;
	onSelectCulture: (culture: Culture) => void;
	onSelectCareer: (career: Career) => void;
	onSelectClass: (heroClass: HeroClass) => void;
	onSelectComplication: (complication: Complication) => void;
	onSelectKit: (kit: Kit) => void;
	onSelectTitle: (title: Title) => void;
	onSelectMonster: (hero: Hero, monster: Monster, summon?: SummoningInfo) => void;
	onSelectFollower: (hero: Hero, follower: Follower) => void;
	onSelectFixture: (fixture: Fixture) => void;
	onSelectCharacteristic: (characteristic: Characteristic) => void;
	onSelectAbility: (ability: Ability) => void;
	onSetNotes: (notes: string) => void;
}

export interface HeroSheetSection {
	id: string;
	label: string;
	// A shorter name for the section rail, if the heading is long
	navLabel?: string;
	// No heading of its own: the first section on phones, whose name is already in the current-section bar
	bare?: boolean;
	// Buttons at the end of the heading, opening wherever this section is edited
	edits?: { label: string, onClick: () => void }[];
	// A control in the heading, before the edit buttons (e.g. the Skills "Show unknown" switch)
	headExtra?: ReactNode;
	content: ReactNode;
}

type SourcedFeature = { feature: Feature, source: string, level: number | undefined };

const characteristics = [ Characteristic.Might, Characteristic.Agility, Characteristic.Reason, Characteristic.Intuition, Characteristic.Presence ];

// Prose features get a card; mechanical ones (bonuses, proficiencies, choices) already show up in the numbers
const isCardFeature = (f: Feature) => ClassicSheetLogic.minimalFeatureTypes.includes(f.type) && ClassicSheetLogic.hasContent(f) && (f.type !== FeatureType.PackageContent);

const cardFeatures = (features: SourcedFeature[]) => Collections.distinct(features.filter(f => isCardFeature(f.feature)), f => f.feature.id);

// The skills, languages and perks a set of features grants, for the one-line summary under a card
const getGrants = (features: SourcedFeature[]) => {
	const grants: string[] = [];
	features.forEach(({ feature: f }) => {
		switch (f.type) {
			case FeatureType.SkillChoice:
				grants.push(...f.data.selected);
				break;
			case FeatureType.LanguageChoice:
				grants.push(...f.data.selected);
				break;
			case FeatureType.Perk:
				grants.push(...f.data.selected.map(p => p.name));
				break;
		}
	});
	return Collections.distinct(grants, g => g);
};

const Card = (props: { title?: ReactNode, children: ReactNode, wide?: boolean, className?: string }) => {
	const className = [ 'nu-sheet-card', props.wide ? 'nu-sheet-card--wide' : '', props.className ?? '' ].filter(c => c).join(' ');
	return (
		<div className={className}>
			{props.title ? <div className='nu-sheet-card-title'>{props.title}</div> : null}
			{props.children}
		</div>
	);
};

// A name that opens its description
const Link = (props: { children: ReactNode, onClick: () => void }) => (
	<button type='button' className='nu-sheet-link' onClick={props.onClick}>{props.children}</button>
);

const Empty = (props: { text: string, action?: string, onAction?: () => void }) => (
	<div className='nu-sheet-empty'>
		{props.text}
		{props.action && props.onAction ? <> · <Link onClick={props.onAction}>{props.action}</Link></> : null}
	</div>
);

type FeatureCardsProps = { ctx: HeroSheetContext, features: SourcedFeature[] };

const FeatureCards = (props: FeatureCardsProps) => (
	<>
		{
			props.features.map(f => (
				<Card key={f.feature.id}>
					<FeaturePanel feature={f.feature} hero={props.ctx.hero} sourcebooks={props.ctx.sourcebooks} mode={PanelMode.Full} />
				</Card>
			))
		}
	</>
);

// Card columns: as many ~340px columns as fit (abilities ~300px), like the old auto-fill grid
const GRID_GAP = 8;

/**
 * Cards laid out as a masonry (Ant Design's Masonry): columns as wide as fit, each card dropping into the
 * shortest column, so tall and short cards pack without the gaps a strict grid leaves.
 * Feature card lists are flattened into single cards; a wide card breaks the masonry and spans the full width.
 */
const SheetGrid = (props: { children: ReactNode, minWidth?: number, className?: string }) => {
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

	// Flatten arrays, fragments and <FeatureCards> into a list of cards
	const flatten = (node: ReactNode): ReactElement[] => Children.toArray(node).flatMap(child => {
		if (!isValidElement(child)) {
			return [];
		}
		if (child.type === Fragment) {
			return flatten((child.props as { children?: ReactNode }).children);
		}
		if (child.type === FeatureCards) {
			return flatten(FeatureCards(child.props as FeatureCardsProps));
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

const signed = (n: number) => n < 0 ? `−${Math.abs(n)}` : `+${n}`;

/**
 * The five roll tiles, with Size, Speed, Disengage and Stability (docs/new-ui/DESIGN.md → Hero sheet → Characteristics).
 */
export const HeroCharacteristics = (props: { ctx: HeroSheetContext, showHint: boolean }) => {
	const hero = props.ctx.hero;
	const potencyResistances = HeroLogic.getPotencyResistances(hero);
	const speed = HeroLogic.getSpeed(hero);
	const speedModes = speed.modes.length > 0 ? ` (${FormatLogic.getSpeedModes(speed.modes).toLowerCase()})` : '';

	return (
		<div className='nu-characteristics'>
			<div className='nu-characteristics-stats'>
				<span><b>{FormatLogic.getSize(HeroLogic.getSize(hero))}</b> Size</span>
				<span><b>{speed.value}</b> Speed{speedModes}</span>
				<span><b>{HeroLogic.getDisengage(hero)}</b> Disengage</span>
				<span><b>{HeroLogic.getStability(hero)}</b> Stability</span>
			</div>
			<StatTiles
				signed={true}
				hint={props.showHint ? 'Tap a characteristic to roll a test' : undefined}
				tiles={
					characteristics.map(ch => {
						const modifiers = HeroLogic.getRollModifiers(hero)
							.filter(f => f.data.rollType === RollType.Test)
							.filter(f => f.data.characteristics.includes(ch))
							.map(m => m.data.modifier);
						const resistance = potencyResistances.get(ch) || 0;
						return {
							key: ch,
							label: ch,
							glyph: characteristicGlyph(ch),
							value: HeroLogic.getCharacteristic(hero, ch),
							suffix: resistance ? `+${resistance}` : undefined,
							extra: modifiers.length > 0 ? <RollModifierMarker modifier={modifiers[0]} multiple={modifiers.length > 1} /> : undefined,
							extraLabel: modifiers.length > 0 ? `Some ${ch} tests have a modifier; roll to see which` : undefined,
							onRoll: () => props.ctx.onSelectCharacteristic(ch)
						};
					})
				}
			/>
		</div>
	);
};

// Hover text comes from the app's own reference material, never written here: the Movement rule for Speed and the
// Disengage move action for Disengage. Size and Stability have no definition there, so they get none.
const speedRule = RulesData.movement.content.split('\n').find(p => p.startsWith('Your hero starts with a speed')) ?? '';
const disengageRule = AbilityData.disengage.sections.filter(s => s.type === 'text').map(s => s.text).join(' ');

const ChipStat = (props: { value: ReactNode, label: string, rule?: string, source?: string }) => {
	const stat = (
		<span className='nu-hero-chip-stat' tabIndex={props.rule ? 0 : undefined}>
			<b>{props.value}</b> {props.label}
		</span>
	);
	if (!props.rule) {
		return stat;
	}
	return (
		<Tooltip
			title={
				<div className='nu-rule-tip'>
					<Markdown text={props.rule} />
					<div className='nu-rule-tip-source'>{props.source}</div>
				</div>
			}
		>
			{stat}
		</Tooltip>
	);
};

/**
 * Desktop top bar: the five characteristics as tap-to-roll chips, glyph letter first (docs/new-ui/DESIGN.md → Hero sheet top bar),
 * then Size, Speed, Disengage and Stability as read-outs.
 */
export const HeroCharacteristicChips = (props: { ctx: HeroSheetContext }) => {
	const hero = props.ctx.hero;

	// When the full row doesn't fit, the chips drop their labels to just the glyph
	const ref = useRef<HTMLDivElement>(null);
	const fullWidth = useRef(0);
	const [ compact, setCompact ] = useState(false);
	useLayoutEffect(() => {
		const el = ref.current;
		if (!el) {
			return;
		}
		const check = () => {
			if (!el.classList.contains('nu-hero-chips--compact')) {
				fullWidth.current = el.scrollWidth;
			}
			setCompact(fullWidth.current > el.clientWidth);
		};
		check();
		const observer = new ResizeObserver(check);
		observer.observe(el);
		document.fonts?.ready.then(check);
		return () => observer.disconnect();
	}, [ hero ]);

	return (
		<div ref={ref} className={compact ? 'nu-hero-chips nu-hero-chips--compact' : 'nu-hero-chips'}>
			{
				characteristics.map(ch => {
					const value = HeroLogic.getCharacteristic(hero, ch);
					const modifiers = HeroLogic.getRollModifiers(hero)
						.filter(f => f.data.rollType === RollType.Test)
						.filter(f => f.data.characteristics.includes(ch))
						.map(m => m.data.modifier);
					return (
						<button
							key={ch}
							type='button'
							className='nu-hero-chip'
							title={ch}
							aria-label={`Roll ${ch} test, ${signed(value)}${modifiers.length > 0 ? `. Some ${ch} tests have a modifier` : ''}`}
							onClick={() => props.ctx.onSelectCharacteristic(ch)}
						>
							<span className='nu-glyph nu-glyph--chip' aria-hidden='true'>{characteristicGlyph(ch)}</span>
							<span className='nu-hero-chip-label'>{ch}</span>
							<span className='nu-hero-chip-value'>{signed(value)}</span>
							{modifiers.length > 0 ? <span className='nu-hero-chip-mod' aria-hidden='true'><RollModifierMarker modifier={modifiers[0]} multiple={modifiers.length > 1} /></span> : null}
							<D10Glyph />
						</button>
					);
				})
			}
			<ChipStat value={FormatLogic.getSize(HeroLogic.getSize(hero))} label='Size' />
			<ChipStat value={FormatLogic.getSpeed(HeroLogic.getSpeed(hero))} label='Speed' rule={speedRule} source='Movement' />
			<ChipStat value={HeroLogic.getDisengage(hero)} label='Disengage' rule={disengageRule} source='Disengage move action' />
			<ChipStat value={HeroLogic.getStability(hero)} label='Stability' />
		</div>
	);
};

// The printed sheet's Conditions panel: the table, then immunities and weaknesses beside it
const ConditionsSection = (props: { ctx: HeroSheetContext }) => (
	<div className='nu-sheet-grid nu-conditions-grid'>
		<Card title='Conditions'>
			<HeroConditionsTable hero={props.ctx.hero} onChangeHero={props.ctx.onChangeHero} />
		</Card>
		<Card title='Immunities & weaknesses'>
			<HeroConditionDefences hero={props.ctx.hero} sourcebooks={props.ctx.sourcebooks} onShowReference={props.ctx.onShowReference} />
		</Card>
	</div>
);

const EquipmentSection = (props: { ctx: HeroSheetContext }) => {
	const hero = props.ctx.hero;
	const kits = HeroLogic.getKits(hero);
	if (kits.length === 0) {
		return <Empty text='No kit' action='Choose one' onAction={() => props.ctx.onEditHero('class')} />;
	}

	const level = hero.class?.level || 1;
	const bonuses = [
		{ label: 'Speed', value: HeroLogic.getBonusFromModifier(hero, k => k.speed) },
		{ label: 'Disengage', value: HeroLogic.getBonusFromModifier(hero, k => k.disengage) },
		{ label: 'Stamina', value: HeroLogic.getBonusFromModifier(hero, k => k.stamina) },
		{ label: 'Stability', value: HeroLogic.getBonusFromModifier(hero, k => k.stability) },
		{ label: 'Melee dist.', value: HeroLogic.getBonusFromModifier(hero, k => k.meleeDistance) },
		{ label: 'Ranged dist.', value: HeroLogic.getBonusFromModifier(hero, k => k.rangedDistance) }
	];
	const damage = [ HeroLogic.getKitDamageBonus(hero, 'melee'), HeroLogic.getKitDamageBonus(hero, 'ranged') ].filter(d => d !== null);
	const kitFeatures = cardFeatures(kits.flatMap(k => FeatureLogic.getFeaturesFromKit(k, level, hero.state.tutorialMode)));
	const weapons = Collections.distinct(kits.flatMap(k => k.weapon), w => w);
	const armor = Collections.distinct(kits.flatMap(k => k.armor), a => a);

	return (
		<SheetGrid>
			<Card title={kits.length > 1 ? 'Kits' : 'Kit'}>
				<div className='nu-sheet-card-name'>
					{kits.map((k, n) => <span key={k.id}>{n > 0 ? ' & ' : ''}<Link onClick={() => props.ctx.onSelectKit(k)}>{k.name}</Link></span>)}
				</div>
				<div className='nu-sheet-card-sub'>{[ weapons.join(', '), armor.join(', ') ].filter(s => s).join(' · ')}</div>
			</Card>
			<Card title='Kit bonuses'>
				<div className='nu-sheet-numbers'>
					{bonuses.map(b => <span key={b.label}><b>{b.value ? signed(b.value) : 0}</b> {b.label}</span>)}
				</div>
			</Card>
			{
				damage.map(d => (
					<Card key={d.type} title={`${d.type === 'melee' ? 'Melee' : 'Ranged'} damage bonus`}>
						<div className='nu-sheet-numbers'>
							<span><b>{signed(d.tier1)}</b> <span className='nu-glyph nu-kit-tier' role='img' aria-label='Tier 1, 11 or lower'>!</span></span>
							<span><b>{signed(d.tier2)}</b> <span className='nu-glyph nu-kit-tier' role='img' aria-label='Tier 2, 12 to 16'>@</span></span>
							<span><b>{signed(d.tier3)}</b> <span className='nu-glyph nu-kit-tier' role='img' aria-label='Tier 3, 17 or higher'>#</span></span>
						</div>
					</Card>
				))
			}
			<FeatureCards ctx={props.ctx} features={kitFeatures} />
		</SheetGrid>
	);
};

const ClassSection = (props: { ctx: HeroSheetContext }) => {
	const hero = props.ctx.hero;
	if (!hero.class) {
		return <Empty text='No class' action='Choose one' onAction={() => props.ctx.onEditHero('class')} />;
	}

	const perkIDs = HeroLogic.getPerks(hero).map(p => p.id);
	const features = cardFeatures(FeatureLogic.getFeaturesFromClass(hero.class, hero.class.level, hero.state.tutorialMode))
		.filter(f => !perkIDs.includes(f.feature.id))
		.filter(f => !ClassicSheetLogic.isClassFeatureInKit(f.feature) || HeroLogic.getKits(hero).length === 0);
	const resources = HeroLogic.getHeroicResources(hero);

	return (
		<SheetGrid>
			{
				resources.map(r => (
					<Card key={r.id} title={`${r.type === 'heroic' ? 'Heroic resource' : 'Resource'} · ${r.name}`}>
						{
							r.gains.length > 0 ?
								<dl className='nu-sheet-gains'>
									{
										r.gains.map((g, n) => (
											<div key={n}>
												<dt>{g.trigger}{g.frequency !== 'At Will' ? <span className='nu-sheet-muted'> ({g.frequency.toLowerCase()})</span> : null}</dt>
												<dd>+{g.value}</dd>
											</div>
										))
									}
								</dl>
								: <div className='nu-sheet-card-sub'>{r.details || 'No automatic gains'}</div>
						}
					</Card>
				))
			}
			<FeatureCards ctx={props.ctx} features={features} />
		</SheetGrid>
	);
};

const CultureSection = (props: { ctx: HeroSheetContext }) => {
	const hero = props.ctx.hero;
	if (!hero.culture) {
		return <Empty text='No culture' action='Choose one' onAction={() => props.ctx.onEditHero('culture')} />;
	}

	const culture = hero.culture;
	const level = hero.class?.level || 1;
	const features = FeatureLogic.getFeaturesFromCulture(culture, level, hero.state.tutorialMode);
	const aspects = [ culture.environment, culture.organization, culture.upbringing ].filter(a => a !== null);
	const skills = features.map(f => f.feature).filter(f => f.type === FeatureType.SkillChoice).flatMap(f => (f as FeatureSkillChoice).data.selected);
	const languages = HeroLogic.getLanguages(hero, props.ctx.sourcebooks).map(l => l.name);

	return (
		<SheetGrid>
			<Card title='Culture'>
				<div className='nu-sheet-card-name'><Link onClick={() => props.ctx.onSelectCulture(culture)}>{culture.name}</Link></div>
				{culture.language.data.selected.length > 0 ? <div className='nu-sheet-card-sub'>Language: {culture.language.data.selected.join(', ')}</div> : null}
			</Card>
			{
				aspects.length > 0 ?
					<Card title='Environment · Organization · Upbringing'>
						<div className='nu-sheet-card-name'>{aspects.map(a => a.name).join(' · ')}</div>
						{skills.length > 0 ? <div className='nu-sheet-card-sub'>{skills.join(' · ')}</div> : null}
					</Card>
					: null
			}
			<Card title='Languages'>
				<div className='nu-sheet-card-sub'>{languages.length > 0 ? languages.join(', ') : 'None'}</div>
			</Card>
			<FeatureCards ctx={props.ctx} features={cardFeatures(features)} />
		</SheetGrid>
	);
};

const CareerSection = (props: { ctx: HeroSheetContext }) => {
	const hero = props.ctx.hero;
	const level = hero.class?.level || 1;
	const career = hero.career;
	const complication = hero.complication;
	const careerFeatures = career ? FeatureLogic.getFeaturesFromCareer(career, level, hero.state.tutorialMode) : [];
	const incident = career?.incitingIncidents.selected ?? null;
	const complicationFeatures = complication ? FeatureLogic.getFeaturesFromComplication(complication, level, hero.state.tutorialMode) : [];

	return (
		<SheetGrid>
			{
				career ?
					<Card title={<>Career · <Link onClick={() => props.ctx.onSelectCareer(career)}>{career.name}</Link></>}>
						<div className='nu-sheet-card-sub'>{getGrants(careerFeatures).join(' · ') || career.description}</div>
					</Card>
					:
					<Card><Empty text='No career' action='Choose one' onAction={() => props.ctx.onEditHero('career')} /></Card>
			}
			{
				incident ?
					<Card title={`Inciting incident · ${incident.name}`}>
						<Markdown text={incident.description} />
					</Card>
					: null
			}
			<FeatureCards ctx={props.ctx} features={cardFeatures(careerFeatures)} />
			{
				complication ?
					<Card title={<>Complication · <Link onClick={() => props.ctx.onSelectComplication(complication)}>{complication.name}</Link></>} wide={true}>
						<Markdown text={complication.description} />
					</Card>
					:
					<Card><Empty text='No complication' action='Add one' onAction={() => props.ctx.onEditHero('complication')} /></Card>
			}
			<FeatureCards ctx={props.ctx} features={cardFeatures(complicationFeatures)} />
		</SheetGrid>
	);
};

// In the Skills heading. Saved in the app options, so it stays the same across heroes and visits
const SkillsKnownToggle = () => {
	const options = useOptions();
	const dataManager = useDataManager();

	return (
		<label className='nu-skills-toggle'>
			<span>Show unknown</span>
			<Switch size='small' checked={options.showUnknownSkills} onChange={value => dataManager.saveOptions({ ...options, showUnknownSkills: value })} />
		</label>
	);
};

const SkillsSection = (props: { ctx: HeroSheetContext }) => {
	const hero = props.ctx.hero;
	const heroSkills = HeroLogic.getSkills(hero, props.ctx.sourcebooks);
	const heroSkillNames = heroSkills.map(s => s.name);
	const cancelled = HeroLogic.getCancelledSkills(hero, props.ctx.sourcebooks).map(s => s.name);
	const showUnknown = useOptions().showUnknownSkills;

	const lists = new Map<string, string[]>();
	SourcebookLogic.getSkills(props.ctx.sourcebooks).forEach(skill => {
		const list = lists.get(skill.list) ?? [];
		list.push(skill.name);
		lists.set(skill.list, list);
	});
	const custom = [ ...heroSkills, ...HeroLogic.getCancelledSkills(hero, props.ctx.sourcebooks) ].filter(s => s.list === SkillList.Custom).map(s => s.name);
	if (custom.length > 0) {
		lists.set(SkillList.Custom, custom);
	}

	const shown = [ ...lists.entries() ]
		.map(([ list, skills ]) => [ list, Collections.distinct(skills, s => s).filter(s => showUnknown || heroSkillNames.includes(s)).sort() ] as const)
		.filter(([ , skills ]) => skills.length > 0);

	return (
		<>
			{
				shown.length === 0 ?
					<p className='nu-ability-group-empty'>No skills yet.</p>
					: null
			}
			<div className='nu-skills'>
				{
					shown.map(([ list, skills ]) => (
						<div key={list} className='nu-skills-list'>
							<div className='nu-sheet-card-title'>{list}</div>
							{
								skills.map(skill => {
									const has = heroSkillNames.includes(skill);
									const lost = cancelled.includes(skill);
									const modifiers = has ? HeroLogic.getRollModifiersForSkill(hero, heroSkills.find(s => s.name === skill)!).map(f => f.data.modifier) : [];
									return (
										<div
											key={skill}
											className={has ? 'nu-skill nu-skill--on' : (lost ? 'nu-skill nu-skill--lost' : 'nu-skill')}
											title={lost ? `${skill} (lost)` : undefined}
										>
											<span className='nu-sr-only'>{has ? 'Known: ' : (lost ? 'Lost: ' : '')}</span>
											<span className='nu-skill-mark' aria-hidden='true'>{has ? '◆' : '◇'}</span>
											<span>{skill}</span>
											{modifiers.length > 0 ? <RollModifierMarker modifier={modifiers[0]} multiple={modifiers.length > 1} /> : null}
										</div>
									);
								})
							}
						</div>
					))
				}
			</div>
		</>
	);
};

const AncestrySection = (props: { ctx: HeroSheetContext }) => {
	const hero = props.ctx.hero;
	const ancestry = hero.ancestry;
	const level = hero.class?.level || 1;
	const traits = ancestry ? cardFeatures(FeatureLogic.getFeaturesFromAncestry(ancestry, level, hero.state.tutorialMode)) : [];
	const perks = HeroLogic.getPerks(hero);

	return (
		<SheetGrid>
			{
				ancestry ?
					null
					: <Card><Empty text='No ancestry' action='Choose one' onAction={() => props.ctx.onEditHero('ancestry')} /></Card>
			}
			<FeatureCards ctx={props.ctx} features={traits} />
			{
				perks.map(p => (
					<Card key={p.id} title='Perk'>
						<FeaturePanel feature={p} hero={hero} sourcebooks={props.ctx.sourcebooks} mode={PanelMode.Full} />
					</Card>
				))
			}
		</SheetGrid>
	);
};

// many: for the "Standard Maneuvers" buttons
const usageGroups: { label: string, many: string, usages: AbilityUsage[] }[] = [
	{ label: 'Main actions', many: 'Main Actions', usages: [ AbilityUsage.MainAction ] },
	{ label: 'Maneuvers', many: 'Maneuvers', usages: [ AbilityUsage.Maneuver ] },
	{ label: 'Move actions', many: 'Move Actions', usages: [ AbilityUsage.Move ] },
	{ label: 'Triggered actions', many: 'Triggered Actions', usages: [ AbilityUsage.Trigger ] },
	{ label: 'Other abilities', many: 'Other Abilities', usages: [ AbilityUsage.Other, AbilityUsage.NoAction ] }
];

const standardIDs = new Set(AbilityData.standardAbilities.map(a => a.id));

// The standard abilities aren't on the page (they open in a sheet), so Find on page searches them from here;
// picking one opens it
export const getStandardAbilityFindSources = (ctx: HeroSheetContext): FindSource[] => HeroLogic.getAbilities(ctx.hero, ctx.sourcebooks, [ ...standardIDs ])
	.map(a => a.ability)
	.filter(a => standardIDs.has(a.id))
	.map(a => {
		const group = usageGroups.find(g => g.usages.includes(a.type.usage));
		const sections = (a.sections || []).map(s => {
			switch (s.type) {
				case 'text':
					return s.text;
				case 'field':
					return `${s.name}: ${s.effect}`;
				case 'roll':
					return [ s.roll.tier1, s.roll.tier2, s.roll.tier3 ].join(' ');
				default:
					return '';
			}
		});
		return {
			title: a.name,
			section: group ? `Standard ${group.many.toLowerCase()}` : 'Standard abilities',
			text: [ a.description, a.keywords.join(', '), a.type.trigger ?? '', ...sections ].filter(t => !!t).join(' · '),
			onPick: () => ctx.onSelectAbility(HeroLogic.applyAbilityCustomization(ctx.hero, a))
		};
	});

const AbilitiesSection = (props: { ctx: HeroSheetContext }) => {
	const hero = props.ctx.hero;
	// The group whose standard abilities are open in the sheet
	const [ standardOpen, setStandardOpen ] = useState<string | null>(null);
	// The hero's own abilities only; each group's standard abilities (Charge, Grab, Hide…) open in a sheet instead
	const abilities = HeroLogic.getAbilities(hero, props.ctx.sourcebooks, []).map(a => a.ability).filter(a => !standardIDs.has(a.id));
	const standard = HeroLogic.getAbilities(hero, props.ctx.sourcebooks, [ ...standardIDs ]).map(a => a.ability).filter(a => standardIDs.has(a.id));
	const freeStrikes = [ AbilityData.freeStrikeMelee, AbilityData.freeStrikeRanged ].map(a => HeroLogic.applyAbilityCustomization(hero, a));
	// Signature abilities first, then by cost
	const order = (a: Ability) => (a.cost === 'signature' ? -1 : a.cost);

	const groups = [
		...usageGroups.map(g => ({
			label: g.label,
			many: g.many,
			standard: standard.filter(a => g.usages.includes(a.type.usage)),
			abilities: abilities.filter(a => g.usages.includes(a.type.usage)).sort((a, b) => order(a) - order(b))
		})),
		{ label: 'Free strikes', many: '', standard: [], abilities: freeStrikes }
	].filter(g => (g.abilities.length > 0) || (g.standard.length > 0));

	const open = groups.find(g => g.label === standardOpen);

	// Opening an ability closes the sheet first, so its dialog isn't stacked behind it
	const select = (a: Ability) => {
		setStandardOpen(null);
		props.ctx.onSelectAbility(a);
	};

	return (
		<>
			{
				groups.map(g => (
					<div key={g.label} className='nu-ability-group'>
						<div className='nu-sheet-subheading nu-group-rule nu-ability-group-head'>
							<span>{g.label}</span>
							{
								g.standard.length > 0 ?
									<button type='button' className='nu-standard-open' aria-haspopup='dialog' onClick={() => setStandardOpen(g.label)}>
										Standard {g.many} <InfoCircleOutlined aria-hidden='true' />
									</button>
									: null
							}
						</div>
						{
							g.abilities.length > 0 ?
								<SheetGrid minWidth={300} className='nu-abl-grid'>
									{
										g.abilities.map(a => (
											<HeroAbilityCard
												key={a.id}
												ability={a}
												hero={hero}
												onOpen={() => props.ctx.onSelectAbility(a)}
												onRoll={() => props.ctx.onSelectAbility(a)}
											/>
										))
									}
								</SheetGrid>
								: <p className='nu-ability-group-empty'>Only the standard {g.label.toLowerCase()}.</p>
						}
					</div>
				))
			}
			<Sheet open={!!open} onClose={() => setStandardOpen(null)}>
				{
					open ?
						<Modal
							toolbar={<span className='nu-vsheet-name'>Standard {open.label.toLowerCase()}</span>}
							content={
								<div className='nu-standard-sheet'>
									<p className='nu-standard-sheet-intro'>Every hero can use these.</p>
									<SheetGrid minWidth={260} className='nu-abl-grid'>
										{
											open.standard.map(a => (
												<HeroAbilityCard
													key={a.id}
													ability={a}
													hero={hero}
													onOpen={() => select(a)}
													onRoll={() => select(a)}
												/>
											))
										}
									</SheetGrid>
								</div>
							}
							onClose={() => setStandardOpen(null)}
						/>
						: null
				}
			</Sheet>
		</>
	);
};

const TitlesSection = (props: { ctx: HeroSheetContext }) => {
	const hero = props.ctx.hero;
	const titles = HeroLogic.getTitles(hero);
	const items = hero.state.inventory;

	return (
		<SheetGrid>
			{
				titles.length > 0 ?
					titles.map(t => (
						<Card key={t.id} title={<>Title · <Link onClick={() => props.ctx.onSelectTitle(t)}>{t.name}</Link></>}>
							<Markdown text={t.description} />
						</Card>
					))
					: <Card><Empty text='No titles yet' action='Add title' onAction={() => props.ctx.onShowState(HeroModalType.Titles)} /></Card>
			}
			{
				items.length > 0 ?
					items.map(item => (
						<Card key={item.id} title={<>{item.type} · <Link onClick={() => props.ctx.onShowState(HeroModalType.Inventory)}>{item.name}</Link></>}>
							<Markdown text={item.effect || item.description} />
						</Card>
					))
					: <Card><Empty text='No trinkets, leveled treasures or consumables' action='Add item' onAction={() => props.ctx.onShowState(HeroModalType.Inventory)} /></Card>
			}
		</SheetGrid>
	);
};

const ProjectsSection = (props: { ctx: HeroSheetContext }) => {
	const hero = props.ctx.hero;
	const projects = hero.state.projects;

	return (
		<>
			<div className='nu-sheet-card-sub nu-sheet-gap'>{HeroLogic.getProjectPoints(hero)} project points</div>
			<SheetGrid>
				{
					projects.length > 0 ?
						projects.map(p => (
							<Card key={p.id} title={<Link onClick={() => props.ctx.onShowState(HeroModalType.Projects)}>{p.name}</Link>}>
								<div className='nu-sheet-numbers'>
									<span><b>{p.progress?.points ?? 0}</b> / {p.goal} points</span>
								</div>
							</Card>
						))
						: <Card><Empty text='No downtime projects' action='Start a project' onAction={() => props.ctx.onShowState(HeroModalType.Projects)} /></Card>
				}
			</SheetGrid>
		</>
	);
};

const RetinueSection = (props: { ctx: HeroSheetContext }) => (
	<RetinuePanel
		hero={props.ctx.hero}
		sourcebooks={props.ctx.sourcebooks}
		onSelectMonster={props.ctx.onSelectMonster}
		onSelectFollower={props.ctx.onSelectFollower}
		onSelectFixture={props.ctx.onSelectFixture}
	/>
);

const getOtherFeatures = (hero: Hero) => cardFeatures(FeatureLogic.getFeaturesFromCustomization(hero, hero.state.tutorialMode));

const OtherSection = (props: { ctx: HeroSheetContext }) => {
	const hero = props.ctx.hero;
	const conditional = HeroLogic.getConditionalFeatures(hero).length > 0 || HeroLogic.hasSelectableKitDamageBonuses(hero);

	return (
		<>
			{conditional ? <Button className='nu-sheet-gap' onClick={() => props.ctx.onShowState(HeroModalType.Conditional)}>Conditional features</Button> : null}
			<SheetGrid>
				<FeatureCards ctx={props.ctx} features={getOtherFeatures(hero)} />
			</SheetGrid>
		</>
	);
};

const NotesSection = (props: { ctx: HeroSheetContext }) => {
	const hero = props.ctx.hero;
	const [ notes, setNotes ] = useState<string>(hero.state.notes);
	const [ lastSaved, setLastSaved ] = useState<string>(hero.state.notes);
	if (hero.state.notes !== lastSaved) {
		setLastSaved(hero.state.notes);
		setNotes(hero.state.notes);
	}
	const modifiers = HeroLogic.getRollModifiers(hero);

	return (
		<>
			<textarea
				className='nu-notes'
				aria-label='Hero notes'
				placeholder='Hero notes'
				value={notes}
				onChange={e => setNotes(e.target.value)}
				onBlur={() => {
					if (notes !== hero.state.notes) {
						setLastSaved(notes);
						props.ctx.onSetNotes(notes);
					}
				}}
			/>
			{
				modifiers.length > 0 ?
					<>
						<div className='nu-sheet-subheading'>Roll modifiers</div>
						<SheetGrid>
							{
								modifiers.map(m => (
									<Card key={m.id} title={m.name}>
										<Markdown text={m.description} />
									</Card>
								))
							}
						</SheetGrid>
					</>
					: null
			}
		</>
	);
};

/**
 * The hero sheet's sections: the printed sheet's order on desktop, the table's order on phones (docs/new-ui/mockups).
 * Retinue and Other features only when the hero has them.
 */
export const getHeroSheetSections = (ctx: HeroSheetContext, stacked: boolean): HeroSheetSection[] => {
	const hero = ctx.hero;

	const edit = (label: string, onClick: () => void) => [ { label: label, onClick: onClick } ];
	const editTab = (tab: HeroEditTab) => edit('Edit', () => ctx.onEditHero(tab));

	const characteristics: HeroSheetSection = { id: 'characteristics', label: 'Characteristics & resources', bare: true, content: <HeroCharacteristics ctx={ctx} showHint={true} /> };
	const equipment: HeroSheetSection = { id: 'equipment', label: 'Equipment & kit', edits: editTab('class'), content: <EquipmentSection ctx={ctx} /> };
	const conditions: HeroSheetSection = { id: 'conditions', label: 'Conditions', content: <ConditionsSection ctx={ctx} /> };
	const heroClass: HeroSheetSection = { id: 'class', label: 'Class features', edits: editTab('class'), content: <ClassSection ctx={ctx} /> };
	const culture: HeroSheetSection = { id: 'culture', label: 'Culture', edits: editTab('culture'), content: <CultureSection ctx={ctx} /> };
	const career: HeroSheetSection = { id: 'career', label: 'Career & complication', navLabel: 'Career', edits: [ ...edit('Career', () => ctx.onEditHero('career')), ...edit('Complication', () => ctx.onEditHero('complication')) ], content: <CareerSection ctx={ctx} /> };
	const skills: HeroSheetSection = { id: 'skills', label: 'Skills', edits: editTab('selections'), headExtra: <SkillsKnownToggle />, content: <SkillsSection ctx={ctx} /> };
	const ancestry: HeroSheetSection = { id: 'ancestry', label: 'Ancestry traits & perks', navLabel: 'Ancestry & perks', edits: editTab('ancestry'), content: <AncestrySection ctx={ctx} /> };
	const abilities: HeroSheetSection = { id: 'abilities', label: 'Abilities', edits: editTab('class'), content: <AbilitiesSection ctx={ctx} /> };
	const titles: HeroSheetSection = { id: 'titles', label: 'Titles & treasures', edits: [ ...edit('Titles', () => ctx.onShowState(HeroModalType.Titles)), ...edit('Treasures', () => ctx.onShowState(HeroModalType.Inventory)) ], content: <TitlesSection ctx={ctx} /> };
	const projects: HeroSheetSection = { id: 'projects', label: 'Projects', edits: edit('Edit', () => ctx.onShowState(HeroModalType.Projects)), content: <ProjectsSection ctx={ctx} /> };
	const notes: HeroSheetSection = { id: 'notes', label: 'Notes', content: <NotesSection ctx={ctx} /> };

	const retinueCount = HeroLogic.getCompanions(hero).length + HeroLogic.getFollowers(hero).length + HeroLogic.getRetainers(hero).length + HeroLogic.getSummons(hero).length + HeroLogic.getFixtures(hero).length;
	const retinue: HeroSheetSection | null = retinueCount > 0 ? { id: 'retinue', label: 'Retinue', content: <RetinueSection ctx={ctx} /> } : null;

	const hasOther = (getOtherFeatures(hero).length > 0) || (HeroLogic.getConditionalFeatures(hero).length > 0) || HeroLogic.hasSelectableKitDamageBonuses(hero);
	const other: HeroSheetSection | null = hasOther ? { id: 'other', label: 'Other features', content: <OtherSection ctx={ctx} /> } : null;

	const sections = stacked ?
		// Phone and tablet: what's used at the table first
		[ characteristics, conditions, skills, abilities, retinue, equipment, heroClass, ancestry, culture, career, titles, projects, other, notes ]
		// Desktop: the printed sheet's order (characteristics are in the top bar; conditions sit beside equipment on paper)
		: [ equipment, conditions, heroClass, culture, career, skills, ancestry, abilities, retinue, titles, projects, other, notes ];

	return sections.filter(s => s !== null);
};
