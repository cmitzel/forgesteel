import { ElementSheet, ElementView } from '@/components/panels/new-ui/elements/element-view/element-view';
import { PickerGroup, PickerItem, summarise } from '@/components/panels/new-ui/hero-edit/element-picker';
import { Button } from 'antd';
import { Characteristic } from '@/enums/characteristic';
import { Collections } from '@/utils/collections';
import { EditCharacteristics } from '@/components/panels/new-ui/hero-edit/edit-characteristics';
import { EditPart } from '@/components/panels/new-ui/hero-edit/edit-part';
import { EditStatus } from '@/components/panels/new-ui/hero-edit/edit-marks';
import { FeatureData } from '@/models/feature';
import { FeatureList } from '@/components/panels/new-ui/hero-edit/element-flow';
import { FeatureLogic } from '@/logic/feature-logic';
import { Format } from '@/utils/format';
import { Hero } from '@/models/hero';
import { HeroClass } from '@/models/class';
import { HeroLogic } from '@/logic/hero-logic';
import { Markdown } from '@/components/controls/markdown/markdown';
import { PickDialog } from '@/components/panels/new-ui/hero-edit/pick-prompt';
import { PickedRow } from '@/components/panels/new-ui/elements/choice-control/picked-row';
import { Sourcebook } from '@/models/sourcebook';
import { SourcebookLogic } from '@/logic/sourcebook-logic';
import { Stepper } from '@/components/controls/new-ui/stepper/stepper';
import { SubClass } from '@/models/subclass';
import { TutorialMode } from '@/enums/tutorial-mode';
import { useOptions } from '@/contexts/data-context';
import { useState } from 'react';

interface Props {
	hero: Hero;
	sourcebooks: Sourcebook[];
	// 'class-basics' and 'level-N' keys, from the page
	getStatus: (key: string) => EditStatus;
	setLevel: (level: number) => void;
	// With primary, the class's primary characteristics are set in the same change
	setCharacteristics: (array: { characteristic: Characteristic, value: number }[], primary?: Characteristic[]) => void;
	addSubclass: (subclass: SubClass) => void;
	removeSubclass: (subclassID: string) => void;
	replaceSubclass: (subclassID: string, subclass: SubClass) => void;
	setFeatureData: (featureID: string, data: FeatureData) => void;
}

/**
 * The Class section's parts: the class's level, characteristics, subclasses and description, then a part for each level's features.
 * Levels below the hero's level with nothing open start collapsed; the rest, and any with a choice open, start expanded.
 */
