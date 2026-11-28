import { Modal as AntModal, Button } from 'antd';
import { ElementPicker, PickerGroup, matchesSearch } from '@/components/panels/new-ui/hero-edit/element-picker';
import { Modal } from '@/components/modals/modal/modal';
import { SearchBox } from '@/components/controls/text-input/text-input';
import { Sheet } from '@/components/controls/new-ui/sheet/sheet';
import { useLayout } from '@/hooks/use-layout';
import { useState } from 'react';

import './pick-prompt.scss';

interface PickDialogProps {
	open: boolean;
	title: string;
	groups: PickerGroup[];
	onClose: () => void;
}

/**
 * Choosing always happens in a dialog: a large one on wide screens, a sheet otherwise.
 * Each list has its own search, and Random draws from the rows the search leaves. Choosing closes the dialog.
 */
export const PickDialog = (props: PickDialogProps) => {
	const layout = useLayout();
	const wide = layout === 'wide';
	const [ searchTerm, setSearchTerm ] = useState<string>('');

	// Each item closes the dialog as it chooses, so the parent's state stays the single source of truth
	const groups = props.groups
		.map(group => ({
			label: group.label,
			items: group.items
				.filter(item => matchesSearch(item.name, item.summary, searchTerm))
				.map(item => ({
					...item,
					onChoose: () => {
						props.onClose();
						item.onChoose();
					}
				}))
		}))
		.filter(group => group.items.length > 0);

	const picker = (
		<div className='nu-pick-dialog'>
			<ElementPicker
				groups={groups}
				inlinePreview={!wide}
				search={<SearchBox searchTerm={searchTerm} setSearchTerm={setSearchTerm} />}
			/>
		</div>
	);

	if (wide) {
		return (
			<AntModal
				open={props.open}
				title={props.title}
				footer={null}
				width='min(1100px, 92vw)'
				onCancel={props.onClose}
				destroyOnHidden={true}
				styles={{ body: { maxHeight: '75vh', overflowY: 'auto' } }}
			>
				{picker}
			</AntModal>
		);
	}

	return (
		<Sheet open={props.open} onClose={props.onClose}>
			{
				props.open ?
					<Modal
						toolbar={<span className='nu-vsheet-name'>{props.title}</span>}
						content={picker}
						onClose={props.onClose}
					/>
					: null
			}
		</Sheet>
	);
};

interface PickPromptProps {
	label: string;
	text: string;
	chooseLabel: string;
	groups: PickerGroup[];
}

/**
 * For a part with nothing picked yet: a dashed prompt that opens the picker dialog.
 */
export const PickPrompt = (props: PickPromptProps) => {
	const [ open, setOpen ] = useState<boolean>(false);

	return (
		<div className='nu-pick-prompt'>
			<div className='nu-pick-prompt-box'>
				<div className='nu-flow-eyebrow'>{props.label}</div>
				<div className='nu-pick-prompt-text'>{props.text}</div>
				<div>
					<Button type='primary' onClick={() => setOpen(true)}>{props.chooseLabel}</Button>
				</div>
			</div>
			<PickDialog open={open} title={props.chooseLabel} groups={props.groups} onClose={() => setOpen(false)} />
		</div>
	);
};
