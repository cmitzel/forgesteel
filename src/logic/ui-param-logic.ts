export type UIParamValue = 'new' | 'classic';

export interface UIParamResult {
	// The value of ?ui=, or null when it is absent or not 'new' / 'classic'
	value: UIParamValue | null;
	// The address with the ui parameter removed, leaving everything else as it was.
	// Unchanged when there is no valid value.
	href: string;
}

export class UIParamLogic {
	static readonly parameter = 'ui';

	// Reads ?ui=new or ?ui=classic from the query string, or else from the query part of the hash
	// (for example /#/heroes?ui=new, as HashRouter uses). Only a valid value counts, so other values are left alone.
	static read(href: string): UIParamResult {
		const url = new URL(href);

		const fromSearch = UIParamLogic.toValue(url.searchParams.get(UIParamLogic.parameter));
		if (fromSearch) {
			url.searchParams.delete(UIParamLogic.parameter);
			return { value: fromSearch, href: url.toString() };
		}

		const queryStart = url.hash.indexOf('?');
		if (queryStart >= 0) {
			const hashParams = new URLSearchParams(url.hash.slice(queryStart + 1));
			const fromHash = UIParamLogic.toValue(hashParams.get(UIParamLogic.parameter));
			if (fromHash) {
				hashParams.delete(UIParamLogic.parameter);
				const query = hashParams.toString();
				url.hash = url.hash.slice(0, queryStart) + (query ? `?${query}` : '');
				return { value: fromHash, href: url.toString() };
			}
		}

		return { value: null, href: href };
	}

	private static toValue(raw: string | null): UIParamValue | null {
		return raw === 'new' || raw === 'classic' ? raw : null;
	}
}
