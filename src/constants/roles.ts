export const USER_ROLES = ['buyer', 'seller', 'admin'] as const;

export type UserRole = (typeof USER_ROLES)[number];
