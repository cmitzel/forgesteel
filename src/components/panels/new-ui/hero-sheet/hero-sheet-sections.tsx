import { Button, Switch, Tooltip } from 'antd';
import { Card, Empty, Link, SheetGrid } from '@/components/controls/new-ui/sheet-card/sheet-card';
import { D10Glyph, StatTiles } from '@/components/controls/new-ui/stat-tiles/stat-tiles';
import { Feature, FeatureSkillChoice } from '@/models/feature';
import { Glyph, characteristicGlyph } from '@/components/controls/new-ui/glyph/glyphs';
import { Hero, HeroEditTab } from '@/models/hero';
import { HeroConditionDefences, HeroConditionsTable } from '@/components/panels/new-ui/hero-sheet/hero-conditions';
import { ReactNode, useLayoutEffect, useRef, useState } from 'react';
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
import { FeatureCard } from '@/components/panels/new-ui/elements/feature-card/feature-card';
import { FeatureLogic } from '@/logic/feature-logic';
import { FeatureType } from '@/enums/feature-type';
import { FindSource } from '@/components/panels/new-ui/elements/find-sheet/find-sheet';
import { Fixture } from '@/models/fixture';
import { Follower } from '@/models/follower';
import { FormatLogic } from '@/logic/format-logic';
import { GlyphIcon } from '@/components/controls/new-ui/glyph/glyph-icon';
import { HeroAbilityCard } from '@/components/panels/new-ui/elements/ability-card/ability-card';
import { HeroClass } from '@/models/class';
import { HeroLogic } from '@/logic/hero-logic';
import { HeroModalType } from '@/enums/hero-modal-type';
import { InfoCircleOutlined } from '@ant-design/icons';
import { Kit } from '@/models/kit';
import { MarkList } from '@/components/controls/new-ui/mark-list/mark-list';
import { Markdown } from '@/components/controls/markdown/markdown';
import { Monster } from '@/models/monster';
import { Placeholder } from '@/components/controls/new-ui/placeholder/placeholder';
import { RollMark } from '@/components/controls/new-ui/roll-mark/roll-mark';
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

type FeatureCardsProps = { ctx: HeroSheetContext, features: SourcedFeature[] };

// Each feature as its own card; SheetGrid lays them out one by one
const FeatureCards = (props: FeatureCardsProps) => (
	<>
		{
			props.features.map(f => (
				<FeatureCard key={f.feature.id} feature={f.feature} hero={props.ctx.hero} sourcebooks={props.ctx.sourcebooks} onSelectAbility={props.ctx.onSelectAbility} />
			))
		}
	</>
);

FeatureCards.inSheetGrid = true;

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
				<span><GlyphIcon glyph={Glyph.size} className='nu-stat-icon' /> <b>{FormatLogic.getSize(HeroLogic.getSize(hero))}</b> Size</span>
				<span><GlyphIcon glyph={Glyph.speed} className='nu-stat-icon' /> <b>{speed.value}</b> Speed{speedModes}</span>
				<span><b>{HeroLogic.getDisengage(hero)}</b> Disengage</span>
				<span><GlyphIcon glyph={Glyph.stability} className='nu-stat-icon' /> <b>{HeroLogic.getStability(hero)}</b> Stability</span>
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
							extra: modifiers.length > 0 ? <RollMark modifier={modifiers[0]} multiple={modifiers.length > 1} /> : undefined,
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

