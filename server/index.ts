// The Cloudflare Worker for forgesteel.example.com. Static assets are served directly;
// only /api/* runs this script (see run_worker_first in wrangler.jsonc).

interface Env {
	ASSETS: { fetch: (request: Request) => Promise<Response> };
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
					warehouseHost: env.DEFAULT_WAREHOUSE_HOST,
					warehouseToken: env.DEFAULT_WAREHOUSE_TOKEN,
					ui: env.DEFAULT_UI
				},
				{ headers: { 'Cache-Control': 'no-store' } }
			);
		}

		return env.ASSETS.fetch(request);
	}
};
