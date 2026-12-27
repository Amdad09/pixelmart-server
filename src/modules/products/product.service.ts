import { ObjectId } from 'mongodb';

import { getDB } from '../../config/db.js';
import { ApiError } from '../../utils/ApiError.js';

const COLLECTION = 'products';
const CATEGORIES = 'categories';

interface PublicProductQuery {
    page: number;
    limit: number;
    search?: string;
    categoryId?: string;
    sort: 'latest' | 'price-low' | 'price-high';
}

type ProductPayload = {
    title: string;
    shortDescription?: string;
    description: string;
    price: number;
    discountPrice?: number;
    categoryId: string;
    imageUrl: string;
    imagePublicId: string;
    previewImages?: string[];
    tags?: string[];
    productType?: string;
    courseDetails?: Record<string, unknown>;
};

const products = () => getDB().collection(COLLECTION);
const categories = () => getDB().collection(CATEGORIES);

const escapeRegex = (value: string) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const sanitizePublicProduct = (product: Record<string, any>) => {
    const { file, ...publicProduct } = product;

    return {
        ...publicProduct,
        ...(file
            ? {
                  file: {
                      fileName: file.fileName,
                      fileType: file.fileType,
                      fileSize: file.fileSize,
                  },
              }
            : {}),
    };
};

const validateCategory = async (categoryId: string) => {
    if (!ObjectId.isValid(categoryId)) {
        throw new ApiError(400, 'Invalid category ID');
    }

    const category = await categories().findOne({
        _id: new ObjectId(categoryId),
        isActive: true,
    });

    if (!category) {
        throw new ApiError(400, 'Invalid or inactive category');
    }
};

export const getPublicProducts = async (query: PublicProductQuery) => {
    const { page, limit, search, categoryId, sort } = query;

    const filter: Record<string, unknown> = {
        status: 'approved',
    };

    if (search) {
        filter.$or = [
            {
                title: {
                    $regex: escapeRegex(search),
                    $options: 'i',
                },
            },
            {
                shortDescription: {
                    $regex: escapeRegex(search),
                    $options: 'i',
                },
            },
            {
                tags: {
                    $regex: escapeRegex(search),
                    $options: 'i',
                },
            },
        ];
    }

    if (categoryId) {
        if (!ObjectId.isValid(categoryId)) {
            throw new ApiError(400, 'Invalid category ID');
        }

        filter.categoryId = categoryId;
    }

    const sortOptions = {
        latest: { createdAt: -1 as const },
        'price-low': { price: 1 as const },
        'price-high': { price: -1 as const },
    };

    const [items, totalProducts] = await Promise.all([
        products()
            .find(filter)
            .sort(sortOptions[sort])
            .skip((page - 1) * limit)
            .limit(limit)
            .toArray(),

        products().countDocuments(filter),
    ]);

    return {
        products: items.map((item) => sanitizePublicProduct(item)),
        pagination: {
            currentPage: page,
            limit,
            totalProducts,
            totalPages: Math.ceil(totalProducts / limit),
        },
    };
};

export const getMyProducts = async (sellerId: string) => {
    return products().find({ sellerId }).sort({ createdAt: -1 }).toArray();
};

export const getProductById = async (id: string, sellerId: string) => {
    if (!ObjectId.isValid(id)) {
        throw new ApiError(400, 'Invalid product ID');
    }

    const product = await products().findOne({
        _id: new ObjectId(id),
        sellerId,
    });

    if (!product) {
        throw new ApiError(404, 'Product not found');
    }

    return product;
};

export const createProduct = async (
    payload: ProductPayload,
    sellerId: string,
) => {
    await validateCategory(payload.categoryId);

    if (
        payload.discountPrice !== undefined &&
        payload.discountPrice >= payload.price
    ) {
        throw new ApiError(
            400,
            'Discount price must be lower than regular price',
        );
    }

    if (payload.productType === 'course' && !payload.courseDetails) {
        throw new ApiError(400, 'Course details are required');
    }

    const now = new Date();

    const product = {
        ...payload,
        productType: payload.productType ?? 'digital-asset',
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

    const result = await products().insertOne(product);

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
    if (!ObjectId.isValid(id)) {
        throw new ApiError(400, 'Invalid product ID');
    }

    const existing = await products().findOne({
        _id: new ObjectId(id),
        sellerId,
    });

    if (!existing) {
        throw new ApiError(404, 'Product not found');
    }

    const allowedFields = [
        'title',
        'shortDescription',
        'description',
        'price',
        'discountPrice',
        'categoryId',
        'imageUrl',
        'imagePublicId',
        'previewImages',
        'tags',
        'productType',
        'courseDetails',
    ];

    const updateData: Record<string, unknown> = {};

    for (const field of allowedFields) {
        if (Object.prototype.hasOwnProperty.call(payload, field)) {
            updateData[field] = payload[field];
        }
    }

    if (Object.keys(updateData).length === 0) {
        throw new ApiError(400, 'No valid product fields provided');
    }

    const categoryId = updateData.categoryId;

    if (typeof categoryId === 'string') {
        await validateCategory(categoryId);
    }

    const nextPrice =
        typeof updateData.price === 'number'
            ? updateData.price
            : Number(existing.price);

    const nextDiscountPrice =
        updateData.discountPrice !== undefined
            ? Number(updateData.discountPrice)
            : existing.discountPrice;

    if (
        nextDiscountPrice !== undefined &&
        nextDiscountPrice !== null &&
        nextDiscountPrice >= nextPrice
    ) {
        throw new ApiError(
            400,
            'Discount price must be lower than regular price',
        );
    }

    const nextProductType =
        typeof updateData.productType === 'string'
            ? updateData.productType
            : (existing.productType ?? 'digital-asset');

    const nextCourseDetails =
        updateData.courseDetails ?? existing.courseDetails;

    if (nextProductType === 'course' && !nextCourseDetails) {
        throw new ApiError(400, 'Course details are required');
    }

    if (nextProductType !== 'course' && updateData.courseDetails) {
        throw new ApiError(
            400,
            'Course details are only allowed for course products',
        );
    }

    await products().updateOne(
        {
            _id: new ObjectId(id),
            sellerId,
        },
        {
            $set: {
                ...updateData,
                status: 'pending',
                rejectionReason: null,
                updatedAt: new Date(),
            },
        },
    );

    return products().findOne({
        _id: new ObjectId(id),
        sellerId,
    });
};

export const getPublicProductBySlug = async (slug: string) => {
    const product = await products().findOne({
        slug,
        status: 'approved',
    });

    if (!product) {
        throw new ApiError(404, 'Product not found');
    }

    return sanitizePublicProduct(product);
};
