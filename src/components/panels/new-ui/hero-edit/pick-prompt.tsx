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
	// Several can be picked: choosing adds or removes and keeps the dialog open, and Done closes it (see ElementPicker)
	multiple?: boolean;
	// Offer Random (see ElementPicker)
	random?: boolean;
	onClose: () => void;
}

/**
 * Choosing always happens in a dialog: a large one on wide screens, a sheet otherwise.
 * Each list has its own search, and Random draws from the rows the search leaves. Choosing closes the dialog, unless
 * several can be picked, when Done does.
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
				.map(item => (props.multiple
					? item
					: {
						...item,
						onChoose: () => {
							props.onClose();
							if (item.kind) {
								Analytics.logElementSelected(item.element, item.kind);
							}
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
				multiple={props.multiple}
				random={props.random}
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
				footer={props.multiple ? <Button type='primary' onClick={props.onClose}>Done</Button> : null}
				width='min(1100px, 92vw)'
				onCancel={props.onClose}
				destroyOnHidden={true}
				styles={{ body: { maxHeight: '75dvh', overflowY: 'auto' } }}
			>
				{picker}
			</AntModal>
		);
	}

	return (
		<Sheet open={props.open} onClose={props.onClose} title={props.title} foot={props.multiple ? <Button type='primary' block={true} onClick={props.onClose}>Done</Button> : undefined}>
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
