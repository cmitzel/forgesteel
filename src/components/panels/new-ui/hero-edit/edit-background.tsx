import { Button, Input, Space } from 'antd';
import { CultureData, EnvironmentData, OrganizationData, UpbringingData } from '@/data/culture-data';
import { ElementFlow, FlowBlock } from '@/components/panels/new-ui/hero-edit/element-flow';
import { Feature, FeatureData } from '@/models/feature';
import { PickDialog, PickPrompt } from '@/components/panels/new-ui/hero-edit/pick-prompt';
import { PickerGroup, summarise } from '@/components/panels/new-ui/hero-edit/element-picker';
import { Culture } from '@/models/culture';
import { EditPart } from '@/components/panels/new-ui/hero-edit/edit-part';
import { EditStatus } from '@/components/panels/new-ui/hero-edit/edit-marks';
import { Element } from '@/models/element';
import { ElementView } from '@/components/panels/new-ui/elements/element-view/element-view';
import { FeatureCard } from '@/components/panels/new-ui/elements/feature-card/feature-card';
import { FeatureLogic } from '@/logic/feature-logic';
import { Hero } from '@/models/hero';
import { Markdown } from '@/components/controls/markdown/markdown';
import { NameSuggest } from '@/components/panels/new-ui/hero-edit/name-suggest';
import { PickedRow } from '@/components/panels/new-ui/elements/choice-control/picked-row';
import { Sourcebook } from '@/models/sourcebook';
import { TutorialMode } from '@/enums/tutorial-mode';
import { Utils } from '@/utils/utils';
import { useState } from 'react';

const CULTURE_TEXT = 'Choose or create your hero\'s culture: the community that raised you. It gives you a language and skills.';
const CAREER_TEXT = 'What you did for a living before you became a hero. It gives you skills, a perk, and an inciting incident.';

type BackgroundPick = 'environment' | 'organization' | 'upbringing' | 'incident';

const PICK_TITLES: Record<BackgroundPick, string> = {
	environment: 'Choose environment',
	organization: 'Choose organization',
	upbringing: 'Choose upbringing',
	incident: 'Choose an inciting incident'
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
	// The background pick whose dialog is open
	const [ pick, setPick ] = useState<BackgroundPick | null>(null);

	// A culture aspect (environment, organization, upbringing) as a picker row, previewed as its feature card
	const featureItem = (feature: Feature, kind: string, choose: (id: string) => void) => ({
		id: feature.id,
		element: feature,
		kind: kind,
		name: feature.name,
		summary: summarise(feature.description),
		preview: <FeatureCard feature={feature} hero={hero} sourcebooks={sourcebooks} />,
		onChoose: () => choose(feature.id)
	});

	// The current pick, which the picker shows as picked
	const getPickedIDs = (key: BackgroundPick): string[] => {
		const current = {
			environment: hero.culture?.environment,
			organization: hero.culture?.organization,
			upbringing: hero.culture?.upbringing,
			incident: hero.career?.incitingIncidents.selected
		}[key];
		return current ? [ current.id ] : [];
	};

	const getPickGroups = (key: BackgroundPick): PickerGroup[] => {
		switch (key) {
			case 'environment':
				return [ { items: EnvironmentData.getEnvironments().map(f => featureItem(f, 'Environment', props.setEnvironment)) } ];
			case 'organization':
				return [ { items: OrganizationData.getOrganizations().map(f => featureItem(f, 'Organization', props.setOrganization)) } ];
			case 'upbringing':
				return [ { items: UpbringingData.getUpbringings().map(f => featureItem(f, 'Upbringing', props.setUpbringing)) } ];
			case 'incident':
				return [ {
					items: (hero.career ? hero.career.incitingIncidents.options : []).map(e => ({
						id: e.id,
						element: e,
						kind: 'Inciting Incident',
						name: e.name,
						summary: summarise(e.description),
						preview: <ElementView target={{ kind: 'other', element: e, label: 'Inciting incident' }} hero={hero} sourcebooks={sourcebooks} showName={true} />,
						onChoose: () => props.setIncitingIncident(Utils.copy(e))
					}))
				} ];
		}
	};

	// The bespoke culture's name and its three choices, each a block with its own mark
	const renderBespoke = (culture: Culture) => (
		<>
			<FlowBlock title='Name' done={!!culture.name}>
				<Space.Compact style={{ width: '100%' }}>
					<Input
						status={culture.name === '' ? 'warning' : ''}
						placeholder='Name'
						allowClear={true}
						value={culture.name}
						onChange={e => props.setCultureName(e.target.value)}
					/>
					<NameSuggest onSelect={props.setCultureName} />
				</Space.Compact>
			</FlowBlock>
			<FlowBlock title='Environment' done={!!culture.environment}>
				{
					culture.environment ?
						<PickedRow name={culture.environment.name} text={culture.environment.name} onChange={() => setPick('environment')} onRemove={() => props.setEnvironment(null)} />
						: <Button block={true} onClick={() => setPick('environment')}>Choose environment</Button>
				}
			</FlowBlock>
			<FlowBlock title='Organization' done={!!culture.organization}>
				{
					culture.organization ?
						<PickedRow name={culture.organization.name} text={culture.organization.name} onChange={() => setPick('organization')} onRemove={() => props.setOrganization(null)} />
						: <Button block={true} onClick={() => setPick('organization')}>Choose organization</Button>
				}
			</FlowBlock>
			<FlowBlock title='Upbringing' done={!!culture.upbringing}>
				{
					culture.upbringing ?
						<PickedRow name={culture.upbringing.name} text={culture.upbringing.name} onChange={() => setPick('upbringing')} onRemove={() => props.setUpbringing(null)} />
						: <Button block={true} onClick={() => setPick('upbringing')}>Choose upbringing</Button>
				}
			</FlowBlock>
		</>
	);

	const culture = hero.culture;
	const cultureFeatures = culture ? FeatureLogic.withoutNested(FeatureLogic.getFeaturesFromCulture(culture, level, TutorialMode.Complete), level, TutorialMode.Complete).map(f => f.feature) : [];
	const career = hero.career;
	const careerFeatures = career ? FeatureLogic.withoutNested(FeatureLogic.getFeaturesFromCareer(career, level, TutorialMode.Complete), level, TutorialMode.Complete).map(f => f.feature) : [];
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
											<PickedRow name={incident.name} text={incident.name} onChange={() => setPick('incident')} onRemove={() => props.setIncitingIncident(null)}>
												<Markdown text={incident.description} />
											</PickedRow>
											: <Button block={true} onClick={() => setPick('incident')}>Choose an inciting incident</Button>
									}
								</FlowBlock>
							}
						/>
						: <PickPrompt label='Career' text={CAREER_TEXT} chooseLabel='Choose a career' groups={props.careerGroups} />
				}
			</EditPart>
			<PickDialog open={!!pick} title={pick ? PICK_TITLES[pick] : ''} groups={pick ? getPickGroups(pick) : []} pickedIDs={pick ? getPickedIDs(pick) : []} onClose={() => setPick(null)} />
		</>
	);
};
