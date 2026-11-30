import assert from 'node:assert/strict';
import { test } from 'node:test';
import { overlap, rentalPeriod, rentalQuote } from '../services/rental.js';

test('validates calendar dates and treats pickup and return days as inclusive', () => {
    const now = new Date('2029-05-01T00:00:00Z');
    const period = rentalPeriod({ pickupDate: '2029-05-01', returnDate: '2029-05-01' }, now);
    assert.equal(period.days, 1);
    assert.deepEqual(rentalQuote({ pricePerDay: 63.25 }, period), { days: 1, pricePerDay: 63.25, total: 63.25 });
    assert.deepEqual(overlap(period), {
        status: { $ne: 'cancelled' },
        pickupDate: { $lte: period.returnDate },
        returnDate: { $gte: period.pickupDate }
    });

    for (const dates of [
        ['2029-04-30', '2029-05-01'],
        ['2029-05-02', '2029-05-01'],
        ['2029-02-30', '2029-05-01'],
        ['2029-05-01T11:00:00Z', '2029-05-01']
    ]) {
        assert.throws(() => rentalPeriod({ pickupDate: dates[0], returnDate: dates[1] }, now), { status: 400 });
    }
});
