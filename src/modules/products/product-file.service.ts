import { ObjectId } from 'mongodb';
import { randomUUID } from 'node:crypto';
import path from 'node:path';

import { cloudinary } from '../../config/storage.js';
import { getDB } from '../../config/db.js';
import { ApiError } from '../../utils/ApiError.js';

const products = () => getDB().collection('products');
const orders = () => getDB().collection('orders');

interface UploadedFile {
    fileName: string;
    fileType: string;
    fileSize: number;
    storageKey: string;
}

export const uploadProductFile = async (
    buffer: Buffer,
    originalName: string,
    mimeType: string,
    sellerId: string,
): Promise<UploadedFile> => {
    const extension = path.extname(originalName).toLowerCase();

    if (!extension) {
        throw new ApiError(400, 'File extension is required');
    }

    const safeSellerId = sellerId.replace(/[^a-zA-Z0-9_-]/g, '');

    const publicId = `digital-products/${safeSellerId}/${randomUUID()}${extension}`;

    const result = await new Promise<{
        public_id: string;
        bytes: number;
    }>((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                resource_type: 'raw',
                type: 'authenticated',
                public_id: publicId,
                overwrite: false,
            },
            (error, uploaded) => {
                if (error) {
                    reject(error);
                    return;
                }

                if (!uploaded) {
                    reject(new Error('Cloudinary upload failed'));
                    return;
                }

                resolve({
                    public_id: uploaded.public_id,
                    bytes: uploaded.bytes,
                });
            },
        );

        stream.end(buffer);
    });

    return {
        fileName: path.basename(originalName),
        fileType: mimeType,
        fileSize: result.bytes,
        storageKey: result.public_id,
    };
};

export const getProductDownloadUrl = async (
    productId: string,
    buyerId: string,
) => {
    if (!ObjectId.isValid(productId)) {
        throw new ApiError(400, 'Invalid product ID');
    }

    const product = await products().findOne({
        _id: new ObjectId(productId),
        status: 'approved',
    });

    if (!product) {
        throw new ApiError(404, 'Product not found');
    }

    if (!product.file?.storageKey || !product.file?.fileName) {
        throw new ApiError(404, 'Product file is not available');
    }

    const paidOrder = await orders().findOne({
        buyerId,
        paymentStatus: 'paid',
        'items.productId': new ObjectId(productId),
    });

    if (!paidOrder) {
        throw new ApiError(
            403,
            'You must purchase this product before downloading it',
        );
    }

    const extension = path
        .extname(product.file.fileName)
        .replace('.', '')
        .toLowerCase();

    if (!extension) {
        throw new ApiError(400, 'Invalid product file format');
    }

    const expiresAt = Math.floor(Date.now() / 1000) + 300;

    const downloadUrl = cloudinary.utils.private_download_url(
        product.file.storageKey,
        extension,
        {
            resource_type: 'raw',
            type: 'authenticated',
            expires_at: expiresAt,
            attachment: true,
        },
    );

    return {
        downloadUrl,
        fileName: product.file.fileName,
        expiresAt,
    };
};
