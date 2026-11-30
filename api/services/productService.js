import db from '../db/connection.js';

export function getProducts(filters = {}) {

    let query = `
        SELECT
            p.product_id,
            p.sku,
            p.product_name,
            p.price_inr,
            p.display_type,
            p.ram_gb,
            p.storage_gb,
            p.battery_mah,
            p.rating,
            b.brand_name,
            c.category_name
        FROM products p
        JOIN brands b
            ON p.brand_id = b.brand_id
        JOIN categories c
            ON p.category_id = c.category_id
        WHERE p.status = 'ACTIVE'
    `;

    const params = [];

    if (filters.maxPrice) {
        query += ` AND p.price_inr <= ?`;
        params.push(Number(filters.maxPrice));
    }

    if (filters.displayType) {
        query += `
            AND LOWER(p.display_type) = LOWER(?)
        `;
        params.push(filters.displayType);
    }
    if (filters.categoryName) {
    query += ` AND LOWER(c.category_name) = LOWER(?)`;
    params.push(filters.categoryName);
}

    if (filters.minRam) {
        query += ` AND p.ram_gb >= ?`;
        params.push(Number(filters.minRam));
    }

    if (filters.minBattery) {
        query += ` AND p.battery_mah >= ?`;
        params.push(Number(filters.minBattery));
    }

    query += `
        ORDER BY p.rating DESC, p.price_inr ASC
    `;

    return db.prepare(query).all(...params);
}