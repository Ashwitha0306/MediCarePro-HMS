// routes/dashboardRoutes.js
const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');

// Dashboard analytics routes
router.get('/analytics', dashboardController.getDashboardAnalytics);
router.get('/realtime-stats', dashboardController.getRealTimeStats);

// Test route
router.get('/test', (req, res) => {
  res.json({ 
    success: true, 
    message: 'Dashboard API is working!',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;