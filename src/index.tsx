import { AppTheme } from '@/components/main/app-theme';
import { DataLoader } from '@/components/panels/data-loader/data-loader';
import { DataManagerProvider } from './contexts/data-context';
import { ErrorBoundary } from '@/components/controls/error-boundary/error-boundary';
import { HashRouter } from 'react-router';
import { Main } from '@/components/main/main.tsx';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { initializeTheme } from '@/utils/theme';
import { registerSW } from 'virtual:pwa-register';

import './style/index.scss';

if (window.navigator.storage && window.navigator.storage.persist) {
	window.navigator.storage
		.persist()
		.catch(() => {
			// Nothing to do here
		});
}

initializeTheme();

// Register Service Worker for PWA functionality
registerSW({
	onRegisterError: error => {
		console.error('SW registration failed: ', error);
	}
});

const root = createRoot(document.getElementById('root')!);
root.render(
	<ErrorBoundary>
		<StrictMode>
			<AppTheme>
				<DataLoader
					onComplete={data => {
						// Set before the first render so the page does not flash the classic UI on reload
						document.documentElement.dataset.ui = data.options.newUI ? 'new' : 'classic';
						root.render(
							<ErrorBoundary>
								<StrictMode>
									<HashRouter>
										<DataManagerProvider
											dataService={data.service}
											initialOptions={data.options}
											initialSession={data.session}
											initialHeroes={data.heroes}
											initialHomebrewSourcebooks={data.homebrewSourcebooks}
											initialBuiltInSourcebooks={data.builtInSourcebooks}
											initialHiddenSourcebookIDs={data.hiddenSourcebookIDs}
										>
											{/* Inside the provider so it can read the options that set data-ui */}
											<AppTheme>
												<Main
													connectionSettings={data.connectionSettings}
													dataService={data.service}
												/>
											</AppTheme>
										</DataManagerProvider>
									</HashRouter>
								</StrictMode>
							</ErrorBoundary>
						);
					}}
				/>
			</AppTheme>
		</StrictMode>
	</ErrorBoundary>
);
