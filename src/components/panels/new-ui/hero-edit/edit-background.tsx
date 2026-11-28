import { Button, Drawer, Space } from 'antd';
import { CultureData, EnvironmentData, OrganizationData, UpbringingData } from '@/data/culture-data';
import { ElementFlow, FlowBlock } from '@/components/panels/new-ui/hero-edit/element-flow';
import { Culture } from '@/models/culture';
import { EditPart } from '@/components/panels/new-ui/hero-edit/edit-part';
import { EditStatus } from '@/components/panels/new-ui/hero-edit/edit-marks';
import { Element } from '@/models/element';
import { ElementSelectModal } from '@/components/modals/select/element-select/element-select-modal';
import { FeatureData } from '@/models/feature';
import { FeatureLogic } from '@/logic/feature-logic';
import { FeatureSelectModal } from '@/components/modals/select/feature-select/feature-select-modal';
import { Hero } from '@/models/hero';
import { Markdown } from '@/components/controls/markdown/markdown';
import { NameSuggestions } from '@/components/panels/name-suggestions/name-suggestions';
import { PickPrompt } from '@/components/panels/new-ui/hero-edit/pick-prompt';
import { PickerGroup } from '@/components/panels/new-ui/hero-edit/element-picker';
import { Sourcebook } from '@/models/sourcebook';
import { TextInput } from '@/components/controls/text-input/text-input';
import { TutorialMode } from '@/enums/tutorial-mode';
import { Utils } from '@/utils/utils';
import { useState } from 'react';

import './edit-background.scss';

const CULTURE_TEXT = 'Choose or create your hero\'s culture: the community that raised you. It gives you a language and skills.';
const CAREER_TEXT = 'What you did for a living before you became a hero. It gives you skills, a perk, and an inciting incident.';

// A pick shown in a block, with its name and a way to take it off
const PickedRow = (props: { name: string, onRemove: () => void }) => {
	return (
		<div className='nu-flow-picked'>
			<span className='nu-flow-picked-name'>{props.name}</span>
			<Button type='text' onClick={props.onRemove}>Remove</Button>
		</div>
	);
};

interface Props {
	hero: Hero;
	sourcebooks: Sourcebook[];
	// Each part's status, and the lists its prompt draws from
	cultureStatus: EditStatus;
	careerStatus: EditStatus;
	cultureGroups: PickerGroup[];
	careerGroups: PickerGroup[];
	// Opens the part's dialog to change the pick
	onChangeCulture: () => void;
	onChangeCareer: () => void;
	setEnvironment: (id: string | null) => void;
	setOrganization: (id: string | null) => void;
	setUpbringing: (id: string | null) => void;
	setCultureName: (value: string) => void;
	setIncitingIncident: (value: Element | null) => void;
	setFeatureData: (featureID: string, data: FeatureData) => void;
}

/**
 * The Background section's two parts, Culture then Career. Each is a heading and its pick, or a prompt to choose one.
 */
