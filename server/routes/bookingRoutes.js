import express from 'express';
import { protect, requireOwner } from '../middleware/auth.js';
import {
    changeBookingStatus, checkAvailabilityOfCar, createBooking, deleteBooking,
    getOwnerBookings, getUserBookings, quoteBooking, updateBooking
} from '../controllers/bookingController.js';

const router = express.Router();
router.post('/check-availability', checkAvailabilityOfCar);
router.post('/quote', quoteBooking);
router.post('/create-booking', protect, createBooking);
router.get('/user-bookings', protect, getUserBookings);
router.get('/owner-bookings', protect, requireOwner, getOwnerBookings);
router.post('/change-booking-status', protect, requireOwner, changeBookingStatus);
router.post('/delete-booking', protect, deleteBooking);
router.post('/update-booking', protect, updateBooking);
export default router;
