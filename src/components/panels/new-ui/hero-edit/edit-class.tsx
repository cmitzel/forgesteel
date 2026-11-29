import { Button, Flex } from 'antd';
import { CloseOutlined, InfoCircleOutlined } from '@ant-design/icons';
import { PickerGroup, PickerItem, summarise } from '@/components/panels/new-ui/hero-edit/element-picker';
import { Characteristic } from '@/enums/characteristic';
import { EditPart } from '@/components/panels/new-ui/hero-edit/edit-part';
import { EditStatus } from '@/components/panels/new-ui/hero-edit/edit-marks';
import { FeatureCard } from '@/components/panels/new-ui/elements/feature-card/feature-card';
import { FeatureData } from '@/models/feature';
import { FeatureList } from '@/components/panels/new-ui/hero-edit/element-flow';
import { FeatureLogic } from '@/logic/feature-logic';
import { Format } from '@/utils/format';
import { Hero } from '@/models/hero';
import { HeroClass } from '@/models/class';
import { HeroLogic } from '@/logic/hero-logic';
import { Markdown } from '@/components/controls/markdown/markdown';
import { PickDialog } from '@/components/panels/new-ui/hero-edit/pick-prompt';
import { Placeholder } from '@/components/controls/new-ui/placeholder/placeholder';
import { Sheet } from '@/components/controls/new-ui/sheet/sheet';
import { Sourcebook } from '@/models/sourcebook';
import { SourcebookLogic } from '@/logic/sourcebook-logic';
import { Stepper } from '@/components/controls/new-ui/stepper/stepper';
import { SubClass } from '@/models/subclass';
import { TutorialMode } from '@/enums/tutorial-mode';
import { useOptions } from '@/contexts/data-context';
import { useState } from 'react';

// A subclass's description and its features, level by level, as cards
const SubclassPreview = (props: { subclass: SubClass, hero: Hero, sourcebooks: Sourcebook[] }) => (
	<div className='nu-pick-preview'>
		<h3 className='nu-pick-preview-name'>{props.subclass.name}</h3>
		<Markdown text={props.subclass.description} />
		{
			props.subclass.featuresByLevel
				.filter(lvl => lvl.features.length > 0)
				.map(lvl => (
					<div key={lvl.level} className='nu-pick-preview-level'>
						<div className='nu-flow-eyebrow'>Level {lvl.level}</div>
						{lvl.features.map(f => <FeatureCard key={f.id} feature={f} hero={props.hero} sourcebooks={props.sourcebooks} />)}
					</div>
				))
		}
	</div>
);

interface Props {
	hero: Hero;
	sourcebooks: Sourcebook[];
	// 'class-basics' and 'level-N' keys, from the page
	getStatus: (key: string) => EditStatus;
	setLevel: (level: number) => void;
	setPrimaryCharacteristics: (characteristics: Characteristic[]) => void;
	setCharacteristics: (array: { characteristic: Characteristic, value: number }[]) => void;
	addSubclass: (subclass: SubClass) => void;
	removeSubclass: (subclassID: string) => void;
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
	// Levels the reader has opened or closed, by level
	const [ expanded, setExpanded ] = useState<Record<number, boolean>>({});

	const heroClass: HeroClass | null = hero.class;
	if (!heroClass) {
		return null;
	}

	const level = heroClass.level;
	const features = FeatureLogic.getFeaturesFromClass(heroClass, level, TutorialMode.Complete);
	const levels = Array.from({ length: level }, (_, n) => n + 1).filter(n => features.some(f => f.level === n));

	// The subclasses to choose from: this class's first, then homebrew with no class, then other classes' (against the rules)
	const getSubclassGroups = (): PickerGroup[] => {
		const item = (sc: SubClass): PickerItem => ({
			id: sc.id,
			element: sc,
			kind: 'Subclass',
			name: sc.name,
			summary: summarise(sc.description),
			preview: <SubclassPreview subclass={sc} hero={hero} sourcebooks={sourcebooks} />,
			onChoose: () => props.addSubclass(sc)
		});
		const options = SourcebookLogic.getSubclassOptions(heroClass, sourcebooks);
		return [
			{ items: options.own.map(item) },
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
						<Flex key={sc.id} align='center'>
							<div className='nu-class-subclass'>
								<span className='nu-flow-picked-name'>{sc.name}</span>
								<span className='nu-class-subclass-text'>{summarise(sc.description)}</span>
							</div>
							<Flex vertical={true}>
								<Button style={{ flex: '0 0 auto' }} type='text' title='Info' icon={<InfoCircleOutlined />} onClick={() => setSelectedSubClass(sc)} />
								<Button style={{ flex: '0 0 auto' }} type='text' title='Remove' icon={<CloseOutlined />} onClick={() => props.removeSubclass(sc.id)} />
							</Flex>
						</Flex>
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
						<Placeholder title='Characteristics' comesWith='the new choice controls' meanwhile='settings' />
					</div>
					{renderSubclasses()}
					<Markdown text={heroClass.description} />
				</div>
			</EditPart>
			{levels.map(renderLevel)}
			<PickDialog
				open={subclassSelectorOpen}
				title={`Choose ${Format.startsWithVowel(heroClass.subclassName || 'subclass') ? 'an' : 'a'} ${heroClass.subclassName || 'subclass'}`}
				groups={getSubclassGroups()}
				onClose={() => setSubclassSelectorOpen(false)}
			/>
			<Sheet open={!!selectedSubClass} onClose={() => setSelectedSubClass(null)} title={selectedSubClass?.name}>
				{
					selectedSubClass ?
						<div className='nu-subclass-sheet'>
							<SubclassPreview subclass={selectedSubClass} hero={hero} sourcebooks={sourcebooks} />
						</div>
						: null
				}
			</Sheet>
		</>
	);
};
