import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FactoryLogic } from '@/logic/factory-logic';
import { WarehouseConnectionLogic } from '@/logic/warehouse-connection-logic';
import axios from 'axios';

vi.mock('axios', () => ({
	default: { defaults: {}, get: vi.fn(), request: vi.fn() }
}));

const settings = () => ({ ...FactoryLogic.createConnectionSettings(), useManualWarehouse: true, warehouseHost: 'HTTP://Warehouse.local//', warehouseToken: 'abc' });

describe('WarehouseConnectionLogic', () => {
	beforeEach(() => {
		vi.mocked(axios.get).mockReset();
		vi.mocked(axios.request).mockReset();
		vi.spyOn(console, 'error').mockImplementation(() => null);
	});

	it('normalizes the host', () => {
		expect(WarehouseConnectionLogic.normalize(settings()).warehouseHost).toBe('http://warehouse.local');
	});

	it('connects with the token, posting to a version 1 warehouse', async () => {
		vi.mocked(axios.get).mockResolvedValue({ data: { version: '1.2.0' } });
		vi.mocked(axios.request).mockResolvedValue({});
		const result = await WarehouseConnectionLogic.test(settings());
		expect(result).toEqual({ success: true, message: 'Success! (v1.2.0)' });
		expect(axios.get).toHaveBeenCalledWith('http://warehouse.local/healthz');
		expect(vi.mocked(axios.request).mock.calls[0][0]).toMatchObject({ url: 'http://warehouse.local/connect', method: 'post', headers: { Authorization: 'Bearer abc' } });
	});

	it('blames the host when it can\'t be reached, and the token when it\'s refused', async () => {
		vi.mocked(axios.get).mockRejectedValueOnce(new Error('Network Error'));
		expect(await WarehouseConnectionLogic.test(settings())).toEqual({ success: false, message: 'Unable to connect to warehouse: Network Error', field: 'host' });

		vi.mocked(axios.get).mockResolvedValue({ data: { version: '0.9.0' } });
		vi.mocked(axios.request).mockRejectedValue({ response: { status: 401, data: { message: 'Bad token' } } });
		expect(await WarehouseConnectionLogic.test(settings())).toEqual({ success: false, message: '401 Error: Bad token', field: 'token' });
		expect(vi.mocked(axios.request).mock.calls[0][0]).toMatchObject({ method: 'get' });
	});
});
