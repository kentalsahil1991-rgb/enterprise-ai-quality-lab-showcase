import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { getExpectedProducts } from '../oracle/productOracle.js';

const goldenDatasetPath = path.resolve('data/goldenDataset.json');

const goldenDataset = JSON.parse(
    fs.readFileSync(goldenDatasetPath, 'utf-8')
);

test.describe('Product Oracle Validation', () => {

    for (const scenario of goldenDataset) {

        test(`${scenario.test_id} - Oracle should return correct truth`, async () => {

            const products = getExpectedProducts(scenario.filters);

            if (scenario.expected_result_count !== undefined) {
                expect(products.length).toBe(
                    scenario.expected_result_count
                );
            } else {
                expect(products.length).toBeGreaterThan(0);
            }

            for (const product of products) {

                if (scenario.filters.maxPrice !== undefined) {
                    expect(product.price_inr)
                        .toBeLessThanOrEqual(scenario.filters.maxPrice);
                }

                if (scenario.filters.minRam !== undefined) {
                    expect(product.ram_gb)
                        .toBeGreaterThanOrEqual(scenario.filters.minRam);
                }

                if (scenario.filters.categoryName !== undefined) {
                    expect(product.category_name)
                        .toBe(scenario.filters.categoryName);
                }
            }
        });
    }
});