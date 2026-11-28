import { PageState } from '@/enums/page-state';

// Done, in progress, not started, and optional each get their own mark. Blank (no choices) gets none.
export const getMark = (state: PageState): string => {
	switch (state) {
		case PageState.Completed:
			return '✓';
		case PageState.InProgress:
			return '●';
		case PageState.NotStarted:
			return '○';
		case PageState.Optional:
			return '–';
		default:
			return '';
	}
};

// The status of a section or part: its mark, and the choices still open on it
export interface EditStatus {
	state: PageState;
	open: number;
}
