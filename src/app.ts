import express from 'express';
import cors from 'cors';
import { toNodeHandler } from 'better-auth/node';

import { auth } from './config/auth.js';
import routes from './routes.js';
import { notFound } from './middlewares/notFound.js';
import { errorHandler } from './middlewares/errorHandler.js';

export const app = express();

// CORS
app.use(
    cors({
        origin: ['http://localhost:3000'],
        credentials: true,
    }),
);

// Better Auth — express.json() 
app.all('/api/auth/*splat', toNodeHandler(auth));

// JSON body parser
app.use(express.json());

// API routes
app.use('/api', routes);

// Not found
app.use(notFound);

// Centralized error handler 
app.use(errorHandler);

export default app;
