import { HeroLogic, RandomizeCategory } from '@/logic/hero-logic';
import { LockOutlined, UnlockOutlined } from '@ant-design/icons';
import { useEffect, useMemo, useState } from 'react';
import { Button } from 'antd';
import { Hero } from '@/models/hero';
import { Sheet } from '@/components/controls/new-ui/sheet/sheet';
import { Sourcebook } from '@/models/sourcebook';

import './edit-randomize.scss';

interface Props {
	open: boolean;
	hero: Hero;
	sourcebooks: Sourcebook[];
	// The parts kept, and the made choices to make again
	onRandomize: (locked: RandomizeCategory[], rerollChoiceIDs: string[]) => void;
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
	// Made choices start Kept; these are the ones set to Random
	const [ reroll, setReroll ] = useState<string[]>([]);
	const choices = useMemo(
		() => (props.open ? HeroLogic.getRandomizableChoices(props.hero, props.sourcebooks) : []),
		[ props.open, props.hero, props.sourcebooks ]
	);

	// Each time it opens, the locks start from what the hero has
	useEffect(() => {
		if (props.open) {
			setLocked(getDefaultLocks(props.hero));
			setReroll([]);
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ props.open ]);

	const toggle = (category: RandomizeCategory) => {
		setLocked(locked.includes(category) ? locked.filter(c => c !== category) : [ ...locked, category ]);
	};

	const classOpen = !locked.includes('class');
	const choicesOpen = !locked.includes('choices');
	// A made choice from a part being drawn again goes with it, so only the others are listed
	const listed = choices.filter(c => !c.category || locked.includes(c.category));
	const listedIDs = listed.map(c => c.feature.id);
	const rerollIDs = reroll.filter(id => listedIDs.includes(id));
	const allRandom = (listed.length > 0) && listed.every(c => reroll.includes(c.feature.id));
	const toggleChoice = (id: string) => {
		setReroll(reroll.includes(id) ? reroll.filter(x => x !== id) : [ ...reroll, id ]);
	};

	const renderLock = (isLocked: boolean, label: string, onClick: () => void, disabled = false) => (
		<button
			type='button'
			className='nu-randomize-lock'
			aria-pressed={isLocked}
			aria-label={`${isLocked ? 'Unlock' : 'Lock'} ${label}`}
			disabled={disabled}
			onClick={onClick}
		>
			{isLocked ? <LockOutlined /> : <UnlockOutlined />}
			<span>{isLocked ? 'Kept' : 'Random'}</span>
		</button>
	);
	const anyOpen = getRows(props.hero).some(row => !locked.includes(row.category));

	const getNote = (category: RandomizeCategory, value: string | null) => {
		if ((category === 'characteristics') && classOpen) {
			return 'Drawn with the new class';
		}
		if (category === 'choices') {
			return choicesOpen ? 'Open ones, and any set to Random below' : 'Open ones stay open';
		}
		return value ?? 'Not chosen';
	};

	return (
		<Sheet
			open={props.open}
			onClose={props.onClose}
			title='Randomize'
			foot={
				<Button type='primary' block={true} disabled={!anyOpen} onClick={() => { props.onRandomize(locked, choicesOpen ? rerollIDs : []); props.onClose(); }}>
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
									{renderLock(isLocked, row.label, () => toggle(row.category), forced)}
								</li>
							);
						})
					}
				</ul>
				{
					// Each choice already made, from the parts being kept: Kept, or made again
					choicesOpen && (listed.length > 0) ?
						<div className='nu-randomize-choices'>
							<div className='nu-randomize-choices-head'>
								<div className='nu-randomize-label'>Choices you've made</div>
								<button
									type='button'
									className='nu-randomize-all'
									onClick={() => setReroll(allRandom ? [] : listedIDs)}
								>
									{allRandom ? 'Keep all' : 'All random'}
								</button>
							</div>
							<ul className='nu-randomize-rows'>
								{
									listed.map(c => {
										const isLocked = !reroll.includes(c.feature.id);
										return (
											<li key={c.feature.id} className='nu-randomize-row'>
												<div className='nu-randomize-text'>
													<div className='nu-randomize-choice'>{c.feature.name}</div>
													<div className='nu-randomize-value'>{c.chosen}</div>
												</div>
												{renderLock(isLocked, c.feature.name, () => toggleChoice(c.feature.id))}
											</li>
										);
									})
								}
							</ul>
						</div>
						: null
				}
			</div>
		</Sheet>
	);
};
