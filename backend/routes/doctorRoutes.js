const express = require('express');
const router = express.Router();
const doctorController = require('../controllers/doctorController');
const authMiddleware = require('../middleware/authMiddleware');

// Apply auth middleware to all doctor routes
router.use(authMiddleware);

// Real doctor routes
router.get('/dashboard', doctorController.getDoctorDashboard);
router.get('/appointments/today', doctorController.getTodaysAppointments);
router.get('/tasks/pending', doctorController.getPendingTasks);
router.patch('/appointments/:appointmentId/status', doctorController.updateAppointmentStatus);
router.get('/appointments/upcoming', doctorController.getUpcomingAppointments);

module.exports = router;