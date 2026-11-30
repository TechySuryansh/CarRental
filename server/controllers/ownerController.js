import imageKit from '../configs/imageKit.js';
import Car from '../models/Car.js';
import User from '../models/User.js';
import Booking from '../models/Booking.js';
import { catalogOptions, findCatalog, publicCarFilter } from '../services/catalog.js';
import { objectId, RequestError } from '../services/rental.js';

export const changeRoleToOwner = async (req, res) => {
    await User.updateOne({ _id: req.user._id }, { role: 'owner' });
    res.json({ success: true, message: 'You can now list cars' });
};

function listingData(raw) {
    let data;
    try {
        data = JSON.parse(raw);
    } catch {
        throw new RequestError(400, 'Enter valid listing details');
    }
    const fields = {};
    for (const key of ['brand', 'model', 'category', 'fuel_type', 'transmission', 'location', 'description']) {
        const value = typeof data?.[key] === 'string' ? data[key].trim() : '';
        if (!value || value.length > (key === 'description' ? 2000 : 100)) {
            throw new RequestError(400, `Enter a valid ${key.replace('_', ' ')}`);
        }
        fields[key] = value;
    }
    for (const [key, min, max] of [
        ['year', 1886, new Date().getUTCFullYear() + 1],
        ['seating_capacity', 1, 100],
        ['pricePerDay', 0.01, 1_000_000]
    ]) {
        const value = Number(data[key]);
        if (!Number.isFinite(value) || value < min || value > max || (key !== 'pricePerDay' && !Number.isInteger(value))) {
            throw new RequestError(400, `Enter a valid ${key.replace('_', ' ')}`);
        }
        fields[key] = value;
    }
    fields.pricePerDay = Math.round(fields.pricePerDay * 100) / 100;
    return fields;
}

async function uploadImage(file, folder, width) {
    const buffer = file?.buffer;
    const signatures = [
        ['jpg', buffer?.subarray(0, 3).toString('hex') === 'ffd8ff'],
        ['png', buffer?.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'],
        ['webp', buffer?.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP']
    ];
    const extension = signatures.find(([, matches]) => matches)?.[0];
    if (!extension) throw new RequestError(400, 'Choose a JPEG, PNG or WebP image');
    if (!imageKit) throw new RequestError(503, 'Image uploads are not configured');

    const response = await imageKit.upload({ file: buffer, fileName: `photo.${extension}`, folder });
    return imageKit.url({
        path: response.filePath,
        transformation: [{ width, quality: 'auto', format: 'webp' }]
    });
}

export const addCar = async (req, res) => {
    const data = listingData(req.body?.carData);
    const image = await uploadImage(req.file, '/cars', '1280');
    await Car.create({ ...data, image, owner: req.user._id });
    res.status(201).json({ success: true, message: 'Car listed' });
};

export const getOwnerCars = async (req, res) => {
    const cars = await Car.find({ owner: req.user._id }).select('-reservationVersion').sort({ createdAt: -1 });
    res.json({ success: true, cars });
};

export const getAllAvailableCars = async (req, res) => {
    res.json({ success: true, ...await findCatalog(req.query) });
};

export const getCatalogOptions = async (req, res) => {
    res.json({ success: true, ...await catalogOptions() });
};

export const getCarById = async (req, res) => {
    const car = await Car.findOne({ _id: objectId(req.params.id, 'car'), ...publicCarFilter })
        .select('-reservationVersion');
    if (!car) throw new RequestError(404, 'This car is no longer listed');
    res.json({ success: true, car });
};

export const toggleCarAvailability = async (req, res) => {
    const { carId, isAvailable } = req.body ?? {};
    if (isAvailable !== undefined && typeof isAvailable !== 'boolean') {
        throw new RequestError(400, 'Choose a valid availability setting');
    }
    const car = await Car.findOneAndUpdate(
        { _id: objectId(carId, 'car'), owner: req.user._id },
        [{ $set: { isAvailable: isAvailable ?? { $not: ['$isAvailable'] } } }],
        { new: true }
    ).select('-reservationVersion');
    if (!car) throw new RequestError(404, 'Car not found');
    res.json({ success: true, car, message: 'Listing availability updated' });
};

export const deleteCar = async (req, res) => {
    const car = await Car.findOneAndUpdate(
        { _id: objectId(req.body?.carId, 'car'), owner: req.user._id },
        { $set: { owner: null, isAvailable: false } }
    );
    if (!car) throw new RequestError(404, 'Car not found');
    res.json({ success: true, message: 'Car removed from the fleet' });
};

export const getDashboardData = async (req, res) => {
    const owner = req.user._id;
    const month = req.query.month ?? new Date().toISOString().slice(0, 7);
    if (typeof month !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
        throw new RequestError(400, 'Choose a valid reporting month');
    }
    const start = new Date(`${month}-01T00:00:00Z`);
    const end = new Date(start);
    end.setUTCMonth(end.getUTCMonth() + 1);

    const [totalCars, recentBookings, [{ counts, revenue }]] = await Promise.all([
        Car.countDocuments({ owner }),
        Booking.find({ owner }).populate('car').populate('user', 'name').sort({ createdAt: -1 }).limit(5),
        Booking.aggregate([
            { $match: { owner } },
            { $facet: {
                counts: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
                revenue: [
                    { $match: { status: 'completed' } },
                    { $set: { completion: { $ifNull: ['$completedAt', '$updatedAt'] } } },
                    { $match: { completion: { $gte: start, $lt: end } } },
                    { $group: { _id: null, total: { $sum: { $ifNull: ['$totalAmount', '$price'] } } } }
                ]
            } }
        ])
    ]);
    const byStatus = Object.fromEntries(counts.map(({ _id, count }) => [_id, count]));
    res.json({ success: true, dashboardData: {
        month,
        totalCars,
        recentBookings,
        totalBookings: counts.reduce((total, { count }) => total + count, 0),
        pendingBookings: byStatus.pending ?? 0,
        completedBookings: byStatus.completed ?? 0,
        monthlyRevenue: revenue[0]?.total ?? 0
    } });
};

export const updateUserImage = async (req, res) => {
    const image = await uploadImage(req.file, '/users', '400');
    await User.updateOne({ _id: req.user._id }, { image });
    res.json({ success: true, image, message: 'Profile photo updated' });
};
