// Scrolling for scrollIntoView / scrollTo: smooth, unless the user has asked for reduced motion
// (CSS scroll-behavior doesn't apply when a script asks for 'smooth')
export const scrollBehavior = (): ScrollBehavior => {
	return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
};
