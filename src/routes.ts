import { Router } from 'express';
import categoryRoutes from './modules/categories/category.route.js';
import sellerApplicationRoutes from './modules/seller-applications/seller-application.route.js';
import productRoutes from './modules/products/product.route.js';

const router = Router();

// Health check
router.get('/health', (_req, res) => {
    res.status(200).json({
        success: true,
        message: 'PixelMart API is running',
    });
});

router.use('/categories', categoryRoutes);
router.use('/seller-applications', sellerApplicationRoutes);
router.use('/products', productRoutes);

export default router;
