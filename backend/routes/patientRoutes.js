const express = require('express');
const router = express.Router();
const patientController = require('../controllers/patientController');

// Debug route
router.get('/debug-test', (req, res) => {
  console.log('✅ Patient routes debug test called');
  res.json({ 
    success: true, 
    message: 'Patient routes are working!',
    route: 'GET /api/patients/debug-test'
  });
});

// Patient authentication routes
router.post('/auth/login', patientController.patientLogin);

// Patient CRUD routes
router.get('/', patientController.getAllPatients);
router.get('/stats', patientController.getPatientStats);
router.get('/:id', patientController.getPatientById);
router.post('/', patientController.createPatient);
router.put('/:id', patientController.updatePatient);
router.patch('/:id/status', patientController.updatePatientStatus);
router.delete('/:id', patientController.deletePatient);

// Password management routes
router.patch('/:id/password', patientController.updatePatientPassword);
router.patch('/:id/password/reset', patientController.resetPatientPassword);

// Search and filter routes
router.get('/search/:query', patientController.searchPatients);
router.get('/filter/by-city/:city', patientController.getPatientsByCity);
router.get('/filter/by-condition/:condition', patientController.getPatientsByCondition);

// Medical records routes
router.get('/:id/medical-history', patientController.getMedicalHistory);
router.post('/:id/medical-history', patientController.addMedicalHistory);
router.put('/:id/medical-history/:recordId', patientController.updateMedicalHistory);
router.delete('/:id/medical-history/:recordId', patientController.deleteMedicalHistory);

// Test route
router.get('/test/connection', (req, res) => {
  console.log('✅ Patient test connection route called');
  res.json({ 
    success: true, 
    message: 'Patients API is working!',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;