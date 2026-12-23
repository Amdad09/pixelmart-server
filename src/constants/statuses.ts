export const SELLER_APPLICATION_STATUSES = [
    'pending',
    'approved',
    'rejected',
] as const;

export type SellerApplicationStatus =
    (typeof SELLER_APPLICATION_STATUSES)[number];

export const PRODUCT_STATUSES = ['pending', 'approved', 'rejected'] as const;

export type ProductStatus = (typeof PRODUCT_STATUSES)[number];
