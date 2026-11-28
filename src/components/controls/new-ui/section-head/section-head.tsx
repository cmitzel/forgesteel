import { ReactNode } from 'react';

import './section-head.scss';

/**
 * A section's heading: the diamond and the label, then any controls at the end of the rule (the sheet's Edit
 * buttons, the editor's Change button and status).
 */
export const SectionHead = (props: { id: string, label: ReactNode, children?: ReactNode }) => (
	<div className='nu-hero-section-head'>
		<h2 id={`nu-section-${props.id}-heading`} className='nu-hero-section-heading' tabIndex={-1}>
			<span className='nu-hero-diamond' aria-hidden='true'>◆</span>
			{props.label}
		</h2>
		{props.children}
	</div>
);
