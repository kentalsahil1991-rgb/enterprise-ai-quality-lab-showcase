
import { test, expect } from '@playwright/test';
import { evaluateProductAnswer } from '../evaluators/productEvaluator.js';

const oracleProducts = [
    {
        product_id: 101,
        product_name: 'Samsung',
        price_inr: 40000,
        ram_gb: 8
    },
    {
        product_id: 102,
        product_name: 'Apple',
        price_inr: 50000,
        ram_gb: 16
    },
    {
        product_id: 103,
        product_name: 'OnePlus',
        price_inr: 35000,
        ram_gb: 12
    }
];

test.describe('Deterministic Product Evaluator', () => {

    test('should PASS when all products are correct', () => {
        const result = evaluateProductAnswer(
            { products: oracleProducts },
            oracleProducts
        );

        expect(result.passed).toBe(true);
        expect(result.metrics.completeness).toBe(1);
        expect(result.metrics.correctness).toBe(1);
        expect(result.metrics.traceability).toBe(1);
        expect(result.metrics.uniqueness).toBe(1);
    });

    test('should FAIL when duplicate products exist', () => {
        const result = evaluateProductAnswer(
            {
                products: [
                    oracleProducts[0],
                    oracleProducts[0],
                    oracleProducts[2]
                ]
            },
            oracleProducts
        );

        expect(result.passed).toBe(false);
        expect(result.resultSet.duplicateProductIds).toContain(101);
        expect(result.resultSet.missingProductIds).toContain(102);
        expect(result.metrics.completeness).toBeCloseTo(2 / 3);
    });

    test('should FAIL when products are missing', () => {
        const result = evaluateProductAnswer(
            { products: [oracleProducts[0]] },
            oracleProducts
        );

        expect(result.passed).toBe(false);
        expect(result.resultSet.missingProductIds).toContain(102);
    });

    test('should FAIL when unexpected products exist', () => {
        const result = evaluateProductAnswer(
            {
                products: [
                    ...oracleProducts,
                    {
                        product_id: 999,
                        product_name: 'Fake Product',
                        price_inr: 10000,
                        ram_gb: 8
                    }
                ]
            },
            oracleProducts
        );

        expect(result.passed).toBe(false);
        expect(result.resultSet.unexpectedProductIds).toContain(999);
    });

    test('should FAIL when product attributes are incorrect', () => {
        const incorrectProducts = oracleProducts.map(product => ({
            ...product
        }));

        incorrectProducts[0].price_inr = 99999;

        const result = evaluateProductAnswer(
            { products: incorrectProducts },
            oracleProducts
        );

        expect(result.passed).toBe(false);
        expect(result.attributeMismatches.length).toBe(1);
    });

    test('should FAIL when a product ID is missing', () => {
        const result = evaluateProductAnswer(
            {
                products: [
                    ...oracleProducts,
                    { product_name: 'Invalid Product' }
                ]
            },
            oracleProducts
        );

        expect(result.passed).toBe(false);
        expect(result.resultSet.resultSetMatch).toBe(false);
    });

    test('should PASS when both Oracle and AI results are empty', () => {
        const result = evaluateProductAnswer(
            { products: [] },
            []
        );

        expect(result.passed).toBe(true);
        expect(result.metrics.completeness).toBe(1);
    });

});
