// Moves the Python warehouse's data to D1 (docs/live-sessions/DESIGN.md → Phase 1):
//   node server/scripts/import-warehouse.ts <warehouse.db> > warehouse-import.sql
//   npx wrangler d1 execute forgesteel --remote --file warehouse-import.sql
// The SQL holds everyone's data: delete it once it's imported.
import { DatabaseSync } from 'node:sqlite';
import { toImportSql } from '../warehouse/import.ts';

const path = process.argv[2];
if (!path) {
	console.error('Usage: node server/scripts/import-warehouse.ts <warehouse.db>');
	process.exit(1);
}

const warehouse = new DatabaseSync(path, { readOnly: true });
process.stdout.write(toImportSql(warehouse).join('\n') + '\n');
