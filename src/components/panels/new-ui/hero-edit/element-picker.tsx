import { KeyboardEvent, ReactNode, useRef, useState } from 'react';
import { LeftOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import { Collections } from '@/utils/collections';
import { Modal } from '@/components/modals/modal/modal';
import { Sheet } from '@/components/controls/new-ui/sheet/sheet';
import { useLayout } from '@/hooks/use-layout';

import './element-picker.scss';

const SUMMARY_LENGTH = 110;

/**
 * The first sentence of a description as one plain line, for a picker row.
 * Markdown symbols are dropped rather than rendered, since the row is plain text.
 */
export const summarise = (text: string): string => {
	const plain = text
		.replace(/[*_#>`]/g, '')
		.replace(/\s+/g, ' ')
		.trim();
	const end = plain.search(/[.!?](\s|$)/);
	const sentence = end >= 0 ? plain.slice(0, end + 1) : plain;
	return sentence.length > SUMMARY_LENGTH ? `${sentence.slice(0, SUMMARY_LENGTH - 1).trimEnd()}…` : sentence;
};

// The classic editor's search: any word of the search matching the name or the description
export const matchesSearch = (name: string, description: string, searchTerm: string): boolean => {
	if (!searchTerm) {
		return true;
	}
	const lowerName = name.toLowerCase();
	const lowerDescription = description.toLowerCase();
	return searchTerm
		.toLowerCase()
		.split(' ')
		.some(token => lowerName.includes(token) || lowerDescription.includes(token));
};

export interface PickerItem {
	id: string;
	name: string;
	summary: string;
	preview: ReactNode;
	onChoose: () => void;
}

export interface PickerGroup {
	label?: string;
	items: PickerItem[];
}

interface Props {
	groups: PickerGroup[];
	chooseLabel?: string;
	// Smaller screens: a row's preview replaces the list in place, with Back, rather than opening a sheet of its own
	inlinePreview?: boolean;
	// Shown above the list (the dialog's search), and hidden while a preview is showing
	search?: ReactNode;
}

/**
 * Choosing an element when none is picked yet: a list of names with a one-line summary, and Random.
 * Wide: the highlighted element's full preview sits beside the list. Smaller: tapping a row shows its preview.
 */
export const ElementPicker = (props: Props) => {
	const layout = useLayout();
	const wide = layout === 'wide';
	const chooseLabel = props.chooseLabel ?? 'Choose';
	const items = props.groups.flatMap(group => group.items);

	const [ highlightID, setHighlightID ] = useState<string | null>(null);
	const [ sheetItem, setSheetItem ] = useState<PickerItem | null>(null);
	const [ inlineID, setInlineID ] = useState<string | null>(null);
	const listRef = useRef<HTMLDivElement>(null);

	// Falls back to the first element until one is clicked, and when a search removes the highlighted one
	const active = items.find(item => item.id === highlightID) ?? items[0];

	const inlineItem = items.find(item => item.id === inlineID) ?? null;

	const pick = (item: PickerItem) => {
		if (wide) {
			setHighlightID(item.id);
		} else if (props.inlinePreview) {
			setInlineID(item.id);
		} else {
			setSheetItem(item);
		}
	};

	// Random chooses from the rows shown, so a search narrows it too
	const chooseRandom = () => {
		Collections.draw(items)?.onChoose();
	};

	const moveHighlight = (event: KeyboardEvent<HTMLDivElement>) => {
		if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
			return;
		}
		if (items.length === 0) {
			return;
		}

		event.preventDefault();
		const index = items.findIndex(item => item.id === active?.id);
		const step = event.key === 'ArrowDown' ? 1 : -1;
		const next = Math.min(items.length - 1, Math.max(0, index + step));
		setHighlightID(items[next].id);
		listRef.current?.querySelectorAll<HTMLButtonElement>('.nu-picker-row')[next]?.focus();
	};

	const renderRow = (item: PickerItem) => {
		const isActive = wide && item.id === active?.id;
		return (
			<button
				key={item.id}
				type='button'
				className={isActive ? 'nu-picker-row nu-picker-row--active' : 'nu-picker-row'}
				aria-current={isActive ? 'true' : undefined}
				onClick={() => pick(item)}
			>
				<span className='nu-picker-row-name'>{item.name}</span>
				<span className='nu-picker-row-summary'>{item.summary}</span>
			</button>
		);
	};

	const list = (
		<>
			{props.search ?? null}
			<Button icon={<ThunderboltOutlined />} disabled={items.length === 0} onClick={chooseRandom}>Random</Button>
			<div className='nu-picker-list' ref={listRef} onKeyDown={moveHighlight}>
				{
					props.groups.map((group, n) => (
						<div key={group.label ?? `group-${n}`} className='nu-picker-group'>
							{
								group.label ?
									<div className='nu-picker-group-label'>{group.label}</div>
									: null
							}
							{group.items.map(renderRow)}
						</div>
					))
				}
			</div>
		</>
	);

	if (!wide && props.inlinePreview) {
		if (!inlineItem) {
			return <div className='nu-element-picker nu-element-picker--compact'>{list}</div>;
		}
		return (
			<div className='nu-element-picker nu-element-picker--compact'>
				<div className='nu-picker-inline'>
					<Button icon={<LeftOutlined />} onClick={() => setInlineID(null)}>Back</Button>
					{inlineItem.preview}
					<Button type='primary' block={true} onClick={inlineItem.onChoose}>{chooseLabel} {inlineItem.name}</Button>
				</div>
			</div>
		);
	}

	if (!wide) {
		return (
			<div className='nu-element-picker nu-element-picker--compact'>
				{list}
				<Sheet open={!!sheetItem} onClose={() => setSheetItem(null)}>
					{
						sheetItem ?
							<Modal
								content={
									<div className='nu-picker-sheet'>
										{sheetItem.preview}
										<Button
											type='primary'
											block={true}
											onClick={() => {
												setSheetItem(null);
												sheetItem.onChoose();
											}}
										>
											{chooseLabel} {sheetItem.name}
										</Button>
									</div>
								}
								onClose={() => setSheetItem(null)}
							/>
							: null
					}
				</Sheet>
			</div>
		);
	}

	return (
		<div className='nu-element-picker nu-element-picker--wide'>
			<div className='nu-picker-list-column'>
				{list}
			</div>
			{
				active ?
					<div className='nu-picker-preview'>
						<Button type='primary' onClick={active.onChoose}>{chooseLabel} {active.name}</Button>
						{active.preview}
					</div>
					: null
			}
		</div>
	);
};