export const ClassParts = (props: Props) => {
	const { hero, sourcebooks } = props;
	const appOptions = useOptions();
	const [ selectedSubClass, setSelectedSubClass ] = useState<SubClass | null>(null);
	const [ subclassSelectorOpen, setSubclassSelectorOpen ] = useState<boolean>(false);
	// A chosen subclass being changed for another
	const [ replacingSubclass, setReplacingSubclass ] = useState<string | null>(null);
	// Levels the reader has opened or closed, by level
	const [ expanded, setExpanded ] = useState<Record<number, boolean>>({});

	const heroClass: HeroClass | null = hero.class;
	if (!heroClass) {
		return null;
	}

	const level = heroClass.level;
	// Each feature once, as written; picks show inside their choice
	const features = FeatureLogic.withoutNested(FeatureLogic.getFeaturesFromClass(heroClass, level, TutorialMode.Complete), level, TutorialMode.Complete);
	const levels = Array.from({ length: level }, (_, n) => n + 1).filter(n => features.some(f => f.level === n));

	// The subclasses to choose from: this class's first, then homebrew with no class, then other classes' (against the rules)
	const getSubclassGroups = (): PickerGroup[] => {
		const item = (sc: SubClass): PickerItem => ({
			id: sc.id,
			element: sc,
			kind: 'Subclass',
			name: sc.name,
			summary: summarise(sc.description),
			preview: <ElementView target={{ kind: 'subclass', element: sc, subclassName: heroClass.subclassName }} hero={hero} sourcebooks={sourcebooks} showName={true} />,
			onChoose: () => (replacingSubclass ? props.replaceSubclass(replacingSubclass, sc) : props.addSubclass(sc))
		});
		const options = SourcebookLogic.getSubclassOptions(heroClass, sourcebooks);
		return [
			// The subclasses already chosen stay in the list, shown as picked
			{ items: Collections.sort([ ...options.own, ...heroClass.subclasses.filter(sc => sc.selected) ], sc => sc.name).map(item) },
			{ label: 'Homebrew subclasses', items: options.homebrew.map(item) },
			{ label: 'From other classes (usually against the rules)', items: options.other.map(item) }
		].filter(group => group.items.length > 0);
	};

	const renderSubclasses = () => {
		if (heroClass.subclassCount <= 0) {
			return null;
		}
		const chosen = heroClass.subclasses.filter(sc => sc.selected);
		return (
			<div className='nu-class-subclasses'>
				<div className='nu-flow-eyebrow'>{heroClass.subclassName}</div>
				<div className='ds-text'>
					Choose {heroClass.subclassCount === 1 ? `${Format.startsWithVowel(heroClass.subclassName || 'subclass') ? 'an' : 'a'} ${heroClass.subclassName || 'subclass'}` : `${heroClass.subclassCount} ${Format.pluralize(heroClass.subclassName) || 'subclasses'}`}.
				</div>
				{
					chosen.map(sc => (
						<PickedRow
							key={sc.id}
							name={sc.name}
							text={sc.name}
							summary={summarise(sc.description)}
							onOpen={() => setSelectedSubClass(sc)}
							onChange={() => {
								setReplacingSubclass(sc.id);
								setSubclassSelectorOpen(true);
							}}
							onRemove={() => props.removeSubclass(sc.id)}
						/>
					))
				}
				{
					chosen.length < heroClass.subclassCount ?
						<Button className='status-warning' block={true} onClick={() => setSubclassSelectorOpen(true)}>
							Choose {Format.startsWithVowel(heroClass.subclassName || 'subclass') ? 'an' : 'a'} {heroClass.subclassName || 'subclass'}
						</Button>
						: null
				}
			</div>
		);
	};

	const renderLevel = (n: number) => {
		const status = props.getStatus(`level-${n}`);
		const count = features.filter(f => f.level === n).length;
		// Open choices always show, so a collapsed level has nothing to choose
		const shown = status.open > 0 || (expanded[n] ?? n >= level);
		return (
			<EditPart
				key={n}
				id={`nu-part-level-${n}`}
				label={`Level ${n}`}
				summary={shown ? undefined : `${count} ${count === 1 ? 'feature' : 'features'}`}
				status={status}
				toggle={status.open > 0 ? undefined : { expanded: shown, onToggle: () => setExpanded(e => ({ ...e, [n]: !shown })) }}
			>
				{
					shown ?
						<div className='nu-flow-body'>
							<FeatureList
								features={features.filter(f => f.level === n).map(f => f.feature)}
								hero={hero}
								sourcebooks={sourcebooks}
								setFeatureData={props.setFeatureData}
							/>
						</div>
						: null
				}
			</EditPart>
		);
	};

	return (
		<>
			<EditPart id='nu-part-class' label='Class' status={props.getStatus('class-basics')}>
				<div className='nu-flow-body'>
					<div className='nu-class-level'>
						<Stepper
							size='small'
							label='Level'
							value={heroClass.level}
							min={1}
							max={heroClass.featuresByLevel.length}
							onChange={props.setLevel}
						/>
						<span className='nu-class-xp'>XP <b>{hero.state.xp}</b></span>
						{
							HeroLogic.canLevelUp(hero, appOptions) ?
								<Button className='status-warning' onClick={() => props.setLevel(level + 1)}>
									Advance to level {level + 1}
								</Button>
								: null
						}
					</div>
					<div className='nu-class-characteristics'>
						<EditCharacteristics heroClass={heroClass} setCharacteristics={props.setCharacteristics} />
					</div>
					{renderSubclasses()}
					<Markdown className='nu-flow-description' text={heroClass.description} />
				</div>
			</EditPart>
			{levels.map(renderLevel)}
			<PickDialog
				open={subclassSelectorOpen}
				title={`Choose ${Format.startsWithVowel(heroClass.subclassName || 'subclass') ? 'an' : 'a'} ${heroClass.subclassName || 'subclass'}`}
				groups={getSubclassGroups()}
				pickedIDs={heroClass.subclasses.filter(sc => sc.selected).map(sc => sc.id)}
				onClose={() => {
					setSubclassSelectorOpen(false);
					setReplacingSubclass(null);
				}}
			/>
			<ElementSheet
				target={selectedSubClass ? { kind: 'subclass', element: selectedSubClass, subclassName: heroClass.subclassName } : null}
				hero={hero}
				sourcebooks={sourcebooks}
				onClose={() => setSelectedSubClass(null)}
			/>
		</>
	);
};
