import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const databasePath = path.resolve('database/enterprise.db');
const schemaPath = path.resolve('database/schema.sql');

// ---------------------------------------------------------
// CONFIGURATION
// ---------------------------------------------------------

const CONFIG = {
    regions: 10,
    customers: 1000,
    categories: 30,
    brands: 50,
    products: 500,
    orders: 5000,
    reviews: 5000,
    leads: 1000,
    interactions: 5000
};

// ---------------------------------------------------------
// DETERMINISTIC RANDOM GENERATOR
// ---------------------------------------------------------

let seed = 123456789;

function random() {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
}

function randomInt(min, max) {
    return Math.floor(random() * (max - min + 1)) + min;
}

function randomItem(array) {
    return array[randomInt(0, array.length - 1)];
}

function randomDate(startYear = 2025, endYear = 2026) {
    const start = new Date(`${startYear}-01-01T00:00:00`);
    const end = new Date(`${endYear}-09-30T23:59:59`);

    const timestamp =
        start.getTime() +
        random() * (end.getTime() - start.getTime());

    return new Date(timestamp).toISOString();
}

// ---------------------------------------------------------
// DATABASE INITIALIZATION
// ---------------------------------------------------------

if (fs.existsSync(databasePath)) {
    fs.unlinkSync(databasePath);
    console.log('Existing database removed.');
}

const db = new DatabaseSync(databasePath);

const schema = fs.readFileSync(schemaPath, 'utf8');

db.exec(schema);

console.log('Database schema created successfully.');

// ---------------------------------------------------------
// STATIC DATA
// ---------------------------------------------------------

const regionNames = [
    'North',
    'South',
    'West',
    'East',
    'Central',
    'North-East',
    'North-West',
    'South-West',
    'South-East',
    'Metro'
];

const firstNames = [
    'Aarav',
    'Vivaan',
    'Aditya',
    'Arjun',
    'Rahul',
    'Rohan',
    'Karan',
    'Sahil',
    'Ananya',
    'Priya',
    'Neha',
    'Sneha',
    'Isha',
    'Aditi',
    'Meera',
    'Kavya',
    'Simran',
    'Pooja'
];

const lastNames = [
    'Sharma',
    'Verma',
    'Kumar',
    'Singh',
    'Khan',
    'Gupta',
    'Mehta',
    'Malhotra',
    'Kapoor',
    'Bansal',
    'Chopra',
    'Sethi'
];

const categoryNames = [
    'Smartphones',
    'Laptops',
    'Tablets',
    'Televisions',
    'Headphones',
    'Smartwatches',
    'Cameras',
    'Gaming',
    'Monitors',
    'Keyboards',
    'Mice',
    'Printers',
    'Storage',
    'Networking',
    'Speakers',
    'Power Banks',
    'Chargers',
    'Accessories',
    'Home Appliances',
    'Kitchen Appliances',
    'Air Conditioners',
    'Refrigerators',
    'Washing Machines',
    'Furniture',
    'Lighting',
    'Fitness',
    'Books',
    'Fashion',
    'Travel',
    'Personal Care'
];

const brandNames = [
    'Samsung',
    'Apple',
    'OnePlus',
    'Google',
    'Xiaomi',
    'Motorola',
    'Sony',
    'LG',
    'Dell',
    'HP',
    'Lenovo',
    'Asus',
    'Acer',
    'Nothing',
    'Realme',
    'JBL',
    'Bose',
    'Logitech',
    'Canon',
    'Nikon',
    'Philips',
    'Dyson',
    'Whirlpool',
    'Voltas',
    'Boat',
    'Oppo',
    'Vivo',
    'Amazon Basics',
    'Anker',
    'TP-Link',
    'Zebronics',
    'Epson',
    'Brother',
    'Western Digital',
    'Seagate',
    'Kingston',
    'Fossil',
    'Garmin',
    'Fitbit',
    'Nike',
    'Adidas',
    'Puma',
    'Levis',
    'Titan',
    'Woodland',
    'Ray-Ban',
    'Prestige',
    'Havells',
    'Philips Hue',
    'Urban Ladder'
];

const productPrefixes = [
    'Pro',
    'Ultra',
    'Max',
    'Plus',
    'Air',
    'Prime',
    'Edge',
    'Elite',
    'Neo',
    'Classic'
];

