import app from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';

const startServer = async (): Promise<void> => {
    try {
        //database connected
        await connectDB();

        //server port
        app.listen(env.PORT, () => {
            console.log(`PixelMart server running on port ${env.PORT}`);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
};

//server start
startServer();
