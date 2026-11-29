import { PickerGroup, PickerItem } from '@/components/panels/new-ui/hero-edit/element-picker';
import { Button } from 'antd';
import { Characteristic } from '@/enums/characteristic';
import { CharacteristicMark } from '@/components/controls/new-ui/glyph/characteristic-mark';
import { FlowBlock } from '@/components/panels/new-ui/hero-edit/element-flow';
import { HeroClass } from '@/models/class';
import { HeroLogic } from '@/logic/hero-logic';
import { PickDialog } from '@/components/panels/new-ui/hero-edit/pick-prompt';
import { PickedRow } from '@/components/panels/new-ui/elements/choice-control/picked-row';
import { useState } from 'react';

import './edit-characteristics.scss';

type Values = { characteristic: Characteristic, value: number }[];

interface Props {
	heroClass: HeroClass;
	setCharacteristics: (array: Values, primary?: Characteristic[]) => void;
}

const signed = (value: number) => `${value >= 0 ? '+' : ''}${value}`;
const sameSet = (a: Characteristic[], b: Characteristic[]) => (a.length === b.length) && a.every(ch => b.includes(ch));

// Characteristics with their values, glyph (and, if asked, name) then number, as the book's character sheet shows them
const ValuesRow = (props: { values: Values, withNames?: boolean }) => (
	<span className='nu-char-values'>
		{
			props.values.map(ch => (
				<span key={ch.characteristic} className='nu-char-value'>
					<CharacteristicMark characteristic={ch.characteristic} withName={props.withNames} />
					<b>{signed(ch.value)}</b>
				</span>
			))
		}
	</span>
);

// Characteristics by glyph and name, joined as a phrase ("Agility and Intuition")
const Marks = (props: { characteristics: Characteristic[] }) => (
	<>
		{
			props.characteristics.map((ch, n) => (
				<span key={ch}>
					{n > 0 ? (n === props.characteristics.length - 1 ? ' and ' : ', ') : null}
					<CharacteristicMark characteristic={ch} withName={true} />
				</span>
			))
		}
	</>
);

const idOf = (primary: Characteristic[], values: Values) => `${primary.join(',')}|${values.map(v => v.value).join(',')}`;

/**
 * A class's characteristics, as one pick in the editor's picker: every complete assignment, grouped by the array of
 * values for the non-primary characteristics (and by primary characteristics, for classes that offer a choice of them).
 * The block shows the current values, with Choose / Change.
 */
export const EditCharacteristics = (props: Props) => {
	const heroClass = props.heroClass;
	const [ open, setOpen ] = useState<boolean>(false);

	const recorded = HeroLogic.getPrimaryCharacteristics(heroClass);
	const inUse = HeroLogic.getCharacteristicArrayInUse(heroClass);
	const done = inUse.length > 0;
	const hasValues = heroClass.characteristics.some(ch => ch.value !== 0);
	// A class with one set of primary characteristics has them recorded (or implied); otherwise each option is offered
	const primaryOptions = recorded.length > 0 && heroClass.primaryCharacteristicsOptions.length <= 1 ? [ recorded ] : heroClass.primaryCharacteristicsOptions;

	const groups: PickerGroup[] = primaryOptions.flatMap(primary => HeroLogic.getCharacteristicArrays(primary.length).map(array => ({
		// One group per array; classes with a choice of primary characteristics name them too
		label: primaryOptions.length > 1 ? `${primary.join(' and ')} · ${array.map(signed).join(', ')}` : array.map(signed).join(', '),
		items: HeroLogic.calculateCharacteristicArrays(array, primary).map((values): PickerItem => {
			const others = values.filter(v => !primary.includes(v.characteristic));
			const name = others.map(v => `${v.characteristic} ${signed(v.value)}`).join(', ');
			return {
				id: idOf(primary, values),
				name: name,
				// Only the values this row changes, drawn as on the sheet; the group heading has the rest
				label: <ValuesRow values={others} />,
				summary: '',
				element: { id: idOf(primary, values), name: name, description: `${primary.join(' and ')} +2` },
				kind: 'Characteristics',
				preview: (
					<div className='nu-char-preview'>
						<ValuesRow values={values} withNames={true} />
						<div className='nu-char-note'>{primary.join(' and ')} start at +2; the rest from {array.map(signed).join(', ')}.</div>
					</div>
				),
				onChoose: () => props.setCharacteristics(values, sameSet(primary, heroClass.primaryCharacteristics) ? undefined : primary)
			};
		})
	})));

	let note = 'Choose your characteristics: your class\'s primary characteristics start at +2, and the rest come from one of the arrays.';
	if (done) {
		note = '';
	} else if (hasValues) {
		note = 'These values don\'t fit a standard array. Choose again to replace them.';
	}

	return (
		<FlowBlock title='Characteristics' done={done}>
			{
				hasValues ?
					// Set (or set to values that fit no array): the pick as a row, with Change
					<PickedRow
						name={<ValuesRow values={heroClass.characteristics} />}
						text={heroClass.characteristics.map(v => `${v.characteristic} ${signed(v.value)}`).join(', ')}
						warning={done ? undefined : note}
						onChange={() => setOpen(true)}
					/>
					:
					<div className='nu-char-block'>
						<div className='nu-char-note'>{note}</div>
						<Button type='primary' onClick={() => setOpen(true)}>Choose characteristics</Button>
					</div>
			}
			<PickDialog
				open={open}
				title='Choose characteristics'
				description={
					primaryOptions.length > 1 ?
						'Your class lets you choose your primary characteristics. They start at +2; each option places the rest.'
						: <><Marks characteristics={primaryOptions[0] ?? []} /> start at +2. Each option places the rest.</>
				}
				groups={groups}
				pickedIDs={done ? [ idOf(recorded, heroClass.characteristics) ] : []}
				onClose={() => setOpen(false)}
			/>
		</FlowBlock>
	);
};
