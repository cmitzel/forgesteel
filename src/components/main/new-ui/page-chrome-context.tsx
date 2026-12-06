import { ReactNode, createContext, useContext, useState } from 'react';
import { ToolbarAction } from '@/components/panels/new-ui/nav-types';

type Listener = () => void;

// Where a page's toolbar shows on compact and medium: a slot in the shell's header bar, and a foot under the content.
// The page renders into these slots with a portal, so the page keeps its own handlers and the shell never re-renders
// the page when it changes.
export class PageChromeStore {
	private pages = 0;
	private header: HTMLElement | null = null;
	private foot: HTMLElement | null = null;
	// A page can take over the header bar's Back, e.g. to ask about unsaved changes before leaving
	private backHandler: (() => void) | null = null;
	// Actions for the header bar's "..." menu from outside the PageToolbar: the page's floating button (QuickActions) puts
	// its leftovers and the page's other actions here
	private menu: ToolbarAction[] = [];
	private menuSignature = '';
	private listeners = new Set<Listener>();

	subscribe = (listener: Listener): (() => void) => {
		this.listeners.add(listener);
		return () => {
			this.listeners.delete(listener);
		};
	};

	// True while a page with a PageToolbar is mounted; the header bar then shows its slot instead of the route title
	getPageActive = (): boolean => this.pages > 0;
	getHeader = (): HTMLElement | null => this.header;
	getFoot = (): HTMLElement | null => this.foot;
	getBackHandler = (): (() => void) | null => this.backHandler;

	setBackHandler = (handler: (() => void) | null) => {
		this.backHandler = handler;
	};

	getMenu = (): ToolbarAction[] => this.menu;

	// Called after every render of the floating button: keeps the latest handlers, and only tells the toolbar when what it shows changed
	setMenu = (actions: ToolbarAction[]) => {
		const signature = JSON.stringify(actions.map(a => [ a.key, a.label, a.disabled, a.danger, a.children?.map(c => c.key) ]));
		this.menu = actions;
		if (signature !== this.menuSignature) {
			this.menuSignature = signature;
			this.emit();
		}
	};

	addPage = () => {
		this.pages++;
		this.emit();
	};

	removePage = () => {
		this.pages--;
		this.emit();
	};

	setHeader = (node: HTMLElement | null) => {
		if (node !== this.header) {
			this.header = node;
			this.emit();
		}
	};

	setFoot = (node: HTMLElement | null) => {
		if (node !== this.foot) {
			this.foot = node;
			this.emit();
		}
	};

	private emit = () => {
		this.listeners.forEach(listener => listener());
	};
}

const PageChromeContext = createContext<PageChromeStore>(new PageChromeStore());

export const PageChromeProvider = (props: { children: ReactNode }) => {
	const [ store ] = useState(() => new PageChromeStore());

	return (
		<PageChromeContext.Provider value={store}>
			{props.children}
		</PageChromeContext.Provider>
	);
};

export const usePageChrome = (): PageChromeStore => useContext(PageChromeContext);
