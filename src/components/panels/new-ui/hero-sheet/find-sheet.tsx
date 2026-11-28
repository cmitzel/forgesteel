import { RefObject, useEffect, useRef, useState } from 'react';
import { Modal } from '@/components/modals/modal/modal';
import { SearchOutlined } from '@ant-design/icons';
import { Sheet } from '@/components/controls/new-ui/sheet/sheet';

// Something searchable that isn't on the page, such as the standard abilities (they open in a sheet of their own)
export interface FindSource {
	title: string;
	section: string;
	text: string;
	onPick: () => void;
}

interface Props {
	open: boolean;
	onClose: () => void;
	// The part of the page to search
	root: RefObject<HTMLElement | null>;
	// Listed after the page's matches
	sources?: FindSource[];
}

interface FindResult {
	key: number;
	// The card (or section) the matches are in; picking the result scrolls here
	target?: HTMLElement;
	// Or, for a source off the page, what picking it does
	onPick?: () => void;
	title: string;
	section: string;
	before: string;
	match: string;
	after: string;
	ranges: Range[];
	// Matches in a source off the page (on the page, it's the ranges)
	count?: number;
}

// Highlights matches without changing the page's DOM (the CSS Custom Highlight API); where that's missing, it still scrolls
const supportsHighlights = () => (typeof CSS !== 'undefined') && ('highlights' in CSS) && (typeof Highlight !== 'undefined');

const clearHighlights = () => {
	if (supportsHighlights()) {
		CSS.highlights.delete('nu-find');
		CSS.highlights.delete('nu-find-current');
	}
};

const MAX_RESULTS = 60;
const SNIPPET = 36;

const textOf = (el: Element | null | undefined) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

// Every match under root, one result per card: an ability, a sheet card, an editor part, or else the section itself
const findResults = (root: HTMLElement, query: string): FindResult[] => {
	const needle = query.trim().toLowerCase();
	if (!needle) {
		return [];
	}

	const results = new Map<HTMLElement, FindResult>();
	const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
		acceptNode: node => {
			const parent = node.parentElement;
			if (!parent || parent.closest('textarea, input, [aria-hidden="true"]')) {
				return NodeFilter.FILTER_REJECT;
			}
			return NodeFilter.FILTER_ACCEPT;
		}
	});

	let node = walker.nextNode();
	while (node) {
		const raw = node.textContent ?? '';
		const text = raw.toLowerCase();
		let index = text.indexOf(needle);
		while (index !== -1) {
			const parent = node.parentElement!;
			const section = parent.closest<HTMLElement>('[data-section]');
			const card = parent.closest<HTMLElement>('.nu-abl, .nu-sheet-card, .nu-flow-feature, .nu-skills-list');
			const target = card ?? section ?? parent;

			const range = document.createRange();
			range.setStart(node, index);
			range.setEnd(node, index + needle.length);

			const existing = results.get(target);
			if (existing) {
				existing.ranges.push(range);
			} else if (results.size < MAX_RESULTS) {
				const sectionName = textOf(section?.querySelector('.nu-hero-section-heading')) || section?.getAttribute('aria-label') || '';
				const cardName = card ? textOf(card.querySelector('.nu-abl-name, .nu-sheet-card-title, .nu-flow-feature-name, h3, h4')) : '';
				const start = Math.max(0, index - SNIPPET);
				const end = Math.min(raw.length, index + needle.length + SNIPPET);
				results.set(target, {
					key: results.size,
					target: target,
					title: cardName || sectionName,
					section: cardName ? sectionName : '',
					before: (start > 0 ? '…' : '') + raw.slice(start, index),
					match: raw.slice(index, index + needle.length),
					after: raw.slice(index + needle.length, end) + (end < raw.length ? '…' : ''),
					ranges: [ range ]
				});
			}
			index = text.indexOf(needle, index + needle.length);
		}
		node = walker.nextNode();
	}

	return [ ...results.values() ];
};

