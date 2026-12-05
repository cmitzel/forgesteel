import { Ability, AbilitySectionField, AbilitySectionPackage, AbilitySectionRoll, AbilitySectionText } from '@/models/ability';
import { Glyph, abilityTypeGlyph, distanceGlyph } from '@/components/controls/new-ui/glyph/glyphs';
import { bodyLabelHTML, spendBadgeHTML, withBodyLabel, withRulesGlyphs } from '@/components/controls/new-ui/glyph/glyph-text';
import { AbilityDistanceType } from '@/enums/ability-distance-type';
import { AbilityKeyword } from '@/enums/ability-keyword';
import { AbilityLogic } from '@/logic/ability-logic';
import { AbilityUsage } from '@/enums/ability-usage';
import { Card } from '@/components/controls/new-ui/sheet-card/sheet-card';
import { CharacteristicMark } from '@/components/controls/new-ui/glyph/characteristic-mark';
import { ConditionIcon } from '@/components/controls/new-ui/condition-icon/condition-icon';
import { ConditionType } from '@/enums/condition-type';
import { D10Glyph } from '@/components/controls/new-ui/stat-tiles/stat-tiles';
import { FeatureType } from '@/enums/feature-type';
import { FormatLogic } from '@/logic/format-logic';
import { GlyphIcon } from '@/components/controls/new-ui/glyph/glyph-icon';
import { Hero } from '@/models/hero';
import { HeroLogic } from '@/logic/hero-logic';
import { Markdown } from '@/components/controls/markdown/markdown';
import { useState } from 'react';

import '@/components/controls/new-ui/glyph/glyph.scss';
import './ability-card.scss';

// Warnings labelled with a condition get its icon; others ("Dying") don't
const conditionTypes: string[] = Object.values(ConditionType);

interface Props {
	ability: Ability;
	// Without one (the Reference), the card shows the rules' wording rather than a hero's numbers
	hero?: Hero;
	// The card opens the ability's details; the roll button rolls it. Without them (in the ability sheet), the card is
	// plain and has no Roll button
	onOpen?: () => void;
	onRoll?: () => void;
	// The tier a roll landed on, picked out (1-3)
	highlightTier?: number;
	className?: string;
}

// The tier badges (glyphs.ts; docs/new-ui/DESIGN.md → Book touches)
const tiers = [
	{ glyph: Glyph.tier1, label: 'Tier 1, 11 or lower' },
	{ glyph: Glyph.tier2, label: 'Tier 2, 12 to 16' },
	{ glyph: Glyph.tier3, label: 'Tier 3, 17 or higher' }
];

const getUsageClass = (ability: Ability) => {
	if (AbilityLogic.getKeywords(ability).includes(AbilityKeyword.Performance)) {
		return 'perform';
	}
	switch (ability.type.usage) {
		case AbilityUsage.MainAction:
			return 'main';
		case AbilityUsage.Maneuver:
			return 'maneuver';
		case AbilityUsage.Trigger:
			return 'triggered';
		case AbilityUsage.Move:
			return 'move';
		default:
			return 'other';
	}
};

/**
 * An ability on the hero sheet, laid out like the book (docs/new-ui/DESIGN.md → Book touches):
 * name bar with cost, signature / heroic, keywords with the action type, distance and target,
 * the roll button, "Power Roll + M:", the three tiers, then the effect.
 */
