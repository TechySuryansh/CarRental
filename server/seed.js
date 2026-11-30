import mongoose from 'mongoose';
import 'dotenv/config';
import Car from './models/Car.js';
import User from './models/User.js';

import connectDB from './configs/db.js';

const dummyCars = [
    {
        brand: "Toyota",
        model: "Camry",
        year: 2023,
        category: "Sedan",
        seating_capacity: 5,
        fuel_type: "Petrol",
        pricePerDay: 45,
        transmission: "Automatic",
        image: "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800&auto=format&fit=crop",
        location: "New York",
        description: "Comfortable and reliable sedan perfect for city driving and long trips. Features modern amenities and excellent fuel efficiency.",
        isAvailable: true
    },
    {
        brand: "Honda",
        model: "CR-V",
        year: 2024,
        category: "SUV",
        seating_capacity: 7,
        fuel_type: "Hybrid",
        pricePerDay: 65,
        transmission: "Automatic",
        image: "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=800&auto=format&fit=crop",
        location: "Los Angeles",
        description: "Spacious SUV with hybrid technology. Perfect for families and road trips with ample cargo space.",
        isAvailable: true
    },
    {
        brand: "Tesla",
        model: "Model 3",
        year: 2024,
        category: "Sedan",
        seating_capacity: 5,
        fuel_type: "Electric",
        pricePerDay: 85,
        transmission: "Automatic",
        image: "https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=800&auto=format&fit=crop",
        location: "San Francisco",
        description: "Premium electric sedan with autopilot features. Zero emissions and cutting-edge technology.",
        isAvailable: true
    },
    {
        brand: "BMW",
        model: "X5",
        year: 2023,
        category: "SUV",
        seating_capacity: 5,
        fuel_type: "Diesel",
        pricePerDay: 95,
        transmission: "Automatic",
        image: "https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800&auto=format&fit=crop",
        location: "Chicago",
        description: "Luxury SUV with premium features and powerful performance. Ideal for business trips and special occasions.",
        isAvailable: true
    },
    {
        brand: "Ford",
        model: "Mustang",
        year: 2023,
        category: "Coupe",
        seating_capacity: 4,
        fuel_type: "Petrol",
        pricePerDay: 75,
        transmission: "Manual",
        image: "https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800&auto=format&fit=crop&q=80",
        location: "Miami",
        description: "Iconic sports car with thrilling performance. Perfect for weekend getaways and special events.",
        isAvailable: true
    },
    {
        brand: "Mercedes-Benz",
        model: "C-Class",
        year: 2024,
        category: "Sedan",
        seating_capacity: 5,
        fuel_type: "Petrol",
        pricePerDay: 80,
        transmission: "Automatic",
        image: "https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=800&auto=format&fit=crop",
        location: "Boston",
        description: "Elegant luxury sedan with sophisticated design and advanced safety features.",
        isAvailable: true
    },
    {
        brand: "Jeep",
        model: "Wrangler",
        year: 2023,
        category: "SUV",
        seating_capacity: 5,
        fuel_type: "Petrol",
        pricePerDay: 70,
        transmission: "Automatic",
        image: "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800&auto=format&fit=crop",
        location: "Denver",
        description: "Rugged off-road SUV perfect for adventure seekers. Great for mountain trips and outdoor activities.",
        isAvailable: true
    },
    {
        brand: "Audi",
        model: "A4",
        year: 2024,
        category: "Sedan",
        seating_capacity: 5,
        fuel_type: "Petrol",
        pricePerDay: 72,
        transmission: "Automatic",
        image: "https://images.unsplash.com/photo-1606664515524-ed2f786a0bd6?w=800&auto=format&fit=crop",
        location: "Seattle",
        description: "Premium sedan with cutting-edge technology and refined performance.",
        isAvailable: true
    },
    {
        brand: "Chevrolet",
        model: "Tahoe",
        year: 2023,
        category: "SUV",
        seating_capacity: 8,
        fuel_type: "Petrol",
        pricePerDay: 90,
        transmission: "Automatic",
        image: "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=800&auto=format&fit=crop",
        location: "Dallas",
        description: "Full-size SUV with maximum space and comfort. Perfect for large families and group trips.",
        isAvailable: true
    },
    {
        brand: "Hyundai",
        model: "Elantra",
        year: 2024,
        category: "Sedan",
        seating_capacity: 5,
        fuel_type: "Petrol",
        pricePerDay: 40,
        transmission: "Automatic",
        image: "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800&auto=format&fit=crop",
        location: "Phoenix",
        description: "Affordable and efficient sedan with modern features. Great value for daily rentals.",
        isAvailable: true
    },
    {
        brand: "Volkswagen",
        model: "Tiguan",
        year: 2023,
        category: "SUV",
        seating_capacity: 5,
        fuel_type: "Diesel",
        pricePerDay: 60,
        transmission: "Automatic",
        image: "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=800&auto=format&fit=crop",
        location: "Portland",
        description: "Compact SUV with European styling and excellent fuel economy.",
        isAvailable: true
    },
    {
        brand: "Nissan",
        model: "Altima",
        year: 2024,
        category: "Sedan",
        seating_capacity: 5,
        fuel_type: "Petrol",
        pricePerDay: 42,
        transmission: "Automatic",
        image: "https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800&auto=format&fit=crop",
        location: "Atlanta",
        description: "Reliable mid-size sedan with spacious interior and smooth ride.",
        isAvailable: true
    }
];

const ownerEmail = process.env.SEED_OWNER_EMAIL?.trim().toLowerCase();
if (!ownerEmail) throw new Error('Set SEED_OWNER_EMAIL to an existing owner account');

try {
    await connectDB();
    const owner = await User.findOne({ email: ownerEmail, role: 'owner' });
    if (!owner) throw new Error('Create the owner account before seeding');

    const now = new Date();
    const result = await Car.bulkWrite(dummyCars.map(car => ({
        updateOne: {
            filter: { owner: owner._id, brand: car.brand, model: car.model, year: car.year, location: car.location },
            update: { $setOnInsert: { ...car, owner: owner._id, createdAt: now, updatedAt: now } },
            upsert: true,
            timestamps: false
        }
    })));
    console.log(`Added ${result.upsertedCount} sample cars. Existing listings were preserved.`);
} finally {
    await mongoose.disconnect();
}
