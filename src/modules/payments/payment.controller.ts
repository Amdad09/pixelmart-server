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
    } catch(error){
         console.error(
             '[Stripe Webhook] Signature verification failed:',
             error,
         );
        res.status(400).send('Invalid Stripe signature');
        return;
    }

    const db = getDB();
    const orders = db.collection('orders');
    const carts = db.collection('carts');

    try {
        if (
            event.type === 'checkout.session.completed' ||
            event.type === 'checkout.session.async_payment_succeeded'
        ) {
            const session = event.data.object as Stripe.Checkout.Session;

                        console.log('[Stripe Webhook] Event:', event.type);
                        console.log(
                            '[Stripe Webhook] Session metadata:',
                            session.metadata,
                        );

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
                paymentStatus: 'pending',
            });

            if (!order) {
                // A repeated webhook delivery is safe to acknowledge.
                res.status(200).json({ received: true });
                return;
            }

            const expectedAmount = Math.round(Number(order.totalAmount) * 100);
            const expectedCurrency = String(order.currency).toLowerCase();

            if (
                session.amount_total !== expectedAmount ||
                session.currency?.toLowerCase() !== expectedCurrency
            ) {
                res.status(400).send('Payment amount or currency mismatch');
                return;
            }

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

            if (updateResult.modifiedCount === 1) {
                const purchasedProductIds = order.items.map(
                    (item: { productId: ObjectId }) => item.productId,
                );


                await db.collection('carts').updateOne(
                    { userId: buyerId },
                    {
                        $pull: {
                            items: {
                                productId: { $in: purchasedProductIds },
                            },
                        } as any,
                    },
                );
            }
        }

        if (
            event.type === 'checkout.session.expired' ||
            event.type === 'checkout.session.async_payment_failed'
        ) {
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
        }

        res.status(200).json({ received: true });
    } catch(error) {
        console.error('[Stripe Webhook] Processing failed:', error);
        res.status(500).send('Webhook processing failed');
    }
};
