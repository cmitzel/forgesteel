import { useLocation, useNavigate } from 'react-router';
import { HeroEditTab } from '@/models/hero';
import { SourcebookElementKind } from '@/models/sourcebook';

export const useNavigation = () => {
	const navigate = useNavigate();
	const location = useLocation();

	return {
		goToWelcome: () => {
			return navigate('/');
		},
		goToHeroList: (folder?: string) => {
			if (folder) {
				return navigate(`/hero/${encodeURIComponent(folder)}`);
			}
			return navigate('/hero');
		},
		goToHeroView: (heroID: string) => {
			return navigate(`/hero/view/${heroID}`);
		},
		// fromHeroView: opened from the hero's page, so leaving the editor can go back to that entry (see leaveHeroEdit)
		goToHeroEdit: (heroID: string, page: HeroEditTab, fromHeroView: boolean = false) => {
			return navigate(`/hero/edit/${heroID}/${page}`, fromHeroView ? { state: { fromHeroView: true } } : undefined);
		},
		// A new, unsaved hero's editor, opened from the list (so leaving it can go back there; see leaveNewHero)
		goToNewHero: (heroID: string) => {
			return navigate(`/hero/edit/${heroID}/start`, { state: { fromHeroList: true } });
		},
		// Leaving a new hero's editor without saving: back to the list it was opened from, or else in place of the editor
		leaveNewHero: (folder?: string) => {
			if ((location.state as { fromHeroList?: boolean } | null)?.fromHeroList) {
				return navigate(-1);
			}
			return navigate(folder ? `/hero/${encodeURIComponent(folder)}` : '/hero', { replace: true });
		},
		// Leaving the editor for the hero's page: back to the entry it was opened from, or else in place of the editor,
		// so the history never runs page > editor > page (where Back would bounce between them)
		leaveHeroEdit: (heroID: string) => {
			if ((location.state as { fromHeroView?: boolean } | null)?.fromHeroView) {
				return navigate(-1);
			}
			return navigate(`/hero/view/${heroID}`, { replace: true });
		},
		goToLibrary: (kind: SourcebookElementKind, elementID?: string) => {
			if (elementID) {
				return navigate(`/library/${kind}/${elementID}`);
			}
			return navigate(`/library/${kind}`);
		},
		goToLibraryEdit: (kind: SourcebookElementKind, sourcebookID: string, elementID: string, subElementID?: string) => {
			if (subElementID) {
				return navigate(`/library/edit/${kind}/${sourcebookID}/${elementID}/${subElementID}`);
			}
			return navigate(`/library/edit/${kind}/${sourcebookID}/${elementID}`);
		},
		goToLibraryPrint: (kind: SourcebookElementKind, sourcebookID: string, elementID: string) => {
			return navigate(`/library/print/${kind}/${sourcebookID}/${elementID}`);
		},
		goToSession: () => {
			return navigate('/session/director');
		},
		goToPlayerView: () => {
			return navigate('/session/player');
		},
		goToTransfer: () => {
			return navigate('/transfer');
		},
		goToBackup: () => {
			return navigate('/backup');
		},
		goToClocktower: () => {
			return navigate('/clocktower');
		},
		goToAbout: () => {
			return navigate('/about');
		},
		// New UI only: the Settings page, at one of its categories
		goToSettings: (category?: string) => {
			return navigate(category ? `/settings/${category}` : '/settings');
		},
		goToHelp: (topicID?: string) => {
			if (topicID) {
				return navigate(`/help/${topicID}`);
			}
			return navigate('/help');
		}
	};
};
