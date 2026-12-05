import { Button, Checkbox, Input } from 'antd';
import { ChoiceControl, TextPreview } from '@/components/panels/new-ui/elements/choice-control/choice-control';
import { FeatureItemChoiceData, FeatureTitleChoiceData } from '@/models/feature';
import { PickerItem, summarise } from '@/components/panels/new-ui/hero-edit/element-picker';
import { ChoiceLogic } from '@/logic/choice-logic';
import { FactoryLogic } from '@/logic/factory-logic';
import { Glyph } from '@/components/controls/new-ui/glyph/glyphs';
import { GlyphIcon } from '@/components/controls/new-ui/glyph/glyph-icon';
import { Hero } from '@/models/hero';
import { HeroLogic } from '@/logic/hero-logic';
import { HeroState } from '@/models/hero-state';
import { PickDialog } from '@/components/panels/new-ui/hero-edit/pick-prompt';
import { PickedRow } from '@/components/panels/new-ui/elements/choice-control/picked-row';
import { Project } from '@/models/project';
import { ProjectLogic } from '@/logic/project-logic';
import { Sheet } from '@/components/controls/new-ui/sheet/sheet';
import { Sourcebook } from '@/models/sourcebook';
import { Stepper } from '@/components/controls/new-ui/stepper/stepper';
import { Utils } from '@/utils/utils';
import { useState } from 'react';

import './edit-possessions.scss';

interface Props {
	hero: Hero;
	sourcebooks: Sourcebook[];
	setHeroState: (changes: Partial<HeroState>) => void;
}

/**
 * The hero's titles: picked like a title choice with no limit (a title and its benefit in one go), so they use the
 * same control as the titles a feature grants.
 */
export const EditTitles = (props: Props) => {
	const feature = FactoryLogic.feature.createTitleChoice({ id: 'nu-hero-titles', name: '', count: -1 });
	feature.data.selected = props.hero.state.titles;

	return (
		<div className='nu-flow'>
			<div className='nu-options-intro'>Titles your hero has earned, each with the benefit you chose.</div>
			<ChoiceControl
				feature={feature}
				hero={props.hero}
				sourcebooks={props.sourcebooks}
				setData={(_id, data) => props.setHeroState({ titles: (data as FeatureTitleChoiceData).selected })}
			/>
		</div>
	);
};

/**
 * The hero's treasures: picked like an item choice with no limit (consumables with how many), then free notes.
 */
export const EditTreasures = (props: Props) => {
	const feature = FactoryLogic.feature.createItemChoice({ id: 'nu-hero-inventory', name: '', types: ChoiceLogic.inventoryItemTypes, count: -1 });
	feature.data.selected = props.hero.state.inventory;

	return (
		<div className='nu-flow'>
			<div className='nu-options-intro'>Trinkets, leveled treasures, consumables and artifacts. Your kit's weapons and armor are in Class.</div>
			{HeroLogic.hasTooManyLeveledItems(props.hero) ? <div className='nu-possessions-warning' role='alert'>You can only use 3 leveled items at a time.</div> : null}
			<ChoiceControl
				feature={feature}
				hero={props.hero}
				sourcebooks={props.sourcebooks}
				setData={(_id, data) => props.setHeroState({ inventory: (data as FeatureItemChoiceData).selected })}
			/>
			<div className='nu-think-notes'>
				<label className='nu-think-label' htmlFor='nu-hero-inventory-notes'>Other belongings</label>
				<Input.TextArea
					id='nu-hero-inventory-notes'
					autoSize={{ minRows: 3 }}
					value={props.hero.state.inventoryText}
					onChange={e => props.setHeroState({ inventoryText: e.target.value })}
				/>
			</div>
		</div>
	);
};

// A project glyph (glyphs.ts) as HTML, for the markdown below
const icon = (glyph: string) => `<span class="nu-glyph nu-project-icon" aria-hidden="true">${glyph}</span>`;

// A project's full text: what it is, what it needs, what it rolls, and its goal, each with the book's project glyph
const projectText = (project: Project) => [
	project.description,
	project.itemPrerequisites ? `${icon(Glyph.prerequisites)} **Item prerequisites:** ${project.itemPrerequisites}` : '',
	project.source ? `${icon(Glyph.projectSource)} **Source:** ${project.source}` : '',
	project.characteristic.length > 0 ? `${icon(Glyph.dice)} **Project roll:** ${project.characteristic.join(' or ')}` : '',
	project.goal > 0 ? `${icon(Glyph.projectGoal)} **Goal:** ${project.goal} project points` : ''
].filter(t => !!t).join('\n\n');

