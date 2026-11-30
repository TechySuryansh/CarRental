import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URL || 'http://localhost:3000',
  timeout: 12000,
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export function errorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return error.response?.data?.message || (error.code === 'ECONNABORTED'
    ? 'The server took too long to respond. Please try again.'
    : fallback);
}

export const userAPI = {
  register: data => api.post('/api/user/register', data),
  login: data => api.post('/api/user/login', data),
  getUserData: () => api.get('/api/user/data'),
};

export const carAPI = {
  getAllCars: params => api.get('/api/owner/all-cars', { params }),
  options: () => api.get('/api/owner/catalog-options'),
  getCarById: id => api.get(`/api/owner/cars/${id}`),
};

export const ownerAPI = {
  changeRole: () => api.post('/api/owner/change-role'),
  addCar: formData => api.post('/api/owner/add-car', formData),
  getCars: () => api.get('/api/owner/cars'),
  toggleCarAvailability: (carId, isAvailable) => api.post('/api/owner/toggle-car', { carId, isAvailable }),
  deleteCar: carId => api.post('/api/owner/delete-car', { carId }),
  getDashboardData: month => api.get('/api/owner/dashboard-data', { params: { month } }),
  updateImage: formData => api.post('/api/owner/update-image', formData),
};

export const bookingAPI = {
  checkAvailability: data => api.post('/api/booking/check-availability', data),
  quote: data => api.post('/api/booking/quote', data),
  createBooking: data => api.post('/api/booking/create-booking', data),
  getUserBookings: () => api.get('/api/booking/user-bookings'),
  getOwnerBookings: () => api.get('/api/booking/owner-bookings'),
  changeBookingStatus: (bookingId, status) => api.post('/api/booking/change-booking-status', { bookingId, status }),
  updateBooking: data => api.post('/api/booking/update-booking', data),
  deleteBooking: bookingId => api.post('/api/booking/delete-booking', { bookingId }),
};

export default api;
