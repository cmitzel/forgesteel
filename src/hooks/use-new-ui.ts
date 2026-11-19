import { useOptions } from '@/contexts/data-context';

// True when the user has turned on the new UI (preview) in settings, or opened the app with ?ui=new.
export const useNewUI = (): boolean => {
	return useOptions().newUI;
};
