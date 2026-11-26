import { ReactNode } from 'react';

// One destination or action in the new UI shell (sidebar, bottom nav, header, More)
export interface NavAction {
	key: string;
	label: string;
	icon?: ReactNode;
	active?: boolean;
	onClick: () => void;
	// Opens another site (Patreon): shown with an external-link mark
	external?: boolean;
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

// An action in a page's toolbar (see PageToolbar). Either onClick, or children (choices), or popover / control (primary only).
export interface ToolbarAction {
	key: string;
	label: string;
	icon?: ReactNode;
	disabled?: boolean;
	// Gold text, like the hero sheet's section Edit buttons
	accent?: boolean;
	// Asks before running, as the classic DangerButton does
	danger?: boolean;
	// The question asked for a danger action; defaults to the classic wording
	confirm?: string;
	onClick?: () => void;
	// Choices: the button opens a menu of these, or they appear as a submenu under the "..." menu
	children?: ToolbarAction[];
	// Primary only: a panel the button opens, instead of running onClick
	popover?: ReactNode;
	// Replaces the button entirely, for a control that has its own dropdown or options (primary and secondary)
	control?: ReactNode;
}
