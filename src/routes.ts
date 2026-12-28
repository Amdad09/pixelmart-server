import { Router } from 'express';

import categoryRoutes from './modules/categories/category.route.js';
import sellerApplicationRoutes from './modules/seller-applications/seller-application.route.js';
import productRoutes from './modules/products/product.route.js';
import cartRoutes from './modules/cart/cart.route.js';
import userRoutes from './modules/users/user.route.js';
import productAdminRoutes from './modules/product-admin/product-admin.route.js';
import orderRoutes from './modules/orders/order.route.js';
import reviewRoutes from './modules/reviews/review.route.js';
import aiRoutes from './modules/ai/ai.route.js';

const router = Router();

// Health check
router.get('/health', (_req, res) => {
    res.status(200).json({
        success: true,
        message: 'PixelMart API is running',
    });
});

router.use('/users', userRoutes);
router.use('/categories', categoryRoutes);
router.use('/seller-applications', sellerApplicationRoutes);
router.use('/products/admin', productAdminRoutes);
router.use('/products', productRoutes);
router.use('/cart', cartRoutes);
router.use('/orders', orderRoutes);
router.use('/reviews', reviewRoutes);
router.use('/ai', aiRoutes);

export default router;
