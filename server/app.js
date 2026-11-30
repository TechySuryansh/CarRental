import express from 'express';
import cors from 'cors';
import userRouter from './routes/userRoutes.js';
import ownerRouter from './routes/ownerRoutes.js';
import bookingRouter from './routes/bookingRoutes.js';
import { RequestError } from './services/rental.js';

const app = express();
app.disable('x-powered-by');
app.use(cors({
    origin: process.env.CLIENT_ORIGINS?.split(',').map(item => item.trim()) ?? [
        'http://localhost:5173', 'http://localhost:5174', 'http://localhost:5175',
        'https://car-rental-flame-xi.vercel.app'
    ],
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '32kb' }));

app.get('/', (req, res) => res.json({ success: true, message: 'Car Rental API is running' }));
app.use('/api/user', userRouter);
app.use('/api/owner', ownerRouter);
app.use('/api/booking', bookingRouter);
app.use((req, res) => res.status(404).json({ success: false, message: 'Endpoint not found' }));
app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    const fail = (status, message) => res.status(status).json({ success: false, message });
    if (error instanceof RequestError) return fail(error.status, error.message);
    if (error.code === 11000) return fail(409, 'That record already exists');
    if (error.code === 'LIMIT_FILE_SIZE') return fail(413, 'Choose an image smaller than 5 MB');
    if (error.status === 413) return fail(413, 'Request is too large');
    if (error.name === 'MulterError' || error.type === 'entity.parse.failed') return fail(400, 'Invalid request');
    console.error('Request failed', req.method, req.path, error.name, error.code ?? '');
    return fail(500, 'Something went wrong. Please try again.');
});

export default app;
