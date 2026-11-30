import { Ability, AbilityDistance, AbilitySectionField, AbilitySectionRoll } from '@/models/ability';
import { AbilityEditLogic, DistanceKind } from '@/logic/ability-edit-logic';
import { ArrowDownOutlined, ArrowUpOutlined } from '@ant-design/icons';
import { Button, Checkbox, Input, Segmented, Select } from 'antd';
import { AbilityDistanceType } from '@/enums/ability-distance-type';
import { AbilityLogic } from '@/logic/ability-logic';
import { AbilityUsage } from '@/enums/ability-usage';
import { Collections } from '@/utils/collections';
import { CustomizationLogic } from '@/logic/customization-logic';
import { Hero } from '@/models/hero';
import { HeroAbilityCard } from '@/components/panels/new-ui/elements/ability-card/ability-card';
import { ReactNode } from 'react';
import { Stepper } from '@/components/controls/new-ui/stepper/stepper';
import { Utils } from '@/utils/utils';

import './ability-editor.scss';

interface Props {
	ability: Ability;
	hero?: Hero;
	onChange: (ability: Ability) => void;
}

// The kinds of action a hero's ability can be
const USAGES = [ AbilityUsage.MainAction, AbilityUsage.Maneuver, AbilityUsage.Move, AbilityUsage.Trigger, AbilityUsage.NoAction, AbilityUsage.FreeStrike, AbilityUsage.Other ];

const SECTION_NAMES: Record<string, string> = { text: 'Text', field: 'Named effect', roll: 'Power roll', package: 'Package' };

const Field = (props: { label: string, children: ReactNode }) => (
	<div className='nu-abed-field'>
		<div className='nu-think-label'>{props.label}</div>
		{props.children}
	</div>
);

/**
 * Editing an ability (a hero's custom ability): its name and text, action, cost, keywords, distances and target, then
 * its parts (text, named effects, power rolls) in order, beside a live preview of its card. The distance kinds and new
 * parts are `AbilityEditLogic`'s, shared with the classic editor.
 */
