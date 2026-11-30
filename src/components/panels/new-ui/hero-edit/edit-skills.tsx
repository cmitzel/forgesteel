import { ChoiceAssignmentLogic, ChoicePool } from '@/logic/choice-assignment-logic';
import { MarkItem, MarkList } from '@/components/controls/new-ui/mark-list/mark-list';
import { ChoiceControl } from '@/components/panels/new-ui/elements/choice-control/choice-control';
import { FeatureData } from '@/models/feature';
import { FlowBlock } from '@/components/panels/new-ui/hero-edit/element-flow';
import { Hero } from '@/models/hero';
import { Sourcebook } from '@/models/sourcebook';
import { Switch } from 'antd';
import { useState } from 'react';

import './edit-skills.scss';

interface Props {
	hero: Hero;
	sourcebooks: Sourcebook[];
	setFeaturesData: (updates: { featureID: string, data: FeatureData }[]) => void;
	setFeatureData: (featureID: string, data: FeatureData) => void;
}

// "3 of 5", or "3 chosen" when a choice has no limit
const getCount = (pool: ChoicePool) => {
	const chosen = pool.slots.reduce((sum, s) => sum + s.selected.length, 0);
	if (pool.slots.some(s => s.capacity === -1)) {
		return `${chosen} chosen`;
	}
	return `${chosen} of ${pool.slots.reduce((sum, s) => sum + s.capacity, 0)}`;
};

const isDone = (pool: ChoicePool) => pool.slots.every(s => (s.capacity === -1) || (s.selected.length >= s.capacity));

// One pool as a ◆ / ◇ list: tap a name to take it (it goes into whichever choice has room) or give it back
const PoolList = (props: { title: string, pool: ChoicePool, apply: (pool: ChoicePool, selections: Record<string, string[]>) => void }) => {
	const pool = props.pool;
	if (pool.slots.length === 0) {
		return (
			<FlowBlock title={props.title}>
				<div className='nu-skills-empty'>Nothing to choose here.</div>
			</FlowBlock>
		);
	}

	const selected = pool.slots.flatMap(s => s.selected);
	const item = (name: string, description: string): MarkItem => {
		const picked = selected.includes(name);
		const known = pool.known.includes(name);
		const lost = pool.disabled.includes(name);
		const placement = (picked || known || lost) ? null : ChoiceAssignmentLogic.select(pool.slots, name);
		let state: MarkItem['state'] = 'off';
		if (picked || known) {
			state = 'on';
		} else if (lost) {
			state = 'lost';
		}
		let title = description || undefined;
		if (known) {
			title = 'You know this already, from elsewhere';
		} else if (lost) {
			title = 'Lost: you can never learn this';
		}
		return {
			key: name,
			name: name,
			state: state,
			title: title,
			// Known from elsewhere, lost, or no choice has room: shown but not changed here
			unavailable: known || lost || (!picked && !placement),
			onToggle: () => {
				if (picked) {
					props.apply(pool, ChoiceAssignmentLogic.deselect(pool.slots, name));
				} else if (placement) {
					props.apply(pool, placement);
				}
			}
		};
	};

	return (
		<FlowBlock title={`${props.title} · ${getCount(pool)}`} done={isDone(pool)}>
			<MarkList
				groups={pool.groups.map(group => ({
					label: group,
					items: pool.items.filter(i => i.group === group).map(i => item(i.name, i.description))
				}))}
			/>
		</FlowBlock>
	);
};

/**
 * The skill and language picks from every part of the hero (culture, career, class...) in one place, as the classic
 * editor's selections page has them: every name the choices could take, marked ◆ when taken. Tapping a name puts it in
 * whichever choice can hold it. "Each choice" shows the same choices one by one instead.
 */
export const EditSkills = (props: Props) => {
	const [ byChoice, setByChoice ] = useState<boolean>(false);
	const skills = ChoiceAssignmentLogic.getSkillPool(props.hero, props.sourcebooks);
	const languages = ChoiceAssignmentLogic.getLanguagePool(props.hero, props.sourcebooks);

	const apply = (pool: ChoicePool, selections: Record<string, string[]>) => {
		const updates = ChoiceAssignmentLogic.getUpdates(pool, selections);
		if (updates.length > 0) {
			props.setFeaturesData(updates);
		}
	};

	return (
		<div className='nu-edit-skills'>
			<label className='nu-edit-skills-switch'>
				<Switch size='small' checked={byChoice} onChange={setByChoice} />
				<span>Show each choice</span>
			</label>
			{
				byChoice ?
					[ ...skills.features, ...languages.features ].map(feature => (
						<div key={feature.id} className='nu-edit-skills-choice'>
							<div className='nu-flow-eyebrow'>{skills.sources[feature.id] ?? languages.sources[feature.id]}</div>
							<ChoiceControl feature={feature} hero={props.hero} sourcebooks={props.sourcebooks} setData={props.setFeatureData} />
						</div>
					))
					:
					<>
						<PoolList title='Skills' pool={skills} apply={apply} />
						<PoolList title='Languages' pool={languages} apply={apply} />
					</>
			}
		</div>
	);
};
