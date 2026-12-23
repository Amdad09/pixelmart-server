import { ObjectId } from 'mongodb';
import { ApiError } from './ApiError.js';

export const parseObjectId = (id: string): ObjectId => {
    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
        throw new ApiError(400, 'Invalid ID format');
    }

    return new ObjectId(id);
};
