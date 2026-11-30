
export function evaluateProductAnswer(aiAnswer, oracleProducts) {
    const failures = [];

    // STEP 1: Validate input structure
    if (!Array.isArray(oracleProducts)) {
        throw new TypeError('oracleProducts must be an array.');
    }

    if (!aiAnswer || !Array.isArray(aiAnswer.products)) {
        throw new TypeError('aiAnswer.products must be an array.');
    }

    const aiProducts = aiAnswer.products;

    // STEP 2: Build authoritative Oracle map
    const oracleMap = new Map();

    for (const product of oracleProducts) {
        if (product.product_id === undefined ||
            product.product_id === null) {
            throw new Error('Oracle contains a product without product_id.');
        }

        if (oracleMap.has(product.product_id)) {
            throw new Error(
                `Oracle contains duplicate product ID: ${product.product_id}`
            );
        }

        oracleMap.set(product.product_id, product);
    }

    // STEP 3: Detect duplicate AI product IDs
    const aiMap = new Map();
    const duplicateProductIds = [];
    const invalidProductIndexes = [];

    aiProducts.forEach((product, index) => {
        if (
            !product ||
            product.product_id === undefined ||
            product.product_id === null
        ) {
            invalidProductIndexes.push(index);
            return;
        }

        if (aiMap.has(product.product_id)) {
            duplicateProductIds.push(product.product_id);
        } else {
            aiMap.set(product.product_id, product);
        }
    });

    if (invalidProductIndexes.length > 0) {
        failures.push(
            `Invalid product records at indexes: ${invalidProductIndexes.join(', ')}.`
        );
    }

    if (duplicateProductIds.length > 0) {
        failures.push(
            `Duplicate product IDs detected: ${[...new Set(duplicateProductIds)].join(', ')}.`
        );
    }

    // STEP 4: Identify missing products
    const missingProductIds = [...oracleMap.keys()].filter(
        id => !aiMap.has(id)
    );

    if (missingProductIds.length > 0) {
        failures.push(
            `Missing product IDs: ${missingProductIds.join(', ')}.`
        );
    }

    // STEP 5: Identify unexpected products
    const unexpectedProductIds = [...aiMap.keys()].filter(
        id => !oracleMap.has(id)
    );

    if (unexpectedProductIds.length > 0) {
        failures.push(
            `Unexpected product IDs: ${unexpectedProductIds.join(', ')}.`
        );
    }

    // STEP 6: Calculate traceability and correctness
    let traceableProducts = 0;
    let correctProducts = 0;
    const attributeMismatches = [];

    for (const actual of aiProducts) {
        if (
            !actual ||
            actual.product_id === undefined ||
            actual.product_id === null
        ) {
            continue;
        }

        const expected = oracleMap.get(actual.product_id);

        if (!expected) {
            continue;
        }

        traceableProducts++;

        const mismatches = [];

        const fieldsToValidate = [
            'product_name',
            'price_inr',
            'ram_gb'
        ];

        for (const field of fieldsToValidate) {
            if (actual[field] !== expected[field]) {
                mismatches.push({
                    field,
                    expected: expected[field],
                    actual: actual[field]
                });
            }
        }

        if (mismatches.length === 0) {
            correctProducts++;
        } else {
            attributeMismatches.push({
                product_id: actual.product_id,
                mismatches
            });

            for (const mismatch of mismatches) {
                failures.push(
                    `${mismatch.field} mismatch for product ${actual.product_id}.`
                );
            }
        }
    }

    // STEP 7: Calculate evaluation metrics
    const expectedCount = oracleProducts.length;
    const actualCount = aiProducts.length;
    const uniqueActualCount = aiMap.size;

    const completeness =
        expectedCount === 0
            ? (uniqueActualCount === 0 ? 1 : 0)
            : [...aiMap.keys()].filter(id => oracleMap.has(id)).length
                / expectedCount;

    const traceability =
        actualCount === 0
            ? 0
            : traceableProducts / actualCount;

    const correctness =
        actualCount === 0
            ? 0
            : correctProducts / actualCount;

    const uniqueness =
        actualCount === 0
            ? 1
            : uniqueActualCount / actualCount;

    const resultSetMatch =
        missingProductIds.length === 0 &&
        unexpectedProductIds.length === 0 &&
        duplicateProductIds.length === 0 &&
        invalidProductIndexes.length === 0;

    // STEP 8: Return detailed evaluation report
    return {
        passed: failures.length === 0,

        metrics: {
            correctness,
            completeness,
            traceability,
            uniqueness
        },

        resultSet: {
            expectedCount,
            actualCount,
            uniqueActualCount,
            missingProductIds,
            unexpectedProductIds,
            duplicateProductIds: [...new Set(duplicateProductIds)],
            resultSetMatch
        },

        attributeMismatches,
        failures
    };
}
