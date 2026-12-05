import { ConnectionSettings } from '@/models/connection-settings';
import { Utils } from '@/utils/utils';
import axios from 'axios';

export interface WarehouseTestResult {
	success: boolean;
	// What to show: "Success! (v1.2.0)", "401 Error: Bad token", "Unable to connect to warehouse: Network Error"
	message: string;
	// Which field the failure points at: the host (it couldn't be reached) or the token (it was refused)
	field?: 'host' | 'token';
}

/**
 * Connecting to a Forge Steel Warehouse by hand (Settings → Sync), shared by both UIs' settings.
 */
export class WarehouseConnectionLogic {
	// The host as it's saved: lower case, no trailing slash
	static normalize = (settings: ConnectionSettings): ConnectionSettings => {
		const copy = Utils.copy(settings);
		copy.warehouseHost = Utils.fixHostnameUrl(settings.warehouseHost);
		return copy;
	};

	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	static getErrorMessage = (err: any) => {
		if (err?.response) {
			const code = err.response.status;
			const msg = err.response.data?.message ?? err.response.data;
			return `${code} Error: ${msg}`;
		}
		return `Unable to connect to warehouse: ${err?.message}`;
	};

	/**
	 * Checks the warehouse is there (its health check, which gives its version), then that it accepts the token.
	 * Warehouses from version 1 take the connection as a POST; older ones as a GET.
	 */
	static test = async (settings: ConnectionSettings): Promise<WarehouseTestResult> => {
		const normalized = WarehouseConnectionLogic.normalize(settings);
		axios.defaults.xsrfCookieName = 'csrf_access_token';
		axios.defaults.xsrfHeaderName = 'X-CSRF-TOKEN';

		let version: string;
		try {
			const response = await axios.get(`${normalized.warehouseHost}/healthz`);
			version = response.data.version;
		} catch (err) {
			console.error('Error connecting to Warehouse', err);
			return { success: false, message: WarehouseConnectionLogic.getErrorMessage(err), field: 'host' };
		}

		try {
			const major = parseInt(version.split('.')[0]);
			await axios.request({
				url: `${normalized.warehouseHost}/connect`,
				method: major > 0 ? 'post' : 'get',
				headers: { Authorization: `Bearer ${normalized.warehouseToken}` },
				withCredentials: true,
				withXSRFToken: true
			});
			return { success: true, message: `Success! (v${version})` };
		} catch (err) {
			console.error('Error connecting to Warehouse', err);
			return { success: false, message: WarehouseConnectionLogic.getErrorMessage(err), field: 'token' };
		}
	};
}
