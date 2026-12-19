import { MongoClient, Db } from 'mongodb';
import { env } from './env.js';

const client = new MongoClient(env.MONGODB_URI);

let database: Db;

export const connectDB = async (): Promise<void> => {
    await client.connect();

    database = client.db(env.DB_NAME);

    await database.command({ ping: 1 });

    console.log('MongoDB connected successfully');
};

export const getDB = (): Db => {
    if (!database) {
        throw new Error('Database is not connected');
    }

    return database;
};
