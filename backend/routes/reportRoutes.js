// backend/routes/reportsRoutes.js
const express = require('express');
const router = express.Router();
const reportsController = require('../controllers/reportsController');

// Remove auth middleware temporarily for testing
// const authMiddleware = require('../middleware/authMiddleware');
// router.use(authMiddleware);

router.get('/revenue-trend', reportsController.getRevenueTrend);
router.get('/patient-growth', reportsController.getPatientGrowth);
router.get('/department-performance', reportsController.getDepartmentPerformance);
router.get('/top-doctors', reportsController.getTopDoctors);
router.get('/daily-appointments', reportsController.getDailyAppointments);
router.get('/recent-activity', reportsController.getRecentActivity);
router.get('/revenue-by-department', reportsController.getRevenueByDepartment);
router.post('/generate', reportsController.generateReport);
router.get('/types', reportsController.getReportTypes);

module.exports = router;