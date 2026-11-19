import { CloseOutlined, DownOutlined, UpOutlined } from '@ant-design/icons';
import { RefObject, useEffect, useState } from 'react';

interface Props {
	// The part of the page to search
	root: RefObject<HTMLElement | null>;
	onClose: () => void;
}

// Highlights matches without changing the page's DOM (the CSS Custom Highlight API); where that's missing, it still counts and scrolls
const supportsHighlights = () => (typeof CSS !== 'undefined') && ('highlights' in CSS) && (typeof Highlight !== 'undefined');

const findRanges = (root: HTMLElement, query: string): Range[] => {
	const needle = query.trim().toLowerCase();
	if (!needle) {
		return [];
	}

	const ranges: Range[] = [];
	const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
		acceptNode: node => {
			const parent = node.parentElement;
			if (!parent || parent.closest('.nu-find-bar, textarea, input, [aria-hidden="true"]')) {
				return NodeFilter.FILTER_REJECT;
			}
			return NodeFilter.FILTER_ACCEPT;
		}
	});

	let node = walker.nextNode();
	while (node) {
		const text = (node.textContent ?? '').toLowerCase();
		let index = text.indexOf(needle);
		while (index !== -1) {
			const range = document.createRange();
			range.setStart(node, index);
			range.setEnd(node, index + needle.length);
			ranges.push(range);
			index = text.indexOf(needle, index + needle.length);
		}
		node = walker.nextNode();
	}

	return ranges;
};

/**
 * Find on page, for phones (browser find isn't reachable in an installed PWA): a search box with a match count,
 * previous / next and close, highlighting every match and scrolling to the current one.
 */
export const FindBar = (props: Props) => {
	const [ query, setQuery ] = useState<string>('');
	const [ ranges, setRanges ] = useState<Range[]>([]);
	const [ index, setIndex ] = useState<number>(0);

	const search = (value: string) => {
		setQuery(value);
		setRanges(props.root.current ? findRanges(props.root.current, value) : []);
		setIndex(0);
	};

	useEffect(() => {
		if (supportsHighlights()) {
			CSS.highlights.set('nu-find', new Highlight(...ranges));
			CSS.highlights.set('nu-find-current', ranges.length > 0 ? new Highlight(ranges[index]) : new Highlight());
		}
		ranges[index]?.startContainer.parentElement?.scrollIntoView({ block: 'center', behavior: 'smooth' });
	}, [ ranges, index ]);

	useEffect(() => () => {
		if (supportsHighlights()) {
			CSS.highlights.delete('nu-find');
			CSS.highlights.delete('nu-find-current');
		}
	}, []);

	const step = (delta: number) => {
		if (ranges.length > 0) {
			setIndex((index + delta + ranges.length) % ranges.length);
		}
	};

	return (
		<div className='nu-find-bar' role='search'>
			<input
				className='nu-find-input'
				type='search'
				aria-label='Find on page'
				placeholder='Find on page'
				autoFocus={true}
				value={query}
				onChange={e => search(e.target.value)}
				onKeyDown={e => {
					if (e.key === 'Enter') {
						step(e.shiftKey ? -1 : 1);
					}
					if (e.key === 'Escape') {
						props.onClose();
					}
				}}
			/>
			<span className='nu-find-count' aria-live='polite'>
				{query.trim() ? (ranges.length > 0 ? `${index + 1} of ${ranges.length}` : 'No matches') : ''}
			</span>
			<button type='button' className='nu-find-btn' aria-label='Previous match' disabled={ranges.length === 0} onClick={() => step(-1)}><UpOutlined /></button>
			<button type='button' className='nu-find-btn' aria-label='Next match' disabled={ranges.length === 0} onClick={() => step(1)}><DownOutlined /></button>
			<button type='button' className='nu-find-btn' aria-label='Close find' onClick={props.onClose}><CloseOutlined /></button>
		</div>
	);
};
