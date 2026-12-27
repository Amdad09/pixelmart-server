import { ObjectId } from 'mongodb';

import { getDB } from '../../config/db.js';
import { ApiError } from '../../utils/ApiError.js';

const reviews = () => getDB().collection('reviews');
const products = () => getDB().collection('products');
const orders = () => getDB().collection('orders');

let reviewIndexPromise: Promise<string> | null = null;

const ensureReviewIndex = async () => {
    if (!reviewIndexPromise) {
        reviewIndexPromise = reviews().createIndex(
            { productId: 1, buyerId: 1 },
            { unique: true, name: 'unique_buyer_product_review' },
        );
    }

    try {
        await reviewIndexPromise;
    } catch (error) {
        reviewIndexPromise = null;
        throw error;
    }
};

export const createReview = async (
    buyerId: string,
    payload: {
        productId: string;
        rating: number;
        comment: string;
    },
) => {
    await ensureReviewIndex();

    if (!ObjectId.isValid(payload.productId)) {
        throw new ApiError(400, 'Invalid product ID');
    }

    const productObjectId = new ObjectId(payload.productId);

    const product = await products().findOne({
        _id: productObjectId,
    });

    if (!product) {
        throw new ApiError(404, 'Product not found');
    }

    const paidOrder = await orders().findOne({
        buyerId,
        paymentStatus: 'paid',
        'items.productId': productObjectId,
    });

    if (!paidOrder) {
        throw new ApiError(
            403,
            'You can only review products you have purchased successfully',
        );
    }

    const existingReview = await reviews().findOne({
        productId: payload.productId,
        buyerId,
    });

    if (existingReview) {
        throw new ApiError(409, 'You have already reviewed this product');
    }

    const now = new Date();

    const review = {
        productId: payload.productId,
        buyerId,
        productTitle: product.title,
        productSlug: product.slug,
        productImageUrl: product.imageUrl,
        rating: payload.rating,
        comment: payload.comment,
        createdAt: now,
        updatedAt: now,
    };

    try {
        const result = await reviews().insertOne(review);

        return {
            ...review,
            _id: result.insertedId,
        };
    } catch (error) {
        if (
            typeof error === 'object' &&
            error !== null &&
            'code' in error &&
            error.code === 11000
        ) {
            throw new ApiError(409, 'You have already reviewed this product');
        }

        throw error;
    }
};

export const getMyReviews = async (buyerId: string) => {
    return reviews().find({ buyerId }).sort({ createdAt: -1 }).toArray();
};

export const getProductReviews = async (productId: string) => {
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

    const [items, summary] = await Promise.all([
        reviews().find({ productId }).sort({ createdAt: -1 }).toArray(),

        reviews()
            .aggregate([
                { $match: { productId } },
                {
                    $group: {
                        _id: null,
                        averageRating: { $avg: '$rating' },
                        totalReviews: { $sum: 1 },
                    },
                },
            ])
            .toArray(),
    ]);

    return {
        reviews: items,
        summary: summary[0]
            ? {
                  averageRating: Number(summary[0].averageRating.toFixed(1)),
                  totalReviews: summary[0].totalReviews,
              }
            : {
                  averageRating: 0,
                  totalReviews: 0,
              },
    };
};
export const getAllReviews = async (params: {
    page: number;
    limit: number;
    search?: string;
    rating?: number;
}) => {
    const { page, limit, search, rating } = params;

    const filter: Record<string, unknown> = {};

    if (rating) {
        filter.rating = rating;
    }

    if (search?.trim()) {
        const escapedSearch = search
            .trim()
            .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

        const regex = new RegExp(escapedSearch, 'i');

        filter.$or = [
            { productTitle: regex },
            { buyerId: regex },
            { comment: regex },
        ];
    }

    const [items, total] = await Promise.all([
        reviews()
            .find(filter)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .toArray(),

        reviews().countDocuments(filter),
    ]);

    return {
        reviews: items,
        pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        },
    };
};

export const deleteReview = async (reviewId: string) => {
    if (!ObjectId.isValid(reviewId)) {
        throw new ApiError(400, 'Invalid review ID');
    }

    const result = await reviews().deleteOne({
        _id: new ObjectId(reviewId),
    });

    if (result.deletedCount === 0) {
        throw new ApiError(404, 'Review not found');
    }

    return { deleted: true };
};