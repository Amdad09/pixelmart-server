import { Router } from 'express';
import { verifyToken } from '../../middlewares/verifyToken.js';
import { verifyRole } from '../../middlewares/verifyRole.js';
import * as controller from './user.controller.js';

const router = Router();

router.use(verifyToken, verifyRole('admin'));

router.get('/', controller.getUsers);
router.patch('/:id/block-status', controller.updateBlockStatus);

export default router;
