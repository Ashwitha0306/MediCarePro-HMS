const Patient = require('../models/Patient');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken'); // Add this import

// Get all patients with filtering and pagination
exports.getAllPatients = async (req, res) => {
  try {
    const { 
      search = '', 
      page = 1, 
      limit = 50, 
      gender = '',
      bloodGroup = '',
      city = ''
    } = req.query;

    console.log('📋 Fetching patients with filters:', { 
      search, page, limit, gender, bloodGroup, city 
    });

    // Build filter object
    let filter = { isActive: true };

    // Search filter
    if (search) {
      filter.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phoneNumber: { $regex: search, $options: 'i' } }
      ];
    }

    // Gender filter
    if (gender && gender !== 'all') {
      filter.gender = gender;
    }

    // Blood group filter
    if (bloodGroup && bloodGroup !== 'all') {
      filter.bloodGroup = bloodGroup;
    }

    // City filter
    if (city) {
      filter['address.city'] = { $regex: city, $options: 'i' };
    }

    // Calculate pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const patients = await Patient.find(filter)
      .select('-password -medicalHistory -currentMedications') // Exclude sensitive fields
      .sort({ firstName: 1, lastName: 1 })
      .limit(limitNum)
      .skip(skip);

    // Format patients for frontend
    const formattedPatients = patients.map(patient => ({
      id: patient._id.toString(),
      _id: patient._id.toString(),
      firstName: patient.firstName,
      lastName: patient.lastName,
      fullName: `${patient.firstName} ${patient.lastName}`,
      email: patient.email,
      phoneNumber: patient.phoneNumber,
      age: patient.age,
      gender: patient.gender,
      bloodGroup: patient.bloodGroup,
      address: patient.address,
      emergencyContact: patient.emergencyContact,
      insuranceInfo: patient.insuranceInfo,
      allergies: patient.allergies,
      medicalHistoryCount: patient.medicalHistory?.length || 0,
      currentMedicationsCount: patient.currentMedications?.length || 0,
      isActive: patient.isActive,
      createdAt: patient.createdAt,
      updatedAt: patient.updatedAt
    }));

    // Get total count for pagination
    const total = await Patient.countDocuments(filter);

    console.log(`✅ Found ${formattedPatients.length} patients out of ${total} total`);

    res.json({
      patients: formattedPatients,
      totalPages: Math.ceil(total / limitNum),
      currentPage: pageNum,
      total
    });

  } catch (error) {
    console.error('❌ Error fetching patients:', error);
    res.status(500).json({ 
      error: 'Failed to fetch patients',
      message: error.message 
    });
  }
};

// Get patient statistics
exports.getPatientStats = async (req, res) => {
  try {
    console.log('📊 Fetching patient statistics...');

    const total = await Patient.countDocuments({ isActive: true });
    
    // Count by gender
    const genderStats = await Patient.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$gender', count: { $sum: 1 } } }
    ]);

    // Count by blood group
    const bloodGroupStats = await Patient.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$bloodGroup', count: { $sum: 1 } } }
    ]);

    // Count by age groups
    const ageStats = await Patient.aggregate([
      { $match: { isActive: true } },
      {
        $bucket: {
          groupBy: '$age',
          boundaries: [0, 18, 30, 45, 60, 100],
          default: 'Other',
          output: {
            count: { $sum: 1 }
          }
        }
      }
    ]);

    // Recent registrations (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentRegistrations = await Patient.countDocuments({
      isActive: true,
      createdAt: { $gte: thirtyDaysAgo }
    });

    const stats = {
      total,
      byGender: genderStats.reduce((acc, curr) => {
        acc[curr._id] = curr.count;
        return acc;
      }, {}),
      byBloodGroup: bloodGroupStats.reduce((acc, curr) => {
        acc[curr._id] = curr.count;
        return acc;
      }, {}),
      byAgeGroup: ageStats,
      recentRegistrations,
      registrationRate: Math.round((recentRegistrations / 30) * 100) / 100 // per day
    };

    console.log('✅ Patient stats:', stats);
    res.json(stats);

  } catch (error) {
    console.error('❌ Error fetching patient stats:', error);
    res.status(500).json({ 
      error: 'Failed to fetch patient statistics',
      message: error.message 
    });
  }
};

