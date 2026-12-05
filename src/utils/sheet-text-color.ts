// The classic sheet's text contrast (Options.sheetTextColor): its three greys, set as CSS variables on the page
export const applySheetTextColor = (color: 'light' | 'default' | 'dark') => {
	let value = 34;
	switch (color) {
		case 'light':
			value = 68;
			break;
		case 'dark':
			value = 0;
			break;
	}
	document.documentElement.style.setProperty('--color-text', `rgb(${value}, ${value}, ${value})`);
	document.documentElement.style.setProperty('--color-text-lighter', `rgb(${value + 34}, ${value + 34}, ${value + 34})`);
	document.documentElement.style.setProperty('--color-text-lightest', `rgb(${value + 68}, ${value + 68}, ${value + 68})`);
};
