PRAGMA foreign_keys = ON;

-- =========================================================
-- REGIONS
-- =========================================================

CREATE TABLE regions (
    region_id INTEGER PRIMARY KEY AUTOINCREMENT,
    region_code TEXT NOT NULL UNIQUE,
    region_name TEXT NOT NULL UNIQUE,
    country TEXT NOT NULL DEFAULT 'India',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- =========================================================
-- CUSTOMERS
-- =========================================================

CREATE TABLE customers (
    customer_id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_code TEXT NOT NULL UNIQUE,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT,
    region_id INTEGER NOT NULL,
    customer_segment TEXT NOT NULL
        CHECK (customer_segment IN ('STANDARD', 'PREMIUM', 'VIP')),
    status TEXT NOT NULL DEFAULT 'ACTIVE'
        CHECK (status IN ('ACTIVE', 'INACTIVE', 'BLOCKED')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (region_id)
        REFERENCES regions(region_id)
);


-- =========================================================
-- CATEGORIES
-- =========================================================

CREATE TABLE categories (
    category_id INTEGER PRIMARY KEY AUTOINCREMENT,
    category_name TEXT NOT NULL UNIQUE,
    parent_category_id INTEGER,

    FOREIGN KEY (parent_category_id)
        REFERENCES categories(category_id)
);


-- =========================================================
-- BRANDS
-- =========================================================

CREATE TABLE brands (
    brand_id INTEGER PRIMARY KEY AUTOINCREMENT,
    brand_name TEXT NOT NULL UNIQUE,
    country_of_origin TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- =========================================================
-- PRODUCTS
-- =========================================================

CREATE TABLE products (
    product_id INTEGER PRIMARY KEY AUTOINCREMENT,
    sku TEXT NOT NULL UNIQUE,
    product_name TEXT NOT NULL,
    category_id INTEGER NOT NULL,
    brand_id INTEGER NOT NULL,

    price_inr INTEGER NOT NULL
        CHECK (price_inr >= 0),

    display_type TEXT,
    ram_gb INTEGER,
    storage_gb INTEGER,
    battery_mah INTEGER,

    rating REAL
        CHECK (rating >= 0 AND rating <= 5),

    status TEXT NOT NULL DEFAULT 'ACTIVE'
        CHECK (status IN ('ACTIVE', 'INACTIVE', 'DISCONTINUED')),

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (category_id)
        REFERENCES categories(category_id),

    FOREIGN KEY (brand_id)
        REFERENCES brands(brand_id)
);


-- =========================================================
-- INVENTORY
-- =========================================================

CREATE TABLE inventory (
    inventory_id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    region_id INTEGER NOT NULL,

    available_quantity INTEGER NOT NULL
        CHECK (available_quantity >= 0),

    reserved_quantity INTEGER NOT NULL DEFAULT 0
        CHECK (reserved_quantity >= 0),

    reorder_level INTEGER NOT NULL DEFAULT 10
        CHECK (reorder_level >= 0),

    last_updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE (product_id, region_id),

    FOREIGN KEY (product_id)
        REFERENCES products(product_id),

    FOREIGN KEY (region_id)
        REFERENCES regions(region_id)
);


-- =========================================================
-- ORDERS
-- =========================================================

CREATE TABLE orders (
    order_id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_number TEXT NOT NULL UNIQUE,
    customer_id INTEGER NOT NULL,

    order_status TEXT NOT NULL
        CHECK (
            order_status IN (
                'PLACED',
                'CONFIRMED',
                'SHIPPED',
                'DELIVERED',
                'CANCELLED',
                'RETURNED'
            )
        ),

    total_amount_inr INTEGER NOT NULL
        CHECK (total_amount_inr >= 0),

    order_date TEXT NOT NULL,

    FOREIGN KEY (customer_id)
        REFERENCES customers(customer_id)
);


-- =========================================================
-- ORDER ITEMS
-- =========================================================

CREATE TABLE order_items (
    order_item_id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,

    quantity INTEGER NOT NULL
        CHECK (quantity > 0),

    unit_price_inr INTEGER NOT NULL
        CHECK (unit_price_inr >= 0),

    discount_inr INTEGER NOT NULL DEFAULT 0
        CHECK (discount_inr >= 0),

    FOREIGN KEY (order_id)
        REFERENCES orders(order_id),

    FOREIGN KEY (product_id)
        REFERENCES products(product_id)
);


-- =========================================================
-- PAYMENTS
-- =========================================================

CREATE TABLE payments (
    payment_id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,

    payment_method TEXT NOT NULL
        CHECK (
            payment_method IN (
                'UPI',
                'CARD',
                'NET_BANKING',
                'COD',
                'WALLET'
            )
        ),

    payment_status TEXT NOT NULL
        CHECK (
            payment_status IN (
                'PENDING',
                'SUCCESS',
                'FAILED',
                'REFUNDED'
            )
        ),

    amount_inr INTEGER NOT NULL
        CHECK (amount_inr >= 0),

    transaction_reference TEXT UNIQUE,
    payment_date TEXT NOT NULL,

    FOREIGN KEY (order_id)
        REFERENCES orders(order_id)
);


-- =========================================================
-- REVIEWS
-- =========================================================

CREATE TABLE reviews (
    review_id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    customer_id INTEGER NOT NULL,

    rating INTEGER NOT NULL
        CHECK (rating BETWEEN 1 AND 5),

    review_title TEXT,
    review_text TEXT,

    review_status TEXT NOT NULL DEFAULT 'PUBLISHED'
        CHECK (
            review_status IN (
                'PENDING',
                'PUBLISHED',
                'REJECTED'
            )
        ),

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE (product_id, customer_id),

    FOREIGN KEY (product_id)
        REFERENCES products(product_id),

    FOREIGN KEY (customer_id)
        REFERENCES customers(customer_id)
);


-- =========================================================
-- LEADS
-- =========================================================

CREATE TABLE leads (
    lead_id INTEGER PRIMARY KEY AUTOINCREMENT,
    lead_code TEXT NOT NULL UNIQUE,
    customer_id INTEGER,

    source TEXT NOT NULL
        CHECK (
            source IN (
                'WEBSITE',
                'APP',
                'ADVERTISEMENT',
                'PARTNER',
                'REFERRAL',
                'SOCIAL_MEDIA'
            )
        ),

    lead_stage TEXT NOT NULL
        CHECK (
            lead_stage IN (
                'NEW',
                'QUALIFIED',
                'CONTACTED',
                'NEGOTIATION',
                'CONVERTED',
                'LOST'
            )
        ),

    potential_value_inr INTEGER DEFAULT 0
        CHECK (potential_value_inr >= 0),

    assigned_agent TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (customer_id)
        REFERENCES customers(customer_id)
);


-- =========================================================
-- CUSTOMER INTERACTIONS
-- =========================================================

CREATE TABLE customer_interactions (
    interaction_id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL,
    lead_id INTEGER,

    interaction_type TEXT NOT NULL
        CHECK (
            interaction_type IN (
                'CALL',
                'CHAT',
                'EMAIL',
                'WHATSAPP',
                'MEETING'
            )
        ),

    interaction_status TEXT NOT NULL
        CHECK (
            interaction_status IN (
                'COMPLETED',
                'MISSED',
                'SCHEDULED',
                'CANCELLED'
            )
        ),

    interaction_summary TEXT,
    interaction_date TEXT NOT NULL,

    FOREIGN KEY (customer_id)
        REFERENCES customers(customer_id),

    FOREIGN KEY (lead_id)
        REFERENCES leads(lead_id)
);


-- =========================================================
-- KNOWLEDGE DOCUMENTS
-- =========================================================

CREATE TABLE knowledge_documents (
    document_id INTEGER PRIMARY KEY AUTOINCREMENT,

    document_code TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    document_type TEXT NOT NULL,

    content TEXT NOT NULL,

    version INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'ACTIVE'
        CHECK (status IN ('ACTIVE', 'ARCHIVED')),

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- =========================================================
-- BUSINESS RULES
-- =========================================================

CREATE TABLE business_rules (
    rule_id INTEGER PRIMARY KEY AUTOINCREMENT,

    rule_code TEXT NOT NULL UNIQUE,
    rule_name TEXT NOT NULL,

    rule_category TEXT NOT NULL,

    rule_description TEXT NOT NULL,

    rule_expression TEXT NOT NULL,

    severity TEXT NOT NULL DEFAULT 'HIGH'
        CHECK (
            severity IN (
                'LOW',
                'MEDIUM',
                'HIGH',
                'CRITICAL'
            )
        ),

    active INTEGER NOT NULL DEFAULT 1
        CHECK (active IN (0, 1)),

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- =========================================================
-- INDEXES
-- =========================================================

CREATE INDEX idx_customers_region
ON customers(region_id);

CREATE INDEX idx_products_category
ON products(category_id);

CREATE INDEX idx_products_brand
ON products(brand_id);

CREATE INDEX idx_inventory_product
ON inventory(product_id);

CREATE INDEX idx_inventory_region
ON inventory(region_id);

CREATE INDEX idx_orders_customer
ON orders(customer_id);

CREATE INDEX idx_orders_date
ON orders(order_date);

CREATE INDEX idx_order_items_order
ON order_items(order_id);

CREATE INDEX idx_order_items_product
ON order_items(product_id);

CREATE INDEX idx_reviews_product
ON reviews(product_id);

CREATE INDEX idx_leads_customer
ON leads(customer_id);

CREATE INDEX idx_leads_stage
ON leads(lead_stage);

CREATE INDEX idx_interactions_customer
ON customer_interactions(customer_id);

CREATE INDEX idx_interactions_lead
ON customer_interactions(lead_id);