export const BackgroundParts = (props: Props) => {
	const { hero, sourcebooks } = props;
	const level = hero.class?.level || 1;
	const [ showEnvironment, setShowEnvironment ] = useState<boolean>(false);
	const [ showOrganization, setShowOrganization ] = useState<boolean>(false);
	const [ showUpbringing, setShowUpbringing ] = useState<boolean>(false);
	const [ showIncitingIncidents, setShowIncitingIncidents ] = useState<boolean>(false);

	// The bespoke culture's name and its three choices, each a block with its own mark
	const renderBespoke = (culture: Culture) => (
		<>
			<FlowBlock title='Name' done={!!culture.name}>
				<Space.Compact style={{ width: '100%' }}>
					<TextInput
						status={culture.name === '' ? 'warning' : ''}
						placeholder='Name'
						allowClear={true}
						value={culture.name}
						onChange={props.setCultureName}
					/>
					<NameSuggestions onSelect={props.setCultureName} />
				</Space.Compact>
			</FlowBlock>
			<FlowBlock title='Environment' done={!!culture.environment}>
				{
					culture.environment ?
						<PickedRow name={culture.environment.name} onRemove={() => props.setEnvironment(null)} />
						: <Button block={true} onClick={() => setShowEnvironment(true)}>Choose environment</Button>
				}
			</FlowBlock>
			<FlowBlock title='Organization' done={!!culture.organization}>
				{
					culture.organization ?
						<PickedRow name={culture.organization.name} onRemove={() => props.setOrganization(null)} />
						: <Button block={true} onClick={() => setShowOrganization(true)}>Choose organization</Button>
				}
			</FlowBlock>
			<FlowBlock title='Upbringing' done={!!culture.upbringing}>
				{
					culture.upbringing ?
						<PickedRow name={culture.upbringing.name} onRemove={() => props.setUpbringing(null)} />
						: <Button block={true} onClick={() => setShowUpbringing(true)}>Choose upbringing</Button>
				}
			</FlowBlock>
		</>
	);

	const culture = hero.culture;
	const cultureFeatures = culture ? FeatureLogic.getFeaturesFromCulture(culture, level, TutorialMode.Complete).map(f => f.feature) : [];
	const career = hero.career;
	const careerFeatures = career ? FeatureLogic.getFeaturesFromCareer(career, level, TutorialMode.Complete).map(f => f.feature) : [];
	const incident = career?.incitingIncidents.selected;

	return (
		<>
			<EditPart
				id='nu-part-culture'
				label='Culture'
				pick={culture ? culture.name || 'Unnamed Culture' : undefined}
				status={props.cultureStatus}
				onChange={culture ? props.onChangeCulture : undefined}
			>
				{
					culture ?
						<ElementFlow
							description={culture.description}
							features={cultureFeatures}
							hero={hero}
							sourcebooks={sourcebooks}
							setFeatureData={props.setFeatureData}
							extra={culture.id === CultureData.bespoke.id ? renderBespoke(culture) : undefined}
						/>
						: <PickPrompt label='Culture' text={CULTURE_TEXT} chooseLabel='Choose a culture' groups={props.cultureGroups} />
				}
			</EditPart>
			<EditPart
				id='nu-part-career'
				label='Career'
				pick={career?.name}
				status={props.careerStatus}
				onChange={career ? props.onChangeCareer : undefined}
			>
				{
					career ?
						<ElementFlow
							description={career.description}
							features={careerFeatures}
							hero={hero}
							sourcebooks={sourcebooks}
							setFeatureData={props.setFeatureData}
							extra={
								<FlowBlock title='Inciting incident' done={!!incident}>
									{
										incident ?
											<div className='nu-flow-picked-block'>
												<div className='nu-flow-picked'>
													<span className='nu-flow-picked-name'>{incident.name}</span>
													<Button type='text' onClick={() => props.setIncitingIncident(null)}>Remove</Button>
												</div>
												<Markdown text={incident.description} />
											</div>
											: <Button block={true} onClick={() => setShowIncitingIncidents(true)}>Choose an inciting incident</Button>
									}
								</FlowBlock>
							}
						/>
						: <PickPrompt label='Career' text={CAREER_TEXT} chooseLabel='Choose a career' groups={props.careerGroups} />
				}
			</EditPart>
			<Drawer open={showEnvironment} onClose={() => setShowEnvironment(false)} closeIcon={null} size={500}>
				<FeatureSelectModal
					features={EnvironmentData.getEnvironments().map(f => ({ feature: f, value: 1 }))}
					sourcebooks={sourcebooks}
					onSelect={f => {
						setShowEnvironment(false);
						props.setEnvironment(f.id);
					}}
					onClose={() => setShowEnvironment(false)}
				/>
			</Drawer>
			<Drawer open={showOrganization} onClose={() => setShowOrganization(false)} closeIcon={null} size={500}>
				<FeatureSelectModal
					features={OrganizationData.getOrganizations().map(f => ({ feature: f, value: 1 }))}
					sourcebooks={sourcebooks}
					onSelect={f => {
						setShowOrganization(false);
						props.setOrganization(f.id);
					}}
					onClose={() => setShowOrganization(false)}
				/>
			</Drawer>
			<Drawer open={showUpbringing} onClose={() => setShowUpbringing(false)} closeIcon={null} size={500}>
				<FeatureSelectModal
					features={UpbringingData.getUpbringings().map(f => ({ feature: f, value: 1 }))}
					sourcebooks={sourcebooks}
					onSelect={f => {
						setShowUpbringing(false);
						props.setUpbringing(f.id);
					}}
					onClose={() => setShowUpbringing(false)}
				/>
			</Drawer>
			<Drawer open={showIncitingIncidents} onClose={() => setShowIncitingIncidents(false)} closeIcon={null} size={500}>
				<ElementSelectModal
					elements={hero.career ? hero.career.incitingIncidents.options : []}
					onSelect={e => {
						setShowIncitingIncidents(false);
						props.setIncitingIncident(Utils.copy(e));
					}}
					onClose={() => setShowIncitingIncidents(false)}
				/>
			</Drawer>
		</>
	);
};