// Disengage has no glyph of its own; the others get theirs from glyphs.ts
const ChipStat = (props: { value: ReactNode, label: string, glyph?: string, rule?: string, source?: string }) => {
	const stat = (
		<span className='nu-hero-chip-stat' tabIndex={props.rule ? 0 : undefined}>
			{props.glyph ? <><GlyphIcon glyph={props.glyph} className='nu-stat-icon' />{' '}</> : null}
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
		// The row wraps (so nothing is cut off when even the glyph-only chips don't fit), so the width it needs with
		// labels is measured from the chips themselves, while they show them
		const check = () => {
			if (!el.classList.contains('nu-hero-chips--compact')) {
				const items = Array.from(el.children) as HTMLElement[];
				const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
				fullWidth.current = items.reduce((sum, item) => sum + item.offsetWidth + parseFloat(getComputedStyle(item).marginLeft || '0'), 0) + (gap * Math.max(0, items.length - 1));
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
							{modifiers.length > 0 ? <span className='nu-hero-chip-mod' aria-hidden='true'><RollMark modifier={modifiers[0]} multiple={modifiers.length > 1} /></span> : null}
							<D10Glyph />
						</button>
					);
				})
			}
			<ChipStat value={FormatLogic.getSize(HeroLogic.getSize(hero))} label='Size' glyph={Glyph.size} />
			<ChipStat value={FormatLogic.getSpeed(HeroLogic.getSpeed(hero))} label='Speed' glyph={Glyph.speed} rule={speedRule} source='Movement' />
			<ChipStat value={HeroLogic.getDisengage(hero)} label='Disengage' rule={disengageRule} source='Disengage move action' />
			<ChipStat value={HeroLogic.getStability(hero)} label='Stability' glyph={Glyph.stability} />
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
							<span><b>{signed(d.tier1)}</b> <span className='nu-glyph nu-kit-tier' role='img' aria-label='Tier 1, 11 or lower'>{Glyph.tier1}</span></span>
							<span><b>{signed(d.tier2)}</b> <span className='nu-glyph nu-kit-tier' role='img' aria-label='Tier 2, 12 to 16'>{Glyph.tier2}</span></span>
							<span><b>{signed(d.tier3)}</b> <span className='nu-glyph nu-kit-tier' role='img' aria-label='Tier 3, 17 or higher'>{Glyph.tier3}</span></span>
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
		.map(([ list, skills ]) => [ list, Collections.distinct(skills, s => s).filter(s => showUnknown || heroSkillNames.includes(s) || cancelled.includes(s)).sort() ] as const)
		.filter(([ , skills ]) => skills.length > 0);

	return (
		<>
			{
				shown.length === 0 ?
					<p className='nu-ability-group-empty'>No skills yet.</p>
					: null
			}
			<MarkList
				groups={shown.map(([ list, skills ]) => ({
					label: list,
					items: skills.map(skill => {
						const has = heroSkillNames.includes(skill);
						const lost = cancelled.includes(skill);
						const modifiers = has ? HeroLogic.getRollModifiersForSkill(hero, heroSkills.find(s => s.name === skill)!).map(f => f.data.modifier) : [];
						let state: 'on' | 'off' | 'lost' = 'off';
						if (has) {
							state = 'on';
						} else if (lost) {
							state = 'lost';
						}
						return {
							key: skill,
							name: skill,
							state: state,
							title: lost ? `${skill} (lost)` : undefined,
							extra: modifiers.length > 0 ? <RollMark modifier={modifiers[0]} multiple={modifiers.length > 1} /> : undefined
						};
					})
				}))}
			/>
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
					<FeatureCard key={p.id} feature={p} hero={hero} sourcebooks={props.ctx.sourcebooks} kind='Perk' onSelectAbility={props.ctx.onSelectAbility} />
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
			onPick: () => ctx.onSelectAbility(a)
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
			<Sheet open={!!open} onClose={() => setStandardOpen(null)} title={open ? `Standard ${open.label.toLowerCase()}` : undefined}>
				{
					open ?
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
					: <Card><Empty text='No titles yet' action='Add title' onAction={() => props.ctx.onEditHero('titles')} /></Card>
			}
			{
				items.length > 0 ?
					items.map(item => (
						<Card key={item.id} title={<>{item.type} · <Link onClick={() => props.ctx.onEditHero('treasures')}>{item.name}</Link></>}>
							<Markdown text={item.effect || item.description} />
						</Card>
					))
					: <Card><Empty text='No trinkets, leveled treasures or consumables' action='Add item' onAction={() => props.ctx.onEditHero('treasures')} /></Card>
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
							<Card key={p.id} title={<Link onClick={() => props.ctx.onEditHero('projects')}>{p.name}</Link>}>
								<div className='nu-sheet-numbers'>
									<span><GlyphIcon glyph={Glyph.projectGoal} className='nu-project-icon' /> <b>{p.progress?.points ?? 0}</b> / {p.goal} points</span>
								</div>
							</Card>
						))
						: <Card><Empty text='No downtime projects' action='Start a project' onAction={() => props.ctx.onEditHero('projects')} /></Card>
				}
			</SheetGrid>
		</>
	);
};

// The retinue's monster cards come with the Library's (docs/new-ui: Monster summary); until then, a placeholder
const RetinueSection = () => (
	<Placeholder title='Retinue' comesWith={'the Library\'s monster cards'} />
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
									<Card key={m.id} title={<>{m.name} <RollMark modifier={m.data.modifier} /></>}>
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
 * The hero sheet's sections, in the table's order (what's used in play first) on every screen.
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
	const titles: HeroSheetSection = { id: 'titles', label: 'Titles & treasures', edits: [ ...edit('Titles', () => ctx.onEditHero('titles')), ...edit('Treasures', () => ctx.onEditHero('treasures')) ], content: <TitlesSection ctx={ctx} /> };
	const projects: HeroSheetSection = { id: 'projects', label: 'Projects', edits: editTab('projects'), content: <ProjectsSection ctx={ctx} /> };
	const notes: HeroSheetSection = { id: 'notes', label: 'Notes', content: <NotesSection ctx={ctx} /> };

	const retinueCount = HeroLogic.getCompanions(hero).length + HeroLogic.getFollowers(hero).length + HeroLogic.getRetainers(hero).length + HeroLogic.getSummons(hero).length + HeroLogic.getFixtures(hero).length;
	const retinue: HeroSheetSection | null = retinueCount > 0 ? { id: 'retinue', label: 'Retinue', content: <RetinueSection /> } : null;

	const hasOther = (getOtherFeatures(hero).length > 0) || (HeroLogic.getConditionalFeatures(hero).length > 0) || HeroLogic.hasSelectableKitDamageBonuses(hero);
	const other: HeroSheetSection | null = hasOther ? { id: 'other', label: 'Other features', content: <OtherSection ctx={ctx} /> } : null;

	// What's used at the table first, the same on every screen; desktop has the characteristics in its top bar instead
	const sections = [ stacked ? characteristics : null, conditions, skills, abilities, retinue, equipment, heroClass, ancestry, culture, career, titles, projects, other, notes ];

	return sections.filter(s => s !== null);
};
