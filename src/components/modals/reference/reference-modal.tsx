import { Button, Flex, Segmented, Space, Tabs } from 'antd';
import { AbilityPanel } from '@/components/panels/elements/ability-panel/ability-panel';
import { ConditionLogic } from '@/logic/condition-logic';
import { Empty } from '@/components/controls/empty/empty';
import { Field } from '@/components/controls/field/field';
import { HeaderText } from '@/components/controls/header-text/header-text';
import { Hero } from '@/models/hero';
import { HeroLogic } from '@/logic/hero-logic';
import { Markdown } from '@/components/controls/markdown/markdown';
import { Modal } from '@/components/modals/modal/modal';
import { PanelMode } from '@/enums/panel-mode';
import { ReferenceLogic } from '@/logic/reference-logic';
import { RollModifierPanel } from '@/components/panels/roll-modifier-panel/roll-modifier-panel';
import { RulesPage } from '@/enums/rules-page';
import { SearchBox } from '@/components/controls/text-input/text-input';
import { SelectablePanel } from '@/components/controls/selectable-panel/selectable-panel';
import { Sourcebook } from '@/models/sourcebook';
import { SourcebookLogic } from '@/logic/sourcebook-logic';
import { useState } from 'react';

import './reference-modal.scss';

interface Props {
	hero: Hero | null;
	sourcebooks: Sourcebook[];
	startPage?: RulesPage;
	onClose: () => void;
}

export const ReferenceModal = (props: Props) => {
	const [ page, setPage ] = useState<string>(props.startPage || RulesPage.Rules);
	const [ searchTerm, setSearchTerm ] = useState<string>('');
	const [ selectedRule, setSelectedRule ] = useState<string>('');

	const sourcebooks = props.hero ? props.sourcebooks.filter(sb => props.hero!.sourcebookIDs.includes(sb.id)) : props.sourcebooks;

	const getRulesSection = () => {
		const rules = ReferenceLogic.rules;

		const filteredRules = ReferenceLogic.getRules(searchTerm).map(r => r.label);

		const rule = rules.find(r => r.label === selectedRule);

		return (
			<>
				<SearchBox style={{ marginTop: '20px' }} searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
				<Flex gap={20} style={{ flex: '1 1 0', overflowY: 'hidden' }}>
					<Space orientation='vertical' style={{ flex: '0 0 180px', marginTop: '20px', overflowY: 'auto' }}>
						{
							filteredRules.length > 0 ?
								filteredRules.map((r, n) => (
									<Button key={n} block={true} onClick={() => setSelectedRule(r)}>
										{r}
									</Button>
								))
								:
								<Empty text='No topics' />
						}
					</Space>
					{
						rule ?
							<div style={{ flex: '1 1 0', overflowY: 'auto' }}>
								<HeaderText>{rule.label}</HeaderText>
								<Markdown text={rule.content} />
							</div>
							:
							<Flex style={{ flex: '1 1 0' }} justify='center'>
								<Empty text='Select a topic from the list' />
							</Flex>
					}
				</Flex>
			</>
		);
	};

	const getConditionsSection = () => {
		return (
			<div style={{ paddingBottom: '20px' }}>
				{
					ReferenceLogic.conditions.map(ct => (
						<div key={ct}>
							<HeaderText>{ct}</HeaderText>
							<Markdown text={ConditionLogic.getDescription(ct)} />
						</div>
					))
				}
			</div>
		);
	};

	const getSkillsSection = () => {
		const allSkills = SourcebookLogic.getSkills(sourcebooks);
		const skillNames = props.hero ? HeroLogic.getSkills(props.hero, sourcebooks).map(s => s.name) : [];
		// Collected once; this page renders every skill in the game, and getFeatures walks the whole hero
		const modifiersFor = ReferenceLogic.getSkillModifiers(props.hero);

		return (
			<div>
				{
					ReferenceLogic.skillLists.map((sl, n1) => (
						<div key={n1}>
							<HeaderText>{sl}</HeaderText>
							<Space orientation='vertical' style={{ paddingBottom: '20px', width: '100%' }}>
								{
									allSkills
										.filter(s => s.list === sl)
										.map((s, n2) => (
											<div key={n2}>
												<Field
													highlight={skillNames.includes(s.name)}
													label={s.name}
													value={s.description}
												/>
												{modifiersFor(s).map(f => <RollModifierPanel key={f.id} modifier={f} />)}
											</div>
										))
								}
							</Space>
						</div>
					))
				}
			</div>
		);
	};

	const getLanguagesSection = () => {
		const allLanguages = SourcebookLogic.getLanguages(sourcebooks);
		const languageNames = props.hero ? HeroLogic.getLanguages(props.hero, sourcebooks).map(l => l.name) : [];

		return (
			<div>
				{
					ReferenceLogic.languageTypes.map((type, n1) => (
						<div key={n1}>
							<HeaderText>{type} Languages</HeaderText>
							<Space orientation='vertical' style={{ paddingBottom: '20px', width: '100%' }}>
								{
									allLanguages
										.filter(l => l.type === type)
										.map((l, n2) => (
											<div key={n2}>
												<Field
													highlight={languageNames.includes(l.name)}
													label={l.name}
													value={l.description}
												/>
												{
													l.related.length > 0 ?
														<div style={{ padding: '0 0 5px 10px' }}>
															Related to: {l.related.join(', ')}
														</div>
														: null
												}
											</div>
										))
								}
							</Space>
						</div>
					))
				}
			</div>
		);
	};

	const getAbilitiesSection = () => {
		return (
			<Tabs
				items={ReferenceLogic.getStandardAbilities().map(group => ({
					key: group.key,
					label: group.label,
					children:
						<Space orientation='vertical' style={{ paddingBottom: '20px', width: '100%' }}>
							{group.abilities.map(a => <SelectablePanel key={a.id}><AbilityPanel ability={a} hero={props.hero || undefined} mode={PanelMode.Full} /></SelectablePanel>)}
						</Space>
				}))}
			/>
		);
	};

	const getContent = () => {
		switch (page) {
			case RulesPage.Rules:
				return getRulesSection();
			case RulesPage.Conditions:
				return getConditionsSection();
			case RulesPage.Skills:
				return getSkillsSection();
			case RulesPage.Languages:
				return getLanguagesSection();
			case RulesPage.Abilities:
				return getAbilitiesSection();
		}
	};

	return (
		<Modal
			toolbar={
				<div style={{ width: '100%', textAlign: 'center' }}>
					<Segmented
						name='tabs'
						options={[ RulesPage.Rules, RulesPage.Conditions, RulesPage.Skills, RulesPage.Languages, RulesPage.Abilities ]}
						value={page}
						onChange={setPage}
					/>
				</div>
			}
			content={
				<div className='reference-modal'>
					{getContent()}
				</div>
			}
			onClose={props.onClose}
		/>
	);
};
