import { Button, Drawer, Flex } from 'antd';
import { CloseOutlined, InfoCircleOutlined } from '@ant-design/icons';
import { Characteristic } from '@/enums/characteristic';
import { Characteristics } from '@/components/pages/heroes/hero-edit/class-section/class-section';
import { EditPart } from '@/components/panels/new-ui/hero-edit/edit-part';
import { EditStatus } from '@/components/panels/new-ui/hero-edit/edit-marks';
import { FeatureData } from '@/models/feature';
import { FeatureList } from '@/components/panels/new-ui/hero-edit/element-flow';
import { FeatureLogic } from '@/logic/feature-logic';
import { Field } from '@/components/controls/field/field';
import { Format } from '@/utils/format';
import { Hero } from '@/models/hero';
import { HeroClass } from '@/models/class';
import { HeroLogic } from '@/logic/hero-logic';
import { Markdown } from '@/components/controls/markdown/markdown';
import { Modal } from '@/components/modals/modal/modal';
import { NumberSpin } from '@/components/controls/number-spin/number-spin';
import { PanelMode } from '@/enums/panel-mode';
import { Sourcebook } from '@/models/sourcebook';
import { SubClass } from '@/models/subclass';
import { SubClassSelectModal } from '@/components/modals/select/subclass-select/subclass-select-modal';
import { SubclassPanel } from '@/components/panels/elements/subclass-panel/subclass-panel';
import { TutorialMode } from '@/enums/tutorial-mode';
import { useOptions } from '@/contexts/data-context';
import { useState } from 'react';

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
							<Field style={{ flex: '1 1 0' }} label={sc.name} value={sc.description} />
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
						<div className='nu-flow-eyebrow'>Level</div>
						<NumberSpin
							value={heroClass.level}
							min={1}
							max={heroClass.featuresByLevel.length}
							onChange={props.setLevel}
						/>
						<Field label='XP' value={hero.state.xp} />
						{
							HeroLogic.canLevelUp(hero, appOptions) ?
								<Button className='status-warning' onClick={() => props.setLevel(level + 1)}>
									Advance to level {level + 1}
								</Button>
								: null
						}
					</div>
					<div className='nu-class-characteristics'>
						<Characteristics
							heroClass={heroClass}
							selectPrimaryCharacteristics={props.setPrimaryCharacteristics}
							selectCharacteristics={props.setCharacteristics}
						/>
					</div>
					{renderSubclasses()}
					<Markdown text={heroClass.description} />
				</div>
			</EditPart>
			{levels.map(renderLevel)}
			<Drawer open={subclassSelectorOpen} onClose={() => setSubclassSelectorOpen(false)} closeIcon={null} size={500}>
				<SubClassSelectModal
					heroClass={heroClass}
					sourcebooks={sourcebooks}
					onSelect={sc => {
						setSubclassSelectorOpen(false);
						props.addSubclass(sc);
					}}
					onClose={() => setSubclassSelectorOpen(false)}
				/>
			</Drawer>
			<Drawer open={!!selectedSubClass} onClose={() => setSelectedSubClass(null)} closeIcon={null} size={500}>
				<Modal
					content={selectedSubClass ? <SubclassPanel subclass={selectedSubClass} sourcebooks={sourcebooks} mode={PanelMode.Full} /> : null}
					onClose={() => setSelectedSubClass(null)}
				/>
			</Drawer>
		</>
	);
};