export const AbilityEditor = (props: Props) => {
	const ability = props.ability;

	const change = (edit: (copy: Ability) => void) => {
		const copy = Utils.copy(ability);
		edit(copy);
		props.onChange(copy);
	};

	const getDistance = (distance: AbilityDistance, n: number) => {
		const kind = AbilityEditLogic.getDistanceKind(distance);
		const fields = AbilityEditLogic.getDistanceFields(kind);
		const set = (changes: Partial<AbilityDistance>) => change(copy => copy.distance[n] = { ...copy.distance[n], ...changes });
		return (
			<div key={n} className='nu-abed-item'>
				<div className='nu-abed-item-head'>
					<span className='nu-abed-item-title'>{AbilityLogic.getDistance(distance)}</span>
					<Button size='small' onClick={() => change(copy => copy.distance.splice(n, 1))}>Remove</Button>
				</div>
				<Select aria-label='Distance kind' value={kind} options={AbilityEditLogic.distanceKinds.map(k => ({ value: k }))} onChange={(value: DistanceKind) => change(copy => copy.distance[n] = AbilityEditLogic.createDistance(value))} />
				{fields.areaType ? <Segmented block={true} aria-label='Area' value={distance.type} options={AbilityEditLogic.areaTypes} onChange={value => set({ type: value as AbilityDistanceType })} /> : null}
				<div className='nu-abed-steppers'>
					{fields.value ? <Stepper size='small' label={kind === 'Line' ? 'Length' : 'Size'} value={distance.value} min={1} onChange={value => set({ value: value })} /> : null}
					{fields.value2 ? <Stepper size='small' label='Width' value={distance.value2} min={1} onChange={value => set({ value2: value })} /> : null}
					{fields.within ? <Stepper size='small' label='Within' value={distance.within} min={1} onChange={value => set({ within: value })} /> : null}
				</div>
				{fields.special ? <Input aria-label='Special distance' placeholder='Special distance' value={distance.special} onChange={e => set({ special: e.target.value })} /> : null}
			</div>
		);
	};

	const getField = (section: AbilitySectionField, n: number) => {
		const set = (changes: Partial<AbilitySectionField>) => change(copy => copy.sections[n] = { ...section, ...changes });
		return (
			<>
				<Input aria-label='Name' placeholder='Name (e.g. Spend 2 Focus)' value={section.name} onChange={e => set({ name: e.target.value })} />
				<div className='nu-abed-steppers'>
					<Stepper size='small' label='Cost' value={section.value} min={0} onChange={value => set({ value: value })} />
					<Checkbox checked={section.repeatable} onChange={e => set({ repeatable: e.target.checked })}>Can spend more</Checkbox>
				</div>
				<Input.TextArea aria-label='Effect' placeholder='Effect' autoSize={{ minRows: 2 }} value={section.effect} onChange={e => set({ effect: e.target.value })} />
			</>
		);
	};

	const getRoll = (section: AbilitySectionRoll, n: number) => {
		const set = (changes: Partial<AbilitySectionRoll['roll']>) => change(copy => copy.sections[n] = { ...section, roll: { ...section.roll, ...changes } });
		return (
			<>
				<Field label='Characteristics'>
					<Select aria-label='Characteristics' mode='multiple' value={section.roll.characteristic} options={CustomizationLogic.characteristics.map(c => ({ value: c }))} onChange={value => set({ characteristic: value })} />
				</Field>
				<Field label='11 or lower'>
					<Input aria-label='Tier 1' value={section.roll.tier1} onChange={e => set({ tier1: e.target.value })} />
				</Field>
				<Field label='12 to 16'>
					<Input aria-label='Tier 2' value={section.roll.tier2} onChange={e => set({ tier2: e.target.value })} />
				</Field>
				<Field label='17 or higher'>
					<Input aria-label='Tier 3' value={section.roll.tier3} onChange={e => set({ tier3: e.target.value })} />
				</Field>
			</>
		);
	};

	const getSection = (section: Ability['sections'][number], n: number) => {
		let body: ReactNode = null;
		switch (section.type) {
			case 'text':
				body = <Input.TextArea aria-label='Text' autoSize={{ minRows: 2 }} value={section.text} onChange={e => change(copy => copy.sections[n] = { ...section, text: e.target.value })} />;
				break;
			case 'field':
				body = getField(section, n);
				break;
			case 'roll':
				body = getRoll(section, n);
				break;
			case 'package':
				body = <Input aria-label='Package tag' value={section.tag} onChange={e => change(copy => copy.sections[n] = { ...section, tag: e.target.value })} />;
				break;
		}
		return (
			<div key={n} className='nu-abed-item'>
				<div className='nu-abed-item-head'>
					<span className='nu-abed-item-title'>{SECTION_NAMES[section.type]}</span>
					<span className='nu-abed-item-actions'>
						<Button size='small' aria-label='Move up' icon={<ArrowUpOutlined />} disabled={n === 0} onClick={() => change(copy => copy.sections = Collections.move(copy.sections, n, 'up'))} />
						<Button size='small' aria-label='Move down' icon={<ArrowDownOutlined />} disabled={n === ability.sections.length - 1} onClick={() => change(copy => copy.sections = Collections.move(copy.sections, n, 'down'))} />
						<Button size='small' onClick={() => change(copy => copy.sections.splice(n, 1))}>Remove</Button>
					</span>
				</div>
				{body}
			</div>
		);
	};

	return (
		<div className='nu-abed'>
			<div className='nu-abed-preview'>
				<HeroAbilityCard ability={ability} hero={props.hero} />
			</div>
			<div className='nu-abed-form'>
				<Field label='Name'>
					<Input aria-label='Ability name' value={ability.name} onChange={e => change(copy => copy.name = e.target.value)} />
				</Field>
				<Field label='Description'>
					<Input.TextArea aria-label='Description' autoSize={{ minRows: 2 }} value={ability.description} onChange={e => change(copy => copy.description = e.target.value)} />
				</Field>
				<Field label='Action'>
					<Select aria-label='Action' value={ability.type.usage} options={USAGES.map(u => ({ value: u }))} onChange={(value: AbilityUsage) => change(copy => copy.type.usage = value)} />
				</Field>
				{
					ability.type.usage === AbilityUsage.Trigger ?
						<Field label='Trigger'>
							<Input aria-label='Trigger' value={ability.type.trigger} onChange={e => change(copy => copy.type.trigger = e.target.value)} />
						</Field>
						: null
				}
				<Field label='Cost'>
					<Segmented
						block={true}
						aria-label='Cost'
						value={ability.cost === 'signature' ? 'signature' : (ability.cost > 0 ? 'heroic' : 'none')}
						options={[ { value: 'none', label: 'None' }, { value: 'signature', label: 'Signature' }, { value: 'heroic', label: 'Heroic resource' } ]}
						onChange={value => change(copy => copy.cost = value === 'signature' ? 'signature' : (value === 'heroic' ? 3 : 0))}
					/>
					{(ability.cost !== 'signature') && (ability.cost > 0) ? <Stepper size='small' label='Cost' value={ability.cost} min={1} onChange={value => change(copy => copy.cost = value)} /> : null}
				</Field>
				<Field label='Keywords'>
					<Select aria-label='Keywords' mode='tags' value={ability.keywords} options={AbilityLogic.getAllKeywords().map(k => ({ value: k }))} onChange={(value: string[]) => change(copy => copy.keywords = value)} />
				</Field>
				<Field label='Distance'>
					{ability.distance.map(getDistance)}
					<Button className='nu-abed-add' onClick={() => change(copy => copy.distance.push(AbilityEditLogic.createDistance('Melee')))}>Add a distance</Button>
				</Field>
				<Field label='Target'>
					<Input aria-label='Target' value={ability.target} onChange={e => change(copy => copy.target = e.target.value)} />
				</Field>
				<Field label='Parts'>
					{ability.sections.map(getSection)}
					<div className='nu-abed-adds'>
						<Button onClick={() => change(copy => copy.sections.push(AbilityEditLogic.createSection('roll')))}>Add a power roll</Button>
						<Button onClick={() => change(copy => copy.sections.push(AbilityEditLogic.createSection('text')))}>Add text</Button>
						<Button onClick={() => change(copy => copy.sections.push(AbilityEditLogic.createSection('field')))}>Add a named effect</Button>
					</div>
				</Field>
			</div>
		</div>
	);
};
