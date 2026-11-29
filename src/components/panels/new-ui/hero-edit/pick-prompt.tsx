import { Modal as AntModal, Button, Input } from 'antd';
import { ElementPicker, PickerGroup } from '@/components/panels/new-ui/hero-edit/element-picker';
import { ReactNode, useState } from 'react';
import { Analytics } from '@/utils/analytics';
import { SearchOutlined } from '@ant-design/icons';
import { Sheet } from '@/components/controls/new-ui/sheet/sheet';
import { Utils } from '@/utils/utils';
import { useLayout } from '@/hooks/use-layout';

import './pick-prompt.scss';

interface PickDialogProps {
	open: boolean;
	title: string;
	groups: PickerGroup[];
	// Already picked, shown greyed out with a check (see ElementPicker)
	pickedIDs?: string[];
	// A line above the search about the whole list (see ElementPicker)
	description?: ReactNode;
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

	// Each item closes the dialog as it chooses (and logs the pick, as the classic select dialogs do), so the parent's
	// state stays the single source of truth
	const groups = props.groups
		.map(group => ({
			label: group.label,
			items: group.items
				.filter(item => Utils.textMatches([ item.element.name, item.element.description ], searchTerm))
				.map(item => ({
					...item,
					onChoose: () => {
						props.onClose();
						Analytics.logElementSelected(item.element, item.kind);
						item.onChoose();
					}
				}))
		}))
		.filter(group => group.items.length > 0);

	const picker = (
		<div className='nu-pick-dialog'>
			<ElementPicker
				groups={groups}
				pickedIDs={props.pickedIDs}
				description={props.description}
				inlinePreview={!wide}
				search={<Input className='nu-pick-search' placeholder='Search' allowClear={true} prefix={<SearchOutlined />} value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />}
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
		<Sheet open={props.open} onClose={props.onClose} title={props.title}>
			{
				props.open ?
					picker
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
