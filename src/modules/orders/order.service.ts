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
    quantity: number;
    subtotal: number;
}

const orders = () => getDB().collection('orders');
const carts = () => getDB().collection('carts');
const products = () => getDB().collection('products');

export const createCheckout = async (buyerId: string) => {
    const cart = await carts().findOne({ userId: buyerId });

    if (!cart || !cart.items?.length) {
        throw new ApiError(400, 'Your cart is empty');
    }

    const productIds = cart.items.map(
        (item: { productId: ObjectId }) => item.productId,
    );

    const availableProducts = await products()
        .find({
            _id: { $in: productIds },
            status: 'approved',
        })
        .toArray();

    if (availableProducts.length !== cart.items.length) {
        throw new ApiError(
            400,
            'Some products are unavailable. Please update your cart.',
        );
    }

    const items: CheckoutItem[] = cart.items.map(
        (cartItem: { productId: ObjectId; quantity: number }) => {
            const product = availableProducts.find((item) =>
                item._id.equals(cartItem.productId),
            );

            if (!product) {
                throw new ApiError(400, 'Product unavailable');
            }

            if (product.sellerId === buyerId) {
                throw new ApiError(400, 'You cannot purchase your own product');
            }

            if (
                !Number.isInteger(cartItem.quantity) ||
                cartItem.quantity < 1 ||
                cartItem.quantity > 10
            ) {
                throw new ApiError(400, 'Invalid product quantity');
            }

            const price = Number(product.price);

            if (!Number.isFinite(price) || price <= 0) {
                throw new ApiError(400, 'Invalid product price');
            }

            return {
                productId: product._id,
                title: product.title,
                description: product.description,
                imageUrl: product.imageUrl,
                sellerId: product.sellerId,
                unitPrice: price,
                quantity: cartItem.quantity,
                subtotal: price * cartItem.quantity,
            };
        },
    );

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
                        images: item.imageUrl ? [item.imageUrl] : undefined,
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


export const retryCheckout = async (orderId: string, buyerId: string) => {
    if (!ObjectId.isValid(orderId)) {
        throw new ApiError(400, 'Invalid order ID');
    }

    const db = getDB();
    const ordersCollection = db.collection('orders');

    const order = await ordersCollection.findOne({
        _id: new ObjectId(orderId),
        buyerId,
    });

    if (!order) {
        throw new ApiError(404, 'Order not found');
    }

    if (order.paymentStatus === 'paid') {
        throw new ApiError(400, 'This order is already paid');
    }

    if (!['pending', 'failed', 'cancelled'].includes(order.paymentStatus)) {
        throw new ApiError(400, 'This order cannot be paid');
    }

    if (order.stripeSessionId) {
        const existingSession = await stripe.checkout.sessions.retrieve(
            order.stripeSessionId,
        );

        if (existingSession.status === 'open' && existingSession.url) {
            return {
                orderId,
                checkoutUrl: existingSession.url,
            };
        }

        if (existingSession.payment_status === 'paid') {
            throw new ApiError(
                409,
                'Payment is processing. Please refresh purchases shortly.',
            );
        }
    }

    const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        line_items: order.items.map((item: any) => ({
            price_data: {
                currency: order.currency,
                product_data: {
                    name: item.title,
                    description: item.description || undefined,
                    images: item.imageUrl ? [item.imageUrl] : undefined,
                },
                unit_amount: Math.round(Number(item.unitPrice) * 100),
            },
            quantity: item.quantity,
        })),
        metadata: {
            orderId,
            buyerId,
        },
        success_url: `${env.CLIENT_URL}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${env.CLIENT_URL}/checkout/cancel?order_id=${orderId}`,
    });

    await ordersCollection.updateOne(
        {
            _id: new ObjectId(orderId),
            buyerId,
            paymentStatus: { $ne: 'paid' },
        },
        {
            $set: {
                stripeSessionId: session.id,
                status: 'pending',
                paymentStatus: 'pending',
                updatedAt: new Date(),
            },
        },
    );

    return {
        orderId,
        checkoutUrl: session.url,
    };
};
