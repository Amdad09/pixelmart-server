import type { ObjectId } from 'mongodb';

export interface Category {
    _id?: ObjectId;
    name: string;
    slug: string;
    description: string;
    imageUrl: string;
    imagePublicId: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}
