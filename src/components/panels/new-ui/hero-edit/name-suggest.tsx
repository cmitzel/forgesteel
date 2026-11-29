import { Button, Dropdown } from 'antd';
import { Collections } from '@/utils/collections';
import { NameGenerator } from '@/utils/name-generator';
import { ThunderboltOutlined } from '@ant-design/icons';
import { useState } from 'react';

const COUNT = 5;

const generate = () => Collections.sort(Array.from({ length: COUNT }, () => NameGenerator.generateName()), x => x);

/**
 * A button beside a name field that offers a few generated names; "More names" draws a fresh set.
 */
export const NameSuggest = (props: { onSelect: (value: string) => void }) => {
	const [ names, setNames ] = useState<string[]>([]);
	const [ open, setOpen ] = useState<boolean>(false);

	return (
		<Dropdown
			trigger={[ 'click' ]}
			open={open}
			onOpenChange={(value, info) => {
				if (value) {
					setNames(generate());
				}
				// Picking "More names" keeps the menu open
				if (value || info.source === 'trigger') {
					setOpen(value);
				}
			}}
			menu={{
				items: [
					...names.map(name => ({ key: name, label: name })),
					{ type: 'divider' as const },
					{ key: 'more', label: 'More names' }
				],
				onClick: info => {
					if (info.key === 'more') {
						setNames(generate());
						return;
					}
					setOpen(false);
					props.onSelect(info.key);
				}
			}}
		>
			<Button aria-label='Suggest a name' title='Suggest a name' icon={<ThunderboltOutlined />} />
		</Dropdown>
	);
};
