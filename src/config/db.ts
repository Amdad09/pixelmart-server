import { MongoClient, Db } from 'mongodb';
import { env } from './env.js';

//mongoclient create
export const client = new MongoClient(env.MONGODB_URI);

let db: Db | undefined;

export const connectDB = async (): Promise<Db> => {
    //connect with db
    await client.connect();

    //db name
    db = client.db(env.DB_NAME);

    //connection check
    await db.command({ ping: 1 });

    console.log('MongoDB connected successfully');

    return db;
};

export const getDB = (): Db => {
    if (!db) {
        throw new Error('Database is not connected');
    }
    return db;
};

export const closeDB = async (): Promise<void> => {
    await client.close();
    db = undefined;
};