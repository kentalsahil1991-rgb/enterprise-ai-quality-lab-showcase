import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';

const databasePath = path.resolve('database/enterprise.db');

const db = new DatabaseSync(databasePath);

let failures = 0;

function check(name, condition, details) {
    if (condition) {
        console.log(`✅ ${name}`);
    } else {
        console.log(`❌ ${name} — ${details}`);
        failures++;
    }
}

console.log('\n========================================');
console.log('   ENTERPRISE DATA QUALITY GATE');
console.log('========================================\n');


// ========================================================
// 1. RECORD COUNT VALIDATION
// ========================================================

const expectedMinimums = {
    regions: 10,
    customers: 1000,
    categories: 30,
    brands: 50,
    products: 500,
    inventory: 5000,
    orders: 5000,
    order_items: 5000,
    payments: 5000,
    reviews: 5000,
    leads: 1000,
    customer_interactions: 5000,
    knowledge_documents: 5,
    business_rules: 5
};

for (const [table, minimum] of Object.entries(expectedMinimums)) {

    const result = db
        .prepare(`SELECT COUNT(*) AS count FROM ${table}`)
        .get();

    const count = Number(result.count);

    check(
        `${table} record count`,
        count >= minimum,
        `Expected >= ${minimum}, found ${count}`
    );
}


// ========================================================
// 2. ORPHAN CUSTOMER REFERENCES
// ========================================================

const orphanCustomers = db.prepare(`
    SELECT COUNT(*) AS count
    FROM orders o
    LEFT JOIN customers c
        ON o.customer_id = c.customer_id
    WHERE c.customer_id IS NULL
`).get();

check(
    'Order → Customer referential integrity',
    Number(orphanCustomers.count) === 0,
    `${orphanCustomers.count} orphan order references`
);


// ========================================================
// 3. ORDER ITEM REFERENCES
// ========================================================

const orphanOrderItems = db.prepare(`
    SELECT COUNT(*) AS count
    FROM order_items oi
    LEFT JOIN orders o
        ON oi.order_id = o.order_id
    WHERE o.order_id IS NULL
`).get();

check(
    'OrderItem → Order referential integrity',
    Number(orphanOrderItems.count) === 0,
    `${orphanOrderItems.count} orphan order-item references`
);


// ========================================================
// 4. PRODUCT REFERENCES
// ========================================================

const orphanProducts = db.prepare(`
    SELECT COUNT(*) AS count
    FROM order_items oi
    LEFT JOIN products p
        ON oi.product_id = p.product_id
    WHERE p.product_id IS NULL
`).get();

check(
    'OrderItem → Product referential integrity',
    Number(orphanProducts.count) === 0,
    `${orphanProducts.count} orphan product references`
);


// ========================================================
// 5. ORDER TOTAL VALIDATION
// ========================================================

const invalidOrderTotals = db.prepare(`
    SELECT COUNT(*) AS count
    FROM orders o
    WHERE o.total_amount_inr != (
        SELECT COALESCE(
            SUM(
                oi.quantity * oi.unit_price_inr
                - oi.discount_inr
            ),
            0
        )
        FROM order_items oi
        WHERE oi.order_id = o.order_id
    )
`).get();

check(
    'Order total business rule',
    Number(invalidOrderTotals.count) === 0,
    `${invalidOrderTotals.count} orders have incorrect totals`
);


// ========================================================
// 6. PAYMENT VALIDATION
// ========================================================

const invalidPayments = db.prepare(`
    SELECT COUNT(*) AS count
    FROM payments p
    JOIN orders o
        ON p.order_id = o.order_id
    WHERE p.payment_status = 'SUCCESS'
      AND p.amount_inr != o.total_amount_inr
`).get();

check(
    'Successful payment amount = order total',
    Number(invalidPayments.count) === 0,
    `${invalidPayments.count} successful payments have incorrect amounts`
);


// ========================================================
// 7. INVENTORY VALIDATION
// ========================================================

const invalidInventory = db.prepare(`
    SELECT COUNT(*) AS count
    FROM inventory
    WHERE available_quantity < 0
       OR reserved_quantity < 0
`).get();

check(
    'Inventory quantities are non-negative',
    Number(invalidInventory.count) === 0,
    `${invalidInventory.count} invalid inventory records`
);


// ========================================================
// 8. PRODUCT PRICE VALIDATION
// ========================================================

const invalidPrices = db.prepare(`
    SELECT COUNT(*) AS count
    FROM products
    WHERE price_inr < 0
`).get();

check(
    'Product prices are valid',
    Number(invalidPrices.count) === 0,
    `${invalidPrices.count} products have invalid prices`
);


// ========================================================
// 9. PRODUCT RATING VALIDATION
// ========================================================

const invalidRatings = db.prepare(`
    SELECT COUNT(*) AS count
    FROM products
    WHERE rating < 0
       OR rating > 5
`).get();

check(
    'Product ratings are within 0-5',
    Number(invalidRatings.count) === 0,
    `${invalidRatings.count} products have invalid ratings`
);


// ========================================================
// 10. DUPLICATE SKU VALIDATION
// ========================================================

const duplicateSkus = db.prepare(`
    SELECT COUNT(*) AS duplicate_groups
    FROM (
        SELECT sku
        FROM products
        GROUP BY sku
        HAVING COUNT(*) > 1
    )
`).get();

check(
    'Product SKUs are unique',
    Number(duplicateSkus.duplicate_groups) === 0,
    `${duplicateSkus.duplicate_groups} duplicate SKU groups`
);


// ========================================================
// 11. DUPLICATE CUSTOMER EMAIL VALIDATION
// ========================================================

const duplicateEmails = db.prepare(`
    SELECT COUNT(*) AS duplicate_groups
    FROM (
        SELECT email
        FROM customers
        GROUP BY email
        HAVING COUNT(*) > 1
    )
`).get();

check(
    'Customer emails are unique',
    Number(duplicateEmails.duplicate_groups) === 0,
    `${duplicateEmails.duplicate_groups} duplicate email groups`
);


// ========================================================
// 12. REVIEW VALIDATION
// ========================================================

const invalidReviews = db.prepare(`
    SELECT COUNT(*) AS count
    FROM reviews
    WHERE rating < 1
       OR rating > 5
`).get();

check(
    'Review ratings are within 1-5',
    Number(invalidReviews.count) === 0,
    `${invalidReviews.count} invalid reviews`
);


// ========================================================
// FINAL RESULT
// ========================================================

console.log('\n========================================');

if (failures === 0) {

    console.log('🎯 DATA QUALITY GATE: PASSED');
    console.log('All critical data-quality checks passed.');

} else {

    console.log('🚨 DATA QUALITY GATE: FAILED');
    console.log(`Total failures: ${failures}`);

}

console.log('========================================\n');

db.close();

process.exitCode = failures === 0 ? 0 : 1;