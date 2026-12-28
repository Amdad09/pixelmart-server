import { Router } from 'express';

import * as aiController from './ai.controller.js';
import { verifyToken } from '../../middlewares/verifyToken.js';

const router = Router();

router.post('/chat', verifyToken, aiController.chatWithAssistant);

export default router;
