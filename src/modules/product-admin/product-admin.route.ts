import { Router } from 'express';
import { verifyToken } from '../../middlewares/verifyToken.js';
import { verifyRole } from '../../middlewares/verifyRole.js';
import * as controller from './product-admin.controller.js';

const router = Router();

router.use(verifyToken, verifyRole('admin'));

router.get('/all', controller.getAdminProducts);
router.patch('/:id/review', controller.reviewProduct);

export default router;
