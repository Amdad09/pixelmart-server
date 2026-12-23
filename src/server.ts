import app from './app.js';
import { closeDB, connectDB } from './config/db.js';
import { env } from './config/env.js';

const startServer = async (): Promise<void> => {
    try {
        //database connected
        await connectDB();

        //server port
        const server = app.listen(env.PORT, () => {
            console.log(`PixelMart server running on port ${env.PORT}`);
        });

        const shutdown = (signal: string) => {
            console.log(`${signal} received, shutting down...`);
            server.close(async () => {
                await closeDB();
                process.exit(0);
            });
        };

        process.on('SIGINT', () => shutdown('SIGINT')); 
        process.on('SIGTERM', () => shutdown('SIGTERM'));
        
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }

};

//server start
startServer();
