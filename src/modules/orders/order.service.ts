import { ObjectId } from 'mongodb';

import { getDB } from '../../config/db.js';
import { stripe } from '../../config/stripe.js';
import { env } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';

interface CheckoutItem {
    productId: ObjectId;
    title: string;
    description: string;
    imageUrl?: string;
    sellerId: string;
    unitPrice: number;
    regularPrice: number;
    discountPrice?: number;
    quantity: number;
    subtotal: number;
    slug: string;
}

const orders = () => getDB().collection('orders');
const carts = () => getDB().collection('carts');
const products = () => getDB().collection('products');

export const createCheckout = async (
    buyerId: string,
    selectedProductId?: string,
) => {
    let checkoutItems: {
        productId: ObjectId;
        quantity: number;
    }[];

    // Buy Now: only the selected product.
    if (selectedProductId !== undefined) {
        if (!ObjectId.isValid(selectedProductId)) {
            throw new ApiError(400, 'Invalid product ID');
        }

        checkoutItems = [
            {
                productId: new ObjectId(selectedProductId),
                quantity: 1,
            },
        ];
    } else {
        // Cart checkout: all products in the cart.
        const cart = await carts().findOne({ userId: buyerId });

        if (!cart || !Array.isArray(cart.items) || cart.items.length === 0) {
            throw new ApiError(400, 'Your cart is empty');
        }

        checkoutItems = cart.items.map(
            (item: { productId: ObjectId; quantity: number }) => ({
                productId: item.productId,
                quantity: item.quantity,
            }),
        );
    }

    const productIds = checkoutItems.map((item) => item.productId);

    const uniqueProductIds = new Set(productIds.map((id) => id.toString()));

    if (uniqueProductIds.size !== productIds.length) {
        throw new ApiError(400, 'Your cart contains duplicate products');
    }

    const availableProducts = await products()
        .find({
            _id: { $in: productIds },
            status: 'approved',
        })
        .toArray();

    if (availableProducts.length !== checkoutItems.length) {
        throw new ApiError(
            400,
            'Some products are unavailable. Please update your cart.',
        );
    }

    const items: CheckoutItem[] = checkoutItems.map((checkoutItem) => {
        const product = availableProducts.find(
            (item) => item._id.toString() === checkoutItem.productId.toString(),
        );

        if (!product) {
            throw new ApiError(400, 'Product unavailable');
        }

        if (product.sellerId === buyerId) {
            throw new ApiError(400, 'You cannot purchase your own product');
        }

        if (
            !Number.isInteger(checkoutItem.quantity) ||
            checkoutItem.quantity < 1 ||
            checkoutItem.quantity > 10
        ) {
            throw new ApiError(400, 'Invalid product quantity');
        }

        const regularPrice = Number(product.price);

        const discountPrice =
            product.discountPrice === undefined ||
            product.discountPrice === null
                ? undefined
                : Number(product.discountPrice);

        if (!Number.isFinite(regularPrice) || regularPrice <= 0) {
            throw new ApiError(400, 'Invalid product price');
        }

        if (
            discountPrice !== undefined &&
            (!Number.isFinite(discountPrice) ||
                discountPrice <= 0 ||
                discountPrice >= regularPrice)
        ) {
            throw new ApiError(400, 'Invalid product discount');
        }

        const unitPrice = discountPrice ?? regularPrice;

        return {
            productId: product._id,
            slug: product.slug,
            title: product.title,
            description: product.shortDescription || product.description,
            imageUrl: product.imageUrl,
            sellerId: product.sellerId,
            unitPrice,
            regularPrice,
            ...(discountPrice !== undefined ? { discountPrice } : {}),
            quantity: checkoutItem.quantity,
            subtotal: unitPrice * checkoutItem.quantity,
        };
    });

    const totalAmount = items.reduce((total, item) => total + item.subtotal, 0);

    if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
        throw new ApiError(400, 'Invalid order total');
    }

    const now = new Date();

    const order = {
        buyerId,
        items,
        totalAmount,
        currency: env.STRIPE_CURRENCY.toLowerCase(),
        status: 'pending',
        paymentStatus: 'pending',
        stripeSessionId: null as string | null,
        stripePaymentIntentId: null as string | null,
        createdAt: now,
        updatedAt: now,
    };

    const result = await orders().insertOne(order);
    const orderId = result.insertedId.toString();

    try {
        const session = await stripe.checkout.sessions.create({
            mode: 'payment',
            line_items: items.map((item) => ({
                quantity: item.quantity,
                price_data: {
                    currency: order.currency,
                    unit_amount: Math.round(item.unitPrice * 100),
                    product_data: {
                        name: item.title,
                        description: item.description.slice(0, 500),
                        ...(item.imageUrl ? { images: [item.imageUrl] } : {}),
                    },
                },
            })),
            metadata: {
                orderId,
                buyerId,
            },
            success_url: `${env.CLIENT_URL}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${env.CLIENT_URL}/checkout/cancel?order_id=${orderId}`,
        });

        if (!session.url) {
            throw new Error('Stripe checkout URL was not created');
        }

        await orders().updateOne(
            { _id: result.insertedId },
            {
                $set: {
                    stripeSessionId: session.id,
                    updatedAt: new Date(),
                },
            },
        );

        return {
            orderId,
            checkoutUrl: session.url,
        };
    } catch (error) {
        await orders().deleteOne({ _id: result.insertedId });
        throw error;
    }
};

