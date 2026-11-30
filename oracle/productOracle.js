import db from '../api/db/connection.js';

export function getExpectedProducts(filters) {

    let query = `
        SELECT
            p.product_id,
            p.product_name,
            p.price_inr,
            p.ram_gb,
            p.storage_gb,
            p.battery_mah,
            p.rating,
            b.brand_name,
            c.category_name
        FROM products p
        JOIN brands b ON p.brand_id = b.brand_id
        JOIN categories c ON p.category_id = c.category_id
        WHERE p.status = 'ACTIVE'
    `;

    const params = [];

    if (filters.maxPrice !== undefined) {
        query += ` AND p.price_inr <= ?`;
        params.push(filters.maxPrice);
    }

    if (filters.minRam !== undefined) {
        query += ` AND p.ram_gb >= ?`;
        params.push(filters.minRam);
    }

    if (filters.categoryName !== undefined) {
        query += ` AND LOWER(c.category_name) = LOWER(?)`;
        params.push(filters.categoryName);
    }

    query += `
        ORDER BY p.rating DESC, p.price_inr ASC
    `;

    return db.prepare(query).all(...params);
}