import { Feature, FeatureChoice, FeatureClassAbility, FeaturePackage, FeaturePerk, FeaturePotencyResistance, FeatureSurgeGain } from '@/models/feature';
import { Ability } from '@/models/ability';
import { AbilityLogic } from '@/logic/ability-logic';
import { Card } from '@/components/controls/new-ui/sheet-card/sheet-card';
import { FeatureLogic } from '@/logic/feature-logic';
import { FeatureType } from '@/enums/feature-type';
import { FormatLogic } from '@/logic/format-logic';
import { Hero } from '@/models/hero';
import { HeroAbilityCard } from '@/components/panels/new-ui/elements/ability-card/ability-card';
import { HeroLogic } from '@/logic/hero-logic';
import { Markdown } from '@/components/controls/markdown/markdown';
import { Perk } from '@/models/perk';
import { Placeholder } from '@/components/controls/new-ui/placeholder/placeholder';
import { ResourceGainFrequency } from '@/enums/resource-gain-frequency';
import { Sourcebook } from '@/models/sourcebook';
import { withRulesGlyphs } from '@/components/controls/new-ui/glyph/glyph-text';

import '@/components/controls/new-ui/condition-icon/condition-icon.scss';
import '@/components/controls/new-ui/glyph/glyph.scss';
import './feature-card.scss';

interface Props {
	feature: Feature | Perk;
	hero: Hero;
	// Before the name in the heading, e.g. "Perk"
	kind?: string;
	// In a reading column (the editor), with no card box around it
	bare?: boolean;
	sourcebooks?: Sourcebook[];
	// Opens an ability among the features; without it, ability cards are shown, not opened
	onSelectAbility?: (ability: Ability) => void;
}

const getName = (feature: Feature, hero: Hero) => {
	const customization = hero.abilityCustomizations.find(ac => ac.abilityID === feature.id);
	return customization?.name || feature.name || 'Unnamed feature';
};

// The feature's own text, with the hero's numbers worked in (e.g. "2 + your Might" becomes "4")
const Text = (props: { feature: Feature, hero: Hero }) => {
	const customization = props.hero.abilityCustomizations.find(ac => ac.abilityID === props.feature.id);
	const text = customization?.description || props.feature.description;
	return (
		<>
			{text ? <Markdown className='nu-feature-text' text={withRulesGlyphs(AbilityLogic.getTextEffect(text, props.hero))} /> : null}
			{customization?.notes ? <Markdown className='nu-feature-text' text={`**Notes:** ${customization.notes}`} /> : null}
		</>
	);
};

// Features inside a feature (a Multiple's parts, a choice's options or picks): each under its own bold name, split by
// hairlines; an ability among them is its card. A cost, when given, follows the name ("2 pts")
const Parts = (props: { features: Feature[], costs?: number[], parentName?: string, hero: Hero, sourcebooks?: Sourcebook[], onSelectAbility?: (ability: Ability) => void }) => (
	<div className='nu-feature-parts'>
		{
			props.features.map((f, n) => {
				if (f.type === FeatureType.Ability) {
					return (
						<HeroAbilityCard
							key={f.id}
							ability={HeroLogic.applyAbilityCustomization(props.hero, f.data.ability)}
							hero={props.hero}
							onOpen={props.onSelectAbility ? () => props.onSelectAbility!(f.data.ability) : undefined}
							onRoll={props.onSelectAbility ? () => props.onSelectAbility!(f.data.ability) : undefined}
						/>
					);
				}
				const cost = props.costs ? props.costs[n] : undefined;
				const name = getName(f, props.hero);
				// A part named the same as the feature it belongs to doesn't repeat the name (Perseverence > Perseverence)
				const showName = (name !== props.parentName) || (cost !== undefined);
				return (
					<div key={f.id} className='nu-feature-part'>
						{
							showName ?
								<div className='nu-feature-part-name'>
									{name}
									{cost !== undefined ? <span className='nu-feature-part-cost'>{cost} {cost === 1 ? 'pt' : 'pts'}</span> : null}
								</div>
								: null
						}
						<Text feature={f} hero={props.hero} />
						<Body feature={f} hero={props.hero} sourcebooks={props.sourcebooks} onSelectAbility={props.onSelectAbility} />
					</div>
				);
			})
		}
	</div>
);

// A choice not yet made says what to choose
const Instruction = (props: { feature: Feature }) => {
	const text = FeatureLogic.getChoiceInstruction(props.feature);
	return text ? <div className='nu-feature-instruction'>{text}</div> : null;
};

