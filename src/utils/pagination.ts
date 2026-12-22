interface PaginationOptions {
    page?: string | number;
    limit?: string | number;
}

export const getPagination = ({ page = 1, limit = 10 }: PaginationOptions) => {
    const currentPage = Math.max(1, Number(page) || 1);
    const pageLimit = Math.min(100, Math.max(1, Number(limit) || 10));

    return {
        page: currentPage,
        limit: pageLimit,
        skip: (currentPage - 1) * pageLimit,
    };
};

export const getPaginationMeta = (
    page: number,
    limit: number,
    total: number,
) => ({
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
});
