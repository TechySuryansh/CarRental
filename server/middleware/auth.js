import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { RequestError } from '../services/rental.js';

const SESSION_DURATION = '7d';

export function issueToken(user) {
    return jwt.sign({ _id: user.id }, process.env.JWT_SECRET, {
        algorithm: 'HS256',
        expiresIn: SESSION_DURATION
    });
}

export const protect = async (req, res, next) => {
    const token = /^Bearer (\S+)$/i.exec(req.get('authorization') ?? '')?.[1];
    if (!token) throw new RequestError(401, 'Sign in to continue');

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ['HS256'],
            maxAge: SESSION_DURATION
        });
    } catch {
        throw new RequestError(401, 'Your session expired or is invalid. Sign in again.');
    }

    const id = decoded._id ?? decoded.id;
    if (!mongoose.isObjectIdOrHexString(id)) throw new RequestError(401, 'Sign in to continue');
    req.user = await User.findById(id).select('name email role image');
    if (!req.user) throw new RequestError(401, 'Sign in to continue');
    next();
};

export const requireOwner = (req, res, next) => {
    if (req.user.role !== 'owner') throw new RequestError(403, 'An owner account is required');
    next();
};