// Get patient by ID
exports.getPatientById = async (req, res) => {
  try {
    const patient = await Patient.findById(req.params.id);

    if (!patient || !patient.isActive) {
      return res.status(404).json({ 
        error: 'Patient not found' 
      });
    }

    const formattedPatient = {
      id: patient._id.toString(),
      _id: patient._id.toString(),
      firstName: patient.firstName,
      lastName: patient.lastName,
      fullName: `${patient.firstName} ${patient.lastName}`,
      email: patient.email,
      phoneNumber: patient.phoneNumber,
      dateOfBirth: patient.dateOfBirth,
      age: patient.age,
      gender: patient.gender,
      bloodGroup: patient.bloodGroup,
      address: patient.address,
      emergencyContact: patient.emergencyContact,
      medicalHistory: patient.medicalHistory,
      allergies: patient.allergies,
      currentMedications: patient.currentMedications,
      insuranceInfo: patient.insuranceInfo,
      maritalStatus: patient.maritalStatus,
      occupation: patient.occupation,
      primaryCarePhysician: patient.primaryCarePhysician,
      preferredPharmacy: patient.preferredPharmacy,
      isActive: patient.isActive,
      lastVisit: patient.lastVisit,
      nextScheduledAppointment: patient.nextScheduledAppointment,
      lastPasswordChange: patient.lastPasswordChange,
      createdAt: patient.createdAt,
      updatedAt: patient.updatedAt
    };

    res.json(formattedPatient);

  } catch (error) {
    console.error('❌ Error fetching patient:', error);
    res.status(500).json({ 
      error: 'Failed to fetch patient',
      message: error.message 
    });
  }
};

// Create new patient
exports.createPatient = async (req, res) => {
  try {
    const patientData = {
      ...req.body,
      isActive: true
    };

    // Check if patient with email already exists
    const existingPatient = await Patient.findOne({ 
      email: patientData.email,
      isActive: true 
    });

    if (existingPatient) {
      return res.status(400).json({ 
        error: 'Patient with this email already exists' 
      });
    }

    // Validate password
    if (!patientData.password || patientData.password.length < 6) {
      return res.status(400).json({
        error: 'Password must be at least 6 characters long'
      });
    }

    const patient = new Patient(patientData);
    await patient.save();

    console.log('✅ New patient created:', patient._id);

    res.status(201).json({
      id: patient._id.toString(),
      message: 'Patient created successfully',
      patient: {
        id: patient._id.toString(),
        firstName: patient.firstName,
        lastName: patient.lastName,
        email: patient.email,
        phoneNumber: patient.phoneNumber
      }
    });

  } catch (error) {
    console.error('❌ Error creating patient:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        error: 'Validation failed',
        details: errors 
      });
    }

    if (error.code === 11000) {
      return res.status(400).json({ 
        error: 'Patient with this email already exists' 
      });
    }

    res.status(400).json({ 
      error: error.message 
    });
  }
};

// Update patient
exports.updatePatient = async (req, res) => {
  try {
    const updateData = { ...req.body };
    
    // Don't allow password update through this route
    if (updateData.password) {
      delete updateData.password;
    }

    const patient = await Patient.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!patient || !patient.isActive) {
      return res.status(404).json({ 
        error: 'Patient not found' 
      });
    }

    console.log('✅ Patient updated:', patient._id);

    res.json({
      message: 'Patient updated successfully',
      patient: {
        id: patient._id.toString(),
        firstName: patient.firstName,
        lastName: patient.lastName,
        email: patient.email,
        phoneNumber: patient.phoneNumber
      }
    });

  } catch (error) {
    console.error('❌ Error updating patient:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        error: 'Validation failed',
        details: errors 
      });
    }

    if (error.code === 11000) {
      return res.status(400).json({ 
        error: 'Patient with this email already exists' 
      });
    }

    res.status(400).json({ 
      error: error.message 
    });
  }
};

// Update patient password
exports.updatePatientPassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        error: 'Current password and new password are required'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        error: 'New password must be at least 6 characters long'
      });
    }

    const patient = await Patient.findById(req.params.id);

    if (!patient || !patient.isActive) {
      return res.status(404).json({ 
        error: 'Patient not found' 
      });
    }

    // Verify current password
    const isCurrentPasswordValid = await patient.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({
        error: 'Current password is incorrect'
      });
    }

    // Update password
    patient.password = newPassword;
    patient.lastPasswordChange = new Date();
    await patient.save();

    console.log('✅ Patient password updated:', patient._id);

    res.json({
      message: 'Password updated successfully'
    });

  } catch (error) {
    console.error('❌ Error updating patient password:', error);
    res.status(400).json({ 
      error: error.message 
    });
  }
};