// Off-page sources: one result each, with the first match as the snippet
const findSources = (sources: FindSource[], query: string, from: number): FindResult[] => {
	const needle = query.trim().toLowerCase();
	if (!needle) {
		return [];
	}

	const results: FindResult[] = [];
	sources.forEach(source => {
		const raw = `${source.title} · ${source.text}`.replace(/\s+/g, ' ');
		const text = raw.toLowerCase();
		let index = text.indexOf(needle);
		if ((index === -1) || (from + results.length >= MAX_RESULTS)) {
			return;
		}
		const first = index;
		let count = 0;
		while (index !== -1) {
			count++;
			index = text.indexOf(needle, index + needle.length);
		}
		const start = Math.max(0, first - SNIPPET);
		const end = Math.min(raw.length, first + needle.length + SNIPPET);
		results.push({
			key: from + results.length,
			onPick: source.onPick,
			title: source.title,
			section: source.section,
			before: (start > 0 ? '…' : '') + raw.slice(start, first),
			match: raw.slice(first, first + needle.length),
			after: raw.slice(first + needle.length, end) + (end < raw.length ? '…' : ''),
			ranges: [],
			count: count
		});
	});

	return results;
};

/**
 * Find on page, for phones and tablets (browser find isn't reachable in an installed PWA): a sheet with a search field
 * and a list of matches, one per card. Picking one closes the sheet, scrolls to it and highlights the matches there.
 */
export const FindSheet = (props: Props) => {
	const [ query, setQuery ] = useState<string>('');
	const [ results, setResults ] = useState<FindResult[]>([]);
	const timer = useRef<number | undefined>(undefined);

	const run = (value: string) => {
		const onPage = props.root.current ? findResults(props.root.current, value) : [];
		return [ ...onPage, ...findSources(props.sources ?? [], value, onPage.length) ];
	};

	const search = (value: string) => {
		setQuery(value);
		setResults(run(value));
	};

	// Reopening keeps the last search, run again against the page as it is now
	useEffect(() => {
		if (props.open) {
			clearHighlights();
			setResults(run(query));
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ props.open ]);

	useEffect(() => () => {
		window.clearTimeout(timer.current);
		clearHighlights();
	}, []);

	const pick = (result: FindResult) => {
		props.onClose();
		const target = result.target;
		if (!target) {
			result.onPick?.();
			return;
		}
		// After the sheet has let go of the page's scrolling
		window.setTimeout(() => {
			target.scrollIntoView({ block: 'center', behavior: 'smooth' });
			if (supportsHighlights() && (result.ranges.length > 0)) {
				CSS.highlights.set('nu-find', new Highlight(...result.ranges));
				CSS.highlights.set('nu-find-current', new Highlight(result.ranges[0]));
			}
			target.classList.remove('nu-find-flash');
			void target.offsetWidth;
			target.classList.add('nu-find-flash');
			window.clearTimeout(timer.current);
			timer.current = window.setTimeout(() => {
				clearHighlights();
				target.classList.remove('nu-find-flash');
			}, 4000);
		}, 50);
	};

	const getStatus = () => {
		if (!query.trim()) {
			return 'Search abilities, features, skills and more on this page.';
		}
		if (results.length === 0) {
			return 'No matches';
		}
		return results.length === MAX_RESULTS ? `First ${MAX_RESULTS} places` : `${results.length} ${results.length === 1 ? 'place' : 'places'}`;
	};

	return (
		<Sheet open={props.open} onClose={props.onClose}>
			{
				props.open ?
					<Modal
						toolbar={<span className='nu-vsheet-name'>Find on page</span>}
						content={
							<div className='nu-find-sheet' role='search'>
								<label className='nu-find-field'>
									<SearchOutlined aria-hidden='true' />
									<input
										className='nu-find-input'
										type='search'
										aria-label='Find on page'
										placeholder='Find on page'
										autoFocus={true}
										enterKeyHint='search'
										value={query}
										onChange={e => search(e.target.value)}
										onKeyDown={e => {
											if ((e.key === 'Enter') && (results.length > 0)) {
												pick(results[0]);
											}
										}}
									/>
								</label>
								<div className='nu-find-status' aria-live='polite'>{getStatus()}</div>
								<div className='nu-find-results'>
									{
										results.map(r => (
											<button key={r.key} type='button' className='nu-find-result' onClick={() => pick(r)}>
												<span className='nu-find-result-head'>
													<span className='nu-find-result-title'>{r.title}</span>
													{r.section ? <span className='nu-find-result-section'>{r.section}</span> : null}
												</span>
												<span className='nu-find-result-snippet'>
													{r.before}<mark>{r.match}</mark>{r.after}
												</span>
												{(r.count ?? r.ranges.length) > 1 ? <span className='nu-find-result-count'>{r.count ?? r.ranges.length} matches</span> : null}
											</button>
										))
									}
								</div>
							</div>
						}
						onClose={props.onClose}
					/>
					: null
			}
		</Sheet>
	);
};
