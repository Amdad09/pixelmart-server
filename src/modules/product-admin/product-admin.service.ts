import { ObjectId } from 'mongodb';
import { getDB } from '../../config/db.js';
import { ApiError } from '../../utils/ApiError.js';

const products = () => getDB().collection('products');

export const getAdminProducts = async (query: {
    status?: 'pending' | 'approved' | 'rejected';
    search?: string;
    page: number;
    limit: number;
}) => {
    const filter: Record<string, unknown> = {};

    if (query.status) filter.status = query.status;

    if (query.search) {
        filter.title = { $regex: query.search, $options: 'i' };
    }

    const [data, total] = await Promise.all([
        products()
            .find(filter)
            .sort({ createdAt: -1 })
            .skip((query.page - 1) * query.limit)
            .limit(query.limit)
            .toArray(),
        products().countDocuments(filter),
    ]);

    return {
        data: data.map((product) => ({
            ...product,
            id: product._id.toString(),
        })),
        pagination: {
            page: query.page,
            limit: query.limit,
            total,
            totalPages: Math.ceil(total / query.limit),
        },
    };
};

export const reviewProduct = async (
    id: string,
    payload:
        | { status: 'approved' }
        | { status: 'rejected'; rejectionReason: string },
) => {
    if (!ObjectId.isValid(id)) {
        throw new ApiError(400, 'Invalid product ID');
    }

    const updateData =
        payload.status === 'approved'
            ? {
                  status: 'approved',
                  rejectionReason: null,
                  updatedAt: new Date(),
              }
            : {
                  status: 'rejected',
                  rejectionReason: payload.rejectionReason,
                  updatedAt: new Date(),
              };

    const result = await products().updateOne(
        {
            _id: new ObjectId(id),
            status: 'pending',
        },
        { $set: updateData },
    );

    if (!result.matchedCount) {
        const exists = await products().findOne({
            _id: new ObjectId(id),
        });

        if (!exists) throw new ApiError(404, 'Product not found');

        throw new ApiError(409, 'Product has already been reviewed');
    }

    return {
        id,
        status: payload.status,
    };
};
