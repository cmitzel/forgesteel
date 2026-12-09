import { Ability, AbilitySectionField, AbilitySectionPackage, AbilitySectionRoll, AbilitySectionText } from '@/models/ability';
import { Alert, Flex, Space, Tag } from 'antd';
import { CSSProperties, useState } from 'react';
import { CopyOutlined, ThunderboltFilled, ThunderboltOutlined } from '@ant-design/icons';
import { Pill, ResourcePill } from '@/components/controls/pill/pill';
import { AbilityData } from '@/data/ability-data';
import { AbilityInfoPanel } from '@/components/panels/ability-info/ability-info-panel';
import { AbilityKeyword } from '@/enums/ability-keyword';
import { AbilityLogic } from '@/logic/ability-logic';
import { AbilityUsage } from '@/enums/ability-usage';
import { ButtonGroup } from '@/components/controls/button-group/button-group';
import { Collections } from '@/utils/collections';
import { D10Glyph } from '@/components/controls/new-ui/stat-tiles/stat-tiles';
import { ErrorBoundary } from '@/components/controls/error-boundary/error-boundary';
import { FeatureType } from '@/enums/feature-type';
import { Field } from '@/components/controls/field/field';
import { HeaderText } from '@/components/controls/header-text/header-text';
import { Hero } from '@/models/hero';
import { HeroLogic } from '@/logic/hero-logic';
import { Markdown } from '@/components/controls/markdown/markdown';
import { Monster } from '@/models/monster';
import { PanelMode } from '@/enums/panel-mode';
import { PowerRollPanel } from '@/components/panels/power-roll/power-roll-panel';
import { RollModifierPanel } from '@/components/panels/roll-modifier-panel/roll-modifier-panel';
import { SheetFormatter } from '@/logic/classic-sheet/sheet-formatter';
import { useClipboard } from '@/hooks/use-clipboard';
import { useOptions } from '@/contexts/data-context';

import './ability-panel.scss';

interface Props {
	ability: Ability;
	hero?: Hero;
	monster?: Monster;
	cost?: number | 'signature';
	repeatable?: boolean;
	tags?: string[];
	highlightTier?: number;
	odds?: number[];
	mode?: PanelMode;
	style?: CSSProperties;
	// New UI hero sheet: a "Roll 2d10 + N" button directly above the tier rows
	onRoll?: () => void;
}

// Warnings from the creature's conditions and state that change how this ability works

