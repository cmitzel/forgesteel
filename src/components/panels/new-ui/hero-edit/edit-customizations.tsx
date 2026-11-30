import { Button, Input, Segmented, Select } from 'antd';
import { ChoiceControl, TextPreview, isSupportedChoice } from '@/components/panels/new-ui/elements/choice-control/choice-control';
import { Feature, FeatureData } from '@/models/feature';
import { ReactNode, useState } from 'react';
import { AbilityEditor } from '@/components/panels/new-ui/elements/ability-editor/ability-editor';
import { CustomizationLogic } from '@/logic/customization-logic';
import { DamageModifierType } from '@/enums/damage-modifier-type';
import { FeatureCard } from '@/components/panels/new-ui/elements/feature-card/feature-card';
import { FeatureType } from '@/enums/feature-type';
import { Hero } from '@/models/hero';
import { PickDialog } from '@/components/panels/new-ui/hero-edit/pick-prompt';
import { PickerItem } from '@/components/panels/new-ui/hero-edit/element-picker';
import { Placeholder } from '@/components/controls/new-ui/placeholder/placeholder';
import { RollModifierType } from '@/enums/roll-modifier-type';
import { RollType } from '@/enums/roll-type';
import { Sheet } from '@/components/controls/new-ui/sheet/sheet';
import { Sourcebook } from '@/models/sourcebook';
import { SourcebookLogic } from '@/logic/sourcebook-logic';
import { Stepper } from '@/components/controls/new-ui/stepper/stepper';
import { Utils } from '@/utils/utils';

import './edit-customizations.scss';

interface Props {
	hero: Hero;
	sourcebooks: Sourcebook[];
	// Changes the hero's customizations (on a copy of the hero)
	changeHero: (change: (hero: Hero) => void) => void;
	setFeatureData: (featureID: string, data: FeatureData) => void;
}

// A labelled control
const Field = (props: { label: string, children: ReactNode }) => (
	<div className='nu-custom-field'>
		<div className='nu-think-label'>{props.label}</div>
		{props.children}
	</div>
);

/**
 * The editor's Customizations section: what the hero has beyond the rules (an extra ability, a bonus, a skill, a
 * follower...). Choices use the usual choice control; the rest have a few fields of their own. Add opens a picker of the
 * kinds (`CustomizationLogic`, shared with the classic customize dialog).
 */
