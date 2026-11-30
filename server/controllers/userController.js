import bcrypt from 'bcrypt';
import User from '../models/User.js';
import { issueToken } from '../middleware/auth.js';
import { RequestError } from '../services/rental.js';

function profile(user) {
    const { id, name, email, role, image } = user;
    return { _id: id, name, email, role, image };
}

function credentials(body) {
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = body?.password;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        typeof password !== 'string' || password.length === 0) {
        throw new RequestError(400, 'Enter a valid email and password');
    }
    return { email, password };
}

export const registerUser = async (req, res) => {
    const { email, password } = credentials(req.body);
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (!name || name.length > 100) throw new RequestError(400, 'Enter a name up to 100 characters');
    if (password.length < 8 || Buffer.byteLength(password) > 72) {
        throw new RequestError(400, 'Use at least 8 characters and no more than 72 bytes for your password');
    }

    const emailCollation = { locale: 'en', strength: 2 };
    if (await User.exists({ email }).collation(emailCollation)) {
        throw new RequestError(409, 'An account already uses this email');
    }

    const user = await User.create({
        name,
        email,
        password: await bcrypt.hash(password, 10),
        role: req.body.role === 'owner' ? 'owner' : 'user'
    });
    res.status(201).json({ success: true, token: issueToken(user), user: profile(user) });
};

export const loginUser = async (req, res) => {
    const { email, password } = credentials(req.body);
    const user = await User.findOne({ email }).collation({ locale: 'en', strength: 2 }).select('+password');
    if (!user?.password || !await bcrypt.compare(password, user.password)) {
        throw new RequestError(401, 'The email or password is incorrect');
    }
    res.json({ success: true, token: issueToken(user), user: profile(user) });
};

export const getUserData = (req, res) => {
    res.json({ success: true, user: profile(req.user) });
};
