import { cloudinary } from '../config/storage.js';
import { ApiError } from './ApiError.js';

interface UploadedImage {
    url: string;
    publicId: string;
}

export const uploadImage = async (
    buffer: Buffer,
    folder: string,
): Promise<UploadedImage> => {
    if (!buffer?.length) {
        throw new ApiError(400, 'Image file is required');
    }

    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: `pixelmart/${folder}`,
                resource_type: 'image',
                transformation: [{ quality: 'auto' }, { fetch_format: 'auto' }],
            },
            (error, result) => {
                if (error || !result) {
                    console.error('Cloudinary upload error:', error);
                    return reject(new ApiError(500, 'Image upload failed'));
                }

                resolve({
                    url: result.secure_url,
                    publicId: result.public_id,
                });
            },
        );

        stream.end(buffer);
    });
};

export const deleteImage = async (publicId: string): Promise<void> => {
    if (!publicId) return;

    const result = await cloudinary.uploader.destroy(publicId);

    if (result.result !== 'ok' && result.result !== 'not found') {
        throw new ApiError(500, 'Image deletion failed');
    }
};
