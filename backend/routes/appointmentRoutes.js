const express = require('express');
const router = express.Router();
const appointmentController = require('../controllers/appointmentController');

// Appointments routes
router.get('/', appointmentController.getAllAppointments);
router.get('/stats', appointmentController.getAppointmentStats);
router.get('/:id', appointmentController.getAppointmentById);
router.post('/', appointmentController.createAppointment);
router.put('/:id', appointmentController.updateAppointment);
router.delete('/:id', appointmentController.deleteAppointment);

// In appointmentRoutes.js - add this temporary route
router.get('/test-data', async (req, res) => {
  try {
    // Test if we can find doctors
    const doctors = await User.find({ role: 'doctor', isActive: true })
      .select('firstName lastName email specialization department')
      .limit(5);
    
    // Test if we can find patients
    const patients = await Patient.find({ isActive: true })
      .select('firstName lastName email')
      .limit(5);
    
    // Test if we can find appointments
    const appointments = await Appointment.find({ isActive: true })
      .populate('patient', 'firstName lastName')
      .populate('doctor', 'firstName lastName specialization')
      .limit(5);

    res.json({
      doctors: doctors.length,
      patients: patients.length,
      appointments: appointments.length,
      sampleDoctors: doctors,
      samplePatients: patients,
      sampleAppointments: appointments
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
// Add this to your appointmentRoutes.js temporarily
router.get('/debug-response', async (req, res) => {
  try {
    // Test a simple query to see what's returned
    const testAppointments = await Appointment.find({ isActive: true })
      .populate('patient', 'firstName lastName email phoneNumber')
      .populate('doctor', 'firstName lastName email specialization')
      .limit(2)
      .lean();
    
    console.log('🔍 Raw appointments from DB:', JSON.stringify(testAppointments, null, 2));
    
    // Return exactly what your current backend is returning
    const currentResponse = {
      appointments: testAppointments,
      totalPages: 1,
      currentPage: 1,
      total: testAppointments.length
    };
    
    console.log('🔍 Current backend response structure:', JSON.stringify(currentResponse, null, 2));
    
    res.json(currentResponse);
  } catch (error) {
    console.error('Debug error:', error);
    res.status(500).json({ error: error.message });
  }
});
module.exports = router;