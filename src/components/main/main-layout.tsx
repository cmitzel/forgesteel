import { AppShell } from '@/components/main/new-ui/app-shell';
import { Drawer } from 'antd';
import { ErrorBoundary } from '@/components/controls/error-boundary/error-boundary';
import { FooterParams } from '@/components/panels/app-footer/app-footer';
import { Outlet } from 'react-router';
import { ReactNode } from 'react';
import { useNewUI } from '@/hooks/use-new-ui';

interface Props {
	drawer: ReactNode;
	setDrawer: React.Dispatch<React.SetStateAction<ReactNode>>;
	footerParams: FooterParams;
}

export const MainLayout = (props: Props) => {
	const newUI = useNewUI();

	return (
		<ErrorBoundary name='main-layout'>
			{
				newUI ?
					<AppShell footerParams={props.footerParams} />
					:
					<div className='main'>
						<Outlet />
					</div>
			}
			<Drawer open={props.drawer !== null} onClose={() => props.setDrawer(null)} closeIcon={null} size={500}>
				{props.drawer}
			</Drawer>
		</ErrorBoundary>
	);
};
