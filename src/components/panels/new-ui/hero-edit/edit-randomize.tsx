import { LockOutlined, UnlockOutlined } from '@ant-design/icons';
import { useEffect, useState } from 'react';
import { Button } from 'antd';
import { Hero } from '@/models/hero';
import { RandomizeCategory } from '@/logic/hero-logic';
import { Sheet } from '@/components/controls/new-ui/sheet/sheet';

import './edit-randomize.scss';

interface Props {
	open: boolean;
	hero: Hero;
	onRandomize: (locked: RandomizeCategory[]) => void;
	onClose: () => void;
}

const signed = (value: number) => (value >= 0 ? `+${value}` : `−${-value}`);

// Each part Randomize can draw, with what the hero has now
const getRows = (hero: Hero): { category: RandomizeCategory, label: string, value: string | null }[] => {
	const subclasses = hero.class?.subclasses.filter(sc => sc.selected).map(sc => sc.name) ?? [];
	const characteristics = hero.class?.characteristics.length ?
		hero.class.characteristics.map(c => `${c.characteristic.substring(0, 1)} ${signed(c.value)}`).join(' · ')
		: null;
	return [
		{ category: 'name', label: 'Name', value: hero.name || null },
		{ category: 'ancestry', label: 'Ancestry', value: hero.ancestry?.name ?? null },
		{ category: 'culture', label: 'Culture', value: hero.culture?.name ?? null },
		{ category: 'career', label: 'Career', value: hero.career?.name ?? null },
		{ category: 'class', label: 'Class', value: hero.class ? [ hero.class.name, ...subclasses ].join(' · ') : null },
		{ category: 'characteristics', label: 'Characteristics', value: characteristics },
		{ category: 'complication', label: 'Complication', value: hero.complication?.name ?? null },
		{ category: 'choices', label: 'Choices', value: null }
	];
};

// What starts locked: whatever the hero already has, and the complication (it's optional); choices start open
const getDefaultLocks = (hero: Hero): RandomizeCategory[] => getRows(hero)
	.filter(row => (row.category === 'complication') || ((row.category !== 'choices') && !!row.value))
	.map(row => row.category);

/**
 * Randomize (new UI's hero editor): a lock for each part of the hero; the unlocked parts are drawn at random
 * (HeroLogic.randomizeHero). Choices only fills choices still open.
 */
export const RandomizeSheet = (props: Props) => {
	const [ locked, setLocked ] = useState<RandomizeCategory[]>(() => getDefaultLocks(props.hero));

	// Each time it opens, the locks start from what the hero has
	useEffect(() => {
		if (props.open) {
			setLocked(getDefaultLocks(props.hero));
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ props.open ]);

	const toggle = (category: RandomizeCategory) => {
		setLocked(locked.includes(category) ? locked.filter(c => c !== category) : [ ...locked, category ]);
	};

	const classOpen = !locked.includes('class');
	const anyOpen = getRows(props.hero).some(row => !locked.includes(row.category));

	const getNote = (category: RandomizeCategory, value: string | null) => {
		if ((category === 'characteristics') && classOpen) {
			return 'Drawn with the new class';
		}
		if (category === 'choices') {
			return 'Open ones only; yours stay';
		}
		return value ?? 'Not chosen';
	};

	return (
		<Sheet
			open={props.open}
			onClose={props.onClose}
			title='Randomize'
			foot={
				<Button type='primary' block={true} disabled={!anyOpen} onClick={() => { props.onRandomize(locked); props.onClose(); }}>
					Randomize
				</Button>
			}
		>
			<div className='nu-randomize'>
				<p className='nu-randomize-intro'>Lock what you want to keep; everything else is drawn at random.</p>
				<ul className='nu-randomize-rows'>
					{
						getRows(props.hero).map(row => {
							// A new class brings its own characteristics, so their lock waits for the class's
							const forced = (row.category === 'characteristics') && classOpen;
							const isLocked = locked.includes(row.category) && !forced;
							return (
								<li key={row.category} className={isLocked ? 'nu-randomize-row nu-randomize-row--locked' : 'nu-randomize-row'}>
									<div className='nu-randomize-text'>
										<div className='nu-randomize-label'>{row.label}</div>
										<div className='nu-randomize-value'>{getNote(row.category, row.value)}</div>
									</div>
									<button
										type='button'
										className='nu-randomize-lock'
										aria-pressed={isLocked}
										aria-label={`${isLocked ? 'Unlock' : 'Lock'} ${row.label}`}
										disabled={forced}
										onClick={() => toggle(row.category)}
									>
										{isLocked ? <LockOutlined /> : <UnlockOutlined />}
										<span>{isLocked ? 'Kept' : 'Random'}</span>
									</button>
								</li>
							);
						})
					}
				</ul>
			</div>
		</Sheet>
	);
};