/**
 * The hero's downtime projects: project points to spend, then each project with its progress, and Start a project.
 */
export const EditProjects = (props: Props) => {
	const [ open, setOpen ] = useState<boolean>(false);
	const [ viewID, setViewID ] = useState<string | null>(null);
	const projects = props.hero.state.projects;
	const viewed = projects.find(p => p.id === viewID) ?? null;

	const setProjects = (list: Project[]) => props.setHeroState({ projects: list });
	const change = (project: Project) => setProjects(projects.map(p => (p.id === project.id ? project : p)));
	const progressOf = (project: Project) => project.progress ?? FactoryLogic.createProjectProgress();
	const setProgress = (project: Project, changes: Partial<Project['progress'] & object>) => change({ ...Utils.copy(project), progress: { ...progressOf(project), ...changes } });

	const items: PickerItem[] = ChoiceLogic.getProjectOptions(props.sourcebooks).map(p => ({
		id: p.id,
		name: p.name,
		summary: summarise(p.description),
		element: p,
		kind: 'Project',
		preview: <TextPreview name={p.name} description={projectText(p)} meta={p.isCustom ? 'Custom project' : 'Downtime project'} />,
		// Its own copy, so the same project can run twice
		onChoose: () => setProjects([ ...projects, { ...Utils.copy(p), id: Utils.guid(), progress: FactoryLogic.createProjectProgress() } ])
	}));

	const total = HeroLogic.getProjectPoints(props.hero);

	return (
		<div className='nu-flow'>
			<div className='nu-possessions-points'>
				<Stepper size='small' label='Project points' value={props.hero.state.projectPoints} min={0} onChange={value => props.setHeroState({ projectPoints: value })} />
				{total !== props.hero.state.projectPoints ? <span className='nu-possessions-note'>{total} with bonuses</span> : null}
			</div>
			{
				projects.map(project => (
					<PickedRow
						key={project.id}
						name={project.name || 'Unnamed project'}
						text={project.name || 'Unnamed project'}
						summary={project.goal > 0 ? `${ProjectLogic.getStatus(project)} · ${progressOf(project).points} of ${project.goal}` : ProjectLogic.getStatus(project)}
						onOpen={() => setViewID(project.id)}
						onRemove={() => setProjects(projects.filter(p => p.id !== project.id))}
					>
						<div className='nu-possessions-project'>
							{
								project.isCustom ?
									<Input aria-label='Project name' placeholder='Project name' value={project.name} onChange={e => change({ ...Utils.copy(project), name: e.target.value })} />
									: null
							}
							{project.itemPrerequisites ? <Checkbox checked={progressOf(project).prerequisites} onChange={e => setProgress(project, { prerequisites: e.target.checked })}><GlyphIcon glyph={Glyph.prerequisites} className='nu-project-icon' /> Have the prerequisites: {project.itemPrerequisites}</Checkbox> : null}
							{project.source ? <Checkbox checked={progressOf(project).source} onChange={e => setProgress(project, { source: e.target.checked })}><GlyphIcon glyph={Glyph.projectSource} className='nu-project-icon' /> Have the source: {project.source}</Checkbox> : null}
							<div className='nu-possessions-steppers'>
								<Stepper size='small' label='Points' value={progressOf(project).points} min={0} suffix={project.goal > 0 ? `/ ${project.goal}` : undefined} onChange={value => setProgress(project, { points: value })} />
								{project.isCustom ? <Stepper size='small' label='Goal' value={project.goal} min={0} onChange={value => change({ ...Utils.copy(project), goal: value })} /> : null}
							</div>
						</div>
					</PickedRow>
				))
			}
			<Button className='nu-choice-add' onClick={() => setOpen(true)}>Start a project</Button>
			<Sheet open={!!viewed} onClose={() => setViewID(null)} eyebrow='Project' title={viewed?.name}>
				{viewed ? <div className='nu-choice-view'><TextPreview name={viewed.name} description={projectText(viewed)} /></div> : null}
			</Sheet>
			<PickDialog open={open} title='Start a project' groups={[ { items: items } ]} random={false} onClose={() => setOpen(false)} />
		</div>
	);
};
