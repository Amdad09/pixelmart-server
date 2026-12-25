import { getDB } from '../../config/db.js';
import { ApiError } from '../../utils/ApiError.js';
import type { UserQuery } from './user.validation.js';

const users = () => getDB().collection('user');

export const getAllUsers = async (query: UserQuery) => {
    const { search, role, status, page, limit } = query;

    const filter: Record<string, unknown> = {};

    if (role) filter.role = role;

    if (status === 'blocked') filter.isBlocked = true;
    if (status === 'active') {
        filter.isBlocked = { $ne: true };
    }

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

    return {
        data,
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

    const targetUser = await users().findOne({ id: userId });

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
        { id: userId, role: { $ne: 'admin' } },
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

    return {
        id: userId,
        isBlocked,
    };
};
