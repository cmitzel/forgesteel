import { ChoiceAssignmentLogic, ChoiceItem, ChoicePool, ChoiceSlot } from '@/logic/choice-assignment-logic';
import { Flex, Space, Tag } from 'antd';
import { CheckIcon } from '@/components/controls/check-icon/check-icon';
import { Empty } from '@/components/controls/empty/empty';
import { FactoryLogic } from '@/logic/factory-logic';
import { FeatureConfigPanel } from '@/components/panels/feature-config-panel/feature-config-panel';
import { FeatureData } from '@/models/feature';
import { FeatureLogic } from '@/logic/feature-logic';
import { FeatureType } from '@/enums/feature-type';
import { HeaderText } from '@/components/controls/header-text/header-text';
import { Hero } from '@/models/hero';
import { HeroLogic } from '@/logic/hero-logic';
import { SelectablePanel } from '@/components/controls/selectable-panel/selectable-panel';
import { Sourcebook } from '@/models/sourcebook';
import { Toggle } from '@/components/controls/toggle/toggle';
import { useState } from 'react';

import './skills-languages-section.scss';

interface Props {
	hero: Hero;
	sourcebooks: Sourcebook[];
	setFeaturesData: (updates: { featureID: string, data: FeatureData }[]) => void;
	setFeatureData: (featureID: string, data: FeatureData) => void;
}

export const SkillsLanguagesSection = (props: Props) => {
	const [ advanced, setAdvanced ] = useState<boolean>(false);

	const features = HeroLogic.getFeatures(props.hero);
	const skillPool = ChoiceAssignmentLogic.getSkillPool(props.hero, props.sourcebooks);
	const languagePool = ChoiceAssignmentLogic.getLanguagePool(props.hero, props.sourcebooks);

	const applySelections = (pool: ChoicePool, selections: Record<string, string[]>) => {
		const updates = ChoiceAssignmentLogic.getUpdates(pool, selections);
		if (updates.length > 0) {
			props.setFeaturesData(updates);
		}
	};

	let content;

	if (advanced) {
		const allFeatures = features.map(f => f.feature);
		const advancedLanguages = allFeatures
			.filter(f => f.type === FeatureType.LanguageChoice)
			.map(f => FactoryLogic.feature.createLanguageChoice({
				id: f.id,
				name: f.name || 'Language',
				options: [ ...f.data.options ],
				allowedTypes: [ ...f.data.allowedTypes ],
				count: f.data.count,
				selected: [ ...f.data.selected ]
			}));
		const advancedSkills = allFeatures
			.filter(f => f.type === FeatureType.SkillChoice)
			.map(f => FactoryLogic.feature.createSkillChoice({
				id: f.id,
				name: 'Skill',
				options: [ ...f.data.options ],
				listOptions: [ ...f.data.listOptions ],
				count: f.data.count,
				selected: [ ...f.data.selected ]
			}));
		const languagesDone = advancedLanguages.every(f => FeatureLogic.isChosen(f, props.hero, props.sourcebooks));
		const skillsDone = advancedSkills.every(f => FeatureLogic.isChosen(f, props.hero, props.sourcebooks));

		content = (
			<div className='hero-edit-content skills-languages-section'>
				<div className='hero-edit-content-column selected' id='skill-selections'>
					<HeaderText
						level={1}
						extra={
							skillsDone ? <CheckIcon state='success' /> : null
						}
					>
						Skills
					</HeaderText>
					{
						advancedSkills.map(f => (
							<FeatureConfigPanel
								key={f.id}
								feature={f}
								hero={props.hero}
								sourcebooks={props.sourcebooks}
								setData={props.setFeatureData}
							/>
						))
					}
					{advancedSkills.length === 0 ? <Empty /> : null}
				</div>
				<div className='hero-edit-content-column selected' id='language-selections'>
					<HeaderText
						level={1}
						extra={
							languagesDone ? <CheckIcon state='success' /> : null
						}
					>
						Languages
					</HeaderText>
					{
						advancedLanguages.map(f => (
							<FeatureConfigPanel
								key={f.id}
								feature={f}
								hero={props.hero}
								sourcebooks={props.sourcebooks}
								setData={props.setFeatureData}
							/>
						))
					}
					{advancedLanguages.length === 0 ? <Empty /> : null}
				</div>
			</div>
		);
	} else {
		content = (
			<div className='hero-edit-content skills-languages-section'>
				<div className='hero-edit-content-column selected' id='skill-selections'>
					<ChoiceGroups
						title='Skills'
						slots={skillPool.slots}
						slotSources={skillPool.sources}
						items={skillPool.items}
						groups={skillPool.groups}
						disabledNames={skillPool.disabled}
						knownNames={skillPool.known}
						onChange={selections => applySelections(skillPool, selections)}
					/>
				</div>
				<div className='hero-edit-content-column selected' id='language-selections'>
					<ChoiceGroups
						title='Languages'
						slots={languagePool.slots}
						slotSources={languagePool.sources}
						items={languagePool.items}
						groups={languagePool.groups}
						disabledNames={languagePool.disabled}
						knownNames={languagePool.known}
						onChange={selections => applySelections(languagePool, selections)}
					/>
				</div>
			</div>
		);
	}

	return (
		<>
			{content}
			<Toggle label='Advanced' value={advanced} onChange={setAdvanced} />
		</>
	);
};

