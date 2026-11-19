import { Button, Drawer, Space } from 'antd';
import { useDataManager, useOptions } from '@/contexts/data-context';
import { ButtonGroup } from '@/components/controls/button-group/button-group';
import { Modal } from '@/components/modals/modal/modal';
import { useState } from 'react';

import './cookie-consent.scss';

interface Props {
	// footer: the classic footer's button group, which opens the notice. shell: the new UI's banner, with the choice inline.
	variant: 'footer' | 'shell';
}

export const CookieConsent = (props: Props) => {
	const options = useOptions();
	const dataManager = useDataManager();
	const [ showNotice, setShowNotice ] = useState<boolean>(false);

	const onOK = () => {
		dataManager.saveOptions({ ...options, cookieConsent: true });
		setShowNotice(false);
	};

	const onCancel = () => {
		window.location.assign('https://www.google.com');
	};

	const openNotice = () => setShowNotice(true);

	return (
		<>
			{
				options.cookieConsent ?
					null
					: props.variant === 'shell' ?
						<div className='nu-cookie-banner' role='region' aria-label='Cookie notice'>
							<div className='nu-cookie-banner-text'>
								Just so you know, <b>FORGE STEEL</b> uses cookies. We good?
							</div>
							<div className='nu-cookie-banner-actions'>
								<Button onClick={onCancel}>No thanks</Button>
								<Button type='primary' onClick={onOK}>That's fine</Button>
							</div>
						</div>
						:
						<ButtonGroup
							buttons={[
								{ type: 'button', label: 'Cookies', onClick: openNotice }
							]}
						/>
			}
			<Drawer open={showNotice} onClose={() => setShowNotice(false)} closeIcon={null} size={500}>
				<Modal
					content={
						showNotice ?
							<Space orientation='vertical' style={{ width: '100%', padding: '20px' }}>
								<div className='ds-text'>
									Just so you know, <b>FORGE STEEL</b> uses cookies. We good?
								</div>
								<Button type='primary' block={true} onClick={onOK}>
									Yes, obviously that's completely fine
								</Button>
								<Button block={true} onClick={onCancel}>
									I'm not OK with that, I had a bad experience with cookies as a child
								</Button>
							</Space>
							: null
					}
					onClose={() => setShowNotice(false)}
				/>
			</Drawer>
		</>
	);
};
