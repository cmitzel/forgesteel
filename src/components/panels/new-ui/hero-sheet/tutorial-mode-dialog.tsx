import { PickDialog } from '@/components/panels/new-ui/hero-edit/pick-prompt';
import { PickerItem } from '@/components/panels/new-ui/hero-edit/element-picker';
import { TextPreview } from '@/components/panels/new-ui/elements/choice-control/choice-control';
import { TutorialLogic } from '@/logic/tutorial-logic';
import { TutorialMode } from '@/enums/tutorial-mode';

// Off, then each stage with what the hero can't use yet
const OPTIONS = [
	{ id: TutorialMode.Complete, name: 'Off', description: 'Every ability and feature, as the rules have them.' },
	...TutorialLogic.stages.map(stage => ({ id: stage.mode, name: stage.name, description: stage.restrictions.map(r => `- ${r}`).join('\n') }))
];

// The mode's name, for the menu entry ("Tutorial mode · Stage 2")
export const getTutorialModeName = (mode: TutorialMode) => (OPTIONS.find(o => o.id === mode) ?? OPTIONS[0]).name;

interface Props {
	open: boolean;
	mode: TutorialMode;
	onChange: (mode: TutorialMode) => void;
	onClose: () => void;
}

/**
 * Tutorial mode, from the hero sheet's menu: a play setting the group moves through as it learns (each stage holds back
 * some abilities and features), so it's set at the table rather than in the editor.
 */
export const TutorialModeDialog = (props: Props) => {
	const items: PickerItem[] = OPTIONS.map(o => ({
		id: o.id,
		name: o.name,
		summary: o.description.replace(/^- /gm, '').split('\n').join(' · '),
		element: o,
		preview: <TextPreview name={o.name} description={o.description} meta='Tutorial mode' />,
		onChoose: () => props.onChange(o.id)
	}));

	return (
		<PickDialog
			open={props.open}
			title='Tutorial mode'
			description='Gain your abilities a stage at a time while you learn to play.'
			groups={[ { items: items } ]}
			pickedIDs={[ props.mode ]}
			random={false}
			onClose={props.onClose}
		/>
	);
};
