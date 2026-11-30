import suv from '../assets/fleet-preview-suv.webp';
import sedan from '../assets/fleet-preview-sedan.webp';
import offRoad from '../assets/fleet-preview-4x4.webp';

export const fleetPreview = [
  { _id: 'preview-suv', brand: 'BMW', model: 'X5', image: suv, category: 'SUV', location: 'New York', pricePerDay: 300, transmission: 'Semi-Automatic', seating_capacity: 4 },
  { _id: 'preview-sedan', brand: 'Toyota', model: 'Corolla', image: sedan, category: 'Sedan', location: 'Chicago', pricePerDay: 130, transmission: 'Manual', seating_capacity: 4 },
  { _id: 'preview-4x4', brand: 'Jeep', model: 'Wrangler', image: offRoad, category: 'SUV', location: 'Los Angeles', pricePerDay: 200, transmission: 'Automatic', seating_capacity: 4 },
];
