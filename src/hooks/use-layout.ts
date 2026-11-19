import { useMediaQuery } from '@/hooks/use-media-query';

// compact: phones. medium: tablets in portrait, phones in landscape. wide: tablets in landscape and desktop.
export type Layout = 'compact' | 'medium' | 'wide';

// The thresholds from docs/new-ui/DESIGN.md (bp-compact 600px, bp-wide 1024px), for a viewport width in CSS pixels
export const getLayoutForWidth = (width: number): Layout => {
	if (width < 600) {
		return 'compact';
	}
	if (width < 1024) {
		return 'medium';
	}
	return 'wide';
};

export const useLayout = (): Layout => {
	const isCompact = useMediaQuery('(width < 600px)');
	const isWide = useMediaQuery('(width >= 1024px)');

	if (isCompact) {
		return 'compact';
	}
	return isWide ? 'wide' : 'medium';
};
