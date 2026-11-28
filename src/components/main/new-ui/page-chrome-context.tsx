import { ReactNode, createContext, useContext, useState } from 'react';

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
