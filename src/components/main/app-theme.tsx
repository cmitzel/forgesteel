import { ConfigProvider, theme as antdTheme } from 'antd';
import { ReactNode, useContext, useEffect } from 'react';
import { OptionsContext } from '@/contexts/data-context';
import { useTheme } from '@/hooks/use-theme';

interface Props {
	children: ReactNode;
}

export const AppTheme = (props: Props) => {
	const { theme } = useTheme();
	const isDark = theme === 'dark';

	// Null outside DataManagerProvider (while data is loading), which is the classic UI.
	const options = useContext(OptionsContext);
	const newUI = options?.newUI ?? false;

	useEffect(() => {
		document.documentElement.dataset.ui = newUI ? 'new' : 'classic';
	}, [ newUI ]);

	return (
		<ConfigProvider
			theme={{
				algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
				token: isDark ? { colorBgBase: '#373737' } : {}
			}}
		>
			{props.children}
		</ConfigProvider>
	);
};
