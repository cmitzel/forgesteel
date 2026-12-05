// Settings a deployment gives a new device: a warehouse to connect to, and which UI to start in.
// Served by the Cloudflare Worker (server/index.ts); other hosts answer /api/defaults with index.html or nothing,
// which counts as no defaults.
export interface DeploymentDefaults {
	warehouseHost?: string;
	warehouseToken?: string;
	ui?: string;
}

export class DeploymentDefaultsService {
	static readonly url = '/api/defaults';

	static get = async (): Promise<DeploymentDefaults | null> => {
		try {
			const response = await fetch(DeploymentDefaultsService.url, { headers: { Accept: 'application/json' } });
			if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) {
				return null;
			}
			return await response.json() as DeploymentDefaults;
		} catch {
			return null;
		}
	};
}
