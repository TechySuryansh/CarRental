import express from 'express';
import { protect, requireOwner } from '../middleware/auth.js';
import {
    addCar, changeRoleToOwner, deleteCar, getAllAvailableCars, getCarById, getCatalogOptions,
    getDashboardData, getOwnerCars, toggleCarAvailability, updateUserImage
} from '../controllers/ownerController.js';
import upload from '../middleware/multer.js';

const router = express.Router();
router.get('/all-cars', getAllAvailableCars);
router.get('/catalog-options', getCatalogOptions);
router.get('/cars/:id', getCarById);
router.post('/change-role', protect, changeRoleToOwner);
router.get('/cars', protect, requireOwner, getOwnerCars);
router.post('/add-car', protect, requireOwner, upload.single('image'), addCar);
router.post('/toggle-car', protect, requireOwner, toggleCarAvailability);
router.post('/delete-car', protect, requireOwner, deleteCar);
router.get('/dashboard-data', protect, requireOwner, getDashboardData);
router.post('/update-image', protect, requireOwner, upload.single('image'), updateUserImage);
export default router;
