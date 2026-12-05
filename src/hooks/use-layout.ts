import { useMediaQuery } from '@/hooks/use-media-query';

// compact: phones. medium: tablets (any orientation), phones in landscape. wide: desktop (mouse or trackpad).
export type Layout = 'compact' | 'medium' | 'wide';

// The thresholds from docs/new-ui/DESIGN.md (bp-compact 600px, bp-wide 1024px), for a viewport width in CSS pixels.
// Wide also needs a fine pointer: a touch screen keeps the touch layout (bottom nav, big targets) however wide it is,
// so a tablet in landscape is medium, not wide.
export const getLayout = (width: number, finePointer: boolean): Layout => {
	if (width < 600) {
		return 'compact';
	}
	if ((width < 1024) || !finePointer) {
		return 'medium';
	}
	return 'wide';
};

export const useLayout = (): Layout => {
	const isCompact = useMediaQuery('(width < 600px)');
	const isWideEnough = useMediaQuery('(width >= 1024px)');
	const finePointer = useMediaQuery('(pointer: fine)');

	if (isCompact) {
		return 'compact';
	}
	return isWideEnough && finePointer ? 'wide' : 'medium';
};
