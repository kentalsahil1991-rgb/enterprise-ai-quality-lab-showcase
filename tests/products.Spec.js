import { test, expect } from '@playwright/test';

test.describe('Products API', () => {

    test('should return smartphones under 60000 with minimum 12GB RAM', async ({ request }) => {

        const response = await request.get(
            'http://localhost:3000/api/products?maxPrice=60000&minRam=12&category_name=Smartphones'
        );

        expect(response.status()).toBe(200);

        const body = await response.json();

        expect(body.success).toBe(true);
        expect(body.count).toBe(body.data.length);
        expect(body.data.length).toBeGreaterThan(0);

        for (const product of body.data) {
            expect(product.price_inr).toBeLessThanOrEqual(60000);
            expect(product.ram_gb).toBeGreaterThanOrEqual(12);
            expect(product.category_name).toBe('Smartphones');
        }
    });


    test('should return smartphones under 50000 with minimum 16GB RAM', async ({ request }) => {

        const response = await request.get(
            'http://localhost:3000/api/products?maxPrice=50000&minRam=16&category_name=Smartphones'
        );

        expect(response.status()).toBe(200);

        const body = await response.json();

        expect(body.success).toBe(true);
        expect(body.count).toBe(body.data.length);
        expect(body.data.length).toBeGreaterThan(0);

        for (const product of body.data) {
            expect(product.price_inr).toBeLessThanOrEqual(50000);
            expect(product.ram_gb).toBeGreaterThanOrEqual(16);
            expect(product.category_name).toBe('Smartphones');
        }
    });


    test('should return smartphones with minimum 24GB RAM under 60000', async ({ request }) => {

        const response = await request.get(
            'http://localhost:3000/api/products?maxPrice=60000&minRam=24&category_name=Smartphones'
        );

        expect(response.status()).toBe(200);

        const body = await response.json();

        expect(body.success).toBe(true);
        expect(body.count).toBe(body.data.length);
        expect(body.data.length).toBeGreaterThan(0);

        for (const product of body.data) {
            expect(product.price_inr).toBeLessThanOrEqual(60000);
            expect(product.ram_gb).toBeGreaterThanOrEqual(24);
            expect(product.category_name).toBe('Smartphones');
        }
    });


    test('should return no products when no smartphone matches the filters', async ({ request }) => {

        const response = await request.get(
            'http://localhost:3000/api/products?maxPrice=1000&minRam=12&category_name=Smartphones'
        );

        expect(response.status()).toBe(200);

        const body = await response.json();

        expect(body.success).toBe(true);
        expect(body.count).toBe(0);
        expect(body.data).toEqual([]);
    });

});