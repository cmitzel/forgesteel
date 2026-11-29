import { AbilityCustomization, Hero } from '@/models/hero';
import { Button, Input, Select } from 'antd';
import { Ability } from '@/models/ability';
import { AbilityData } from '@/data/ability-data';
import { AbilityDistanceType } from '@/enums/ability-distance-type';
import { AbilityLogic } from '@/logic/ability-logic';
import { Characteristic } from '@/enums/characteristic';
import { EditOutlined } from '@ant-design/icons';
import { HeroAbilityCard } from '@/components/panels/new-ui/elements/ability-card/ability-card';
import { HeroLogic } from '@/logic/hero-logic';
import { MarkdownEditor } from '@/components/controls/markdown/markdown';
import { Placeholder } from '@/components/controls/new-ui/placeholder/placeholder';
import { Sheet } from '@/components/controls/new-ui/sheet/sheet';
import { Sourcebook } from '@/models/sourcebook';
import { Stepper } from '@/components/controls/new-ui/stepper/stepper';
import { Utils } from '@/utils/utils';
import { useState } from 'react';

import './ability-sheet.scss';

interface Props {
	// The ability as the sheet showed it; the sheet looks it up again on the hero, so customizing shows straight away.
	// Only its id is relied on
	ability: Ability | null;
	hero: Hero;
	sourcebooks: Sourcebook[];
	onChangeHero: (hero: Hero) => void;
	onClose: () => void;
}

const characteristics = [ Characteristic.Might, Characteristic.Agility, Characteristic.Reason, Characteristic.Intuition, Characteristic.Presence ];
const standardIDs = AbilityData.standardAbilities.map(a => a.id);

const emptyCustomization = (abilityID: string): AbilityCustomization => ({
	abilityID: abilityID,
	name: '',
	description: '',
	notes: '',
	costModifier: 0,
	distanceBonus: 0,
	damageBonus: 0,
	characteristic: null
});

/**
 * An ability's details in the new UI: a bottom sheet on phones, a side sheet otherwise. The card (as on the hero sheet)
 * with a placeholder for the roller under it; its Customize button switches to a form for the hero's own name, description, notes and
 * modifiers, and Done switches back.
 * Replaces the classic ability dialog on the hero sheet. The roller is a placeholder until the new dice roller.
 */
export const AbilitySheet = (props: Props) => {
	// Customizing: the form instead of the card. Back to the card whenever another ability opens
	const [ editing, setEditing ] = useState<boolean>(false);
	const id = props.ability?.id ?? null;
	const [ shownID, setShownID ] = useState<string | null>(id);
	if (id !== shownID) {
		setShownID(id);
		setEditing(false);
	}

	const view = props.ability ? lookUp(props.hero, props.sourcebooks, props.ability) : null;
	let eyebrow = 'Ability';
	if (editing) {
		eyebrow = 'Customize';
	} else if (view?.source) {
		eyebrow = `From ${view.source}`;
	}

	return (
		<Sheet
			open={!!props.ability}
			onClose={props.onClose}
			eyebrow={eyebrow}
			title={view ? view.ability.name || 'Unnamed ability' : undefined}
			foot={editing ? <Button type='primary' block={true} onClick={() => setEditing(false)}>Done</Button> : undefined}
		>
			{
				view ?
					<AbilitySheetContent {...props} view={view} editing={editing} onCustomize={() => setEditing(true)} />
					: null
			}
		</Sheet>
	);
};

// The ability as the book has it, then with the hero's customization applied once, and where it comes from
const lookUp = (hero: Hero, sourcebooks: Sourcebook[], shown: Ability) => {
	const written = HeroLogic.getAbilityAsWritten(hero, sourcebooks, shown, standardIDs);
	return {
		book: written.ability,
		ability: HeroLogic.applyAbilityCustomization(hero, written.ability),
		source: written.source
	};
};

