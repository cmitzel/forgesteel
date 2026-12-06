import { useLocation, useNavigate } from 'react-router';
import { useNavigation } from '@/hooks/use-navigation';
import { usePageChrome } from '@/components/main/new-ui/page-chrome-context';

// New UI: whether a route (its path split into segments) is an area's root page, where there's nothing to go back to,
// rather than a page inside an area (a hero, the editor, a Library entry), which shows a way back
export const isTopLevelPage = (segments: string[]): boolean => {
	if ((segments.length === 0) || (segments[0] === 'session')) {
		return true;
	}
	if (segments[0] === 'hero') {
		return ![ 'view', 'edit', 'sheet' ].includes(segments[1]);
	}
	if (segments[0] === 'library') {
		return segments.length <= 2;
	}
	return false;
};

// New UI: the way back from the current page, shared by the header bar's arrow (phones and tablets) and the page title's eyebrow (desktop).
// A page can take it over (PageChromeStore.setBackHandler), e.g. the editor asking about unsaved changes
export const usePageBack = () => {
	const location = useLocation();
	const navigate = useNavigate();
	const navigation = useNavigation();
	const chrome = usePageChrome();

	const segments = location.pathname.split('/').filter(s => s.length > 0);

	const back = () => {
		const handler = chrome.getBackHandler();
		if (handler) {
			handler();
			return;
		}
		// React Router stores the history index in the state; index 0 is the first page of the session
		if ((window.history.state?.idx ?? 0) > 0) {
			navigate(-1);
		} else {
			navigation.goToWelcome();
		}
	};

	return { isTopLevel: isTopLevelPage(segments), back };
};
