import express from 'express';
import productRoutes from './routes/productRoutes.js';

const app = express();
const PORT = 3000;

app.use(express.json());

app.use('/api/products', productRoutes);

app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'UP',
        service: 'Enterprise AI Quality Lab API',
        timestamp: new Date().toISOString()
    });
});

app.listen(PORT, () => {
    console.log(`API server running at http://localhost:${PORT}`);
});