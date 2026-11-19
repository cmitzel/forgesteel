import { ThemeConfig, theme as antdTheme } from 'antd';

// Vellum & Ink seeds for Ant Design, from docs/new-ui/DESIGN.md ("ConfigProvider").
// Ant derives hover and active shades from these, so they are seeds, not every colour.

const vellum: NonNullable<ThemeConfig['token']> = {
	colorPrimary: '#8b3a1e',
	colorLink: '#8b3a1e',
	colorText: '#1a1714',
	colorTextSecondary: '#3a3530',
	colorTextTertiary: '#655c52',
	colorBgBase: '#f2eee3',
	colorBgLayout: '#e4dfd0',
	colorBgContainer: '#f2eee3',
	colorBgElevated: '#f7f4ec',
	colorBorder: '#7e7566',
	colorBorderSecondary: '#c8c0b0',
	colorError: '#9e2b25',
	colorSuccess: '#4a6b35',
	colorWarning: '#9a5414'
};

const ink: NonNullable<ThemeConfig['token']> = {
	...vellum,
	colorPrimary: '#a8482a',
	colorLink: '#d9825a',
	colorText: '#f2eee3',
	colorTextSecondary: '#d6cfc1',
	colorTextTertiary: '#a89f8f',
	colorBgBase: '#1f1c18',
	colorBgLayout: '#141210',
	colorBgContainer: '#1f1c18',
	colorBgElevated: '#28241f',
	colorBorder: '#7a7064',
	colorBorderSecondary: '#3a342c',
	colorError: '#e0705f',
	colorSuccess: '#9cbf7a',
	colorWarning: '#e39a52'
};

/**
 * The Ant Design theme for the new UI.
 *
 * `isCompact` is the phone width (under 600px): 44px controls and 16px text,
 * so nothing a player taps or types into is smaller than the touch target.
 */
export const getNewUITheme = (isDark: boolean, isCompact: boolean): ThemeConfig => {
	return {
		algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
		token: {
			...(isDark ? ink : vellum),
			fontFamily: '"Crimson Pro", Georgia, serif',
			fontSize: isCompact ? 16 : 15,
			controlHeight: isCompact ? 44 : 36,
			borderRadius: 2,
			boxShadow: 'none',
			boxShadowSecondary: isDark ? '0 2px 10px rgba(0,0,0,0.55)' : '0 2px 8px rgba(26,23,20,0.18)'
		},
		components: {
			Button: {
				fontFamily: '"Barlow Condensed", sans-serif',
				fontWeight: 700,
				primaryShadow: 'none',
				defaultShadow: 'none'
			},
			Tabs: {
				inkBarColor: isDark ? '#d4b23a' : '#b8960c',
				itemSelectedColor: isDark ? '#f2eee3' : '#1a1714',
				titleFontSize: 14
			},
			Tag: {
				defaultBg: '#1a1714',
				defaultColor: '#e8d98b',
				borderRadiusSM: 0
			},
			Drawer: {
				colorBgElevated: isDark ? '#28241f' : '#f7f4ec'
			}
		}
	};
};
