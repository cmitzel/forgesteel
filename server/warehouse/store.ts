import { D1Database } from '../d1';

export interface User {
	id: number;
	name: string;
	email: string | null;
	key_hash: string | null;
}

// The warehouse's data keys: lists of documents by ID, and one document per user
export const LIST_KINDS = [ 'forgesteel-heroes', 'forgesteel-homebrew-settings' ] as const;
export const SINGLE_KINDS = [ 'forgesteel-session', 'forgesteel-hidden-setting-ids' ] as const;
export type ListKind = typeof LIST_KINDS[number];
export type SingleKind = typeof SINGLE_KINDS[number];

/**
 * The warehouse's users and documents, in D1.
 */
export class WarehouseStore {
	private db: D1Database;

	constructor(db: D1Database) {
		this.db = db;
	}

	getUser = (id: number) => {
		return this.db.prepare('SELECT id, name, email, key_hash FROM users WHERE id = ?').bind(id).first<User>();
	};

	// The user for an email Access signed in; a new email gets a new user
	getOrCreateUserByEmail = async (email: string) => {
		const normalized = email.trim().toLowerCase();
		const existing = await this.db.prepare('SELECT id, name, email, key_hash FROM users WHERE email = ?').bind(normalized).first<User>();
		if (existing) {
			return existing;
		}
		await this.db.prepare('INSERT INTO users (name, email) VALUES (?, ?) ON CONFLICT (email) DO NOTHING').bind(normalized, normalized).run();
		return (await this.db.prepare('SELECT id, name, email, key_hash FROM users WHERE email = ?').bind(normalized).first<User>())!;
	};

	setKeyHash = async (userID: number, keyHash: string) => {
		await this.db.prepare('UPDATE users SET key_hash = ? WHERE id = ?').bind(keyHash, userID).run();
	};

	list = async (userID: number, kind: ListKind): Promise<unknown[]> => {
		const rows = await this.db.prepare('SELECT data FROM documents WHERE user_id = ? AND kind = ? ORDER BY rowid').bind(userID, kind).all<{ data: string }>();
		return rows.results.map(row => JSON.parse(row.data));
	};

	get = async (userID: number, kind: string, id: string): Promise<unknown | undefined> => {
		const row = await this.db.prepare('SELECT data FROM documents WHERE user_id = ? AND kind = ? AND id = ?').bind(userID, kind, id).first<{ data: string }>();
		return row ? JSON.parse(row.data) : undefined;
	};

	put = async (userID: number, kind: string, id: string, data: unknown) => {
		await this.db.prepare(
			`INSERT INTO documents (user_id, kind, id, data) VALUES (?, ?, ?, ?)
			ON CONFLICT (user_id, kind, id) DO UPDATE SET data = excluded.data, version = version + 1, updated_at = datetime('now')`
		).bind(userID, kind, id, JSON.stringify(data)).run();
	};

	// Whether there was anything to delete
	delete = async (userID: number, kind: string, id: string) => {
		const existing = await this.get(userID, kind, id);
		if (existing === undefined) {
			return false;
		}
		await this.db.prepare('DELETE FROM documents WHERE user_id = ? AND kind = ? AND id = ?').bind(userID, kind, id).run();
		return true;
	};
}