// Reset patient password (admin function)
exports.resetPatientPassword = async (req, res) => {
  try {
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({
        error: 'New password must be at least 6 characters long'
      });
    }

    const patient = await Patient.findById(req.params.id);

    if (!patient || !patient.isActive) {
      return res.status(404).json({ 
        error: 'Patient not found' 
      });
    }

    // Update password
    patient.password = newPassword;
    patient.lastPasswordChange = new Date();
    await patient.save();

    console.log('✅ Patient password reset by admin:', patient._id);

    res.json({
      message: 'Password reset successfully'
    });

  } catch (error) {
    console.error('❌ Error resetting patient password:', error);
    res.status(400).json({ 
      error: error.message 
    });
  }
};

// Update patient status (active/inactive)
exports.updatePatientStatus = async (req, res) => {
  try {
    const { isActive } = req.body;

    const patient = await Patient.findByIdAndUpdate(
      req.params.id,
      { isActive },
      { new: true }
    );

    if (!patient) {
      return res.status(404).json({ 
        error: 'Patient not found' 
      });
    }

    console.log('✅ Patient status updated:', patient._id, isActive);

    res.json({
      message: `Patient ${isActive ? 'activated' : 'deactivated'} successfully`,
      patient: {
        id: patient._id.toString(),
        firstName: patient.firstName,
        lastName: patient.lastName,
        isActive: patient.isActive
      }
    });

  } catch (error) {
    console.error('❌ Error updating patient status:', error);
    res.status(400).json({ 
      error: error.message 
    });
  }
};

// Delete patient (soft delete)
exports.deletePatient = async (req, res) => {
  try {
    const patient = await Patient.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!patient) {
      return res.status(404).json({ 
        error: 'Patient not found' 
      });
    }

    console.log('✅ Patient deleted (soft):', patient._id);

    res.json({ 
      message: 'Patient deleted successfully' 
    });

  } catch (error) {
    console.error('❌ Error deleting patient:', error);
    res.status(400).json({ 
      error: error.message 
    });
  }
};

// Patient login - UPDATED TO RETURN JWT TOKEN
exports.patientLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    console.log('🔐 Patient login attempt for:', email);

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email and password are required'
      });
    }

    // Find patient by email
    const patient = await Patient.findOne({ 
      email: email.toLowerCase().trim(),
      isActive: true 
    });

    if (!patient) {
      console.log('❌ Patient not found:', email);
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password'
      });
    }

    console.log('✅ Patient found:', patient.email);

    // Check password
    const isPasswordValid = await patient.comparePassword(password);
    console.log('🔑 Password valid:', isPasswordValid);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password'
      });
    }

    // Check if password needs change
    const passwordNeedsChange = patient.passwordNeedsChange();

    // Generate JWT token - THIS IS THE KEY FIX
    const token = jwt.sign(
      { 
        id: patient._id.toString(),
        email: patient.email,
        role: 'patient',
        firstName: patient.firstName,
        lastName: patient.lastName
      },
      process.env.JWT_SECRET || 'fallback-secret-key-for-development',
      { expiresIn: '24h' }
    );

    console.log('✅ Patient logged in successfully:', patient._id.toString());
    console.log('🔑 JWT Token generated for patient');

    // Return the token in the response - THIS IS CRITICAL
    res.json({
      success: true,
      message: 'Login successful',
      token: token, // RETURNING THE JWT TOKEN
      patient: {
        id: patient._id.toString(),
        _id: patient._id.toString(),
        firstName: patient.firstName,
        lastName: patient.lastName,
        email: patient.email,
        fullName: `${patient.firstName} ${patient.lastName}`,
        needsPasswordChange: passwordNeedsChange,
        role: 'patient' // Make sure role is set
      }
    });

  } catch (error) {
    console.error('❌ Error during patient login:', error);
    res.status(500).json({ 
      success: false,
      error: 'Login failed',
      message: error.message 
    });
  }
};

// Search patients
exports.searchPatients = async (req, res) => {
  try {
    const { query } = req.params;
    const { limit = 10 } = req.query;

    const patients = await Patient.find({
      isActive: true,
      $or: [
        { firstName: { $regex: query, $options: 'i' } },
        { lastName: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } },
        { phoneNumber: { $regex: query, $options: 'i' } }
      ]
    })
    .select('firstName lastName email phoneNumber age gender -password')
    .limit(parseInt(limit))
    .sort({ firstName: 1 });

    res.json(patients);

  } catch (error) {
    console.error('❌ Error searching patients:', error);
    res.status(500).json({ 
      error: 'Failed to search patients',
      message: error.message 
    });
  }
};

