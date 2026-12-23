import { getDB } from '../../config/db.js';
import { ApiError } from '../../utils/ApiError.js';
import { parseObjectId } from '../../utils/objectId.js';
import { slugify } from '../../utils/slugify.js';
import type { Category } from './category.interface.js';
import type {
    CreateCategoryInput,
    UpdateCategoryInput,
} from './category.validation.js';

const collection = () => getDB().collection<Category>('categories');

export const getActiveCategories = async () => {
    return collection().find({ isActive: true }).sort({ name: 1 }).toArray();
};

export const getAllCategories = async () => {
    return collection().find().sort({ createdAt: -1 }).toArray();
};

export const createCategory = async (payload: CreateCategoryInput) => {
    const slug = slugify(payload.name);

    const existing = await collection().findOne({ slug });

    if (existing) {
        throw new ApiError(409, 'Category already exists');
    }

    const now = new Date();

    const category: Category = {
        ...payload,
        slug,
        isActive: true,
        createdAt: now,
        updatedAt: now,
    };

    const result = await collection().insertOne(category);

    return { ...category, _id: result.insertedId };
};

export const updateCategory = async (
    id: string,
    payload: UpdateCategoryInput,
) => {
    const _id = parseObjectId(id);
    const category = await collection().findOne({ _id });

    if (!category) {
        throw new ApiError(404, 'Category not found');
    }

    const updates: Partial<Category> = {
        ...payload,
        updatedAt: new Date(),
    };

    if (payload.name) {
        const slug = slugify(payload.name);

        const duplicate = await collection().findOne({
            slug,
            _id: { $ne: _id },
        });

        if (duplicate) {
            throw new ApiError(409, 'Category name already exists');
        }

        updates.slug = slug;
    }

    await collection().updateOne({ _id }, { $set: updates });

    return collection().findOne({ _id });
};

export const updateCategoryStatus = async (id: string, isActive: boolean) => {
    const _id = parseObjectId(id);

    const result = await collection().updateOne(
        { _id },
        { $set: { isActive, updatedAt: new Date() } },
    );

    if (!result.matchedCount) {
        throw new ApiError(404, 'Category not found');
    }

    return collection().findOne({ _id });
};
