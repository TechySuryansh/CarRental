import mongoose from 'mongoose';

const DAY = 86_400_000;
const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;

export class RequestError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

export function objectId(value, label) {
    if (!mongoose.isObjectIdOrHexString(value)) {
        throw new RequestError(400, `Invalid ${label}`);
    }
    return new mongoose.Types.ObjectId(value);
}

function calendarDate(value) {
    if (typeof value !== 'string' || !DATE_FORMAT.test(value)) return null;
    const date = new Date(value);
    return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value ? date : null;
}

export function rentalPeriod({ pickupDate, returnDate }, now = new Date()) {
    const pickup = calendarDate(pickupDate);
    const dropoff = calendarDate(returnDate);
    if (!pickup || !dropoff || dropoff < pickup) {
        throw new RequestError(400, 'Choose valid pickup and return dates in order');
    }
    if (pickupDate < now.toISOString().slice(0, 10)) {
        throw new RequestError(400, 'Choose a pickup date today or later');
    }
    return { pickupDate: pickup, returnDate: dropoff, days: (dropoff - pickup) / DAY + 1 };
}

export function overlap(period) {
    return {
        status: { $ne: 'cancelled' },
        pickupDate: { $lte: period.returnDate },
        returnDate: { $gte: period.pickupDate }
    };
}

export function rentalQuote(car, period) {
    return {
        days: period.days,
        pricePerDay: car.pricePerDay,
        total: Math.round(car.pricePerDay * period.days * 100) / 100
    };
}
