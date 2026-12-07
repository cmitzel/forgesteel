// Deploys Forge Steel to your Cloudflare account: npm run deploy (see HOSTING.md).
//
// 1. Builds the app (skip with --skip-build)
// 2. Finds the D1 database, or creates it
// 3. Writes wrangler.deploy.json: wrangler.jsonc plus your settings and the database's ID
// 4. Applies the database migrations
// 5. Deploys the Worker
// 6. Sets WAREHOUSE_JWT_SECRET to a random value if the Worker doesn't have one yet (never printed)
//
// --dry-run builds and bundles without touching your account.
// Settings come from environment variables, or from .env.deploy.local if it exists (git ignores it):
//   FORGESTEEL_WORKER_NAME     the Worker's name (default forgesteel)
//   FORGESTEEL_DATABASE_NAME   the D1 database's name (default forgesteel)
//   FORGESTEEL_DOMAIN          a custom domain, e.g. forgesteel.example.com; without one the Worker is on workers.dev
//   FORGESTEEL_DEFAULT_UI      new or classic: the UI a new device starts in (only sent behind Cloudflare Access)
//   FORGESTEEL_WAREHOUSE_HOST  the warehouse a new device connects to (default: this Worker's /api/warehouse)
//   ACCESS_TEAM_DOMAIN, ACCESS_AUD  Cloudflare Access, so /connect can sign people in by their Access email

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const ENV_FILE = '.env.deploy.local';
const BASE_CONFIG = 'wrangler.jsonc';
const DEPLOY_CONFIG = 'wrangler.deploy.json';

const args = new Set(process.argv.slice(2));
const dryRun = args.has('--dry-run');
const skipBuild = args.has('--skip-build');

if (existsSync(ENV_FILE)) {
	process.loadEnvFile(ENV_FILE);
}

const env = process.env;
const settings = {
	name: env.FORGESTEEL_WORKER_NAME || 'forgesteel',
	database: env.FORGESTEEL_DATABASE_NAME || 'forgesteel',
	domain: env.FORGESTEEL_DOMAIN || '',
	ui: env.FORGESTEEL_DEFAULT_UI || '',
	warehouseHost: env.FORGESTEEL_WAREHOUSE_HOST || '',
	accessTeamDomain: env.ACCESS_TEAM_DOMAIN || '',
	accessAud: env.ACCESS_AUD || ''
};

if (settings.ui && ![ 'new', 'classic' ].includes(settings.ui)) {
	fail(`FORGESTEEL_DEFAULT_UI must be new or classic, not "${settings.ui}"`);
}

function fail(message) {
	console.error(`\n✖ ${message}`);
	process.exit(1);
}

function step(message) {
	console.log(`\n▸ ${message}`);
}

// Runs a command, showing its output; stops the deploy if it fails
function run(command, commandArgs, options = {}) {
	const result = spawnSync(command, commandArgs, { stdio: 'inherit', ...options });
	if (result.status !== 0) {
		fail(`${command} ${commandArgs.join(' ')} failed`);
	}
	return result;
}

// Runs wrangler and returns what it printed, for the commands that answer in JSON
function wranglerJson(commandArgs) {
	const result = spawnSync('npx', [ 'wrangler', ...commandArgs ], { encoding: 'utf8', stdio: [ 'ignore', 'pipe', 'inherit' ] });
	if (result.status !== 0) {
		fail(`wrangler ${commandArgs.join(' ')} failed`);
	}
	const text = result.stdout;
	// Wrangler may print a banner before the JSON
	const start = text.search(/[[{]/);
	return JSON.parse(start >= 0 ? text.slice(start) : text);
}

// wrangler.jsonc with its comments taken out (they're on their own lines)
function readBaseConfig() {
	const text = readFileSync(BASE_CONFIG, 'utf8').replace(/^\s*\/\/.*$/gm, '');
	return JSON.parse(text);
}

function findDatabase() {
	const databases = wranglerJson([ 'd1', 'list', '--json' ]);
	return databases.find(db => db.name === settings.database) ?? null;
}

function writeDeployConfig(databaseID) {
	const base = readBaseConfig();
	const vars = { ...base.vars };
	if (settings.ui) {
		vars.DEFAULT_UI = settings.ui;
	}
	if (settings.warehouseHost) {
		vars.DEFAULT_WAREHOUSE_HOST = settings.warehouseHost;
	}
	if (settings.accessTeamDomain) {
		vars.ACCESS_TEAM_DOMAIN = settings.accessTeamDomain;
	}
	if (settings.accessAud) {
		vars.ACCESS_AUD = settings.accessAud;
	}

	const config = {
		...base,
		name: settings.name,
		d1_databases: base.d1_databases.map(db => (
			db.binding === 'DB' ? { ...db, database_name: settings.database, ...(databaseID ? { database_id: databaseID } : {}) } : db
		)),
		vars,
		// With a custom domain the Worker is only reachable there (so Cloudflare Access on that domain can't be gone around)
		...(settings.domain ? { routes: [ { pattern: settings.domain, custom_domain: true } ], workers_dev: false } : { workers_dev: true })
	};
	delete config.$schema;

	writeFileSync(DEPLOY_CONFIG, `${JSON.stringify(config, null, '\t')}\n`);
}

console.log(`Deploying Worker "${settings.name}" with database "${settings.database}"${settings.domain ? ` at ${settings.domain}` : ' on workers.dev'}${dryRun ? ' (dry run)' : ''}`);

if (!skipBuild) {
	step('Building the app');
	run('npm', [ 'run', 'build' ]);
}

if (dryRun) {
	writeDeployConfig(null);
	step('Bundling the Worker (dry run: nothing is uploaded)');
	run('npx', [ 'wrangler', 'deploy', '--config', DEPLOY_CONFIG, '--dry-run' ]);
	console.log(`\n✔ Dry run done. The generated config is in ${DEPLOY_CONFIG}.`);
	process.exit(0);
}

step(`Finding the D1 database "${settings.database}"`);
let database = findDatabase();
if (database) {
	console.log('  Found it.');
} else {
	console.log('  Not found; creating it.');
	// Without --update-config=false wrangler asks to add the database to wrangler.jsonc; the generated config binds it instead
	run('npx', [ 'wrangler', 'd1', 'create', settings.database, '--update-config=false' ], { env: { ...env, CI: 'true' } });
	database = findDatabase();
	if (!database) {
		fail(`Created the database "${settings.database}" but couldn't find it afterwards`);
	}
}

writeDeployConfig(database.uuid);

step('Applying database migrations');
run('npx', [ 'wrangler', 'd1', 'migrations', 'apply', settings.database, '--remote', '--config', DEPLOY_CONFIG ], { env: { ...env, CI: 'true' } });

step('Deploying the Worker');
run('npx', [ 'wrangler', 'deploy', '--config', DEPLOY_CONFIG ]);

step('Checking the Worker\'s secrets');
const secrets = wranglerJson([ 'secret', 'list', '--config', DEPLOY_CONFIG, '--format', 'json' ]);
if (secrets.some(secret => secret.name === 'WAREHOUSE_JWT_SECRET')) {
	console.log('  WAREHOUSE_JWT_SECRET is already set.');
} else {
	console.log('  Setting WAREHOUSE_JWT_SECRET to a random value.');
	run('npx', [ 'wrangler', 'secret', 'put', 'WAREHOUSE_JWT_SECRET', '--config', DEPLOY_CONFIG ], {
		input: randomBytes(32).toString('hex'),
		stdio: [ 'pipe', 'inherit', 'inherit' ]
	});
}

console.log('\n✔ Deployed.');