export const getMyOrders = async (buyerId: string) => {
    return orders().find({ buyerId }).sort({ createdAt: -1 }).toArray();
};

export const getMyOrderById = async (orderId: string, buyerId: string) => {
    if (!ObjectId.isValid(orderId)) {
        throw new ApiError(400, 'Invalid order ID');
    }

    const order = await orders().findOne({
        _id: new ObjectId(orderId),
        buyerId,
    });

    if (!order) {
        throw new ApiError(404, 'Order not found');
    }

    return order;
};

export function getMyPurchases(id: string) {
    throw new Error('Function not implemented.');
}

export const getSellerSales = async (sellerId: string) => {
    const [sellerOrders, earningsResult] = await Promise.all([
        orders()
            .aggregate([
                {
                    $match: {
                        'items.sellerId': sellerId,
                    },
                },
                {
                    $project: {
                        buyerId: 1,
                        status: 1,
                        paymentStatus: 1,
                        currency: 1,
                        createdAt: 1,
                        paidAt: 1,
                        items: {
                            $filter: {
                                input: '$items',
                                as: 'item',
                                cond: {
                                    $eq: ['$$item.sellerId', sellerId],
                                },
                            },
                        },
                    },
                },
                {
                    $sort: {
                        createdAt: -1,
                    },
                },
            ])
            .toArray(),

        orders()
            .aggregate([
                {
                    $match: {
                        paymentStatus: 'paid',
                        'items.sellerId': sellerId,
                    },
                },
                {
                    $unwind: '$items',
                },
                {
                    $match: {
                        'items.sellerId': sellerId,
                    },
                },
                {
                    $group: {
                        _id: null,
                        totalRevenue: {
                            $sum: '$items.subtotal',
                        },
                        totalItems: {
                            $sum: '$items.quantity',
                        },
                        orderIds: {
                            $addToSet: '$_id',
                        },
                    },
                },
                {
                    $project: {
                        _id: 0,
                        totalRevenue: 1,
                        totalItems: 1,
                        totalOrders: {
                            $size: '$orderIds',
                        },
                    },
                },
            ])
            .toArray(),
    ]);

    return {
        orders: sellerOrders,
        earnings: earningsResult[0] ?? {
            totalRevenue: 0,
            totalItems: 0,
            totalOrders: 0,
        },
    };
};


import type { Document, Filter } from 'mongodb';

// Admin: get all marketplace orders with filters and pagination
export const getAllOrders = async (params: {
    page: number;
    limit: number;
    search?: string;
    status?: string;
    paymentStatus?: string;
}) => {
    const { page, limit, search, status, paymentStatus } = params;

    const filter: Filter<Document> = {};

    if (status) {
        filter.status = status;
    }

    if (paymentStatus) {
        filter.paymentStatus = paymentStatus;
    }

    if (search?.trim()) {
        const value = search.trim();
        const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

        const searchConditions: Filter<Document>[] = [
            { buyerId: value },
            {
                'items.title': {
                    $regex: escaped,
                    $options: 'i',
                },
            },
        ];

        if (ObjectId.isValid(value)) {
            searchConditions.push({
                _id: new ObjectId(value),
            });
        }

        filter.$or = searchConditions;
    }

    const skip = (page - 1) * limit;

    const [allOrders, total] = await Promise.all([
        orders()
            .find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .toArray(),

        orders().countDocuments(filter),
    ]);

    return {
        orders: allOrders,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
};
