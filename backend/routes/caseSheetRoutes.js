// routes/caseSheetRoutes.js
const express = require('express');
const router = express.Router();
const caseSheetController = require('../controllers/caseSheetController');
const auth = require('../middleware/authMiddleware');

// Test route (no auth for testing) - MUST BE BEFORE AUTH MIDDLEWARE
router.get('/test/connection', (req, res) => {
  console.log('✅ Case Sheets test connection route called');
  res.json({ 
    success: true, 
    message: 'Case Sheets API is working! 🎉',
    route: 'GET /api/case-sheets/test/connection',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Apply auth middleware to all other routes
router.use(auth);

// Case sheets routes
router.get('/', caseSheetController.getDoctorCaseSheets);
// ADD THIS LINE
router.get('/appointments/without-casesheets', caseSheetController.getAppointmentsWithoutCaseSheets);
router.get('/:id', caseSheetController.getCaseSheetById);
router.post('/', caseSheetController.createCaseSheet);
router.put('/:id', caseSheetController.updateCaseSheet);
router.delete('/:id', caseSheetController.deleteCaseSheet);

module.exports = router;