import type { UserRole } from '../constants/roles.js';

export interface AuthenticatedUser {
    id: string;
    email: string;
    name: string;
    role: UserRole;
    isBlocked: boolean;
}
