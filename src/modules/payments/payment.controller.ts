import type { RequestHandler } from 'express';
import { ObjectId } from 'mongodb';
import Stripe from 'stripe';

import { stripe } from '../../config/stripe.js';
import { env } from '../../config/env.js';
import { getDB } from '../../config/db.js';

export const handleStripeWebhook: RequestHandler = async (req, res) => {
    const signature = req.headers['stripe-signature'];

    if (!signature || typeof signature !== 'string') {
        res.status(400).send('Missing Stripe signature');
        return;
    }

    let event: Stripe.Event;

    try {
        event = stripe.webhooks.constructEvent(
            req.body,
            signature,
            env.STRIPE_WEBHOOK_SECRET,
        );
    } catch {
        res.status(400).send('Invalid Stripe signature');
        return;
    }

    const db = getDB();
    const orders = db.collection('orders');
    const carts = db.collection('carts');

    try {
        switch (event.type) {
            case 'checkout.session.completed':
            case 'checkout.session.async_payment_succeeded': {
                const session = event.data.object as Stripe.Checkout.Session;

                if (session.payment_status !== 'paid') {
                    res.status(200).json({ received: true });
                    return;
                }

                const orderId = session.metadata?.orderId;
                const buyerId = session.metadata?.buyerId;

                if (!orderId || !buyerId || !ObjectId.isValid(orderId)) {
                    res.status(400).send('Invalid order metadata');
                    return;
                }

                const order = await orders.findOne({
                    _id: new ObjectId(orderId),
                    buyerId,
                    stripeSessionId: session.id,
                });

                if (!order) {
                    res.status(400).send('Matching order not found');
                    return;
                }

                if (order.paymentStatus === 'paid') {
                    res.status(200).json({ received: true });
                    return;
                }

                if (order.paymentStatus !== 'pending') {
                    res.status(200).json({ received: true });
                    return;
                }

                const expectedAmount = Math.round(
                    Number(order.totalAmount) * 100,
                );

                if (
                    session.amount_total !== expectedAmount ||
                    session.currency?.toLowerCase() !==
                        String(order.currency).toLowerCase()
                ) {
                    console.error('Stripe payment amount/currency mismatch', {
                        orderId,
                        sessionId: session.id,
                        expectedAmount,
                        receivedAmount: session.amount_total,
                        expectedCurrency: order.currency,
                        receivedCurrency: session.currency,
                    });

                    res.status(400).send('Payment amount or currency mismatch');
                    return;
                }

                // Atomic update prevents duplicate payment processing.
                const updateResult = await orders.updateOne(
                    {
                        _id: new ObjectId(orderId),
                        buyerId,
                        stripeSessionId: session.id,
                        paymentStatus: 'pending',
                    },
                    {
                        $set: {
                            status: 'paid',
                            paymentStatus: 'paid',
                            stripePaymentIntentId:
                                typeof session.payment_intent === 'string'
                                    ? session.payment_intent
                                    : null,
                            paidAt: new Date(),
                            updatedAt: new Date(),
                        },
                    },
                );

                if (updateResult.modifiedCount === 0) {
                    res.status(200).json({ received: true });
                    return;
                }

                // Remove only purchased products, preserving new cart items.
                await carts.updateOne(
                    { userId: buyerId },
                    {
                        $pull: {
                            items: {
                                productId: {
                                    $in: order.items.map((item: { productId: any; }) =>
                                        String(item.productId),
                                    ),
                                },
                            } as never,
                        },
                        $set: {
                            updatedAt: new Date(),
                        },
                    },
                );

                break;
            }

            case 'checkout.session.expired':
            case 'checkout.session.async_payment_failed': {
                const session = event.data.object as Stripe.Checkout.Session;
                const orderId = session.metadata?.orderId;

                if (orderId && ObjectId.isValid(orderId)) {
                    await orders.updateOne(
                        {
                            _id: new ObjectId(orderId),
                            stripeSessionId: session.id,
                            paymentStatus: 'pending',
                        },
                        {
                            $set: {
                                status: 'cancelled',
                                paymentStatus: 'failed',
                                updatedAt: new Date(),
                            },
                        },
                    );
                }

                break;
            }

            default:
                break;
        }

        res.status(200).json({ received: true });
    } catch (error) {
        console.error('Stripe webhook processing failed:', error);
        res.status(500).send('Webhook processing failed');
    }
};