// Get patients by city
exports.getPatientsByCity = async (req, res) => {
  try {
    const { city } = req.params;
    const { page = 1, limit = 50 } = req.query;

    const patients = await Patient.find({
      isActive: true,
      'address.city': { $regex: city, $options: 'i' }
    })
    .select('firstName lastName email phoneNumber address -password')
    .limit(parseInt(limit))
    .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await Patient.countDocuments({
      isActive: true,
      'address.city': { $regex: city, $options: 'i' }
    });

    res.json({
      patients,
      totalPages: Math.ceil(total / parseInt(limit)),
      currentPage: parseInt(page),
      total
    });

  } catch (error) {
    console.error('❌ Error fetching patients by city:', error);
    res.status(500).json({ 
      error: 'Failed to fetch patients by city',
      message: error.message 
    });
  }
};

// Get patients by medical condition
exports.getPatientsByCondition = async (req, res) => {
  try {
    const { condition } = req.params;
    const { page = 1, limit = 50 } = req.query;

    const patients = await Patient.find({
      isActive: true,
      'medicalHistory.condition': { $regex: condition, $options: 'i' }
    })
    .select('firstName lastName email medicalHistory -password')
    .limit(parseInt(limit))
    .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await Patient.countDocuments({
      isActive: true,
      'medicalHistory.condition': { $regex: condition, $options: 'i' }
    });

    res.json({
      patients,
      totalPages: Math.ceil(total / parseInt(limit)),
      currentPage: parseInt(page),
      total
    });

  } catch (error) {
    console.error('❌ Error fetching patients by condition:', error);
    res.status(500).json({ 
      error: 'Failed to fetch patients by condition',
      message: error.message 
    });
  }
};

// Medical History Management
exports.getMedicalHistory = async (req, res) => {
  try {
    const patient = await Patient.findById(req.params.id)
      .select('medicalHistory firstName lastName -password');

    if (!patient || !patient.isActive) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    res.json({
      patientId: patient._id,
      patientName: `${patient.firstName} ${patient.lastName}`,
      medicalHistory: patient.medicalHistory || []
    });

  } catch (error) {
    console.error('❌ Error fetching medical history:', error);
    res.status(500).json({ 
      error: 'Failed to fetch medical history',
      message: error.message 
    });
  }
};

exports.addMedicalHistory = async (req, res) => {
  try {
    const patient = await Patient.findById(req.params.id);

    if (!patient || !patient.isActive) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    patient.medicalHistory.push(req.body);
    await patient.save();

    res.json({
      message: 'Medical history added successfully',
      medicalHistory: patient.medicalHistory
    });

  } catch (error) {
    console.error('❌ Error adding medical history:', error);
    res.status(400).json({ 
      error: error.message 
    });
  }
};

exports.updateMedicalHistory = async (req, res) => {
  try {
    const { id, recordId } = req.params;

    const patient = await Patient.findById(id);

    if (!patient || !patient.isActive) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    const recordIndex = patient.medicalHistory.findIndex(
      record => record._id.toString() === recordId
    );

    if (recordIndex === -1) {
      return res.status(404).json({ error: 'Medical record not found' });
    }

    patient.medicalHistory[recordIndex] = {
      ...patient.medicalHistory[recordIndex].toObject(),
      ...req.body
    };

    await patient.save();

    res.json({
      message: 'Medical history updated successfully',
      medicalHistory: patient.medicalHistory
    });

  } catch (error) {
    console.error('❌ Error updating medical history:', error);
    res.status(400).json({ 
      error: error.message 
    });
  }
};

exports.deleteMedicalHistory = async (req, res) => {
  try {
    const { id, recordId } = req.params;

    const patient = await Patient.findById(id);

    if (!patient || !patient.isActive) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    patient.medicalHistory = patient.medicalHistory.filter(
      record => record._id.toString() !== recordId
    );

    await patient.save();

    res.json({
      message: 'Medical history record deleted successfully',
      medicalHistory: patient.medicalHistory
    });

  } catch (error) {
    console.error('❌ Error deleting medical history:', error);
    res.status(400).json({ 
      error: error.message 
    });
  }
};