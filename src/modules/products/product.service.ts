import { ObjectId } from 'mongodb';
import { getDB } from '../../config/db.js';
import { ApiError } from '../../utils/ApiError.js';

const COLLECTION = 'products';
const CATEGORIES = 'categories';

export const getMyProducts = async (sellerId: string) => {
    const db = getDB();

    return db
        .collection(COLLECTION)
        .find({ sellerId })
        .sort({ createdAt: -1 })
        .toArray();
};

export const getProductById = async (id: string, sellerId: string) => {
    const db = getDB();

    if (!ObjectId.isValid(id)) {
        throw new ApiError(400, 'Invalid product ID');
    }

    const product = await db.collection(COLLECTION).findOne({
        _id: new ObjectId(id),
        sellerId,
    });

    if (!product) {
        throw new ApiError(404, 'Product not found');
    }

    return product;
};

export const createProduct = async (
    payload: {
        title: string;
        description: string;
        price: number;
        categoryId: string;
        imageUrl: string;
        imagePublicId: string;
    },
    sellerId: string,
) => {
    const db = getDB();

    const category = await db.collection(CATEGORIES).findOne({
        _id: new ObjectId(payload.categoryId),
        isActive: true,
    });

    if (!category) {
        throw new ApiError(400, 'Invalid or inactive category');
    }

    const now = new Date();

    const product = {
        ...payload,
        sellerId,
        slug: `${payload.title
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, '-')}-${new ObjectId().toString()}`,
        status: 'pending',
        rejectionReason: null,
        createdAt: now,
        updatedAt: now,
    };

    const result = await db.collection(COLLECTION).insertOne(product);

    return {
        ...product,
        _id: result.insertedId,
    };
};

export const updateProduct = async (
    id: string,
    sellerId: string,
    payload: Record<string, unknown>,
) => {
    const db = getDB();

    if (!ObjectId.isValid(id)) {
        throw new ApiError(400, 'Invalid product ID');
    }

    const existing = await db.collection(COLLECTION).findOne({
        _id: new ObjectId(id),
        sellerId,
    });

    if (!existing) {
        throw new ApiError(404, 'Product not found');
    }

    if (payload.categoryId) {
        if (
            typeof payload.categoryId !== 'string' ||
            !ObjectId.isValid(payload.categoryId)
        ) {
            throw new ApiError(400, 'Invalid category ID');
        }

        const category = await db.collection(CATEGORIES).findOne({
            _id: new ObjectId(payload.categoryId),
            isActive: true,
        });

        if (!category) {
            throw new ApiError(400, 'Invalid or inactive category');
        }
    }

    await db.collection(COLLECTION).updateOne(
        {
            _id: new ObjectId(id),
            sellerId,
        },
        {
            $set: {
                ...payload,
                status: 'pending',
                rejectionReason: null,
                updatedAt: new Date(),
            },
        },
    );

    return db.collection(COLLECTION).findOne({
        _id: new ObjectId(id),
        sellerId,
    });
};
