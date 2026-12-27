import { ObjectId } from 'mongodb';
import { getDB } from '../../config/db.js';
import { ApiError } from '../../utils/ApiError.js';
import type {
    UserQuery,
    UpdateMyProfile,
    UpdateSellerProfile,
} from './user.validation.js';

const users = () => getDB().collection('user');
const sellerProfiles = () => getDB().collection('seller_profiles');

const toUserObjectId = (userId: string): ObjectId => {
    if (!/^[a-f\d]{24}$/i.test(userId)) {
        throw new ApiError(400, 'Invalid user ID');
    }

    return new ObjectId(userId);
};

export const getAllUsers = async (query: UserQuery) => {
    const { search, role, status, page, limit } = query;

    const filter: Record<string, unknown> = {};

    if (role) filter.role = role;

    if (status === 'blocked') filter.isBlocked = true;
    if (status === 'active') filter.isBlocked = { $ne: true };

    if (search) {
        filter.$or = [
            { name: { $regex: search, $options: 'i' } },
            { email: { $regex: search, $options: 'i' } },
        ];
    }

    const [data, total] = await Promise.all([
        users()
            .find(filter, {
                projection: {
                    name: 1,
                    email: 1,
                    image: 1,
                    role: 1,
                    isBlocked: 1,
                    createdAt: 1,
                },
            })
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .toArray(),

        users().countDocuments(filter),
    ]);

    const formattedData = data.map((user) => {
        const { _id, ...rest } = user;

        return {
            ...rest,
            id: _id.toString(),
        };
    });

    return {
        data: formattedData,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};

export const updateUserBlockStatus = async (
    userId: string,
    adminId: string,
    isBlocked: boolean,
) => {
    if (userId === adminId) {
        throw new ApiError(400, 'You cannot block your own account');
    }

    const objectId = toUserObjectId(userId);

    const targetUser = await users().findOne({ _id: objectId });

    if (!targetUser) {
        throw new ApiError(404, 'User not found');
    }

    if (targetUser.role === 'admin') {
        throw new ApiError(403, 'You cannot block another admin');
    }

    if (Boolean(targetUser.isBlocked) === isBlocked) {
        throw new ApiError(
            409,
            isBlocked ? 'User is already blocked' : 'User is already active',
        );
    }

    const result = await users().updateOne(
        { _id: objectId, role: { $ne: 'admin' } },
        {
            $set: {
                isBlocked,
                updatedAt: new Date(),
            },
        },
    );

    if (!result.modifiedCount) {
        throw new ApiError(409, 'User status could not be updated');
    }

    return { id: userId, isBlocked };
};

// Common profile for buyer, seller and admin
export const getMyProfile = async (userId: string) => {
    const user = await users().findOne(
        { _id: toUserObjectId(userId) },
        {
            projection: {
                name: 1,
                email: 1,
                image: 1,
                phone: 1,
                bio: 1,
                role: 1,
                createdAt: 1,
            },
        },
    );

    if (!user) {
        throw new ApiError(404, 'User not found');
    }

    const { _id, ...profile } = user;

    return {
        ...profile,
        id: _id.toString(),
    };
};

export const updateMyProfile = async (
    userId: string,
    payload: UpdateMyProfile,
) => {
    const result = await users().updateOne(
        { _id: toUserObjectId(userId) },
        {
            $set: {
                ...payload,
                updatedAt: new Date(),
            },
        },
    );

    if (!result.matchedCount) {
        throw new ApiError(404, 'User not found');
    }

    return getMyProfile(userId);
};

// Seller-only store profile
export const getSellerProfile = async (userId: string) => {
    const profile = await sellerProfiles().findOne(
        { userId },
        { projection: { _id: 0 } },
    );

    return (
        profile ?? {
            userId,
            storeName: '',
            storeDescription: '',
            storeLogo: '',
        }
    );
};

export const updateSellerProfile = async (
    userId: string,
    payload: UpdateSellerProfile,
) => {
    const user = await users().findOne(
        { _id: toUserObjectId(userId) },
        { projection: { role: 1 } },
    );

    if (!user || user.role !== 'seller') {
        throw new ApiError(403, 'Seller access required');
    }

    await sellerProfiles().updateOne(
        { userId },
        {
            $set: {
                ...payload,
                updatedAt: new Date(),
            },
            $setOnInsert: {
                userId,
                createdAt: new Date(),
            },
        },
        { upsert: true },
    );

    return getSellerProfile(userId);
};
