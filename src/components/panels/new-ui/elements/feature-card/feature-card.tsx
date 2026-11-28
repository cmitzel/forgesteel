import { Feature, FeatureMultiple, FeaturePackage, FeaturePotencyResistance, FeatureSurgeGain } from '@/models/feature';
import { Ability } from '@/models/ability';
import { AbilityLogic } from '@/logic/ability-logic';
import { FeatureType } from '@/enums/feature-type';
import { FormatLogic } from '@/logic/format-logic';
import { Hero } from '@/models/hero';
import { HeroAbilityCard } from '@/components/panels/new-ui/elements/ability-card/ability-card';
import { HeroLogic } from '@/logic/hero-logic';
import { InfoFeature } from '@/components/features/feature';
import { Markdown } from '@/components/controls/markdown/markdown';
import { Perk } from '@/models/perk';
import { ResourceGainFrequency } from '@/enums/resource-gain-frequency';
import { Sourcebook } from '@/models/sourcebook';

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
			{text ? <Markdown className='nu-feature-text' text={AbilityLogic.getTextEffect(text, props.hero)} /> : null}
			{customization?.notes ? <Markdown className='nu-feature-text' text={`**Notes:** ${customization.notes}`} /> : null}
		</>
	);
};

const MultipleBody = (props: { feature: FeatureMultiple, hero: Hero, sourcebooks?: Sourcebook[], onSelectAbility?: (ability: Ability) => void }) => (
	<div className='nu-feature-parts'>
		{
			props.feature.data.features.map(f => {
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
				return (
					<div key={f.id} className='nu-feature-part'>
						<div className='nu-feature-part-name'>{getName(f, props.hero)}</div>
						<Text feature={f} hero={props.hero} />
						<Body feature={f} hero={props.hero} sourcebooks={props.sourcebooks} onSelectAbility={props.onSelectAbility} />
					</div>
				);
			})
		}
	</div>
);

const PackageBody = (props: { feature: FeaturePackage, hero: Hero }) => {
	const contents = HeroLogic.getFeatures(props.hero)
		.map(f => f.feature)
		.filter(f => f.type === FeatureType.PackageContent)
		.filter(f => f.data.tag === props.feature.data.tag);

	return (
		<>
			{contents.map(f => <Markdown key={f.id} className='nu-feature-text' text={`**${f.name}:** ${AbilityLogic.getTextEffect(f.description, props.hero)}`} />)}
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
			return <MultipleBody feature={props.feature} hero={props.hero} sourcebooks={props.sourcebooks} onSelectAbility={props.onSelectAbility} />;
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
			return getSummary(props.feature) ?? <div className='nu-feature-info'><InfoFeature feature={props.feature} hero={props.hero} sourcebooks={props.sourcebooks ?? []} /></div>;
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
		<div className={props.bare ? 'nu-feature-card nu-feature-card--bare' : 'nu-sheet-card nu-feature-card'}>
			<h3 className='nu-sheet-card-title nu-feature-card-title'>{kind ? `${kind} · ${name}` : name}</h3>
			{perk.list !== undefined ? <div className='nu-feature-meta'>{perk.list}</div> : null}
			<Text feature={props.feature} hero={props.hero} />
			<Body feature={props.feature} hero={props.hero} sourcebooks={props.sourcebooks} onSelectAbility={props.onSelectAbility} />
		</div>
	);
};
