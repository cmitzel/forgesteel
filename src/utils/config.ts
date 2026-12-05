import { Utils } from '@/utils/utils';

export class Config {
	static getTokenHandlerHost = (): string => {
		return Utils.valueOrDefault(Config.env(import.meta.env.VITE_PATREON_TOKEN_HANDLER_HOST), 'https://warehouse.forgesteel.net');
	};

	static getPatreonWarehouseHost = (): string => {
		return Utils.valueOrDefault(Config.env(import.meta.env.VITE_PATREON_TOKEN_HANDLER_HOST), 'https://warehouse.forgesteel.net');
	};

	// The docker image's .env.production sets placeholders (FORGESTEEL_*) that nginx/env.sh replaces at startup;
	// builds deployed elsewhere (Cloudflare) keep them, so a placeholder counts as unset
	private static env = (value: string | undefined): string | undefined => {
		return value && !value.startsWith('FORGESTEEL_') ? value : undefined;
	};
};
