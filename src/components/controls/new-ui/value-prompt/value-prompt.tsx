import { Modal as AntModal, Button } from 'antd';
import { Modal } from '@/components/modals/modal/modal';
import { Sheet } from '@/components/controls/new-ui/sheet/sheet';
import { useLayout } from '@/hooks/use-layout';
import { useState } from 'react';

import './value-prompt.scss';

// An action on a typed amount, e.g. "Take Damage 14"
export interface AmountAction {
	key: string;
	label: string;
	// Enter runs this one
	primary?: boolean;
	apply: (amount: number) => void;
}

// An action that needs no amount, e.g. "Spend a Recovery"
export interface MenuAction {
	key: string;
	label: string;
	detail?: string;
	disabled?: boolean;
	run: () => void;
}

interface Props {
	open: boolean;
	onClose: () => void;
	title: string;
	// Either a number box with these actions...
	amountActions?: AmountAction[];
	// ...or just these buttons
	menuActions?: MenuAction[];
}

/**
 * A small prompt for changing one value: a centred dialog from medium up, a bottom sheet on phones.
 * The number box is a real keyboard on desktop and the phone's own number pad on touch (inputMode numeric).
 */
export const ValuePrompt = (props: Props) => {
	const layout = useLayout();
	const [ entry, setEntry ] = useState<string>('');
	const [ wasOpen, setWasOpen ] = useState<boolean>(props.open);
	if (props.open !== wasOpen) {
		setWasOpen(props.open);
		if (props.open) {
			setEntry('');
		}
	}

	const amount = /^\d+$/.test(entry) ? parseInt(entry, 10) : null;

	const runAmount = (a: AmountAction) => {
		if (amount !== null) {
			a.apply(amount);
			props.onClose();
		}
	};

	const body = props.menuActions ?
		<div className='nu-prompt'>
			<div className='nu-prompt-actions'>
				{
					props.menuActions.map(a => (
						<Button
							key={a.key}
							block={true}
							className='nu-prompt-menu-btn'
							disabled={a.disabled}
							onClick={() => {
								a.run();
								props.onClose();
							}}
						>
							<span>{a.label}</span>
							{a.detail ? <span className='nu-prompt-detail'>{a.detail}</span> : null}
						</Button>
					))
				}
			</div>
		</div>
		:
		<div className='nu-prompt'>
			<input
				className='nu-prompt-input'
				type='text'
				inputMode='numeric'
				pattern='[0-9]*'
				autoComplete='off'
				autoFocus={true}
				aria-label={`${props.title} amount`}
				placeholder='0'
				value={entry}
				onChange={e => setEntry(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
				onKeyDown={e => {
					if (e.key === 'Enter' && props.amountActions && props.amountActions.length > 0) {
						e.preventDefault();
						runAmount(props.amountActions.find(a => a.primary) ?? props.amountActions[0]);
					}
				}}
			/>
			<div className='nu-prompt-actions'>
				{
					(props.amountActions ?? []).map(a => (
						<Button
							key={a.key}
							type={a.primary ? 'primary' : 'default'}
							block={true}
							disabled={amount === null}
							onClick={() => runAmount(a)}
						>
							{amount === null ? a.label : `${a.label} ${amount}`}
						</Button>
					))
				}
			</div>
		</div>;

	if (layout === 'compact') {
		return (
			<Sheet open={props.open} onClose={props.onClose}>
				{
					props.open ?
						<Modal
							toolbar={<span className='nu-prompt-title'>{props.title}</span>}
							content={body}
							onClose={props.onClose}
						/>
						: null
				}
			</Sheet>
		);
	}

	return (
		<AntModal
			open={props.open}
			onCancel={props.onClose}
			title={props.title}
			footer={null}
			width={360}
			centered={true}
			destroyOnHidden={true}
			rootClassName='nu-prompt-dialog'
		>
			{body}
		</AntModal>
	);
};