// What was picked, or else what to choose and the options (with their costs when they differ)
const ChoiceBody = (props: { feature: FeatureChoice, hero: Hero, sourcebooks?: Sourcebook[], onSelectAbility?: (ability: Ability) => void }) => {
	const data = props.feature.data;
	if (data.selected.length > 0) {
		return <Parts features={data.selected} hero={props.hero} sourcebooks={props.sourcebooks} onSelectAbility={props.onSelectAbility} />;
	}
	const showCosts = (data.count === 'ancestry') || data.options.some(o => o.value > 1);
	return (
		<>
			<Instruction feature={props.feature} />
			<Parts
				features={data.options.map(o => o.feature)}
				costs={showCosts ? data.options.map(o => o.value) : undefined}
				hero={props.hero}
				sourcebooks={props.sourcebooks}
				onSelectAbility={props.onSelectAbility}
			/>
		</>
	);
};

// The abilities picked (as cards), or else which kind to pick
const ClassAbilityBody = (props: { feature: FeatureClassAbility, hero: Hero, sourcebooks?: Sourcebook[], onSelectAbility?: (ability: Ability) => void }) => {
	const ids = props.feature.data.selectedIDs;
	const picked = ids.length > 0 ?
		HeroLogic.getAbilities(props.hero, props.sourcebooks ?? [], []).map(a => a.ability).filter(a => ids.includes(a.id))
		: [];
	if (picked.length === 0) {
		return <Instruction feature={props.feature} />;
	}
	return (
		<div className='nu-feature-parts'>
			{
				picked.map(a => (
					<HeroAbilityCard
						key={a.id}
						ability={a}
						hero={props.hero}
						onOpen={props.onSelectAbility ? () => props.onSelectAbility!(a) : undefined}
						onRoll={props.onSelectAbility ? () => props.onSelectAbility!(a) : undefined}
					/>
				))
			}
		</div>
	);
};

// The perks picked, or else which lists to pick from
const PerkBody = (props: { feature: FeaturePerk, hero: Hero, sourcebooks?: Sourcebook[] }) => (
	props.feature.data.selected.length > 0 ?
		<Parts features={props.feature.data.selected} hero={props.hero} sourcebooks={props.sourcebooks} />
		: <Instruction feature={props.feature} />
);

const PackageBody = (props: { feature: FeaturePackage, hero: Hero }) => {
	const contents = HeroLogic.getFeatures(props.hero)
		.map(f => f.feature)
		.filter(f => f.type === FeatureType.PackageContent)
		.filter(f => f.data.tag === props.feature.data.tag);

	return (
		<>
			{contents.map(f => <Markdown key={f.id} className='nu-feature-text' text={`**${f.name}:** ${withRulesGlyphs(AbilityLogic.getTextEffect(f.description, props.hero))}`} />)}
		</>
	);
};

const PotencyResistanceBody = (props: { feature: FeaturePotencyResistance }) => {
	const characteristics = props.feature.data.characteristics.length > 0 ? props.feature.data.characteristics.join(', ') : 'All characteristics';
	return (
		<div className='nu-feature-stat'>
			<span className='nu-feature-stat-label'>Resisting potencies</span>
			<span>{characteristics} +{props.feature.data.value}</span>
		</div>
	);
};

const SurgeGainBody = (props: { feature: FeatureSurgeGain }) => {
	const data = props.feature.data;
	const unit = data.value === '1' ? 'surge' : 'surges';
	return (
		<div className='nu-feature-stat'>
			<span className='nu-feature-stat-value'>+{data.value} {unit}{data.frequency !== ResourceGainFrequency.AtWill ? ` ${data.frequency}` : ''}</span>
			<span>{data.trigger}{data.condition ? ` (${data.condition})` : ''}</span>
		</div>
	);
};

// A labelled value under the text
const Stat = (props: { label: string, value: string }) => (
	<div className='nu-feature-stat'>
		<span className='nu-feature-stat-label'>{props.label}</span>
		<span>{props.value}</span>
	</div>
);

// The common mechanical features, as a short labelled line, so the shared details renderer is only a last resort
const getSummary = (feature: Feature) => {
	switch (feature.type) {
		case FeatureType.Bonus:
			return <Stat label={feature.data.field} value={FormatLogic.getModifier(feature.data)} />;
		case FeatureType.RollModifier:
			// "Edge · Endurance", in the shared wording the classic UI uses
			return (
				<>
					<Stat label={feature.data.modifier} value={FeatureLogic.getRollModifierScope(feature.data)} />
					{feature.data.condition ? <Stat label='When' value={feature.data.condition} /> : null}
				</>
			);
		case FeatureType.CharacteristicBonus:
			return <Stat label={feature.data.characteristic} value={`${feature.data.value >= 0 ? '+' : ''}${feature.data.value}`} />;
		case FeatureType.Speed:
			return <Stat label='Speed' value={feature.data.speed.toString()} />;
		case FeatureType.Size:
			return <Stat label='Size' value={FormatLogic.getSize(feature.data.size)} />;
		case FeatureType.Language:
			return <Stat label='Language' value={feature.data.language} />;
		case FeatureType.MovementMode:
			return <Stat label='Movement' value={feature.data.mode} />;
		case FeatureType.SaveThreshold:
			return <Stat label='Save' value={`${feature.data.value}+`} />;
		case FeatureType.DamageModifier:
			return <Stat label='Damage' value={feature.data.modifiers.map(FormatLogic.getDamageModifier).join(', ')} />;
		case FeatureType.Proficiency:
			return (
				<>
					{feature.data.weapons.length > 0 ? <Stat label='Weapons' value={feature.data.weapons.join(', ')} /> : null}
					{feature.data.armor.length > 0 ? <Stat label='Armor' value={feature.data.armor.join(', ')} /> : null}
				</>
			);
		default:
			return null;
	}
};