interface ChoiceGroupsProps {
	title: string;
	slots: ChoiceSlot[];
	slotSources: Record<string, string>;
	items: ChoiceItem[];
	groups: string[];
	disabledNames: string[];
	knownNames: string[];
	onChange: (selections: Record<string, string[]>) => void;
}

const ChoiceGroups = (props: ChoiceGroupsProps) => {
	const total = props.slots.reduce((sum, s) => sum + Math.max(s.capacity, 0), 0);
	const chosen = props.slots.reduce((sum, s) => sum + s.selected.length, 0);
	const unlimited = props.slots.some(s => s.capacity === -1);
	const done = props.slots.every(s => s.capacity === -1 || s.selected.length >= s.capacity);
	const selectedNames = props.slots.flatMap(s => s.selected);

	if (props.slots.length === 0) {
		return (
			<SelectablePanel>
				<HeaderText>{props.title}</HeaderText>
				<Empty />
			</SelectablePanel>
		);
	}

	return (
		<Space orientation='vertical' style={{ width: '100%' }}>
			<HeaderText
				level={1}
				extra={
					<Space>
						{unlimited ? `${chosen} chosen` : `${chosen} of ${total}`}
						{done ? <CheckIcon state='success' /> : null}
					</Space>
				}
			>
				{props.title}
			</HeaderText>
			{
				props.groups.map(group => {
					const subset = props.items.filter(i => i.group === group);
					if (subset.length === 0) {
						return null;
					}

					return (
						<div key={group}>
							<HeaderText>{group}</HeaderText>
							<Flex gap={4} wrap={true}>
								{
									subset.map(item => {
										const known = props.knownNames.includes(item.name);
										const isSelected = selectedNames.includes(item.name);
										const placement = (known || isSelected || props.disabledNames.includes(item.name)) ?
											null
											:
											ChoiceAssignmentLogic.select(props.slots, item.name);
										const disabled = !known && !isSelected && !placement;

										return (
											<span key={item.name} title={item.description}>
												<Tag.CheckableTag
													checked={isSelected || known}
													style={disabled ? { opacity: 0.5, cursor: 'not-allowed' } : (known && !isSelected ? { cursor: 'default' } : undefined)}
													onChange={() => {
														if (disabled) {
															return;
														}
														if (isSelected) {
															props.onChange(ChoiceAssignmentLogic.deselect(props.slots, item.name));
														} else if (known) {
															return;
														} else if (placement) {
															props.onChange(placement);
														}
													}}
												>
													{item.name}
												</Tag.CheckableTag>
											</span>
										);
									})
								}
							</Flex>
						</div>
					);
				})
			}
		</Space>
	);
};
