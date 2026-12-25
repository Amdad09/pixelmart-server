import { Router } from 'express';

import { verifyToken } from '../../middlewares/verifyToken.js';
import { verifyRole } from '../../middlewares/verifyRole.js';
import { validate } from '../../middlewares/validate.js';
import {
    uploadSingleImage,
    verifyImageSignature,
} from '../../middlewares/upload.js';

import {
    createProductSchema,
    updateProductSchema,
} from './product.validation.js';

import * as controller from './product.controller.js';

const router = Router();

router.get('/', controller.getPublicProducts);
router.get('/public/:slug', controller.getPublicProductBySlug);
router.use(verifyToken, verifyRole('seller'));

router.post(
    '/upload-image',
    uploadSingleImage('image'),
    verifyImageSignature,
    controller.uploadProductImage,
);

router.get('/seller/my-products', controller.getMyProducts);

router.get('/:id', controller.getProductById);

router.post('/', validate(createProductSchema), controller.createProduct);

router.patch('/:id', validate(updateProductSchema), controller.updateProduct);

export default router;