// What a feature adds below its text, by type; prose features have nothing more
const Body = (props: { feature: Feature, hero: Hero, sourcebooks?: Sourcebook[], onSelectAbility?: (ability: Ability) => void }) => {
	switch (props.feature.type) {
		case FeatureType.Multiple:
			return <Parts features={props.feature.data.features} parentName={getName(props.feature, props.hero)} hero={props.hero} sourcebooks={props.sourcebooks} onSelectAbility={props.onSelectAbility} />;
		case FeatureType.Choice:
			return <ChoiceBody feature={props.feature} hero={props.hero} sourcebooks={props.sourcebooks} onSelectAbility={props.onSelectAbility} />;
		case FeatureType.ClassAbility:
			return <ClassAbilityBody feature={props.feature} hero={props.hero} sourcebooks={props.sourcebooks} onSelectAbility={props.onSelectAbility} />;
		case FeatureType.Perk:
			return <PerkBody feature={props.feature} hero={props.hero} sourcebooks={props.sourcebooks} />;
		case FeatureType.HeroicResourceThreshold: {
			// At N or more of the heroic resource (and from a level), the hero gets an extra effect
			const data = props.feature.data;
			const resource = data.resource || HeroLogic.getHeroicResources(props.hero).find(r => r.type === 'heroic')?.name || 'Heroic resource';
			return (
				<>
					<Stat label='At' value={`${resource} ${data.value}+${data.level > 1 ? ` (from level ${data.level})` : ''}`} />
					<Text feature={data.feature} hero={props.hero} />
					<Body feature={data.feature} hero={props.hero} sourcebooks={props.sourcebooks} onSelectAbility={props.onSelectAbility} />
				</>
			);
		}
		case FeatureType.SkillChoice:
			return props.feature.data.selected.length > 0 ? <Stat label={props.feature.data.selected.length === 1 ? 'Skill' : 'Skills'} value={props.feature.data.selected.join(', ')} /> : null;
		case FeatureType.LanguageChoice:
			return props.feature.data.selected.length > 0 ? <Stat label={props.feature.data.selected.length === 1 ? 'Language' : 'Languages'} value={props.feature.data.selected.join(', ')} /> : null;
		case FeatureType.Package:
			return <PackageBody feature={props.feature} hero={props.hero} />;
		case FeatureType.PotencyResistance:
			return <PotencyResistanceBody feature={props.feature} />;
		case FeatureType.SurgeGain:
			return <SurgeGainBody feature={props.feature} />;
		case FeatureType.Text:
		case FeatureType.PackageContent:
			return null;
		default: {
			// Mechanical features with no text of their own say what they grant: a short line for the common ones,
			// else the shared details renderer, so nothing goes missing in the editor
			if (props.feature.description) {
				return null;
			}
			return getSummary(props.feature) ?? <Placeholder inline={true} title={`${props.feature.type} details`} meanwhile='none' />;
		}
	}
};

/**
 * A feature on the hero sheet, drawn the way the mockups draw them: a card with the name as its small-caps heading
 * and the text below (docs/new-ui/mockups/HeroSheet.html, the "box" cards). Replaces the classic FeaturePanel there.
 */
export const FeatureCard = (props: Props) => {
	const perk = props.feature as Perk;
	const kind = props.kind ?? (perk.list !== undefined ? 'Perk' : undefined);
	const name = getName(props.feature, props.hero);

	// An ability feature is its ability card
	if (props.feature.type === FeatureType.Ability) {
		const ability = props.feature.data.ability;
		return (
			<HeroAbilityCard
				ability={HeroLogic.applyAbilityCustomization(props.hero, ability)}
				hero={props.hero}
				onOpen={props.onSelectAbility ? () => props.onSelectAbility!(ability) : undefined}
				onRoll={props.onSelectAbility ? () => props.onSelectAbility!(ability) : undefined}
			/>
		);
	}

	return (
		<Card className='nu-feature-card' bare={props.bare} title={kind ? `${kind} · ${name}` : name}>
			{perk.list !== undefined ? <div className='nu-feature-meta'>{perk.list}</div> : null}
			<Text feature={props.feature} hero={props.hero} />
			<Body feature={props.feature} hero={props.hero} sourcebooks={props.sourcebooks} onSelectAbility={props.onSelectAbility} />
		</Card>
	);
};
