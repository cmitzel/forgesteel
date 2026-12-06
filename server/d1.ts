// The part of Cloudflare's D1 binding the server uses (so the server needs no workers-types, and tests can supply their own)

export interface D1Result<T> {
	results: T[];
}

export interface D1PreparedStatement {
	bind: (...values: unknown[]) => D1PreparedStatement;
	first: <T = Record<string, unknown>>() => Promise<T | null>;
	all: <T = Record<string, unknown>>() => Promise<D1Result<T>>;
	run: () => Promise<unknown>;
}

export interface D1Database {
	prepare: (query: string) => D1PreparedStatement;
}
