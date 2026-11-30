import 'dotenv/config';
import app from './app.js';
import connectDB from './configs/db.js';

if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is required');
await connectDB();
const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Car Rental API listening on port ${port}`));
