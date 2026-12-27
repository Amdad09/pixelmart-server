import { ObjectId } from 'mongodb';

import { getDB } from '../../config/db.js';
import { ApiError } from '../../utils/ApiError.js';

const products = () => getDB().collection('products');
const orders = () => getDB().collection('orders');
const progress = () => getDB().collection('courseProgress');

interface LessonPosition {
    moduleIndex: number;
    lessonIndex: number;
}

const getCourse = async (productId: string) => {
    if (!ObjectId.isValid(productId)) {
        throw new ApiError(400, 'Invalid product ID');
    }

    const product = await products().findOne({
        _id: new ObjectId(productId),
        status: 'approved',
        productType: 'course',
    });

    if (!product) {
        throw new ApiError(404, 'Course not found');
    }

    const modules = product.courseDetails?.modules;

    if (!Array.isArray(modules)) {
        throw new ApiError(404, 'Course curriculum not found');
    }

    return { product, modules };
};

const hasPurchasedCourse = async (productId: string, buyerId: string) => {
    const order = await orders().findOne({
        buyerId,
        paymentStatus: 'paid',
        'items.productId': productId,
    });

    return Boolean(order);
};

const getLesson = (modules: any[], position: LessonPosition) => {
    const module = modules[position.moduleIndex];

    if (!module || !Array.isArray(module.lessons)) {
        throw new ApiError(404, 'Module not found');
    }

    const lesson = module.lessons[position.lessonIndex];

    if (!lesson) {
        throw new ApiError(404, 'Lesson not found');
    }

    return lesson;
};

const getSafeLesson = (lesson: Record<string, any>) => {
    const { muxPlaybackId, videoUrl, storageKey, ...safeLesson } = lesson;

    return safeLesson;
};

export const getCourseLesson = async (
    productId: string,
    buyerId: string,
    position: LessonPosition,
) => {
    const { product, modules } = await getCourse(productId);
    const lesson = getLesson(modules, position);

    const isPreview = lesson.isPreview === true;
    const isPurchased = await hasPurchasedCourse(productId, buyerId);

    if (!isPreview && !isPurchased) {
        throw new ApiError(403, 'Purchase this course to access the lesson');
    }

    const savedProgress = isPurchased
        ? await progress().findOne({
              buyerId,
              productId: new ObjectId(productId),
          })
        : null;

    return {
        course: {
            id: product._id.toString(),
            title: product.title,
        },
        lesson: getSafeLesson(lesson),
        access: {
            isPreview,
            isPurchased,
            playbackReady: false,
        },
        progress: savedProgress ? (savedProgress.completedLessons ?? []) : [],
    };
};

export const getCourseProgress = async (productId: string, buyerId: string) => {
    const { modules } = await getCourse(productId);

    const isPurchased = await hasPurchasedCourse(productId, buyerId);

    if (!isPurchased) {
        throw new ApiError(403, 'Purchase this course to view your progress');
    }

    const totalLessons = modules.reduce(
        (total: number, module: any) =>
            total + (Array.isArray(module.lessons) ? module.lessons.length : 0),
        0,
    );

    const saved = await progress().findOne({
        buyerId,
        productId: new ObjectId(productId),
    });

    const completedLessons = saved?.completedLessons ?? [];

    return {
        totalLessons,
        completedCount: completedLessons.length,
        percentage:
            totalLessons > 0
                ? Math.round((completedLessons.length / totalLessons) * 100)
                : 0,
        completedLessons,
        lastAccessedLesson: saved?.lastAccessedLesson ?? null,
    };
};

export const updateCourseProgress = async (
    productId: string,
    buyerId: string,
    position: LessonPosition & { completed: boolean },
) => {
    const { modules } = await getCourse(productId);

    const isPurchased = await hasPurchasedCourse(productId, buyerId);

    if (!isPurchased) {
        throw new ApiError(403, 'Purchase this course to track progress');
    }

    getLesson(modules, position);

    const productObjectId = new ObjectId(productId);
    const now = new Date();

    const existing = await progress().findOne({
        buyerId,
        productId: productObjectId,
    });

    const completedLessons: LessonPosition[] = existing?.completedLessons ?? [];

    const alreadyCompleted = completedLessons.some(
        (item: LessonPosition) =>
            item.moduleIndex === position.moduleIndex &&
            item.lessonIndex === position.lessonIndex,
    );

    let updatedLessons = completedLessons;

    if (position.completed && !alreadyCompleted) {
        updatedLessons = [
            ...completedLessons,
            {
                moduleIndex: position.moduleIndex,
                lessonIndex: position.lessonIndex,
            },
        ];
    }

    if (!position.completed && alreadyCompleted) {
        updatedLessons = completedLessons.filter(
            (item: LessonPosition) =>
                !(
                    item.moduleIndex === position.moduleIndex &&
                    item.lessonIndex === position.lessonIndex
                ),
        );
    }

    await progress().updateOne(
        {
            buyerId,
            productId: productObjectId,
        },
        {
            $set: {
                completedLessons: updatedLessons,
                lastAccessedLesson: {
                    moduleIndex: position.moduleIndex,
                    lessonIndex: position.lessonIndex,
                },
                updatedAt: now,
            },
            $setOnInsert: {
                buyerId,
                productId: productObjectId,
                createdAt: now,
            },
        },
        { upsert: true },
    );

    const totalLessons = modules.reduce(
        (total: number, module: any) =>
            total + (Array.isArray(module.lessons) ? module.lessons.length : 0),
        0,
    );

    return {
        completedCount: updatedLessons.length,
        totalLessons,
        percentage:
            totalLessons > 0
                ? Math.round((updatedLessons.length / totalLessons) * 100)
                : 0,
        completedLessons: updatedLessons,
    };
};
