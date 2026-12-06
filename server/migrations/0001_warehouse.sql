-- The warehouse (docs/live-sessions/DESIGN.md → Phase 1): users and their documents.
-- IDs carry over from the Python warehouse, so existing API keys ($<id>$<key>) still name the same user.

CREATE TABLE users (
	id INTEGER PRIMARY KEY,
	name TEXT NOT NULL,
	-- Set for people signed in through Cloudflare Access
	email TEXT UNIQUE,
	-- The API key's secret part: 'sha256:<hex>', or an argon2 hash imported from the Python warehouse (replaced on first use)
	key_hash TEXT,
	created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Whole JSON documents, as the app saves them. kind is the warehouse's data key; singletons (session, hidden sourcebooks) have id ''.
CREATE TABLE documents (
	user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
	kind TEXT NOT NULL,
	id TEXT NOT NULL,
	data TEXT NOT NULL,
	version INTEGER NOT NULL DEFAULT 1,
	updated_at TEXT NOT NULL DEFAULT (datetime('now')),
	PRIMARY KEY (user_id, kind, id)
);
