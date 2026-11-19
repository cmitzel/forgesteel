import { Outlet, useLocation } from 'react-router';
import { ReactNode, isValidElement, useState } from 'react';
import { AppShell } from '@/components/main/new-ui/app-shell';
import { Drawer } from 'antd';
import { ErrorBoundary } from '@/components/controls/error-boundary/error-boundary';
import { FooterParams } from '@/components/panels/app-footer/app-footer';
import { PageChromeProvider } from '@/components/main/new-ui/page-chrome-context';
import { ReferenceModal } from '@/components/modals/reference/reference-modal';
import { Sheet } from '@/components/controls/new-ui/sheet/sheet';
import { useNewUI } from '@/hooks/use-new-ui';

interface Props {
	drawer: ReactNode;
	setDrawer: React.Dispatch<React.SetStateAction<ReactNode>>;
	footerParams: FooterParams;
}

export const MainLayout = (props: Props) => {
	const newUI = useNewUI();
	const location = useLocation();

	// TRIAL: only the hero view uses the new Sheet until it's signed off; everything else keeps the drawer
	const useSheet = newUI && location.pathname.startsWith('/hero/view');

	// Views too big for a sheet open as a dialog. Remembered while the slot is empty, so it closes the way it opened
	const [ sheetVariant, setSheetVariant ] = useState<'sheet' | 'dialog'>('sheet');
	if (props.drawer !== null) {
		const variant = isValidElement(props.drawer) && props.drawer.type === ReferenceModal ? 'dialog' : 'sheet';
		if (variant !== sheetVariant) {
			setSheetVariant(variant);
		}
	}

	return (
		<ErrorBoundary name='main-layout'>
			{
				newUI ?
					<PageChromeProvider>
						<AppShell footerParams={props.footerParams} />
					</PageChromeProvider>
					:
					<div className='main'>
						<Outlet />
					</div>
			}
			{
				useSheet ?
					<Sheet open={props.drawer !== null} onClose={() => props.setDrawer(null)} variant={sheetVariant}>
						{props.drawer}
					</Sheet>
					:
					<Drawer open={props.drawer !== null} onClose={() => props.setDrawer(null)} closeIcon={null} size={500}>
						{props.drawer}
					</Drawer>
			}
		</ErrorBoundary>
	);
};
