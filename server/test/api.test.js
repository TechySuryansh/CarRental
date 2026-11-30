import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import mongoose from 'mongoose';
import app from '../app.js';
import Booking from '../models/Booking.js';
import Car from '../models/Car.js';
import User from '../models/User.js';

const testUri = process.env.MONGO_TEST_URI;
const before = Date.now();
const dateIn = days => new Date(before + 86_400_000 * days).toISOString().slice(0, 10);

test('rental API preserves access, quote, reservation, and reporting rules', { skip: !testUri }, async t => {
    process.env.JWT_SECRET = 'integration-test-key-for-disposable-database';
    await mongoose.connect(testUri, { dbName: `carrental_test_${process.pid}_${before}` });
    const server = app.listen(0, '127.0.0.1');
    t.after(async () => {
        await new Promise(resolve => server.close(resolve));
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
    });
    await once(server, 'listening');
    await Promise.all([Booking.init(), Car.init(), User.init()]);
    const url = `http://127.0.0.1:${server.address().port}`;

    async function request(path, { token, body, method = body ? 'POST' : 'GET' } = {}) {
        const multipart = body instanceof FormData;
        const response = await fetch(url + path, {
            method,
            headers: {
                ...(body && !multipart && { 'Content-Type': 'application/json' }),
                ...(token && { Authorization: `Bearer ${token}` })
            },
            body: multipart ? body : body ? JSON.stringify(body) : undefined
        });
        return { status: response.status, data: await response.json() };
    }

    const register = (role, email) => request('/api/user/register', { body: { role, email, name: role, password: 'local-test-password' } });
    const owner = (await register('owner', 'owner@example.test')).data;
    const renter = (await register('user', 'renter@example.test')).data;
    const otherRenter = (await register('user', 'another@example.test')).data;
    assert.equal(renter.user.role, 'user');
    assert.equal((await request('/api/user/login', { body: { email: 'RENTER@example.test', password: 'local-test-password' } })).data.user._id, renter.user._id);
    assert.equal((await request('/api/user/login', { body: { email: 'renter@example.test', password: 'incorrect' } })).status, 401);
    const upload = new FormData();
    upload.set('image', new Blob(['not a photo']), 'sample.jpg');
    assert.equal((await request('/api/owner/add-car', { body: upload })).status, 401);
    assert.equal((await request('/api/owner/add-car', { token: renter.token, body: upload })).status, 403);
    assert.equal((await request('/api/owner/dashboard-data', { token: renter.token })).status, 403);

    const fields = {
        owner: owner.user._id, brand: 'Toyota', model: 'Camry', year: 2025, category: 'Sedan',
        seating_capacity: 5, image: '/test.jpg', pricePerDay: 62.50, location: 'New York',
        fuel_type: 'Hybrid', transmission: 'Automatic', description: 'A test vehicle'
    };
    const car = await Car.create(fields);
    const hidden = await Car.create({ ...fields, location: 'Boston', isAvailable: false });
    await Car.create({ ...fields, model: 'Corolla' });

    const catalog = await request('/api/owner/all-cars?q=Toyota&location=new%20york&category=Sedan&limit=1&page=2&sort=name');
    assert.equal(catalog.data.total, 2);
    assert.equal(catalog.data.pages, 2);
    assert.equal(catalog.data.cars[0].model, 'Corolla');
    assert.equal((await request('/api/owner/all-cars?q=%28')).data.total, 0);
    assert.equal((await request(`/api/owner/cars/${hidden.id}`)).status, 404);
    assert.equal((await request(`/api/owner/cars/${car.id}`)).data.car.model, 'Camry');
    const setListing = (token, isAvailable) => request('/api/owner/toggle-car', {
        token, body: { carId: hidden.id, isAvailable }
    });
    assert.equal((await setListing(renter.token, true)).status, 403);
    assert.equal((await setListing(owner.token, true)).data.car.isAvailable, true);
    assert.equal((await request(`/api/owner/cars/${hidden.id}`)).status, 200);
    assert.equal((await setListing(owner.token, false)).data.car.isAvailable, false);

    const dates = { pickupDate: dateIn(8), returnDate: dateIn(9) };
    const body = { carId: car.id, ...dates };
    const create = (token, input = body) => request('/api/booking/create-booking', { token, body: input });
    const quote = await request('/api/booking/quote', { body });
    assert.deepEqual(quote.data.quote, { days: 2, pricePerDay: 62.5, total: 125 });
    assert.equal((await create(renter.token, { ...body, carId: hidden.id })).status, 409);
    assert.equal((await create(renter.token, { ...body, expectedTotal: 100 })).status, 409);
    const results = await Promise.all([create(renter.token), create(renter.token)]);
    assert.deepEqual(results.map(result => result.status).sort(), [201, 409]);
    const bookingId = results.find(result => result.status === 201).data.booking._id;

    const available = await request('/api/booking/check-availability', { body: { ...dates, location: 'New York' } });
    assert.deepEqual(available.data.cars.map(item => item.model), ['Corolla']);
    assert.equal((await create(otherRenter.token, { ...body, pickupDate: dates.returnDate })).status, 409);
    const change = status => request('/api/booking/change-booking-status', {
        token: owner.token, body: { bookingId, status }
    });
    assert.equal((await change('completed')).status, 409);
    assert.equal((await change('confirmed')).status, 200);
    const update = await request('/api/booking/update-booking', {
        token: renter.token, body: { bookingId, pickupDate: dateIn(12), returnDate: dateIn(12) }
    });
    assert.equal(update.data.booking.status, 'pending');
    assert.equal(update.data.booking.totalAmount, 62.5);
    assert.equal((await change('confirmed')).status, 200);
    assert.equal((await change('completed')).status, 200);

    const newBooking = await create(renter.token);
    const cancellation = { bookingId: newBooking.data.booking._id };
    assert.equal((await request('/api/booking/delete-booking', { token: otherRenter.token, body: cancellation })).status, 409);
    assert.equal((await request('/api/booking/delete-booking', { token: renter.token, body: cancellation })).data.booking.status, 'cancelled');
    assert.equal((await create(otherRenter.token)).status, 201);
    const history = await request('/api/booking/user-bookings', { token: renter.token });
    assert.ok(history.data.bookings.some(item => item.status === 'cancelled'));
    const ownerBookings = await request('/api/booking/owner-bookings', { token: owner.token });
    assert.ok(ownerBookings.data.bookings.every(item => item.user && !('password' in item.user)));

    const thisMonth = dateIn(0).slice(0, 7);
    const dashboard = await request(`/api/owner/dashboard-data?month=${thisMonth}`, { token: owner.token });
    const previous = await request('/api/owner/dashboard-data?month=2020-01', { token: owner.token });
    assert.equal(dashboard.data.dashboardData.monthlyRevenue, 62.5);
    assert.equal(previous.data.dashboardData.monthlyRevenue, 0);
});
