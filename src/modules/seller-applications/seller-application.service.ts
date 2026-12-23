import { ObjectId } from 'mongodb';
import { getDB, client } from '../../config/db.js';
import { ApiError } from '../../utils/ApiError.js';
import { parseObjectId } from '../../utils/objectId.js';
import type { SellerApplication } from './seller-application.interface.js';
import type {
    CreateSellerApplicationInput,
    ReviewSellerApplicationInput,
} from './seller-application.validation.js';

const applications = () =>
    getDB().collection<SellerApplication>('sellerApplications');

export const getMyApplication = async (userId: string) => {
    return applications().findOne({ userId });
};

export const createApplication = async (
    userId: string,
    payload: CreateSellerApplicationInput,
) => {
    const existing = await applications().findOne({ userId });

    if (existing?.status === 'pending') {
        throw new ApiError(409, 'Your application is already pending');
    }

    if (existing?.status === 'approved') {
        throw new ApiError(409, 'You are already an approved seller');
    }

    const application: SellerApplication = {
        userId,
        storeName: payload.storeName,
        description: payload.description,
        status: 'pending',
        submittedAt: new Date(),
    };

    if (existing) {
        await applications().updateOne(
            { _id: existing._id, status: 'rejected' },
            {
                $set: application,
                $unset: {
                    rejectionReason: '',
                    reviewedAt: '',
                    reviewedBy: '',
                },
            },
        );

        return applications().findOne({ _id: existing._id });
    }

    const result = await applications().insertOne(application);

    return { ...application, _id: result.insertedId };
};

export const getAllApplications = async () => {
    return applications().find().sort({ submittedAt: 1 }).toArray();
};

export const reviewApplication = async (
    applicationId: string,
    adminId: string,
    payload: ReviewSellerApplicationInput,
) => {
    const _id = parseObjectId(applicationId);
    const session = client.startSession();

    try {
        let reviewedApplication: SellerApplication | null = null;

        await session.withTransaction(async () => {
            const application = await applications().findOne(
                { _id, status: 'pending' },
                { session },
            );

            if (!application) {
                throw new ApiError(404, 'Pending application not found');
            }

            const now = new Date();

            const updateData: Partial<SellerApplication> = {
                status: payload.status,
                reviewedAt: now,
                reviewedBy: adminId,
            };

            if (payload.status === 'rejected') {
                updateData.rejectionReason = payload.rejectionReason;
            }

            const result = await applications().updateOne(
                { _id, status: 'pending' },
                {
                    $set: updateData,
                },
                { session },
            );

            if (!result.modifiedCount) {
                throw new ApiError(
                    409,
                    'Application has already been reviewed',
                );
            }

            if (payload.status === 'approved') {
                const userResult = await getDB()
                    .collection('user')
                    .updateOne(
                         { _id: new ObjectId(application.userId) },
                        {
                            $set: {
                                role: 'seller',
                                updatedAt: now,
                            },
                        },
                        { session },
                    );

                if (!userResult.matchedCount) {
                    throw new ApiError(404, 'Applicant account not found');
                }
            }

            reviewedApplication = await applications().findOne(
                { _id },
                { session },
            );
        });

        return reviewedApplication;
    } finally {
        await session.endSession();
    }
};
