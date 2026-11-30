import { ChoiceControl, isSupportedChoice } from '@/components/panels/new-ui/elements/choice-control/choice-control';
import { Feature, FeatureData } from '@/models/feature';
import { Ability } from '@/models/ability';
import { FeatureCard } from '@/components/panels/new-ui/elements/feature-card/feature-card';
import { FeatureLogic } from '@/logic/feature-logic';
import { Hero } from '@/models/hero';
import { Markdown } from '@/components/controls/markdown/markdown';
import { Placeholder } from '@/components/controls/new-ui/placeholder/placeholder';
import { ReactNode } from 'react';
import { Sourcebook } from '@/models/sourcebook';

import './element-flow.scss';

// A choice that is still open shows ● Choose; one that is made shows ✓
export const FlowMark = (props: { done: boolean }) => {
	return props.done ?
		<span className='nu-flow-mark nu-flow-mark--done' aria-label='Chosen'>✓</span>
		: <span className='nu-flow-mark nu-flow-mark--open'>● Choose</span>;
};

interface FlowBlockProps {
	title: string;
	done?: boolean;
	children: ReactNode;
}

// A heading with a mark, for the blocks that sit beside the features (bespoke culture, inciting incident)
export const FlowBlock = (props: FlowBlockProps) => {
	return (
		<div className='nu-flow-block'>
			<div className='nu-flow-block-head'>
				<div className='nu-flow-block-title'>{props.title}</div>
				{
					props.done !== undefined ?
						<FlowMark done={props.done} />
						: null
				}
			</div>
			{props.children}
		</div>
	);
};

interface FeatureListProps {
	features: Feature[];
	hero: Hero;
	sourcebooks: Sourcebook[];
	setFeatureData: (featureID: string, data: FeatureData) => void;
	// Abilities among the features open the ability sheet; without it (the editor) they're shown, not opened
	onSelectAbility?: (ability: Ability) => void;
}

/**
 * Features in order. A feature that needs a choice shows its control under its text, with a mark on its heading.
 */
export const FeatureList = (props: FeatureListProps) => {
	return (
		<>
			{
				props.features.map(feature => {
					const choice = FeatureLogic.isChoice(feature);
					return (
						<div key={feature.id} className={choice ? 'nu-flow-feature nu-flow-feature--choice' : 'nu-flow-feature'}>
							{
								choice ?
									<div className='nu-flow-feature-mark'>
										<FlowMark done={FeatureLogic.isChosen(feature, props.hero, props.sourcebooks)} />
									</div>
									: null
							}
							{
								choice ?
									(
										// Companions, retainers and summons pick monsters, which need the Library's monster cards
										isSupportedChoice(feature) ?
											<ChoiceControl feature={feature} hero={props.hero} sourcebooks={props.sourcebooks} setData={props.setFeatureData} />
											: <Placeholder inline={true} title={`Choice: ${feature.name}`} comesWith={'the Library\'s monster cards'} meanwhile='settings' />
									)
									: <FeatureCard feature={feature} hero={props.hero} sourcebooks={props.sourcebooks} bare={true} onSelectAbility={props.onSelectAbility} />
							}
						</div>
					);
				})
			}
		</>
	);
};

interface ElementFlowProps {
	description: string;
	features: Feature[];
	hero: Hero;
	sourcebooks: Sourcebook[];
	setFeatureData: (featureID: string, data: FeatureData) => void;
	onSelectAbility?: (ability: Ability) => void;
	extra?: ReactNode;
}

/**
 * A picked element's reading column: its description, any extra blocks, then each of its features once, in order.
 * The heading (name, Change) is the section's or part's, so it is not repeated here.
 * Reference: docs/new-ui/PLAN.md → Hero editor.
 */
export const ElementFlow = (props: ElementFlowProps) => {
	return (
		<div className='nu-flow-body'>
			<div className='nu-flow-description'>
				<Markdown text={props.description} />
			</div>
			{props.extra}
			<FeatureList features={props.features} hero={props.hero} sourcebooks={props.sourcebooks} setFeatureData={props.setFeatureData} onSelectAbility={props.onSelectAbility} />
		</div>
	);
};
