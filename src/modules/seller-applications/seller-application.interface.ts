import type { ObjectId } from 'mongodb';
import type { SellerApplicationStatus } from '../../constants/statuses.js';

export interface SellerApplication {
    _id?: ObjectId;
    userId: string;
    storeName: string;
    description: string;
    status: SellerApplicationStatus;
    rejectionReason?: string;
    submittedAt: Date;
    reviewedAt?: Date;
    reviewedBy?: string;
}
