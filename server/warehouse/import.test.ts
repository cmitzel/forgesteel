import { checkSecret, hashSecret } from './auth';
import { describe, expect, test } from 'vitest';
import { toAddUserSql, toImportSql } from './import';
import { DatabaseSync } from 'node:sqlite';
import { argon2id } from 'hash-wasm';
import { createTestD1 } from '../test/sqlite-d1';
import { createWarehouseApp } from './app';
import { readFileSync } from 'node:fs';

// The Python warehouse's tables (forgesteel-warehouse's migrations), with only the columns the import reads
const createPythonWarehouse = () => {
	const db = new DatabaseSync(':memory:');
	db.exec(`
		CREATE TABLE user (id INTEGER PRIMARY KEY, name VARCHAR(100), auth_key VARCHAR(120), patreon_id VARCHAR(12));
		CREATE TABLE fs_hero (id VARCHAR(100) PRIMARY KEY, user_id INTEGER NOT NULL, data JSON);
		CREATE TABLE fs_homebrew (id VARCHAR(100) PRIMARY KEY, user_id INTEGER NOT NULL, data JSON);
		CREATE TABLE fs_session (id INTEGER PRIMARY KEY, user_id INTEGER UNIQUE, data JSON);
		CREATE TABLE fs_hidden_settings (id INTEGER PRIMARY KEY, user_id INTEGER UNIQUE, data JSON);
	`);
	return db;
};

describe('toImportSql', () => {
	test('moves users and their documents, and existing API keys still work', async () => {
		const python = createPythonWarehouse();
		const hash = await argon2id({ password: 'k3y', salt: crypto.getRandomValues(new Uint8Array(16)), iterations: 1, memorySize: 64, parallelism: 1, hashLength: 32, outputType: 'encoded' });
		python.prepare('INSERT INTO user (id, name, auth_key) VALUES (?, ?, ?)').run(42, 'default_user', hash);
		python.prepare('INSERT INTO user (id, name, auth_key, patreon_id) VALUES (?, ?, ?, ?)').run(43, 'Patron', null, '123');

		// Big enough to need several pieces, with quotes and characters outside ASCII
		const big = { id: 'h-big', name: 'O\'Brien — the “quoted” ☃', notes: 'x'.repeat(50000) };
		const small = { id: 'h-small', name: 'Keth' };
		python.prepare('INSERT INTO fs_hero (id, user_id, data) VALUES (?, ?, ?)').run(big.id, 42, JSON.stringify(big));
		python.prepare('INSERT INTO fs_hero (id, user_id, data) VALUES (?, ?, ?)').run(small.id, 42, JSON.stringify(small));
		python.prepare('INSERT INTO fs_homebrew (id, user_id, data) VALUES (?, ?, ?)').run('b1', 43, JSON.stringify({ id: 'b1' }));
		python.prepare('INSERT INTO fs_session (user_id, data) VALUES (?, ?)').run(42, JSON.stringify({ encounters: [] }));
		python.prepare('INSERT INTO fs_hidden_settings (user_id, data) VALUES (?, ?)').run(42, JSON.stringify([ 'orden' ]));

		const statements = toImportSql(python);
		statements.forEach(sql => expect(new TextEncoder().encode(sql).length).toBeLessThan(100000));

		const d1 = createTestD1();
		d1.sqlite.exec(statements.join('\n'));

		const app = createWarehouseApp();
		const env = { DB: d1, WAREHOUSE_JWT_SECRET: 's' };
		const base = 'http://localhost/api/warehouse';
		const connect = await app.request(`${base}/connect`, { method: 'POST', headers: { Authorization: 'Bearer $42$k3y' } }, env);
		expect(connect.status).toBe(200);
		const { access_token } = await connect.json() as { access_token: string };
		const get = async (path: string) => (await (await app.request(`${base}${path}`, { headers: { Authorization: `Bearer ${access_token}` } }, env)).json() as { data: unknown }).data;

		expect(await get('/data/forgesteel-heroes')).toEqual([ big, small ]);
		expect(await get('/data/forgesteel-session')).toEqual({ encounters: [] });
		expect(await get('/data/forgesteel-hidden-setting-ids')).toEqual([ 'orden' ]);
		expect(await get('/data/forgesteel-homebrew-settings')).toEqual([]);

		const patron = d1.sqlite.prepare('SELECT name, key_hash FROM users WHERE id = 43').get();
		expect(patron).toEqual({ name: 'Patron', key_hash: null });
	});
});

describe('toAddUserSql', () => {
	test('adds a user whose key works', async () => {
		const db = new DatabaseSync(':memory:');
		db.exec(readFileSync(new URL('../migrations/0001_warehouse.sql', import.meta.url), 'utf8'));
		const row = db.prepare(toAddUserSql('O\'Brien', await hashSecret('s3cret'))).get() as { id: number };
		const user = db.prepare('SELECT name, key_hash FROM users WHERE id = ?').get(row.id) as { name: string, key_hash: string };

		expect(user.name).toBe('O\'Brien');
		expect((await checkSecret('s3cret', user.key_hash)).ok).toBe(true);
	});
});
