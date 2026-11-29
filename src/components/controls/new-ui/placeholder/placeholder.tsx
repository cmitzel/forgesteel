import { Sheet } from '@/components/controls/new-ui/sheet/sheet';

import './placeholder.scss';

export interface PlaceholderInfo {
	// What isn't built yet, e.g. "Level up"
	title: string;
	// The piece of the new UI it waits for, e.g. "the new choice controls"
	comesWith?: string;
	// Where to do it meanwhile: the hero view's Classic view (the default), the classic UI (turn the new UI off in
	// Settings, for screens with no Classic view), or nowhere (a preview with nothing to do)
	meanwhile?: 'classic-view' | 'settings' | 'none';
}

const MEANWHILE = {
	'classic-view': 'Switch to the Classic view to use it for now.',
	'settings': 'Turn off the new UI in Settings to do this for now.',
	'none': ''
};

/**
 * Stands in for a part of the new UI that isn't built yet, so nothing from the classic UI is wired into a new screen.
 * Says plainly what is missing, what it waits for and where to go meanwhile; remove it when the real thing is built.
 */
export const Placeholder = (props: PlaceholderInfo & { inline?: boolean }) => {
	const text = [ props.comesWith ? `Comes with ${props.comesWith}.` : '', MEANWHILE[props.meanwhile ?? 'classic-view'] ].filter(t => !!t).join(' ');
	return (
		<div className={props.inline ? 'nu-placeholder nu-placeholder--inline' : 'nu-placeholder'} role='note'>
			<span className='nu-placeholder-eyebrow'>Not in the new UI yet</span>
			<span className='nu-placeholder-title'>{props.title}</span>
			{text ? <span className='nu-placeholder-text'>{text}</span> : null}
		</div>
	);
};

// A placeholder in a sheet, for actions that would open a dialog
export const PlaceholderSheet = (props: { info: PlaceholderInfo | null, onClose: () => void }) => (
	<Sheet open={!!props.info} onClose={props.onClose} title={props.info?.title}>
		{
			props.info ?
				<div className='nu-placeholder-sheet'>
					<Placeholder {...props.info} />
				</div>
				: null
		}
	</Sheet>
);
