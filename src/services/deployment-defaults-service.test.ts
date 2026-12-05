import { afterEach, describe, expect, it, vi } from 'vitest';
import { DeploymentDefaultsService } from '@/services/deployment-defaults-service';

const respond = (body: string, contentType: string, status = 200) => {
	vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body, { status: status, headers: { 'content-type': contentType } })));
};

describe('DeploymentDefaultsService', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('returns the Worker\'s defaults', async () => {
		respond('{"warehouseHost":"https://w.example","warehouseToken":"t","ui":"new"}', 'application/json');
		expect(await DeploymentDefaultsService.get()).toEqual({ warehouseHost: 'https://w.example', warehouseToken: 't', ui: 'new' });
	});

	it('treats a host without the endpoint as having no defaults', async () => {
		respond('<!doctype html>', 'text/html');
		expect(await DeploymentDefaultsService.get()).toBeNull();

		respond('Not found', 'text/plain', 404);
		expect(await DeploymentDefaultsService.get()).toBeNull();

		vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
		expect(await DeploymentDefaultsService.get()).toBeNull();
	});
});
