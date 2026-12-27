import { Router } from 'express';
import { verifyToken } from '../../middlewares/verifyToken.js';
import { verifyRole } from '../../middlewares/verifyRole.js';
import * as controller from './user.controller.js';
import {
    uploadSingleImage,
    verifyImageSignature,
} from '../../middlewares/upload.js';
const router = Router();

// All authenticated roles
router.get('/me', verifyToken, controller.getMyProfile);
router.patch('/me', verifyToken, controller.updateMyProfile);

router.get('/test', (_req, res) => {
    res.status(200).json({
        success: true,
        message: 'User route is working',
    });
});



// Seller-only store profile
router.get(
    '/seller-profile',
    verifyToken,
    verifyRole('seller'),
    controller.getSellerProfile,
);

router.patch(
    '/seller-profile',
    verifyToken,
    verifyRole('seller'),
    controller.updateSellerProfile,
);

router.post(
    '/upload-profile-image',
    verifyToken,
    uploadSingleImage('image'),
    verifyImageSignature,
    controller.uploadProfileImage,
);

// Store logo upload — seller only
router.post(
    '/upload-store-logo',
    verifyToken,
    verifyRole('seller'),
    uploadSingleImage('image'),
    verifyImageSignature,
    controller.uploadStoreLogo,
);

// Admin-only user management
router.get('/', verifyToken, verifyRole('admin'), controller.getUsers);

router.patch(
    '/:id/block-status',
    verifyToken,
    verifyRole('admin'),
    controller.updateBlockStatus,
);

export default router;
