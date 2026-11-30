import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import Car from '../models/Car.js';
import { findCatalog } from '../services/catalog.js';
import { objectId, overlap, rentalPeriod, rentalQuote, RequestError } from '../services/rental.js';

const ACTIVE = ['pending', 'confirmed'];
const transitions = {
    confirmed: ['pending'],
    completed: ['confirmed'],
    cancelled: ACTIVE
};

async function reservableCar(carId, session) {
    const filter = { _id: carId, isAvailable: true, owner: { $type: 'objectId' } };
    // Reserving and rescheduling touch the same car so competing writes serialize.
    const car = session
        ? await Car.findOneAndUpdate(filter, { $inc: { reservationVersion: 1 } }, { session, timestamps: false })
        : await Car.findOne(filter);
    if (!car) throw new RequestError(409, 'This car is no longer available for booking');
    return car;
}

async function assertNoConflict(carId, period, session, bookingId) {
    const query = Booking.exists({
        car: carId,
        ...(bookingId && { _id: { $ne: bookingId } }),
        ...overlap(period)
    });
    if (session) query.session(session);
    if (await query) throw new RequestError(409, 'This car is already booked for one or more selected dates');
}

export const checkAvailabilityOfCar = async (req, res) => {
    const period = rentalPeriod(req.body ?? {});
    res.json({ success: true, ...await findCatalog(req.body, period) });
};

export const quoteBooking = async (req, res) => {
    const carId = objectId(req.body?.carId, 'car');
    const period = rentalPeriod(req.body);
    const car = await reservableCar(carId);
    await assertNoConflict(carId, period);
    res.json({ success: true, quote: rentalQuote(car, period) });
};

export const createBooking = async (req, res) => {
    const carId = objectId(req.body?.carId, 'car');
    const period = rentalPeriod(req.body);
    const booking = await mongoose.connection.transaction(async session => {
        const car = await reservableCar(carId, session);
        await assertNoConflict(carId, period, session);
        const { total } = rentalQuote(car, period);
        const { expectedTotal } = req.body;
        if (expectedTotal !== undefined && expectedTotal !== total) {
            throw new RequestError(409, 'The price changed. Review the current total and try again.');
        }
        const [created] = await Booking.create([{
            car: carId,
            owner: car.owner,
            user: req.user._id,
            pickupDate: period.pickupDate,
            returnDate: period.returnDate,
            price: total,
            totalAmount: total
        }], { session });
        return created;
    });
    res.status(201).json({ success: true, booking, message: 'Booking requested' });
};

export const getUserBookings = async (req, res) => {
    const bookings = await Booking.find({ user: req.user._id }).populate('car').sort({ createdAt: -1 });
    res.json({ success: true, bookings });
};

export const getOwnerBookings = async (req, res) => {
    const bookings = await Booking.find({ owner: req.user._id })
        .populate('car').populate('user', 'name email').sort({ createdAt: -1 });
    res.json({ success: true, bookings });
};

export const changeBookingStatus = async (req, res) => {
    const bookingId = objectId(req.body?.bookingId, 'booking');
    const { status } = req.body;
    const allowed = Object.hasOwn(transitions, status) && transitions[status];
    if (!allowed) throw new RequestError(400, 'Unknown booking status');

    const booking = await Booking.findOneAndUpdate(
        { _id: bookingId, owner: req.user._id, status: { $in: allowed } },
        { $set: { status, ...(status === 'completed' && { completedAt: new Date() }) } },
        { new: true }
    );
    if (!booking) throw new RequestError(409, 'This booking is unavailable or its status has changed');
    res.json({ success: true, booking, message: 'Booking status updated' });
};

export const deleteBooking = async (req, res) => {
    const bookingId = objectId(req.body?.bookingId, 'booking');
    const booking = await Booking.findOneAndUpdate(
        { _id: bookingId, user: req.user._id, status: { $in: ACTIVE } },
        { $set: { status: 'cancelled' } },
        { new: true }
    );
    if (!booking) throw new RequestError(409, 'This booking is unavailable or cannot be cancelled');
    res.json({ success: true, booking, message: 'Booking cancelled' });
};

export const updateBooking = async (req, res) => {
    const bookingId = objectId(req.body?.bookingId, 'booking');
    const period = rentalPeriod(req.body);
    const booking = await mongoose.connection.transaction(async session => {
        const current = await Booking.findOne({ _id: bookingId, user: req.user._id }).session(session);
        if (!current) throw new RequestError(404, 'Booking not found');
        if (!ACTIVE.includes(current.status)) throw new RequestError(409, 'This booking cannot be changed');

        const car = await reservableCar(current.car, session);
        await assertNoConflict(current.car, period, session, bookingId);
        const { total } = rentalQuote(car, period);
        current.set({
            pickupDate: period.pickupDate,
            returnDate: period.returnDate,
            price: total,
            totalAmount: total,
            status: 'pending'
        });
        await current.save({ session });
        return current;
    });
    res.json({ success: true, booking, message: 'Dates updated and sent to the owner for confirmation' });
};
