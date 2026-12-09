import { ConfigProvider, theme as antdTheme } from 'antd';
import { ReactNode, useContext, useEffect, useState } from 'react';
import { OptionsContext } from '@/contexts/data-context';
import { getNewUITheme } from '@/components/main/new-ui-theme';
import { useTheme } from '@/hooks/use-theme';

interface Props {
	children: ReactNode;
}

// Phone width. Matches the compact layout in the new UI (docs/new-ui/tokens.json, bp-medium).
const COMPACT_QUERY = '(max-width: 599.98px)';

const useIsCompact = (): boolean => {
	const [ isCompact, setIsCompact ] = useState<boolean>(() => window.matchMedia?.(COMPACT_QUERY).matches ?? false);

	useEffect(() => {
		const query = window.matchMedia?.(COMPACT_QUERY);
		if (!query) {
			return;
		}

		const handleChange = () => setIsCompact(query.matches);
		handleChange();

		query.addEventListener('change', handleChange);
		return () => query.removeEventListener('change', handleChange);
	}, []);

	return isCompact;
};

export const AppTheme = (props: Props) => {
	const { theme } = useTheme();
	const isDark = theme === 'dark';
	const isCompact = useIsCompact();

	// Null outside DataManagerProvider (while data is loading), which is the classic UI.
	const options = useContext(OptionsContext);
	const newUI = options?.newUI ?? false;

	const themeConfig = newUI
		? getNewUITheme(isDark, isCompact)
		// colorInfo matches the accent too: antd uses it for Progress (the stamina gauge),
		// info alerts and icons, and it would otherwise stay antd's default blue.
		// colorText matches --fs-text in tokens.scss; antd's dark default (0.85) is dimmer
		// than the rest of the app's text, while its light default already matches
		: {
			algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
			token: isDark ?
				{ colorPrimary: '#4a86e8', colorInfo: '#4a86e8', colorLink: '#7ba7e0', colorBgBase: '#18191b', colorText: 'rgba(255, 255, 255, 0.95)' }
				: { colorPrimary: '#1e5bb8', colorInfo: '#1e5bb8', colorLink: '#1e5bb8', colorBgLayout: '#e6e8ec' }
		};

	useEffect(() => {
		document.documentElement.dataset.ui = newUI ? 'new' : 'classic';
	}, [ newUI ]);

	return (
		<ConfigProvider
			theme={themeConfig}
		>
			{props.children}
		</ConfigProvider>
	);
};
