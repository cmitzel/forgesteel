// The Cloudflare Worker (HOSTING.md). Static assets are served directly;
// only /api/* runs this script (see run_worker_first in wrangler.jsonc).

import { WarehouseEnv, createWarehouseApp } from './warehouse/app';

const warehouse = createWarehouseApp();

interface Env extends WarehouseEnv {
	ASSETS: { fetch: (request: Request) => Promise<Response> };
	// Where a new device's warehouse is; without it, this Worker's own /api/warehouse
	DEFAULT_WAREHOUSE_HOST?: string;
	// A secret: wrangler secret put DEFAULT_WAREHOUSE_TOKEN
	DEFAULT_WAREHOUSE_TOKEN?: string;
	DEFAULT_UI?: string;
}

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url);

		// Settings a new device starts with (DeploymentDefaultsService). Only answered behind Cloudflare Access:
		// Access adds this header to every request it lets through, so without it the token is never sent.
		if (url.pathname === '/api/defaults') {
			if (!request.headers.has('Cf-Access-Jwt-Assertion')) {
				return new Response('Not found', { status: 404 });
			}
			return Response.json(
				{
					warehouseHost: env.DEFAULT_WAREHOUSE_HOST || `${url.origin}/api/warehouse`,
					warehouseToken: env.DEFAULT_WAREHOUSE_TOKEN,
					ui: env.DEFAULT_UI
				},
				{ headers: { 'Cache-Control': 'no-store' } }
			);
		}

		// The Forge Steel Warehouse's API, from D1 (docs/live-sessions/DESIGN.md → Phase 1)
		if ((url.pathname === '/api/warehouse') || url.pathname.startsWith('/api/warehouse/')) {
			return warehouse.fetch(request, env);
		}

		return env.ASSETS.fetch(request);
	}
};
