import multer from 'multer';
import type { RequestHandler } from 'express';
import { ApiError } from '../utils/ApiError.js';
import { fileTypeFromBuffer } from 'file-type';

const storage = multer.memoryStorage();

const fileFilter: multer.Options['fileFilter'] = (_req, file, callback) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

    if (!allowedTypes.includes(file.mimetype)) {
        return callback(
            new ApiError(400, 'Only JPEG, PNG and WebP images are allowed'),
        );
    }

    callback(null, true);
};

export const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024, // 5 MB
        files: 1,
    },
});

export const uploadSingleImage = (fieldName: string): RequestHandler =>
    upload.single(fieldName);


export const verifyImageSignature: RequestHandler = async (req, _res, next) => {
    try {
        if (!req.file) {
            throw new ApiError(400, 'Image file is required');
        }

        const detected = await fileTypeFromBuffer(req.file.buffer);

        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

        if (!detected || !allowedTypes.includes(detected.mime)) {
            throw new ApiError(400, 'Invalid image file');
        }

        next();
    } catch (error) {
        next(error);
    }
};
