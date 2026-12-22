import { Router } from 'express';

const router = Router();

// Health check
router.get('/health', (_req, res) => {
    res.status(200).json({
        success: true,
        message: 'PixelMart API is running',
    });
});

export default router;