export const AbilityPanel = (props: Props) => {
	const [ autoCalc, setAutoCalc ] = useState<boolean>(true);
	const options = useOptions();
	const clipboard = useClipboard();

	const keywords = AbilityLogic.getKeywords(props.ability, props.hero);
	const isSignature = (props.cost ?? props.ability.cost) === 'signature';

	const getCost = () => {
		if (isSignature) {
			return 0;
		}

		const cost = (props.cost ?? props.ability.cost) as number;
		if (cost <= 0 || !props.hero) {
			return cost;
		}

		const modifierSum = HeroLogic.getFeatures(props.hero)
			.map(f => f.feature)
			.filter(f => f.type === FeatureType.AbilityCost)
			.filter(f => f.data.keywords.every(k => keywords.includes(k)))
			.map(f => f.data.modifier)
			.reduce((sum, m) => sum + m, 0);

		return Math.max(cost + modifierSum, 1);
	};

	const parseText = (text: string) => {
		return AbilityLogic.getTextEffect(text, autoCalc ? props.hero : undefined);
	};

	const autoCalcAvailable = () => {
		// Only a hero's values can be worked out
		if (!props.hero) {
			return false;
		}

		if ((props.ability.sections || []).some(s => s.type === 'roll')) {
			return true;
		}

		const texts = [
			...(props.ability.sections || []).filter(s => s.type === 'text').map(s => s.text),
			...(props.ability.sections || []).filter(s => s.type === 'field').map(s => s.effect)
		];

		// Compare against the text without a hero rather than the raw text, since some
		// formatting (such as potency chips) is applied either way and isn't a calculation
		return texts.some(text => AbilityLogic.getTextEffect(text, props.hero) !== AbilityLogic.getTextEffect(text, undefined));
	};

	const getRibbon = () => {
		if (isSignature) {
			return (
				<Pill>Signature</Pill>
			);
		}

		const cost = getCost();
		if (cost > 0) {
			const resource = props.hero ? Collections.sum(HeroLogic.getHeroicResources(props.hero), r => r.value) : 0;
			return (
				<ResourcePill
					value={cost}
					units={cost === 1 ? 'pt' : 'pts'}
					repeatable={props.repeatable ?? props.ability.repeatable}
					satisfied={props.hero && (cost <= resource)}
				/>
			);
		}

		return null;
	};

	const getSection = (section: AbilitySectionText | AbilitySectionField | AbilitySectionRoll | AbilitySectionPackage, index: number) => {
		switch (section.type) {
			case 'text': {
				return (
					<Markdown key={index} text={parseText(section.text)} />
				);
			}
			case 'field': {
				const cost = getCost() + section.value;
				const resource = props.hero ? Collections.sum(HeroLogic.getHeroicResources(props.hero), r => r.value) : 0;
				return (
					<Field
						key={index}
						danger={(section.name === 'Strained') && (resource < 0)}
						label={section.name}
						labelTag={
							section.value ?
								<ResourcePill
									value={section.value}
									repeatable={section.repeatable}
									satisfied={props.hero && (cost <= resource)}
								/>
								: null
						}
						value={<Markdown text={parseText(section.effect)} useSpan={true} />}
					/>
				);
			}
			case 'roll': {
				const panel = (
					<PowerRollPanel
						key={index}
						powerRoll={section.roll}
						ability={props.ability}
						creature={props.hero || props.monster}
						autoCalc={autoCalc}
						highlightTier={props.highlightTier}
						odds={props.odds}
					/>
				);
				if (!props.onRoll) {
					return panel;
				}
				const bonus = AbilityLogic.getPowerRollBonusValue(props.ability, props.hero || props.monster);
				return (
					<div key={index} className='nu-ability-roll'>
						<button
							type='button'
							className='nu-ability-roll-btn'
							onClick={e => {
								e.stopPropagation();
								props.onRoll!();
							}}
						>
							<D10Glyph />
							Roll 2d10 {bonus < 0 ? '−' : '+'} {Math.abs(bonus)}
						</button>
						{panel}
					</div>
				);
			}
			case 'package': {
				if (props.hero) {
					return (
						<div key={index}>
							{
								HeroLogic.getFeatures(props.hero)
									.map(f => f.feature)
									.filter(f => f.type === FeatureType.PackageContent)
									.filter(f => f.data.tag === section.tag)
									.map(f => (
										<Field
											key={f.id}
											label={f.name}
											value={<Markdown text={parseText(f.description)} useSpan={true} />}
										/>
									))
							}
						</div>
					);
				} else {
					return null;
				}
			}
		}
	};

	// Where the ability is browsed rather than used, show that it can't be chosen at level 1;
	// on a hero's sheet it has already been chosen
	const tags = [ ...(props.tags || []) ];
	if (!props.hero && (props.ability.minLevel > 1)) {
		tags.push(`Level ${props.ability.minLevel}+`);
	}

	if (props.mode !== PanelMode.Full) {
		return (
			<ErrorBoundary>
				<div className='ability-panel compact' style={props.style}>
					<HeaderText
						ribbon={getRibbon()}
						tags={tags}
					>
						{props.ability.name || 'Unnamed Ability'}
					</HeaderText>
					<Markdown text={props.ability.description} className='ability-description-text' />
				</div>
			</ErrorBoundary>
		);
	}

	// The cost pill and where the ability comes from, in a line above the name
	const ribbon = getRibbon();
	const eyebrow = (ribbon || (tags.length > 0)) ?
		<div className='ability-eyebrow'>
			{ribbon}
			{tags.length > 0 ? <div className='ability-source'>{tags.join(' · ')}</div> : null}
		</div>
		: null;

	const rollModifiers = props.hero ? HeroLogic.getRollModifiersForAbility(props.hero, props.ability) : [];

	return (
		<ErrorBoundary>
			<div className='ability-panel' id={SheetFormatter.getPageId('ability', props.ability.id)} data-usage={AbilityLogic.getUsageMonogram(props.ability, props.hero) || undefined} data-cost={isSignature ? 'signature' : (getCost() > 0 ? 'resource' : undefined)} style={props.style}>
				{
					(props.ability.type.usage === AbilityUsage.VillainAction) && props.ability.type.order ?
						<div className='ability-order'>{props.ability.type.order}</div>
						: null
				}
				<Space orientation='vertical' style={{ marginTop: '15px', width: '100%' }}>
					{
						AbilityLogic.getWarnings(props.ability, props.hero, props.monster).map((warn, n) => (
							<Alert
								key={n}
								type='warning'
								showIcon={true}
								title={<div><b>{warn.label}</b>: {warn.text}</div>}
							/>
						))
					}
				</Space>
				{eyebrow}
				<HeaderText
					extra={
						<ButtonGroup
							buttons={[
								autoCalcAvailable() ?
									{
										type: 'button',
										icon: autoCalc ? <ThunderboltFilled style={{ color: 'var(--fs-accent)' }} /> : <ThunderboltOutlined />,
										tooltip: 'Auto-calculate damage, potency, etc',
										onClick: () => setAutoCalc(!autoCalc)
									}
									: null,
								options.showClipboardOptions ?
									{ type: 'button', icon: <CopyOutlined />, tooltip: 'Copy Ability', onClick: () => clipboard.setData(props.ability) }
									: null
							]}
						/>
					}
				>
					{props.ability.name || 'Unnamed Ability'}
				</HeaderText>
				<Markdown text={props.ability.description} className='ability-description-text' />
				{
					keywords.length > 0 ?
						<Flex className='ability-keywords' gap={4} wrap={true}>{keywords.map((k, n) => <Tag key={n} variant='outlined'>{k}</Tag>)}</Flex>
						: null
				}
				<AbilityInfoPanel ability={props.ability} hero={props.hero} />
				{(props.ability.sections || []).map(getSection)}
				{
					rollModifiers.length > 0 ?
						<div>
							<HeaderText>Roll Modifiers</HeaderText>
							{rollModifiers.map(f => <RollModifierPanel key={f.id} modifier={f} />)}
						</div>
						: null
				}
				{
					keywords.includes(AbilityKeyword.Charge) && (props.ability.id !== AbilityData.freeStrikeMelee.id) ?
						<Alert
							type='info'
							showIcon={true}
							title='This ability can be used in place of a melee free strike when you take the Charge action.'
						/>
						: null
				}
			</div>
		</ErrorBoundary>
	);
};
