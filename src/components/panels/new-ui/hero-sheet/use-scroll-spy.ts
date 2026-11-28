import { RefObject, useEffect, useState } from 'react';

// The section a scroll position is in: the last one whose top has reached the bottom of the pinned block
const SPY_OFFSET = 24;

/**
 * Keeps the pinned block's height in --nu-pinned-h on the root, so sections and sticky headings scroll to just under it.
 */
export const usePinnedHeight = (rootRef: RefObject<HTMLDivElement | null>, pinnedRef: RefObject<HTMLDivElement | null>) => {
	useEffect(() => {
		const root = rootRef.current;
		const pinned = pinnedRef.current;
		if (!root || !pinned) {
			return;
		}
		const observer = new ResizeObserver(() => root.style.setProperty('--nu-pinned-h', `${pinned.offsetHeight}px`));
		observer.observe(pinned);
		return () => observer.disconnect();
	}, [ rootRef, pinnedRef ]);
};

/**
 * Scroll-spy for a sheet of `.nu-hero-section` elements inside a `.nu-hero-scroll` scroller.
 * Returns the id of the section under the pinned block; the first section until the page scrolls.
 */
export const useScrollSpy = (rootRef: RefObject<HTMLDivElement | null>, pinnedRef: RefObject<HTMLDivElement | null>, deps: unknown[]): string => {
	const [ currentID, setCurrentID ] = useState<string>('');

	useEffect(() => {
		const root = rootRef.current;
		const scroller = root?.closest('.nu-hero-scroll');
		if (!root || !scroller) {
			return;
		}

		let frame = 0;
		const update = () => {
			frame = 0;
			const line = (pinnedRef.current?.getBoundingClientRect().bottom ?? 0) + SPY_OFFSET;
			const elements = Array.from(root.querySelectorAll<HTMLElement>('.nu-hero-section'));
			let id = elements[0]?.dataset.section ?? '';
			elements.forEach(el => {
				if (el.getBoundingClientRect().top <= line) {
					id = el.dataset.section ?? id;
				}
			});
			// At the very bottom, the last section is current even if it's too short to reach the line
			if (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2) {
				id = elements[elements.length - 1]?.dataset.section ?? id;
			}
			setCurrentID(id);
		};
		const onScroll = () => {
			if (!frame) {
				frame = window.requestAnimationFrame(update);
			}
		};

		update();
		scroller.addEventListener('scroll', onScroll, { passive: true });
		// Sections can change height without a scroll (an edit, a switch, a collapsed part), which moves the line
		const resize = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onScroll) : null;
		resize?.observe(root);
		return () => {
			scroller.removeEventListener('scroll', onScroll);
			resize?.disconnect();
			window.cancelAnimationFrame(frame);
		};
		// The caller's deps are the sheet's own state; the refs are stable
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, deps);

	return currentID;
};
