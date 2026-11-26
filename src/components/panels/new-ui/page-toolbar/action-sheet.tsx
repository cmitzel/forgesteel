import { Modal } from '@/components/modals/modal/modal';
import { Sheet } from '@/components/controls/new-ui/sheet/sheet';
import { ToolbarAction } from '@/components/panels/new-ui/nav-types';

import './action-sheet.scss';

interface Props {
	open: boolean;
	// Shown above the actions, e.g. the hero's name
	title: string;
	actions: ToolbarAction[];
	onRun: (action: ToolbarAction) => void;
	onClose: () => void;
}

/**
 * The "..." menu on phones: the same actions as the desktop dropdown, as full-width rows in a bottom sheet.
 * An action with children (Export as ▸) becomes a labelled group instead of a flyout submenu.
 */
export const ActionSheet = (props: Props) => {
	const run = (action: ToolbarAction) => {
		props.onClose();
		props.onRun(action);
	};

	const renderRow = (action: ToolbarAction) => (
		<button
			key={action.key}
			type='button'
			className={action.danger ? 'nu-action-row nu-action-row--danger' : 'nu-action-row'}
			disabled={action.disabled}
			onClick={() => run(action)}
		>
			<span className='nu-action-row-icon' aria-hidden='true'>{action.icon}</span>
			<span>{action.label}</span>
		</button>
	);

	return (
		<Sheet open={props.open} onClose={props.onClose}>
			{
				props.open ?
					<Modal
						toolbar={<div className='nu-action-sheet-title'>{props.title}</div>}
						content={
							<div className='nu-action-sheet'>
								{
									props.actions.map(action => (
										action.children ?
											<div key={action.key} className='nu-action-group' role='group' aria-label={action.label}>
												<div className='nu-action-group-label' aria-hidden='true'>{action.label}</div>
												{action.children.map(renderRow)}
											</div>
											: renderRow(action)
									))
								}
							</div>
						}
						onClose={props.onClose}
					/>
					: null
			}
		</Sheet>
	);
};
