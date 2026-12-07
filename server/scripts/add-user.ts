// Adds a warehouse user and prints their API key, to paste into Forge Steel's warehouse settings (HOSTING.md):
//   node server/scripts/add-user.ts "<name>"           on your deployment (run npm run deploy first)
//   node server/scripts/add-user.ts "<name>" --local   on wrangler dev's local database
// The key is only shown here: only its hash is stored. Give it to that person privately.
import { hashSecret, makeApiKey } from '../warehouse/auth.ts';
import { existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { toAddUserSql } from '../warehouse/import.ts';

const args = process.argv.slice(2);
const local = args.includes('--local');
const name = args.find(a => !a.startsWith('--'));
if (!name) {
	console.error('Usage: node server/scripts/add-user.ts "<name>" [--local]');
	process.exit(1);
}

// The deploy writes wrangler.deploy.json, which has your database's name and ID
const config = !local && existsSync('wrangler.deploy.json') ? 'wrangler.deploy.json' : 'wrangler.jsonc';
if (!local && config === 'wrangler.jsonc') {
	console.error('Run npm run deploy first: it writes wrangler.deploy.json, which says which database is yours.');
	process.exit(1);
}

const secret = randomBytes(24).toString('base64url');
const sql = toAddUserSql(name, await hashSecret(secret));
const result = spawnSync(
	'npx',
	[ 'wrangler', 'd1', 'execute', 'DB', local ? '--local' : '--remote', '--config', config, '--json', '--command', sql ],
	{ encoding: 'utf8', stdio: [ 'ignore', 'pipe', 'inherit' ] }
);
if (result.status !== 0) {
	console.error('Adding the user failed.');
	process.exit(1);
}

const output = JSON.parse(result.stdout.slice(result.stdout.search(/[[{]/)));
const id = output[0]?.results?.[0]?.id;
if (typeof id !== 'number') {
	console.error('Added the user, but wrangler didn\'t say their ID.');
	process.exit(1);
}

process.stdout.write(`Added ${name} (user ${id}). Their API key:\n\n  ${makeApiKey(id, secret)}\n\n`);
