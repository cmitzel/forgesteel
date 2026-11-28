import { EditStatus, getMark } from '@/components/panels/new-ui/hero-edit/edit-marks';
import { Button } from 'antd';
import { PageState } from '@/enums/page-state';
import { ReactNode } from 'react';

// The status mark: the state's glyph, then the open choices as a count
export const StatusMark = (props: { status: EditStatus }) => {
	const mark = getMark(props.status.state);
	const open = props.status.open > 0;
	const done = props.status.state === PageState.Completed;
	const className = [ 'nu-edit-status', open ? 'nu-edit-status--open' : '', done ? 'nu-edit-status--done' : '' ].filter(c => !!c).join(' ');
	return (
		<span className={className}>
			{mark ? <span className='nu-edit-mark' aria-hidden='true'>{mark}</span> : null}
			{open ? <span className='nu-edit-count'>{props.status.open}</span> : null}
		</span>
	);
};

interface EditPartProps {
	id: string;
	label: string;
	pick?: string;
	status?: EditStatus;
	// Shown after the label when the part is collapsed, such as "3 features"
	summary?: string;
	onChange?: () => void;
	toggle?: { expanded: boolean, onToggle: () => void };
	children?: ReactNode;
}

/**
 * A part of a section: its heading sticks under the section heading while the part scrolls past, then its body.
 * Reference: docs/new-ui/PLAN.md → Phase 6b (Revision 2).
 */
export const EditPart = (props: EditPartProps) => {
	return (
		<div id={props.id} className='nu-edit-part'>
			<div className='nu-ability-group-head nu-edit-part-head'>
				<div className='nu-edit-part-title'>
					<span className='nu-edit-part-label'>{props.label}</span>
					{props.pick ? <span className='nu-edit-part-pick'>· {props.pick}</span> : null}
					{props.summary ? <span className='nu-edit-part-summary'>· {props.summary}</span> : null}
				</div>
				{props.status ? <StatusMark status={props.status} /> : null}
				{props.onChange ? <Button size='small' onClick={props.onChange}>Change</Button> : null}
				{props.toggle ? <Button size='small' type='text' aria-expanded={props.toggle.expanded} onClick={props.toggle.onToggle}>{props.toggle.expanded ? 'Hide' : 'Show'}</Button> : null}
			</div>
			{props.children}
		</div>
	);
};
