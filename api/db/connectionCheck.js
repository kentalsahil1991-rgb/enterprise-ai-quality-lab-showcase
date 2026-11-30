import db from './connection.js';

const result = db
    .prepare(`
        SELECT
            COUNT(*) AS customer_count
        FROM customers
    `)
    .get();

console.log('Database connection successful.');
console.log(`Customer records found: ${result.customer_count}`);

db.close();