import Car from '../models/Car.js';
import Booking from '../models/Booking.js';
import { overlap, RequestError } from './rental.js';

const PUBLIC = { isAvailable: true, owner: { $type: 'objectId' } };
const SORTS = {
    newest: { createdAt: -1, _id: 1 },
    priceLow: { pricePerDay: 1, _id: 1 },
    priceHigh: { pricePerDay: -1, _id: 1 },
    name: { brand: 1, model: 1, _id: 1 }
};

export const publicCarFilter = PUBLIC;

function textFilter(value, label) {
    if (value === undefined || value === '') return '';
    if (typeof value !== 'string' || value.length > 100) throw new RequestError(400, `Invalid ${label}`);
    return value.trim();
}

function escaped(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function positiveInteger(value, fallback, max) {
    const number = Number(value);
    return Number.isSafeInteger(number) && number > 0 ? Math.min(number, max) : fallback;
}

export async function catalogOptions() {
    const [locations, categories] = await Promise.all([
        Car.distinct('location', PUBLIC),
        Car.distinct('category', PUBLIC)
    ]);
    return { locations: locations.sort(), categories: categories.sort() };
}

export async function findCatalog(params, period) {
    const page = positiveInteger(params.page, 1, 100_000);
    const limit = positiveInteger(params.limit, 9, 50);
    const location = textFilter(params.location, 'location');
    const category = textFilter(params.category, 'category');
    const query = textFilter(params.q, 'search');
    const sort = Object.hasOwn(SORTS, params.sort) ? SORTS[params.sort] : SORTS.newest;
    const match = { ...PUBLIC };

    if (location) match.location = { $regex: `^${escaped(location)}$`, $options: 'i' };
    if (category) match.category = category;
    if (params.maxPrice !== undefined && params.maxPrice !== '') {
        const price = Number(params.maxPrice);
        if (!Number.isFinite(price) || price < 0) throw new RequestError(400, 'Invalid maximum price');
        match.pricePerDay = { $lte: price };
    }
    if (query) {
        match.$expr = {
            $regexMatch: {
                input: { $concat: ['$brand', ' ', '$model', ' ', '$location', ' ', '$category'] },
                regex: escaped(query),
                options: 'i'
            }
        };
    }

    const pipeline = [{ $match: match }];
    if (period) {
        pipeline.push({
            $lookup: {
                from: Booking.collection.name,
                localField: '_id',
                foreignField: 'car',
                pipeline: [{ $match: overlap(period) }, { $limit: 1 }],
                as: 'conflicts'
            }
        }, { $match: { 'conflicts.0': { $exists: false } } });
    }
    pipeline.push({
        $facet: {
            cars: [{ $sort: sort }, { $skip: (page - 1) * limit }, { $limit: limit }, { $project: { conflicts: 0, reservationVersion: 0 } }],
            count: [{ $count: 'total' }]
        }
    });
    const [{ cars, count }] = await Car.aggregate(pipeline);
    const total = count[0]?.total ?? 0;
    return { cars, page, total, pages: Math.ceil(total / limit) };
}
