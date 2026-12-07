import { DatabaseSync } from 'node:sqlite';

// D1 refuses statements over 100 KB, so documents are written in pieces well under that (4 bytes a character at most, quotes doubled)
const CHUNK = 12000;

export const quote = (value: string | number | null) => {
	if (value === null) {
		return 'NULL';
	}
	if (typeof value === 'number') {
		return String(value);
	}
	return `'${value.replace(/'/g, '\'\'')}'`;
};

const documentSql = (userID: number, kind: string, id: string, data: string) => {
	const statements = [ `INSERT INTO documents (user_id, kind, id, data) VALUES (${userID}, ${quote(kind)}, ${quote(id)}, '');` ];
	for (let start = 0; start < data.length; start += CHUNK) {
		statements.push(`UPDATE documents SET data = data || ${quote(data.slice(start, start + CHUNK))} WHERE user_id = ${userID} AND kind = ${quote(kind)} AND id = ${quote(id)};`);
	}
	return statements;
};

/**
 * The Python warehouse's SQLite database as SQL for D1 (npx wrangler d1 execute <db> --remote --file <file>): its users,
 * keeping their IDs and argon2 key hashes (so existing API keys work), and their heroes, homebrew, session and hidden sourcebooks.
 * Run against an empty database: it doesn't replace anything.
 */
export const toImportSql = (warehouse: DatabaseSync): string[] => {
	const statements: string[] = [];

	const users = warehouse.prepare('SELECT id, name, auth_key FROM user ORDER BY id').all() as { id: number, name: string | null, auth_key: string | null }[];
	users.forEach(user => {
		statements.push(`INSERT INTO users (id, name, key_hash) VALUES (${user.id}, ${quote(user.name ?? `User ${user.id}`)}, ${quote(user.auth_key)});`);
	});

	const lists = [ [ 'fs_hero', 'forgesteel-heroes' ], [ 'fs_homebrew', 'forgesteel-homebrew-settings' ] ];
	lists.forEach(([ table, kind ]) => {
		const rows = warehouse.prepare(`SELECT id, user_id, data FROM ${table} ORDER BY rowid`).all() as { id: string, user_id: number, data: string | null }[];
		rows
			.filter(row => row.data !== null)
			.forEach(row => statements.push(...documentSql(row.user_id, kind, row.id, row.data!)));
	});

	const singles = [ [ 'fs_session', 'forgesteel-session' ], [ 'fs_hidden_settings', 'forgesteel-hidden-setting-ids' ] ];
	singles.forEach(([ table, kind ]) => {
		const rows = warehouse.prepare(`SELECT user_id, data FROM ${table} WHERE user_id IS NOT NULL`).all() as { user_id: number, data: string | null }[];
		rows
			.filter(row => row.data !== null)
			.forEach(row => statements.push(...documentSql(row.user_id, kind, '', row.data!)));
	});

	return statements;
};

// A new user with an API key's secret already hashed (hashSecret); returns the user's ID, which with the secret makes the key (makeApiKey)
export const toAddUserSql = (name: string, keyHash: string) => `INSERT INTO users (name, key_hash) VALUES (${quote(name)}, ${quote(keyHash)}) RETURNING id;`;