export const HeroAbilityCard = (props: Props) => {
	const ability = props.ability;
	const hero = props.hero;
	const [ distance, setDistance ] = useState<AbilityDistanceType | undefined>(ability.distance.length > 1 ? ability.distance[0].type : undefined);

	const keywords = AbilityLogic.getKeywords(ability, hero);
	const isSignature = ability.cost === 'signature';
	const resources = hero ? HeroLogic.getHeroicResources(hero) : [];
	const resourceName = (resources.find(r => r.type === 'heroic') ?? resources[0])?.name ?? '';

	const getCost = () => {
		if (isSignature) {
			return 0;
		}
		const cost = ability.cost as number;
		if (cost <= 0) {
			return cost;
		}
		const modifier = (hero ? HeroLogic.getFeatures(hero) : [])
			.map(f => f.feature)
			.filter(f => f.type === FeatureType.AbilityCost)
			.filter(f => f.data.keywords.every(k => keywords.includes(k)))
			.reduce((sum, f) => sum + f.data.modifier, 0);
		return Math.max(cost + modifier, 1);
	};

	const cost = getCost();
	const kind = isSignature ? 'Signature ability' : (cost > 0 ? 'Heroic ability' : null);
	// The hero has changed it (ability sheet, Customize)
	const customized = !!hero && hero.abilityCustomizations.some(ac => ac.abilityID === ability.id);
	const distanceText = ability.distance.map(d => AbilityLogic.getDistance(d, ability, hero)).join(' or ');
	const typeGlyph = abilityTypeGlyph(ability.type);
	const warnings = AbilityLogic.getWarnings(ability, hero);
	// The hero's numbers worked in, and potencies drawn with their characteristic's glyph
	const resourceNames = resources.map(r => r.name);
	const parse = (text: string) => withRulesGlyphs(AbilityLogic.getTextEffect(text, hero), resourceNames);

	// The book puts EFFECT in front of the main effect; text that opens with its own Effect, Special or Trigger label
	// gets the same boxed badge
	let effectLabelled = false;
	const getText = (text: string) => {
		const parsed = parse(text);
		if (!effectLabelled && !/^\s*\*\*/.test(parsed)) {
			effectLabelled = true;
			return `${bodyLabelHTML('Effect')} ${parsed}`;
		}
		effectLabelled = true;
		return withBodyLabel(parsed);
	};

	const getRoll = (section: AbilitySectionRoll, index: number) => {
		const characteristics = AbilityLogic.getPowerRollCharacteristics(ability, hero);
		const values = [ section.roll.tier1, section.roll.tier2, section.roll.tier3 ];

		return (
			<div key={index} className='nu-abl-roll'>
				<div className='nu-abl-roll-head'>
					<span>
						Power Roll
						{
							characteristics.length > 0 ?
								<>
									{' + '}
									{
										characteristics.length === 5 ?
											'highest characteristic'
											: characteristics.map((ch, n) => (
												<span key={ch}>
													{n > 0 ? ' or ' : null}
													<CharacteristicMark characteristic={ch} />
												</span>
											))
									}
								</>
								: null
						}
						:
					</span>
					{
						ability.distance.length > 1 ?
							<span className='nu-abl-modes' role='group' aria-label='Distance' onClick={e => e.stopPropagation()}>
								{
									ability.distance.map(d => (
										<button
											key={d.type}
											type='button'
											className={d.type === distance ? 'nu-abl-mode nu-abl-mode--on' : 'nu-abl-mode'}
											aria-pressed={d.type === distance}
											onClick={() => setDistance(d.type)}
										>
											{d.type}
										</button>
									))
								}
							</span>
							: null
					}
				</div>
				{
					tiers.map((t, n) => (
						<div key={t.glyph} className={props.highlightTier === n + 1 ? 'nu-abl-tier nu-abl-tier--hit' : 'nu-abl-tier'}>
							<span className='nu-glyph nu-abl-tier-glyph' role='img' aria-label={t.label}>{t.glyph}</span>
							<Markdown useSpan={true} text={withRulesGlyphs(AbilityLogic.getTierEffectCreature(values[n], n + 1, ability, distance, hero), resourceNames)} />
						</div>
					))
				}
			</div>
		);
	};

	// One Roll button at the foot of the card, after the tiers and any text below them
	const hasRoll = !!props.onRoll && (ability.sections || []).some(s => s.type === 'roll');
	const getRollButton = () => {
		const bonus = AbilityLogic.getPowerRollBonusValue(ability, hero);
		return (
			<button
				type='button'
				className='nu-ability-roll-btn'
				aria-label={`Roll ${ability.name}: 2d10 ${bonus < 0 ? 'minus' : 'plus'} ${Math.abs(bonus)}`}
				onClick={e => {
					e.stopPropagation();
					props.onRoll?.();
				}}
			>
				<D10Glyph />
				Roll 2d10 {bonus < 0 ? '−' : '+'} {Math.abs(bonus)}
			</button>
		);
	};

	const getField = (section: AbilitySectionField, index: number) => {
		// The cost as the book's boxed badge: "SPEND 2" for a plain spend (homebrew may leave the name empty), or the name in
		// bold and the amount boxed after it ("Persist 1"). The resource is the hero's, named on the card's band
		const name = section.name?.trim() ?? '';
		const plainSpend = !name || /^spend$/i.test(name);
		const effect = parse(section.effect);
		let label = '';
		if (section.value) {
			const badge = spendBadgeHTML(section.value, section.repeatable, resourceName, plainSpend);
			label = plainSpend ? badge : `**${name}** ${badge}`;
		} else if (name) {
			label = bodyLabelHTML(name) ?? `**${name}:**`;
		}
		return <Markdown key={index} className='nu-abl-text' text={label ? `${label} ${effect}` : effect} />;
	};

	const getPackage = (section: AbilitySectionPackage, index: number) => (
		<div key={index}>
			{
				(hero ? HeroLogic.getFeatures(hero) : [])
					.map(f => f.feature)
					.filter(f => f.type === FeatureType.PackageContent)
					.filter(f => f.data.tag === section.tag)
					.map(f => <Markdown key={f.id} className='nu-abl-text' text={`**${f.name}:** ${parse(f.description)}`} />)
			}
		</div>
	);

	const getSection = (section: AbilitySectionText | AbilitySectionField | AbilitySectionRoll | AbilitySectionPackage, index: number) => {
		switch (section.type) {
			case 'text':
				return <Markdown key={index} className='nu-abl-text' text={getText(section.text)} />;
			case 'field':
				return getField(section, index);
			case 'roll':
				return getRoll(section, index);
			case 'package':
				return getPackage(section, index);
		}
	};

	return (
		<Card
			className={[ 'nu-abl', `nu-abl--${getUsageClass(ability)}`, props.className ?? '' ].filter(c => c).join(' ')}
			band={
				<>
					<h3 className='nu-abl-name'>{ability.name || 'Unnamed ability'}</h3>
					{cost > 0 ? <span className='nu-resource nu-resource--band'>{cost}{ability.repeatable ? '+' : ''} {resourceName}</span> : null}
				</>
			}
			foot={hasRoll ? getRollButton() : null}
			onOpen={props.onOpen}
			openLabel={`${ability.name}: show details`}
		>
			{
				kind || customized ?
					<div className='nu-abl-kind'>
						{kind}
						{kind && customized ? ' · ' : null}
						{customized ? <span className='nu-abl-customized'>Customized</span> : null}
					</div>
					: null
			}
			{ability.description ? <Markdown className='nu-abl-flavour' text={ability.description} /> : null}
			{
				warnings.map((w, n) => (
					<div key={n} className='nu-abl-warning'>
						{conditionTypes.includes(w.label) ? <ConditionIcon type={w.label as ConditionType} /> : null}
						<b>{w.label}:</b> {w.text}
					</div>
				))
			}
			<div className='nu-abl-kw'>
				{
					keywords.length > 0 ?
						<span>
							<GlyphIcon glyph={Glyph.keywords} className='nu-abl-icon' />
							{' '}{keywords.join(', ')}
							{keywords.includes(AbilityKeyword.Charge) ? <> <GlyphIcon glyph={Glyph.charge} className='nu-abl-icon' label='Charge ability' /></> : null}
						</span>
						: null
				}
				<span className='nu-abl-type'>
					{typeGlyph ? <><GlyphIcon glyph={typeGlyph} className='nu-abl-icon nu-abl-type-icon' />{' '}</> : null}
					{FormatLogic.getAbilityType(ability.type)}
					{ability.type.freeStrike && (ability.type.usage !== AbilityUsage.FreeStrike) ? <> <GlyphIcon glyph={Glyph.freeStrike} className='nu-abl-icon' label='Free strike' /></> : null}
				</span>
			</div>
			{
				distanceText || ability.target ?
					<div className='nu-abl-dt'>
						{distanceText ? <span><GlyphIcon glyph={distanceGlyph(ability.distance)} /> <Markdown useSpan={true} text={distanceText} /></span> : <span />}
						{ability.target ? <span className='nu-abl-target'><span className='nu-glyph' aria-hidden='true'>{Glyph.target}</span> <Markdown useSpan={true} text={ability.target} /></span> : null}
					</div>
					: null
			}
			{ability.type.trigger ? <Markdown className='nu-abl-text' text={`${bodyLabelHTML('Trigger')} ${ability.type.trigger}`} /> : null}
			{(ability.sections || []).map(getSection)}
		</Card>
	);
};
