import { InfoCircleOutlined, LeftOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { KeyboardEvent, ReactNode, useRef, useState } from 'react';
import { Button } from 'antd';
import { Collections } from '@/utils/collections';
import { Element } from '@/models/element';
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
		// A link keeps its text
		.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
		.replace(/[*_#>`]/g, '')
		.replace(/\s+/g, ' ')
		.trim();
	const end = plain.search(/[.!?](\s|$)/);
	const sentence = end >= 0 ? plain.slice(0, end + 1) : plain;
	return sentence.length > SUMMARY_LENGTH ? `${sentence.slice(0, SUMMARY_LENGTH - 1).trimEnd()}…` : sentence;
};

export interface PickerItem {
	id: string;
	// Plain text: searched, sorted, logged and read out
	name: string;
	// Shown in the row instead of the name, when the name reads better drawn (e.g. characteristic glyphs)
	label?: ReactNode;
	summary: string;
	// What's being picked: searched by its name and description, and logged when chosen
	element: Element;
	// Its kind for the log, e.g. "Ancestry"; without one, picking it isn't logged
	kind?: string;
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
	// A line above the search about the whole list, e.g. what every option has in common
	description?: ReactNode;
	// What's already picked (the current pick, or a choice's picks so far): listed greyed out with a check, previewable
	// but not chosen again, and skipped by Random
	pickedIDs?: string[];
	// Several can be picked (pickedIDs are the ones in): tapping a row adds or removes it, picked rows show a check
	// without greying, and there's no Random
	multiple?: boolean;
	// Offer Random (the default); off where a random pick makes no sense, e.g. a setting
	random?: boolean;
}

/**
 * Choosing an element when none is picked yet: a list of names with a one-line summary, and Random.
 * Wide: the highlighted element's full preview sits beside the list. Smaller: tapping a row shows its preview.
 */
export const ElementPicker = (props: Props) => {
	const layout = useLayout();
	const wide = layout === 'wide';
	const chooseLabel = props.chooseLabel ?? 'Choose';
	const multiple = !!props.multiple;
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

	// Random chooses from the rows shown (not ones already picked), so a search narrows it too
	const isPicked = (item: PickerItem) => (props.pickedIDs ?? []).includes(item.id);
	const choosable = items.filter(item => !isPicked(item));
	const chooseRandom = () => {
		Collections.draw(choosable)?.onChoose();
	};

	// The preview's Choose button; a picked one can't be chosen again, unless several can be picked, when it's taken out
	const chooseButton = (item: PickerItem, onChoose: () => void, block: boolean) => {
		if (multiple) {
			return (
				<Button type={isPicked(item) ? 'default' : 'primary'} block={block} onClick={item.onChoose}>
					{isPicked(item) ? `Remove ${item.name}` : `${chooseLabel} ${item.name}`}
				</Button>
			);
		}
		return (
			<Button type='primary' block={block} disabled={isPicked(item)} onClick={onChoose}>
				{isPicked(item) ? 'Already chosen' : `${chooseLabel} ${item.name}`}
			</Button>
		);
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
		const pickedClass = multiple ? 'nu-picker-row--on' : 'nu-picker-row--picked';
		const className = [ 'nu-picker-row', isActive ? 'nu-picker-row--active' : '', isPicked(item) ? pickedClass : '' ].filter(c => !!c).join(' ');
		const row = (
			<button
				key={item.id}
				type='button'
				className={className}
				aria-current={isActive ? 'true' : undefined}
				aria-pressed={multiple ? isPicked(item) : undefined}
				aria-label={item.label ? `${item.name}${item.summary ? `. ${item.summary}` : ''}` : undefined}
				onClick={() => {
					if (multiple) {
						// Adds or removes it; wide, its preview shows beside the list too
						setHighlightID(item.id);
						item.onChoose();
					} else {
						pick(item);
					}
				}}
			>
				<span className='nu-picker-row-name'>
					<span className='nu-picker-row-text'>{item.label ?? item.name}</span>
					{isPicked(item) ? <span className='nu-picker-row-check' aria-label='Chosen'>✓</span> : null}
				</span>
				{item.summary ? <span className='nu-picker-row-summary'>{item.summary}</span> : null}
			</button>
		);
		if (multiple && !wide) {
			// The row's tap adds or removes it, so its preview is behind a button of its own
			return (
				<div key={item.id} className='nu-picker-row-wrap'>
					{row}
					<Button type='text' className='nu-picker-row-info' icon={<InfoCircleOutlined />} aria-label={`About ${item.name}`} onClick={() => pick(item)} />
				</div>
			);
		}
		return row;
	};

	const list = (
		<>
			{props.description ? <div className='nu-picker-description'>{props.description}</div> : null}
			<div className='nu-picker-tools'>
				{props.search ?? null}
				{multiple || (props.random === false) ? null : <Button icon={<ThunderboltOutlined />} disabled={choosable.length === 0} onClick={chooseRandom}>Random</Button>}
			</div>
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
					<div className='nu-picker-back'>
						<Button type='text' icon={<LeftOutlined />} onClick={() => setInlineID(null)}>All options</Button>
					</div>
					<div className='nu-picker-preview-body'>{inlineItem.preview}</div>
					{/* Pinned at the bottom of the sheet while the preview scrolls */}
					<div className='nu-picker-choose'>
						{chooseButton(inlineItem, inlineItem.onChoose, true)}
					</div>
				</div>
			</div>
		);
	}

	if (!wide) {
		return (
			<div className='nu-element-picker nu-element-picker--compact'>
				{list}
				<Sheet
					open={!!sheetItem}
					onClose={() => setSheetItem(null)}
					title={sheetItem?.name}
					foot={
						sheetItem ?
							chooseButton(sheetItem, () => {
								setSheetItem(null);
								sheetItem.onChoose();
							}, true)
							: undefined
					}
				>
					{sheetItem ? <div className='nu-picker-preview-body'>{sheetItem.preview}</div> : null}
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
						{chooseButton(active, active.onChoose, false)}
						{active.preview}
					</div>
					: null
			}
		</div>
	);
};
