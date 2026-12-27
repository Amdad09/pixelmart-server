import { Router } from 'express';

import {
    createCheckout,
    getMyOrders,
    getMyOrder,
    getMyPurchases,
    getSellerSales,
    getAllOrders,
} from './order.controller.js';

import { verifyToken } from '../../middlewares/verifyToken.js';
import { verifyRole } from '../../middlewares/verifyRole.js';

const router = Router();

// Admin routes must be registered before buyer/seller role restriction.
router.get('/admin/all', verifyToken, verifyRole('admin'), getAllOrders);

// Buyer and seller routes
router.use(verifyToken, verifyRole('buyer', 'seller'));

router.post('/checkout', createCheckout);
router.get('/my-orders', getMyOrders);
router.get('/my-purchases', getMyPurchases);

// Seller-specific sales and earnings
router.get('/seller/sales', verifyRole('seller'), getSellerSales);

router.get('/:id', getMyOrder);

export default router;
