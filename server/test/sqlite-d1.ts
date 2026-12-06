import { D1Database, D1PreparedStatement } from '../d1';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

// D1 for tests: the same SQL, run by Node's built-in SQLite, with the server's migrations applied
export const createTestD1 = (): D1Database & { sqlite: DatabaseSync } => {
	const sqlite = new DatabaseSync(':memory:');
	sqlite.exec(readFileSync(new URL('../migrations/0001_warehouse.sql', import.meta.url), 'utf-8'));

	const statement = (query: string, values: unknown[] = []): D1PreparedStatement => ({
		bind: (...next: unknown[]) => statement(query, next),
		first: async <T>() => (sqlite.prepare(query).get(...values as never[]) as T | undefined) ?? null,
		all: async <T>() => ({ results: sqlite.prepare(query).all(...values as never[]) as T[] }),
		run: async () => sqlite.prepare(query).run(...values as never[])
	});

	return { sqlite: sqlite, prepare: (query: string) => statement(query) };
};
