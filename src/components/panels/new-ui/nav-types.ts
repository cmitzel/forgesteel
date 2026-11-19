import { ReactNode } from 'react';

// One destination or action in the new UI shell (sidebar, bottom nav, header, More)
export interface NavAction {
	key: string;
	label: string;
	icon?: ReactNode;
	active?: boolean;
	onClick: () => void;
	// When set, the item opens a picker of these choices instead of acting straight away
	picker?: NavPicker;
}

export interface NavPicker {
	choices: { key: string, label: string, icon?: ReactNode }[];
	selected: string;
	onSelect: (key: string) => void;
}

// A top-level area (Heroes, Library, Session)
export type NavSection = NavAction;
