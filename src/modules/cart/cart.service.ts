import { ObjectId } from 'mongodb';

import { getDB } from '../../config/db.js';
import { ApiError } from '../../utils/ApiError.js';

interface CartItem {
    productId: ObjectId;
    quantity: number;
}

interface CartDocument {
    userId: string;
    items: CartItem[];
    createdAt: Date;
    updatedAt: Date;
}

const cartCollection = () => getDB().collection<CartDocument>('carts');
const productCollection = () => getDB().collection('products');

const getProduct = async (productId: string) => {
    if (!ObjectId.isValid(productId)) {
        throw new ApiError(400, 'Invalid product ID');
    }

    const product = await productCollection().findOne({
        _id: new ObjectId(productId),
        status: 'approved',
    });

    if (!product) {
        throw new ApiError(404, 'Product is unavailable');
    }

    return product;
};

const getCart = async (userId: string) => {
    const cart = await cartCollection().findOne({ userId });

    if (!cart) {
        return { items: [], totalItems: 0, subtotal: 0 };
    }

    const items = await Promise.all(
        cart.items.map(async (item) => {
            const product = await getProduct(item.productId.toString());

            return {
                productId: product._id,
                title: product.title,
                slug: product.slug,
                price: product.price,
                imageUrl: product.imageUrl,
                sellerId: product.sellerId,
                quantity: item.quantity,
                itemTotal: product.price * item.quantity,
            };
        }),
    );

    return {
        items,
        totalItems: items.reduce((sum, item) => sum + item.quantity, 0),
        subtotal: items.reduce((sum, item) => sum + item.itemTotal, 0),
    };
};

export const cartService = {
    getCart,

    addItem: async (userId: string, productId: string, quantity: number) => {
        const product = await getProduct(productId);

        if (String(product.sellerId) === userId) {
            throw new ApiError(400, 'You cannot buy your own product');
        }

        const id = new ObjectId(productId);
        const collection = cartCollection();
        const cart = await collection.findOne({ userId });

        const existingItem = cart?.items.find(
            (item) => item.productId.toString() === productId,
        );

        if (existingItem) {
            if (existingItem.quantity + quantity > 10) {
                throw new ApiError(400, 'Maximum quantity is 10');
            }

            await collection.updateOne(
                { userId, 'items.productId': id },
                {
                    $inc: { 'items.$.quantity': quantity },
                    $set: { updatedAt: new Date() },
                },
            );
        } else {
            await collection.updateOne(
                { userId },
                {
                    $setOnInsert: {
                        userId,
                        items: [],
                        createdAt: new Date(),
                    },
                    $set: { updatedAt: new Date() },
                },
                { upsert: true },
            );

            await collection.updateOne(
                { userId },
                {
                    $push: {
                        items: { productId: id, quantity },
                    },
                    $set: { updatedAt: new Date() },
                },
            );
        }

        return getCart(userId);
    },

    updateItem: async (userId: string, productId: string, quantity: number) => {
        if (!ObjectId.isValid(productId)) {
            throw new ApiError(400, 'Invalid product ID');
        }

        const id = new ObjectId(productId);
        const product = await getProduct(productId);

        if (String(product.sellerId) === userId) {
            throw new ApiError(400, 'You cannot buy your own product');
        }

        const result = await cartCollection().updateOne(
            { userId, 'items.productId': id },
            {
                $set: {
                    'items.$.quantity': quantity,
                    updatedAt: new Date(),
                },
            },
        );

        if (!result.matchedCount) {
            throw new ApiError(404, 'Cart item not found');
        }

        return getCart(userId);
    },

    removeItem: async (userId: string, productId: string) => {
        if (!ObjectId.isValid(productId)) {
            throw new ApiError(400, 'Invalid product ID');
        }

        await cartCollection().updateOne(
            { userId },
            {
                $pull: {
                    items: { productId: new ObjectId(productId) },
                },
                $set: { updatedAt: new Date() },
            },
        );

        return getCart(userId);
    },

    clearCart: async (userId: string) => {
        await cartCollection().updateOne(
            { userId },
            {
                $set: { items: [], updatedAt: new Date() },
            },
        );

        return { items: [], totalItems: 0, subtotal: 0 };
    },
};
