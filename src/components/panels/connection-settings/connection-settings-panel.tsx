import { Alert, Button, Flex, Input, Space } from 'antd';
import { CloudServerOutlined, SaveOutlined } from '@ant-design/icons';
import { JSX, useState } from 'react';
import { ConnectionSettings } from '@/models/connection-settings';
import { HeaderText } from '@/components/controls/header-text/header-text';
import { TextInput } from '@/components/controls/text-input/text-input';
import { Toggle } from '@/components/controls/toggle/toggle';
import { Utils } from '@/utils/utils';
import { WarehouseConnectionLogic } from '@/logic/warehouse-connection-logic';

interface Props {
	connectionSettings: ConnectionSettings;
	setConnectionSettings: (settings: ConnectionSettings) => void;
}

export const ConnectionSettingsPanel = (props: Props) => {
	const [ connectionSettings, setConnectionSettings ] = useState<ConnectionSettings>(Utils.copy(props.connectionSettings));
	const [ connectionSettingsChanged, setConnectionSettingsChanged ] = useState<boolean>(false);
	const [ testingWarehouseConnection, setTestingWarehouseConnection ] = useState<boolean>(false);
	const [ testStatusAlert, setTestStatusAlert ] = useState<JSX.Element | null>(null);

	const [ hostInputStatus, setHostInputStatus ] = useState<'error' | undefined>(undefined);
	const [ tokenInputStatus, setTokenInputStatus ] = useState<'error' | undefined>(undefined);

	const setUseManualWarehouse = (value: boolean) => {
		const copy = Utils.copy(connectionSettings);
		copy.useManualWarehouse = value;
		setConnectionSettings(copy);
		setConnectionSettingsChanged(true);
	};

	const setWarehouseUrl = (value: string) => {
		setHostInputStatus(undefined);
		const copy = Utils.copy(connectionSettings);
		copy.warehouseHost = value;
		setConnectionSettings(copy);
		setConnectionSettingsChanged(true);
	};

	const setWarehouseToken = (value: string) => {
		setTokenInputStatus(undefined);
		const copy = Utils.copy(connectionSettings);
		copy.warehouseToken = value;
		setConnectionSettings(copy);
		setConnectionSettingsChanged(true);
	};

	const normalizeSettings = () => {
		const copy = WarehouseConnectionLogic.normalize(connectionSettings);
		setConnectionSettings(copy);
		return copy;
	};

	const testWarehouseConnection = () => {
		const settings = normalizeSettings();
		setHostInputStatus(undefined);
		setTokenInputStatus(undefined);
		setTestingWarehouseConnection(true);

		WarehouseConnectionLogic.test(settings)
			.then(result => {
				if (result.field === 'host') {
					setHostInputStatus('error');
				}
				if (result.field === 'token') {
					setTokenInputStatus('error');
				}
				setTestStatusAlert(<Alert title={result.message} type={result.success ? 'success' : 'error'} showIcon closable />);
			})
			.finally(() => {
				setTestingWarehouseConnection(false);
				setTimeout(() => {
					setTestStatusAlert(null);
				}, 10000);
			});
	};

	const saveWarehouseSettings = () => {
		normalizeSettings();
		props.setConnectionSettings(connectionSettings);
		setConnectionSettingsChanged(false);
	};

	return (
		<Space orientation='vertical' style={{ width: '100%' }}>
			{
				connectionSettings.usePatreonWarehouse &&
					<Alert
						type='warning'
						title="You are a patron with automatic access to the Patron Warehouse - you don't need to manually connect to anything!"
						showIcon={true}
					/>
			}
			<Toggle
				label='Manually connect with Forge Steel Warehouse'
				value={connectionSettings.useManualWarehouse}
				onChange={setUseManualWarehouse}
			/>
			{
				connectionSettings.useManualWarehouse ?
					<>
						<HeaderText>Warehouse Host</HeaderText>
						<TextInput
							placeholder='Warehouse Host'
							allowClear={true}
							status={hostInputStatus}
							value={connectionSettings.warehouseHost}
							onChange={setWarehouseUrl}
						/>
						<HeaderText>API Token</HeaderText>
						<Input.Password
							placeholder='Warehouse API Token'
							status={tokenInputStatus}
							value={connectionSettings.warehouseToken}
							onChange={e => setWarehouseToken(e.target.value)}
						/>
					</>
					: null
			}
			<Flex gap='small' justify='flex-end' wrap>
				{
					connectionSettings.useManualWarehouse ?
						<Button
							variant='solid'
							loading={testingWarehouseConnection}
							icon={<CloudServerOutlined />}
							onClick={testWarehouseConnection}
						>
							Test Connection
						</Button>
						: null
				}
				<Button
					color='primary'
					variant='solid'
					icon={<SaveOutlined />}
					onClick={saveWarehouseSettings}
					disabled={!connectionSettingsChanged}
				>
					Save
				</Button>
			</Flex>
			{testStatusAlert}
		</Space>
	);
};
