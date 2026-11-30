import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';

const databasePath = path.resolve('database/enterprise.db');

const db = new DatabaseSync(databasePath);

export default db;