export const EditCustomizations = (props: Props) => {
	const [ open, setOpen ] = useState<boolean>(false);
	// The custom ability being edited
	const [ editingID, setEditingID ] = useState<string | null>(null);
	const customizations = CustomizationLogic.getCustomizations(props.hero);
	const editing = customizations.find(f => f.id === editingID);

	const replace = (feature: Feature) => props.changeHero(h => CustomizationLogic.replace(h, feature));
	// A copy of the feature with its data changed
	const changeData = <T extends Feature>(feature: T, changes: Partial<T['data']>) => replace({ ...Utils.copy(feature), data: { ...Utils.copy(feature.data), ...changes } } as Feature);

	const groups = CustomizationLogic.getKindGroups().map(g => ({
		label: g.group,
		items: g.kinds.map((k): PickerItem => ({
			id: k.id,
			name: k.name,
			summary: k.description,
			element: { id: k.id, name: k.name, description: k.description },
			preview: <TextPreview name={k.name} description={k.description} meta={g.group} />,
			onChoose: () => props.changeHero(h => CustomizationLogic.add(h, CustomizationLogic.withName(k.create())))
		}))
	}));

	// The fields for the kinds that aren't choices, and the settings of the choices that have them
	const getFields = (feature: Feature): ReactNode => {
		switch (feature.type) {
			case FeatureType.CharacteristicBonus:
				return (
					<>
						<Field label='Characteristic'>
							<Select aria-label='Characteristic' value={feature.data.characteristic} options={CustomizationLogic.characteristics.map(c => ({ value: c }))} onChange={value => changeData(feature, { characteristic: value })} />
						</Field>
						<Stepper size='small' label='Bonus' value={feature.data.value} min={0} onChange={value => changeData(feature, { value: value })} />
					</>
				);
			case FeatureType.Bonus:
				return (
					<>
						<Field label='Stat'>
							<Select aria-label='Stat' value={feature.data.field} options={CustomizationLogic.bonusFields.map(f => ({ value: f }))} onChange={value => changeData(feature, { field: value })} />
						</Field>
						<Stepper size='small' label='Bonus' value={feature.data.value} onChange={value => changeData(feature, { value: value })} />
					</>
				);
			case FeatureType.ConditionImmunity:
				return (
					<Field label='Conditions'>
						<Select aria-label='Conditions' mode='multiple' placeholder='Choose conditions' value={feature.data.conditions} options={CustomizationLogic.conditions.map(c => ({ value: c }))} onChange={value => changeData(feature, { conditions: value })} />
					</Field>
				);
			case FeatureType.DamageModifier: {
				const modifier = feature.data.modifiers[0];
				if (!modifier) {
					return null;
				}
				const setModifier = (changes: Partial<typeof modifier>) => changeData(feature, { modifiers: [ { ...modifier, ...changes }, ...feature.data.modifiers.slice(1) ] });
				return (
					<>
						<Field label='Damage'>
							<Select aria-label='Damage type' value={modifier.damageType} options={CustomizationLogic.damageTypes.map(d => ({ value: d }))} onChange={value => setModifier({ damageType: value })} />
						</Field>
						<Segmented block={true} aria-label='Immunity or weakness' value={modifier.type} options={[ DamageModifierType.Immunity, DamageModifierType.Weakness ]} onChange={value => setModifier({ type: value })} />
						<Stepper size='small' label='Amount' value={modifier.value} min={0} onChange={value => setModifier({ value: value })} />
					</>
				);
			}
			case FeatureType.PotencyResistance:
				return (
					<>
						<Field label='Against'>
							<Select aria-label='Characteristics' mode='multiple' placeholder='All characteristics' value={feature.data.characteristics} options={CustomizationLogic.characteristics.map(c => ({ value: c }))} onChange={value => changeData(feature, { characteristics: value })} />
						</Field>
						<Stepper size='small' label='Bonus' value={feature.data.value} min={0} onChange={value => changeData(feature, { value: value })} />
					</>
				);
			case FeatureType.RollModifier:
				return (
					<>
						<Segmented block={true} aria-label='Edge or bane' value={feature.data.modifier} options={[ RollModifierType.Edge, RollModifierType.DoubleEdge, RollModifierType.Bane, RollModifierType.DoubleBane ]} onChange={value => changeData(feature, { modifier: value })} />
						<Field label='On'>
							<Select aria-label='Roll' value={feature.data.rollType} options={Object.values(RollType).map(r => ({ value: r }))} onChange={value => changeData(feature, { rollType: value })} />
						</Field>
						<Field label='Using'>
							<Select aria-label='Characteristics' mode='multiple' placeholder='Any characteristic' value={feature.data.characteristics} options={CustomizationLogic.characteristics.map(c => ({ value: c }))} onChange={value => changeData(feature, { characteristics: value })} />
						</Field>
						<Field label='When'>
							<Input aria-label='When' placeholder='Always' value={feature.data.condition} onChange={e => changeData(feature, { condition: e.target.value })} />
						</Field>
					</>
				);
			case FeatureType.MovementMode:
				return (
					<Field label='Mode'>
						<Input aria-label='Movement mode' placeholder='fly, swim, climb…' value={feature.data.mode} onChange={e => changeData(feature, { mode: e.target.value })} />
					</Field>
				);
			case FeatureType.Proficiency:
				return (
					<>
						<Field label='Weapons'>
							<Select aria-label='Weapons' mode='tags' placeholder='Weapons' value={feature.data.weapons} options={CustomizationLogic.weapons.map(w => ({ value: w }))} onChange={value => changeData(feature, { weapons: value })} />
						</Field>
						<Field label='Armor'>
							<Select aria-label='Armor' mode='tags' placeholder='Armor' value={feature.data.armor} options={CustomizationLogic.armor.map(a => ({ value: a }))} onChange={value => changeData(feature, { armor: value })} />
						</Field>
					</>
				);
			case FeatureType.Size:
				return (
					<>
						<Stepper size='small' label='Size' value={feature.data.size.value} min={1} max={10} onChange={value => changeData(feature, { size: { value: value, mod: value === 1 ? 'M' : '' } })} />
						{
							feature.data.size.value === 1 ?
								<Segmented block={true} aria-label='Size within 1' value={feature.data.size.mod || 'M'} options={[ 'T', 'S', 'M', 'L' ]} onChange={value => changeData(feature, { size: { value: 1, mod: value as 'T' | 'S' | 'M' | 'L' } })} />
								: null
						}
					</>
				);
			case FeatureType.ClassAbility:
				return (
					<>
						<Field label='From'>
							<Select
								aria-label='Class'
								value={feature.data.classID || ''}
								options={[ { value: '', label: 'Your class' }, ...SourcebookLogic.getClasses(props.sourcebooks).map(c => ({ value: c.id, label: c.name })) ]}
								onChange={value => changeData(feature, { classID: value || undefined, selectedIDs: [] })}
							/>
						</Field>
						<Segmented block={true} aria-label='Ability cost' value={feature.data.cost} options={CustomizationLogic.abilityCosts} onChange={value => changeData(feature, { cost: value, selectedIDs: [] })} />
					</>
				);
			case FeatureType.Perk:
				return (
					<Field label='Lists'>
						<Select aria-label='Perk lists' mode='multiple' value={feature.data.lists} options={CustomizationLogic.perkLists.map(l => ({ value: l }))} onChange={value => changeData(feature, { lists: value, selected: [] })} />
					</Field>
				);
			case FeatureType.AncestryFeatureChoice:
				return (
					<>
						<Field label='From'>
							<Select
								aria-label='Ancestry'
								value={feature.data.source.customID}
								options={[ { value: '', label: 'Your ancestry' }, ...SourcebookLogic.getAncestries(props.sourcebooks).map(a => ({ value: a.id, label: a.name })) ]}
								onChange={value => changeData(feature, { source: { ...feature.data.source, customID: value }, selected: null })}
							/>
						</Field>
						<Stepper size='small' label='Point cost' value={feature.data.value} min={1} max={2} onChange={value => changeData(feature, { value: value, selected: null })} />
					</>
				);
			case FeatureType.Follower:
				return (
					<Field label='Name'>
						<Input aria-label='Follower name' placeholder='Name' value={feature.data.follower.name} onChange={e => changeData(feature, { follower: { ...feature.data.follower, name: e.target.value } })} />
					</Field>
				);
			default:
				return null;
		}
	};

	// What the customization is: its choice, or what it grants, or a placeholder for what isn't built yet
	const getBody = (feature: Feature): ReactNode => {
		if (feature.type === FeatureType.Ability) {
			return (
				<>
					<FeatureCard feature={feature} hero={props.hero} sourcebooks={props.sourcebooks} bare={true} />
					<Button className='nu-custom-edit' onClick={() => setEditingID(feature.id)}>Edit ability</Button>
				</>
			);
		}
		if ((feature.type === FeatureType.Retainer) || (feature.type === FeatureType.Companion)) {
			return <Placeholder inline={true} title={`Choice: ${feature.name}`} comesWith={'the Library\'s monster cards'} meanwhile='settings' />;
		}
		if (isSupportedChoice(feature)) {
			return <ChoiceControl feature={feature} hero={props.hero} sourcebooks={props.sourcebooks} setData={props.setFeatureData} />;
		}
		return <FeatureCard feature={feature} hero={props.hero} sourcebooks={props.sourcebooks} bare={true} />;
	};

	return (
		<div className='nu-flow'>
			<div className='nu-options-intro'>What your hero has beyond the rules: an extra ability, a bonus, a skill, a follower. For house rules, and rewards your director hands out.</div>
			{
				customizations.length > 0 ?
					<div className='nu-flow-body'>
						{
							customizations.map(f => {
								const fields = getFields(f);
								return (
									<div key={f.id} className='nu-flow-feature nu-custom'>
										<Button className='nu-custom-remove' size='small' onClick={() => props.changeHero(h => CustomizationLogic.remove(h, f.id))}>Remove</Button>
										{getBody(f)}
										{fields ? <div className='nu-custom-fields'>{fields}</div> : null}
									</div>
								);
							})
						}
					</div>
					: null
			}
			<Button className='nu-choice-add' onClick={() => setOpen(true)}>Add a customization</Button>
			<PickDialog open={open} title='Add a customization' groups={groups} random={false} onClose={() => setOpen(false)} />
			<Sheet open={editing?.type === FeatureType.Ability} variant='dialog' eyebrow='Custom ability' title={editing?.name} onClose={() => setEditingID(null)} foot={<Button block={true} onClick={() => setEditingID(null)}>Done</Button>}>
				{
					editing?.type === FeatureType.Ability ?
						<AbilityEditor ability={editing.data.ability} hero={props.hero} onChange={ability => changeData(editing, { ability: ability })} />
						: null
				}
			</Sheet>
		</div>
	);
};
