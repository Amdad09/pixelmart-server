export const PRODUCT_TYPES = [
    'course',
    'source-code',
    'template',
    'ebook',
    'digital-asset',
] as const;

export type ProductType = (typeof PRODUCT_TYPES)[number];

export interface CourseLesson {
    _id: string;
    title: string;
    description?: string;
    duration?: number;
    isPreview: boolean;
    muxPlaybackId?: string;
    resources?: {
        title: string;
        fileName: string;
    }[];
}

export interface CourseModule {
    _id: string;
    title: string;
    lessons: CourseLesson[];
}

export interface CourseDetails {
    level: 'beginner' | 'intermediate' | 'advanced';
    language: string;
    duration?: number;
    learningOutcomes: string[];
    requirements: string[];
    modules: CourseModule[];
}

export interface ProductFile {
    fileName: string;
    fileType: string;
    fileSize: number;
    storageKey: string;
}

export interface Product {
    title: string;
    slug: string;
    description: string;
    shortDescription?: string;
    price: number;
    discountPrice?: number;
    categoryId: string;
    imageUrl: string;
    imagePublicId: string;
    previewImages?: string[];
    tags?: string[];
    productType?: ProductType;
    file?: ProductFile;
    courseDetails?: CourseDetails;
    sellerId: string;
    status: 'pending' | 'approved' | 'rejected';
    rejectionReason: string | null;
    createdAt: Date;
    updatedAt: Date;
}
