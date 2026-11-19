import { MenuProps, Modal } from 'antd';
import { ReactNode, useState } from 'react';
import { ToolbarAction } from '@/components/panels/new-ui/nav-types';

type MenuItems = NonNullable<MenuProps['items']>;

// Runs toolbar actions, asking first for danger ones, and builds the same actions as "..." menu items
export const useToolbarActions = () => {
	const [ pending, setPending ] = useState<ToolbarAction | null>(null);

	const run = (action: ToolbarAction) => {
		if (action.danger) {
			setPending(action);
		} else {
			action.onClick?.();
		}
	};

	const toMenuItems = (actions: ToolbarAction[]): MenuItems => actions.map(action => ({
		key: action.key,
		label: action.label,
		icon: action.icon,
		disabled: action.disabled,
		danger: action.danger,
		children: action.children ? toMenuItems(action.children) : undefined,
		onClick: action.children ? undefined : () => run(action)
	}));

	const confirmDialog: ReactNode = (
		<Modal
			open={pending !== null}
			title={pending?.label}
			okText={pending?.label}
			okButtonProps={{ danger: true }}
			onOk={() => {
				pending?.onClick?.();
				setPending(null);
			}}
			onCancel={() => setPending(null)}
		>
			{pending?.confirm ?? 'This can\'t be undone; are you sure?'}
		</Modal>
	);

	return { run, toMenuItems, confirmDialog };
};
