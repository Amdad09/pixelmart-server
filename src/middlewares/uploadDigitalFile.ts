import multer from 'multer';
import path from 'node:path';
import { ApiError } from '../utils/ApiError.js';

const MAX_FILE_SIZE = 50 * 1024 * 1024;

const ALLOWED_EXTENSIONS = new Set([
    '.zip',
    '.pdf',
    '.epub',
    '.docx',
    '.pptx',
    '.xlsx',
    '.psd',
    '.ai',
    '.fig',
    '.sketch',
    '.txt',
]);

export const uploadSingleDigitalFile = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: MAX_FILE_SIZE,
        files: 1,
    },
    fileFilter: (_req, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();

        if (!ALLOWED_EXTENSIONS.has(extension)) {
            callback(
                new ApiError(
                    400,
                    'Unsupported file type. Upload ZIP, PDF, EPUB, DOCX, PSD or supported design files.',
                ),
            );
            return;
        }

        callback(null, true);
    },
}).single('file');
