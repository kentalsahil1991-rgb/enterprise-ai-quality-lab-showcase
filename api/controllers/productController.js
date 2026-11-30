import { getProducts } from '../services/productService.js';

export function fetchProducts(req, res) {

    try {

        const filters = {
            maxPrice: req.query.maxPrice,
            displayType: req.query.displayType,
            minRam: req.query.minRam,
            minBattery: req.query.minBattery,
            categoryName: req.query.category_name
        };

        const products = getProducts(filters);

        res.status(200).json({
            success: true,
            count: products.length,
            data: products
        });

    } catch (error) {

        console.error('Product API error:', error);

        res.status(500).json({
            success: false,
            error: 'Unable to fetch products'
        });
    }
}