const AbilitySheetContent = (props: Props & { view: ReturnType<typeof lookUp>, editing: boolean, onCustomize: () => void }) => {
	const hero = props.hero;
	const { book, ability } = props.view;
	const id = ability.id;
	const customization = hero.abilityCustomizations.find(ac => ac.abilityID === id);

	const rollSection = ability.sections.find(s => s.type === 'roll');

	const hasCost = ability.cost !== 'signature';
	const hasRange = ability.distance.some(d => ![ AbilityDistanceType.Self, AbilityDistanceType.Special ].includes(d.type));
	const hasDamage = AbilityLogic.usesDamage(ability);

	const customize = (change: (ac: AbilityCustomization) => void) => {
		const copy = Utils.copy(hero);
		let ac = copy.abilityCustomizations.find(c => c.abilityID === id);
		if (!ac) {
			ac = emptyCustomization(id);
			copy.abilityCustomizations.push(ac);
		}
		change(ac);
		props.onChangeHero(copy);
	};

	const reset = () => {
		const copy = Utils.copy(hero);
		copy.abilityCustomizations = copy.abilityCustomizations.filter(c => c.abilityID !== id);
		props.onChangeHero(copy);
	};

	const getCard = () => (
		<div className='nu-ability-sheet-card'>
			<div className='nu-ability-sheet-meta'>
				<Button type='text' icon={<EditOutlined />} onClick={props.onCustomize}>Customize</Button>
			</div>
			<HeroAbilityCard ability={ability} hero={hero} />
			{
				rollSection ?
					<Placeholder inline={true} title='Dice roller' comesWith='the new dice roller' />
					: null
			}
		</div>
	);

	const getCustomize = () => (
		<div className='nu-ability-sheet-form'>
			<label className='nu-ability-sheet-field'>
				<span className='nu-ability-sheet-label'>Name</span>
				<Input
					placeholder={book.name}
					allowClear={true}
					value={customization?.name || ''}
					onChange={e => customize(ac => ac.name = e.target.value)}
				/>
			</label>
			<div className='nu-ability-sheet-field'>
				<span className='nu-ability-sheet-label'>Description</span>
				<MarkdownEditor value={customization?.description || ''} onChange={value => customize(ac => ac.description = value)} />
			</div>
			<div className='nu-ability-sheet-field'>
				<span className='nu-ability-sheet-label'>Notes</span>
				<MarkdownEditor value={customization?.notes || ''} onChange={value => customize(ac => ac.notes = value)} />
			</div>
			{
				hasCost || hasRange || hasDamage ?
					<div className='nu-ability-sheet-field'>
						<span className='nu-ability-sheet-label'>Modifiers</span>
						{hasCost ? <Stepper size='small' label='Cost' value={customization?.costModifier || 0} onChange={value => customize(ac => ac.costModifier = value)} /> : null}
						{hasRange ? <Stepper size='small' label='Distance' min={0} value={customization?.distanceBonus || 0} onChange={value => customize(ac => ac.distanceBonus = value)} /> : null}
						{hasDamage ? <Stepper size='small' label='Damage' value={customization?.damageBonus || 0} onChange={value => customize(ac => ac.damageBonus = value)} /> : null}
					</div>
					: null
			}
			{
				rollSection ?
					<label className='nu-ability-sheet-field'>
						<span className='nu-ability-sheet-label'>Power roll characteristic</span>
						<Select
							allowClear={true}
							placeholder='As written'
							options={characteristics.map(ch => ({ value: ch, label: ch }))}
							value={customization?.characteristic ?? undefined}
							onChange={(value?: Characteristic) => customize(ac => ac.characteristic = value ?? null)}
						/>
					</label>
					: null
			}
			{
				customization ?
					<Button danger={true} onClick={reset}>Reset to default</Button>
					: null
			}
		</div>
	);

	return (
		<div className='nu-ability-sheet'>
			{props.editing ? getCustomize() : getCard()}
		</div>
	);
};
