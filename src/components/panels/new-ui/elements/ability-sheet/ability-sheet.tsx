import { AbilityCustomization, Hero } from '@/models/hero';
import { Button, Input, Segmented, Select } from 'antd';
import { Ability } from '@/models/ability';
import { AbilityData } from '@/data/ability-data';
import { AbilityDistanceType } from '@/enums/ability-distance-type';
import { AbilityLogic } from '@/logic/ability-logic';
import { Characteristic } from '@/enums/characteristic';
import { DieRollPanel } from '@/components/panels/die-roll/die-roll-panel';
import { HeroAbilityCard } from '@/components/panels/new-ui/elements/ability-card/ability-card';
import { HeroLogic } from '@/logic/hero-logic';
import { MarkdownEditor } from '@/components/controls/markdown/markdown';
import { Modal } from '@/components/modals/modal/modal';
import { NumberSpin } from '@/components/controls/number-spin/number-spin';
import { RollState } from '@/enums/roll-state';
import { Sheet } from '@/components/controls/new-ui/sheet/sheet';
import { Sourcebook } from '@/models/sourcebook';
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
// Not in the hero's ability list, so looked up here
const freeStrikes = [ AbilityData.freeStrikeMelee, AbilityData.freeStrikeRanged ];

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
 * with a roller under it, and a Customize view for the hero's own name, description, notes and modifiers.
 * Replaces the classic ability dialog on the hero sheet. The roller is the classic one until the dice dialog (Phase 7).
 */
export const AbilitySheet = (props: Props) => {
	return (
		<Sheet open={!!props.ability} onClose={props.onClose}>
			{
				props.ability ?
					<AbilitySheetContent key={props.ability.id} {...props} ability={props.ability} />
					: null
			}
		</Sheet>
	);
};

const AbilitySheetContent = (props: Props & { ability: Ability }) => {
	const [ page, setPage ] = useState<'Card' | 'Customize'>('Card');
	const [ rollState, setRollState ] = useState<RollState>(RollState.Standard);
	const [ tier, setTier ] = useState<number | undefined>(undefined);

	const hero = props.hero;
	const id = props.ability.id;
	// The ability as the book has it: looked up on the hero without this ability's customization, so the
	// customization is applied exactly once below (props.ability may already carry it)
	const uncustomized = { ...hero, abilityCustomizations: hero.abilityCustomizations.filter(ac => ac.abilityID !== id) };
	const found = HeroLogic.getAbilities(uncustomized, props.sourcebooks, standardIDs).find(a => a.ability.id === id);
	const book = found?.ability ?? freeStrikes.find(a => a.id === id) ?? props.ability;
	const ability = HeroLogic.applyAbilityCustomization(hero, book);
	const source = found ? found.source : '';
	const customization = hero.abilityCustomizations.find(ac => ac.abilityID === id);

	const rollSection = ability.sections.find(s => s.type === 'roll');
	// The same bonus as the card's Roll button, including features that change the characteristic
	const rollBonus = rollSection ? AbilityLogic.getPowerRollBonusValue(ability, hero) : 0;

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
			{source ? <div className='nu-ability-sheet-source'>From {source}</div> : null}
			<HeroAbilityCard ability={ability} hero={hero} highlightTier={tier} />
			{
				rollSection ?
					<div className='nu-ability-sheet-roll'>
						<DieRollPanel
							type='Power Roll'
							modifiers={[ rollBonus ]}
							rollState={rollState}
							creature={hero}
							onRollStateChange={setRollState}
							onRoll={setTier}
						/>
					</div>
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
			<div className='nu-ability-sheet-field'>
				<span className='nu-ability-sheet-label'>Modifiers</span>
				<NumberSpin disabled={!hasCost} label='Cost' value={customization?.costModifier || 0} onChange={value => customize(ac => ac.costModifier = value)} />
				<NumberSpin disabled={!hasRange} label='Distance' min={0} value={customization?.distanceBonus || 0} onChange={value => customize(ac => ac.distanceBonus = value)} />
				<NumberSpin disabled={!hasDamage} label='Damage' value={customization?.damageBonus || 0} onChange={value => customize(ac => ac.damageBonus = value)} />
			</div>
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
					<Button danger={true} onClick={reset}>Reset to the book</Button>
					: null
			}
		</div>
	);

	return (
		<Modal
			toolbar={
				<div className='nu-ability-sheet-tabs'>
					<Segmented<'Card' | 'Customize'> options={[ 'Card', 'Customize' ]} value={page} onChange={setPage} />
				</div>
			}
			content={
				<div className='nu-ability-sheet'>
					{page === 'Card' ? getCard() : getCustomize()}
				</div>
			}
			onClose={props.onClose}
		/>
	);
};
