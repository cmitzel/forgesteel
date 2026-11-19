import { AboutModal } from '@/components/modals/about/about-modal';
import { ErrorBoundary } from '@/components/controls/error-boundary/error-boundary';
import { PageToolbar } from '@/components/panels/new-ui/page-toolbar/page-toolbar';
import { useNavigation } from '@/hooks/use-navigation';
import { useTitle } from '@/hooks/use-title';

import './about-page.scss';

// The new UI shows About as a page rather than in the drawer; the content is the same as the classic About modal
export const AboutPage = () => {
	const navigation = useNavigation();
	useTitle('About');

	return (
		<ErrorBoundary name='about-page'>
			<div className='about-page'>
				<PageToolbar eyebrow='Forge Steel' title='About' />
				<div className='about-page-content'>
					<AboutModal onClose={() => navigation.goToWelcome()} />
				</div>
			</div>
		</ErrorBoundary>
	);
};
