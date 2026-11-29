import { Button } from 'antd';
import { CloseOutlined } from '@ant-design/icons';
import { ReactNode } from 'react';

import './picked-row.scss';

interface Props {
	// What was picked: its name, or something drawn (e.g. characteristic values)
	name: ReactNode;
	// The name as plain text, for the buttons' labels
	text: string;
	summary?: ReactNode;
	warning?: string;
	// Opens the pick's full card
	onOpen?: () => void;
	// Pick something else in its place (reopens the picker)
	onChange?: () => void;
	// Take it off (an ×)
	onRemove?: () => void;
	// Under the row: the pick's own choices, or its full text
	children?: ReactNode;
}

/**
 * A pick that's been made, wherever the editor shows one (choices, characteristics, culture aspects, the inciting
 * incident): a raised row with a gold edge, the pick and a line about it, and Change and an × (remove) at the right.
 */
export const PickedRow = (props: Props) => {
	const main = (
		<>
			<span className='nu-picked-name'>{props.name}</span>
			{props.summary ? <span className='nu-picked-summary'>{props.summary}</span> : null}
			{props.warning ? <span className='nu-picked-warning'>{props.warning}</span> : null}
		</>
	);

	return (
		<div className='nu-picked'>
			<div className='nu-picked-row'>
				{
					props.onOpen ?
						<button type='button' className='nu-picked-main nu-picked-main--open' aria-label={`${props.text}: show details`} onClick={props.onOpen}>{main}</button>
						: <div className='nu-picked-main'>{main}</div>
				}
				{props.onChange ? <Button type='text' aria-label={`Change ${props.text}`} onClick={props.onChange}>Change</Button> : null}
				{props.onRemove ? <Button type='text' aria-label={`Remove ${props.text}`} title='Remove' icon={<CloseOutlined />} onClick={props.onRemove} /> : null}
			</div>
			{props.children ? <div className='nu-picked-below'>{props.children}</div> : null}
		</div>
	);
};