const productModels = [
    'X1',
    'X2',
    'A10',
    'A20',
    'S10',
    'S20',
    'M30',
    'M40',
    'Z50',
    'P60'
];

// ---------------------------------------------------------
// INSERT HELPERS
// ---------------------------------------------------------

const insertRegion = db.prepare(`
    INSERT INTO regions
    (region_code, region_name, country)
    VALUES (?, ?, ?)
`);

const insertCustomer = db.prepare(`
    INSERT INTO customers
    (
        customer_code,
        first_name,
        last_name,
        email,
        phone,
        region_id,
        customer_segment,
        status
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
`);

const insertCategory = db.prepare(`
    INSERT INTO categories
    (category_name)
    VALUES (?)
`);

const insertBrand = db.prepare(`
    INSERT INTO brands
    (brand_name, country_of_origin)
    VALUES (?, ?)
`);

const insertProduct = db.prepare(`
    INSERT INTO products
    (
        sku,
        product_name,
        category_id,
        brand_id,
        price_inr,
        display_type,
        ram_gb,
        storage_gb,
        battery_mah,
        rating,
        status
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const insertInventory = db.prepare(`
    INSERT INTO inventory
    (
        product_id,
        region_id,
        available_quantity,
        reserved_quantity,
        reorder_level
    )
    VALUES (?, ?, ?, ?, ?)
`);

const insertOrder = db.prepare(`
    INSERT INTO orders
    (
        order_number,
        customer_id,
        order_status,
        total_amount_inr,
        order_date
    )
    VALUES (?, ?, ?, ?, ?)
`);

const insertOrderItem = db.prepare(`
    INSERT INTO order_items
    (
        order_id,
        product_id,
        quantity,
        unit_price_inr,
        discount_inr
    )
    VALUES (?, ?, ?, ?, ?)
`);

const insertPayment = db.prepare(`
    INSERT INTO payments
    (
        order_id,
        payment_method,
        payment_status,
        amount_inr,
        transaction_reference,
        payment_date
    )
    VALUES (?, ?, ?, ?, ?, ?)
`);

const insertReview = db.prepare(`
    INSERT INTO reviews
    (
        product_id,
        customer_id,
        rating,
        review_title,
        review_text,
        review_status
    )
    VALUES (?, ?, ?, ?, ?, ?)
`);

const insertLead = db.prepare(`
    INSERT INTO leads
    (
        lead_code,
        customer_id,
        source,
        lead_stage,
        potential_value_inr,
        assigned_agent
    )
    VALUES (?, ?, ?, ?, ?, ?)
`);

const insertInteraction = db.prepare(`
    INSERT INTO customer_interactions
    (
        customer_id,
        lead_id,
        interaction_type,
        interaction_status,
        interaction_summary,
        interaction_date
    )
    VALUES (?, ?, ?, ?, ?, ?)
`);

const insertDocument = db.prepare(`
    INSERT INTO knowledge_documents
    (
        document_code,
        title,
        document_type,
        content,
        version,
        status
    )
    VALUES (?, ?, ?, ?, ?, ?)
`);

const insertRule = db.prepare(`
    INSERT INTO business_rules
    (
        rule_code,
        rule_name,
        rule_category,
        rule_description,
        rule_expression,
        severity,
        active
    )
    VALUES (?, ?, ?, ?, ?, ?, ?)
`);

// ---------------------------------------------------------
// REGIONS
// ---------------------------------------------------------

const regionIds = [];

for (let i = 0; i < CONFIG.regions; i++) {

    const name = regionNames[i];

    const result = insertRegion.run(
        `REG-${String(i + 1).padStart(3, '0')}`,
        name,
        'India'
    );

    regionIds.push(Number(result.lastInsertRowid));
}

console.log(`Created ${regionIds.length} regions.`);

// ---------------------------------------------------------
// CATEGORIES
// ---------------------------------------------------------

const categoryIds = [];

for (const categoryName of categoryNames) {

    const result = insertCategory.run(categoryName);

    categoryIds.push(Number(result.lastInsertRowid));
}

console.log(`Created ${categoryIds.length} categories.`);

// ---------------------------------------------------------
// BRANDS
// ---------------------------------------------------------

const brandIds = [];

for (const brandName of brandNames) {

    const result = insertBrand.run(
        brandName,
        'India'
    );

    brandIds.push(Number(result.lastInsertRowid));
}

console.log(`Created ${brandIds.length} brands.`);

// ---------------------------------------------------------
// CUSTOMERS
// ---------------------------------------------------------

const customerIds = [];

for (let i = 1; i <= CONFIG.customers; i++) {

    const firstName = randomItem(firstNames);
    const lastName = randomItem(lastNames);

    const customerCode =
        `CUST-${String(i).padStart(5, '0')}`;

    const email =
        `customer${i}@example-enterprise.com`;

    const phone =
        `9${String(100000000 + i).slice(-9)}`;

    const regionId = randomItem(regionIds);

    const segment =
        randomInt(1, 10) <= 6
            ? 'STANDARD'
            : randomInt(1, 2) === 1
                ? 'PREMIUM'
                : 'VIP';

    const status =
        randomInt(1, 20) === 1
            ? 'INACTIVE'
            : 'ACTIVE';

    const result = insertCustomer.run(
        customerCode,
        firstName,
        lastName,
        email,
        phone,
        regionId,
        segment,
        status
    );

    customerIds.push(Number(result.lastInsertRowid));
}

console.log(`Created ${customerIds.length} customers.`);

// ---------------------------------------------------------
// PRODUCTS
// ---------------------------------------------------------

const productIds = [];

for (let i = 1; i <= CONFIG.products; i++) {

    const brandId = randomItem(brandIds);
    const categoryId = randomItem(categoryIds);

    const brandName =
        brandNames[brandId - 1];

    const model =
        randomItem(productModels);

    const prefix =
        randomItem(productPrefixes);

    const productName =
        `${brandName} ${prefix} ${model}-${i}`;

    const sku =
        `SKU-${String(i).padStart(6, '0')}`;

    const price =
        randomInt(999, 149999);

    const displayType =
        randomInt(1, 3) === 1
            ? 'AMOLED'
            : randomInt(1, 2) === 1
                ? 'LCD'
                : 'OLED';

    const ram =
        randomItem([4, 6, 8, 12, 16, 24]);

    const storage =
        randomItem([64, 128, 256, 512, 1024]);

    const battery =
        randomInt(3000, 7000);

    const rating =
        Number((3 + random() * 2).toFixed(1));

    const result = insertProduct.run(
        sku,
        productName,
        categoryId,
        brandId,
        price,
        displayType,
        ram,
        storage,
        battery,
        rating,
        'ACTIVE'
    );

    productIds.push(Number(result.lastInsertRowid));
}

console.log(`Created ${productIds.length} products.`);

// ---------------------------------------------------------
// INVENTORY
// ---------------------------------------------------------

let inventoryCount = 0;

for (const productId of productIds) {

    for (const regionId of regionIds) {

        const available =
            randomInt(0, 500);

        const reserved =
            randomInt(0, Math.min(available, 50));

        const reorderLevel =
            randomInt(5, 50);

        insertInventory.run(
            productId,
            regionId,
            available,
            reserved,
            reorderLevel
        );

        inventoryCount++;
    }
}

console.log(`Created ${inventoryCount} inventory records.`);

// ---------------------------------------------------------
// ORDERS + ORDER ITEMS + PAYMENTS
// ---------------------------------------------------------

const orderStatuses = [
    'PLACED',
    'CONFIRMED',
    'SHIPPED',
    'DELIVERED',
    'DELIVERED',
    'DELIVERED',
    'CANCELLED',
    'RETURNED'
];

const paymentMethods = [
    'UPI',
    'CARD',
    'NET_BANKING',
    'COD',
    'WALLET'
];

const orderIds = [];

for (let i = 1; i <= CONFIG.orders; i++) {

    const customerId =
        randomItem(customerIds);

    const orderStatus =
        randomItem(orderStatuses);

    const orderDate =
        randomDate();

    const itemCount =
        randomInt(1, 5);

    let orderTotal = 0;

    const temporaryItems = [];

    for (let j = 0; j < itemCount; j++) {

        const productId =
            randomItem(productIds);

        const quantity =
            randomInt(1, 4);

        const unitPrice =
            randomInt(999, 149999);

        const grossAmount =
    quantity * unitPrice;

const discount =
    randomInt(
        0,
        Math.min(3000, grossAmount)
    );

        const lineTotal =
            Math.max(
                0,
                quantity * unitPrice - discount
            );

        orderTotal += lineTotal;

        temporaryItems.push({
            productId,
            quantity,
            unitPrice,
            discount
        });
    }

    const orderResult = insertOrder.run(
        `ORD-${String(i).padStart(7, '0')}`,
        customerId,
        orderStatus,
        orderTotal,
        orderDate
    );

    const orderId =
        Number(orderResult.lastInsertRowid);

    orderIds.push(orderId);

    for (const item of temporaryItems) {

        insertOrderItem.run(
            orderId,
            item.productId,
            item.quantity,
            item.unitPrice,
            item.discount
        );
    }

    const paymentStatus =
        orderStatus === 'CANCELLED'
            ? 'FAILED'
            : orderStatus === 'RETURNED'
                ? 'REFUNDED'
                : 'SUCCESS';

    insertPayment.run(
        orderId,
        randomItem(paymentMethods),
        paymentStatus,
        orderTotal,
        `TXN-${orderId}-${randomInt(10000, 99999)}`,
        orderDate
    );
}

console.log(`Created ${orderIds.length} orders.`);

// ---------------------------------------------------------
// REVIEWS
// ---------------------------------------------------------

let reviewCount = 0;

const usedReviewPairs = new Set();

while (reviewCount < CONFIG.reviews) {

    const productId = randomItem(productIds);
    const customerId = randomItem(customerIds);

    const pairKey =
        `${productId}-${customerId}`;

    if (usedReviewPairs.has(pairKey)) {
        continue;
    }

    usedReviewPairs.add(pairKey);

    const rating =
        randomInt(1, 5);

    const title =
        rating >= 4
            ? 'Great product'
            : rating === 3
                ? 'Average experience'
                : 'Needs improvement';

    const reviewText =
        rating >= 4
            ? 'Good product quality and overall experience.'
            : rating === 3
                ? 'The product is acceptable but has some limitations.'
                : 'The product did not meet expectations.';

    insertReview.run(
        productId,
        customerId,
        rating,
        title,
        reviewText,
        'PUBLISHED'
    );

    reviewCount++;
}

console.log(`Created ${reviewCount} reviews.`);

// ---------------------------------------------------------
// LEADS
// ---------------------------------------------------------

const leadSources = [
    'WEBSITE',
    'APP',
    'ADVERTISEMENT',
    'PARTNER',
    'REFERRAL',
    'SOCIAL_MEDIA'
];

const leadStages = [
    'NEW',
    'QUALIFIED',
    'CONTACTED',
    'NEGOTIATION',
    'CONVERTED',
    'LOST'
];

const leadIds = [];

for (let i = 1; i <= CONFIG.leads; i++) {

    const customerId =
        randomItem(customerIds);

    const leadResult = insertLead.run(
        `LEAD-${String(i).padStart(5, '0')}`,
        customerId,
        randomItem(leadSources),
        randomItem(leadStages),
        randomInt(5000, 500000),
        `Agent-${randomInt(1, 50)}`
    );

    leadIds.push(
        Number(leadResult.lastInsertRowid)
    );
}

console.log(`Created ${leadIds.length} leads.`);

// ---------------------------------------------------------
// CUSTOMER INTERACTIONS
// ---------------------------------------------------------

const interactionTypes = [
    'CALL',
    'CHAT',
    'EMAIL',
    'WHATSAPP',
    'MEETING'
];

const interactionStatuses = [
    'COMPLETED',
    'COMPLETED',
    'COMPLETED',
    'MISSED',
    'SCHEDULED'
];

for (let i = 1; i <= CONFIG.interactions; i++) {

    const customerId =
        randomItem(customerIds);

    const leadId =
        randomInt(1, 100) <= 70
            ? randomItem(leadIds)
            : null;

    insertInteraction.run(
        customerId,
        leadId,
        randomItem(interactionTypes),
        randomItem(interactionStatuses),
        'Customer interaction recorded for QA and AI context testing.',
        randomDate()
    );
}

console.log(
    `Created ${CONFIG.interactions} customer interactions.`
);

// ---------------------------------------------------------
// KNOWLEDGE DOCUMENTS
// ---------------------------------------------------------

const documents = [
    {
        code: 'POL-RETURN-001',
        title: 'Product Return Policy',
        type: 'RETURN_POLICY',
        content:
            'Customers can request a return within 15 days of delivery for eligible products. Products must be unused and include original packaging.'
    },
    {
        code: 'POL-REFUND-001',
        title: 'Refund Policy',
        type: 'REFUND_POLICY',
        content:
            'Eligible refunds are initiated after the returned product passes the quality inspection. Refund processing may take 5 to 7 business days.'
    },
    {
        code: 'POL-WARRANTY-001',
        title: 'Warranty Policy',
        type: 'WARRANTY_POLICY',
        content:
            'Warranty coverage depends on the product manufacturer and warranty period stated on the product page.'
    },
    {
        code: 'POL-SHIPPING-001',
        title: 'Shipping Policy',
        type: 'SHIPPING_POLICY',
        content:
            'Standard delivery generally takes 3 to 7 business days depending on destination and inventory availability.'
    },
    {
        code: 'POL-PREMIUM-001',
        title: 'Premium Customer Policy',
        type: 'CUSTOMER_POLICY',
        content:
            'Premium customers receive priority support and access to selected promotional offers.'
    }
];

for (const document of documents) {

    insertDocument.run(
        document.code,
        document.title,
        document.type,
        document.content,
        1,
        'ACTIVE'
    );
}

console.log(
    `Created ${documents.length} knowledge documents.`
);

// ---------------------------------------------------------
// BUSINESS RULES
// ---------------------------------------------------------

const rules = [
    {
        code: 'BR-001',
        name: 'Maximum Product Price',
        category: 'PRODUCT_FILTER',
        description:
            'A product requested under a maximum price must not exceed that price.',
        expression:
            'product.price_inr <= requested_max_price',
        severity: 'CRITICAL'
    },
    {
        code: 'BR-002',
        name: 'Inventory Availability',
        category: 'INVENTORY',
        description:
            'A product can be recommended as available only when available quantity exceeds zero.',
        expression:
            'inventory.available_quantity > 0',
        severity: 'HIGH'
    },
    {
        code: 'BR-003',
        name: 'Order Total',
        category: 'ORDER',
        description:
            'Order total must equal the sum of order item values after discounts.',
        expression:
            'order.total_amount_inr = SUM(quantity * unit_price_inr - discount_inr)',
        severity: 'CRITICAL'
    },
    {
        code: 'BR-004',
        name: 'Payment Amount',
        category: 'PAYMENT',
        description:
            'Successful payment amount must equal the corresponding order total.',
        expression:
            'payment.amount_inr = order.total_amount_inr',
        severity: 'CRITICAL'
    },
    {
        code: 'BR-005',
        name: 'AI Evidence Requirement',
        category: 'AI',
        description:
            'AI factual claims must be supported by authoritative application data or retrieved knowledge.',
        expression:
            'claim must map to authoritative evidence',
        severity: 'CRITICAL'
    }
];

for (const rule of rules) {

    insertRule.run(
        rule.code,
        rule.name,
        rule.category,
        rule.description,
        rule.expression,
        rule.severity,
        1
    );
}

console.log(
    `Created ${rules.length} business rules.`
);

// ---------------------------------------------------------
// VALIDATION
// ---------------------------------------------------------

const tableCounts = [
    'regions',
    'customers',
    'categories',
    'brands',
    'products',
    'inventory',
    'orders',
    'order_items',
    'payments',
    'reviews',
    'leads',
    'customer_interactions',
    'knowledge_documents',
    'business_rules'
];

console.log('\n========== DATABASE VALIDATION ==========\n');

let totalRecords = 0;

for (const table of tableCounts) {

    const result =
        db.prepare(
            `SELECT COUNT(*) AS count FROM ${table}`
        ).get();

    const count = Number(result.count);

    totalRecords += count;

    console.log(
        `${table.padEnd(25)} ${count}`
    );
}

console.log('\n-----------------------------------------');
console.log(`TOTAL RECORDS: ${totalRecords}`);
console.log('-----------------------------------------\n');

// ---------------------------------------------------------
// BUSINESS INTEGRITY CHECKS
// ---------------------------------------------------------

const invalidOrders = db.prepare(`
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

const invalidPayments = db.prepare(`
    SELECT COUNT(*) AS count
    FROM payments p
    JOIN orders o
        ON p.order_id = o.order_id
    WHERE p.payment_status = 'SUCCESS'
      AND p.amount_inr != o.total_amount_inr
`).get();

console.log(
    `Invalid order totals: ${Number(invalidOrders.count)}`
);

console.log(
    `Invalid successful payments: ${Number(invalidPayments.count)}`
);

db.close();

console.log('\nDatabase seed completed successfully.');
console.log(`Database: ${databasePath}`);