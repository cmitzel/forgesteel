import { ReactNode, isValidElement, useState } from 'react';
import { AppShell } from '@/components/main/new-ui/app-shell';
import { Drawer } from 'antd';
import { ErrorBoundary } from '@/components/controls/error-boundary/error-boundary';
import { FooterParams } from '@/components/panels/app-footer/app-footer';
import { Outlet } from 'react-router';
import { PageChromeProvider } from '@/components/main/new-ui/page-chrome-context';
import { ReferenceModal } from '@/components/modals/reference/reference-modal';
import { SettingsModal } from '@/components/modals/settings/settings-modal';
import { Sheet } from '@/components/controls/new-ui/sheet/sheet';
import { SourcebooksModal } from '@/components/modals/sourcebooks/sourcebooks-modal';
import { useNewUI } from '@/hooks/use-new-ui';

// Views too big for a sheet; in the new UI they open as a large dialog (full height on phones)
const dialogViews: unknown[] = [ ReferenceModal, SettingsModal, SourcebooksModal ];

interface Props {
	drawer: ReactNode;
	setDrawer: React.Dispatch<React.SetStateAction<ReactNode>>;
	footerParams: FooterParams;
}

export const MainLayout = (props: Props) => {
	const newUI = useNewUI();

	// Views too big for a sheet open as a dialog. Remembered while the slot is empty, so it closes the way it opened
	const [ sheetVariant, setSheetVariant ] = useState<'sheet' | 'dialog'>('sheet');
	if (props.drawer !== null) {
		const variant = isValidElement(props.drawer) && dialogViews.includes(props.drawer.type) ? 'dialog' : 'sheet';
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
				newUI ?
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
