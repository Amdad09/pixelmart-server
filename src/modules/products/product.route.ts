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
import * as courseController from './course.controller.js';
import * as controller from './product.controller.js';
import { uploadSingleDigitalFile } from '../../middlewares/uploadDigitalFile.js';
import * as fileController from './product-file.controller.js';
const router = Router();

router.get('/', controller.getPublicProducts);
router.get('/public/:slug', controller.getPublicProductBySlug);
router.get(
    '/:id/download',
    verifyToken,
    verifyRole('buyer'),
    fileController.downloadProductFile,
);
router.get(
    '/:id/course/lessons/:moduleIndex/:lessonIndex',
    verifyToken,
    verifyRole('buyer'),
    courseController.getLesson,
);

router.get(
    '/:id/course/progress',
    verifyToken,
    verifyRole('buyer'),
    courseController.getProgress,
);

router.patch(
    '/:id/course/progress',
    verifyToken,
    verifyRole('buyer'),
    courseController.updateProgress,
);
router.use(verifyToken, verifyRole('seller'));
router.post(
    '/upload-file',
    uploadSingleDigitalFile,
    fileController.uploadProductFile,
);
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
