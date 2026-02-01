// controllers/caseSheetController.js
const CaseSheet = require('../models/CaseSheet');
const Appointment = require('../models/Appointment');
const Patient = require('../models/Patient');
const User = require('../models/User');
const mongoose = require('mongoose');

// Get case sheets for doctor's patients
exports.getDoctorCaseSheets = async (req, res) => {
  try {
    const doctorId = req.user._id;
    const { page = 1, limit = 10, status = '', search = '' } = req.query;

    console.log('📋 Fetching case sheets for doctor:', doctorId);

    // Build filter
    let filter = { 
      doctor: doctorId,
      isActive: true 
    };

    if (status && status !== 'all') {
      filter.status = status;
    }

    // Search filter
    if (search) {
      // Find patients matching search
      const patients = await Patient.find({
        $or: [
          { firstName: { $regex: search, $options: 'i' } },
          { lastName: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } }
        ]
      }).select('_id');

      const patientIds = patients.map(p => p._id);
      
      if (patientIds.length > 0) {
        filter.patient = { $in: patientIds };
      } else {
        // If no matches, return empty
        return res.json({
          success: true,
          data: {
            caseSheets: [],
            totalPages: 0,
            currentPage: 1,
            total: 0
          }
        });
      }
    }

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const caseSheets = await CaseSheet.find(filter)
      .populate('patient', 'firstName lastName email phoneNumber age gender bloodGroup')
      .populate('appointment', 'date time reason status')
      .populate('doctor', 'firstName lastName specialization department')
      .sort({ createdAt: -1 })
      .limit(limitNum)
      .skip(skip);

    // Format response
    const formattedCaseSheets = caseSheets.map(cs => ({
      id: cs._id.toString(),
      _id: cs._id.toString(),
      patient: cs.patient ? {
        id: cs.patient._id.toString(),
        name: `${cs.patient.firstName} ${cs.patient.lastName}`,
        firstName: cs.patient.firstName,
        lastName: cs.patient.lastName,
        email: cs.patient.email,
        phone: cs.patient.phoneNumber,
        age: cs.patient.age,
        gender: cs.patient.gender,
        bloodGroup: cs.patient.bloodGroup
      } : null,
      appointment: cs.appointment ? {
        id: cs.appointment._id.toString(),
        date: cs.appointment.date,
        time: cs.appointment.time,
        reason: cs.appointment.reason,
        status: cs.appointment.status
      } : null,
      doctor: cs.doctor ? {
        id: cs.doctor._id.toString(),
        name: `${cs.doctor.firstName} ${cs.doctor.lastName}`,
        specialization: cs.doctor.specialization,
        department: cs.doctor.department
      } : null,
      primaryDiagnosis: cs.primaryDiagnosis,
      status: cs.status,
      vitalSigns: cs.vitalSigns,
      medications: cs.medications,
      followUpDate: cs.followUpDate,
      createdAt: cs.createdAt,
      updatedAt: cs.updatedAt
    }));

    const total = await CaseSheet.countDocuments(filter);

    res.json({
      success: true,
      data: {
        caseSheets: formattedCaseSheets,
        totalPages: Math.ceil(total / limitNum),
        currentPage: pageNum,
        total
      }
    });

  } catch (error) {
    console.error('❌ Error fetching case sheets:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch case sheets',
      error: error.message 
    });
  }
};

// Get case sheet by ID
exports.getCaseSheetById = async (req, res) => {
  try {
    const doctorId = req.user._id;
    const caseSheet = await CaseSheet.findOne({
      _id: req.params.id,
      doctor: doctorId,
      isActive: true
    })
    .populate('patient', 'firstName lastName email phoneNumber age gender bloodGroup dateOfBirth address medicalHistory allergies currentMedications')
    .populate('appointment', 'date time reason status type')
    .populate('doctor', 'firstName lastName specialization department');

    if (!caseSheet) {
      return res.status(404).json({ 
        success: false,
        message: 'Case sheet not found' 
      });
    }

    res.json({
      success: true,
      data: caseSheet
    });
  } catch (error) {
    console.error('❌ Error fetching case sheet:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch case sheet',
      error: error.message 
    });
  }
};

// Create new case sheet - FIXED VERSION
exports.createCaseSheet = async (req, res) => {
  try {
    const doctorId = req.user._id;
    const { appointmentId, ...caseSheetData } = req.body;

    console.log('📥 Received case sheet creation request:', {
      doctorId,
      appointmentId,
      caseSheetData: Object.keys(caseSheetData)
    });

    // Validate appointmentId
    if (!appointmentId) {
      return res.status(400).json({ 
        success: false,
        message: 'appointmentId is required' 
      });
    }

    // Verify appointment exists and belongs to this doctor
    const appointment = await Appointment.findOne({
      _id: appointmentId,
      doctor: doctorId,
      isActive: true
    });

    console.log('🔍 Found appointment:', appointment ? 'Yes' : 'No');

    if (!appointment) {
      return res.status(404).json({ 
        success: false,
        message: 'Appointment not found or access denied' 
      });
    }

    // Check if case sheet already exists for this appointment
    const existingCaseSheet = await CaseSheet.findOne({
      appointment: appointmentId,
      isActive: true
    });

    console.log('🔍 Existing case sheet:', existingCaseSheet ? 'Yes' : 'No');

    if (existingCaseSheet) {
      return res.status(400).json({ 
        success: false,
        message: 'Case sheet already exists for this appointment' 
      });
    }

    // Clean up medications array - remove empty medication objects
    const cleanedMedications = caseSheetData.medications 
      ? caseSheetData.medications.filter(med => 
          med.medicineName && med.medicineName.trim() !== ''
        )
      : [];

    const caseSheet = new CaseSheet({
      ...caseSheetData,
      medications: cleanedMedications,
      appointment: appointmentId,
      patient: appointment.patient,
      doctor: doctorId,
      isActive: true
    });

    console.log('💾 Saving case sheet with data:', {
      appointment: caseSheet.appointment,
      patient: caseSheet.patient,
      doctor: caseSheet.doctor,
      medicationsCount: caseSheet.medications.length
    });

    await caseSheet.save();

    // Populate and return
    const populatedCaseSheet = await CaseSheet.findById(caseSheet._id)
      .populate('patient', 'firstName lastName email phoneNumber age gender bloodGroup')
      .populate('appointment', 'date time reason status')
      .populate('doctor', 'firstName lastName specialization department');

    res.status(201).json({
      success: true,
      data: populatedCaseSheet,
      message: 'Case sheet created successfully'
    });
  } catch (error) {
    console.error('❌ Detailed error creating case sheet:', {
      name: error.name,
      message: error.message,
      errors: error.errors,
      stack: error.stack
    });
    
    res.status(400).json({ 
      success: false,
      message: error.message,
      errorDetails: error.errors ? Object.keys(error.errors) : []
    });
  }
};

// Update case sheet
exports.updateCaseSheet = async (req, res) => {
  try {
    const doctorId = req.user._id;
    
    const caseSheet = await CaseSheet.findOneAndUpdate(
      { 
        _id: req.params.id, 
        doctor: doctorId,
        isActive: true 
      },
      req.body,
      { new: true, runValidators: true }
    )
    .populate('patient', 'firstName lastName email phoneNumber age gender bloodGroup')
    .populate('appointment', 'date time reason status')
    .populate('doctor', 'firstName lastName specialization department');

    if (!caseSheet) {
      return res.status(404).json({ 
        success: false,
        message: 'Case sheet not found' 
      });
    }

    res.json({
      success: true,
      data: caseSheet,
      message: 'Case sheet updated successfully'
    });
  } catch (error) {
    console.error('❌ Error updating case sheet:', error);
    res.status(400).json({ 
      success: false,
      message: error.message 
    });
  }
};

// Delete case sheet (soft delete)
exports.deleteCaseSheet = async (req, res) => {
  try {
    const doctorId = req.user._id;
    
    const caseSheet = await CaseSheet.findOneAndUpdate(
      { 
        _id: req.params.id, 
        doctor: doctorId 
      },
      { isActive: false },
      { new: true }
    );

    if (!caseSheet) {
      return res.status(404).json({ 
        success: false,
        message: 'Case sheet not found' 
      });
    }

    res.json({ 
      success: true,
      message: 'Case sheet deleted successfully' 
    });
  } catch (error) {
    console.error('❌ Error deleting case sheet:', error);
    res.status(400).json({ 
      success: false,
      message: error.message 
    });
  }
};

// Get appointments without case sheets for dropdown
exports.getAppointmentsWithoutCaseSheets = async (req, res) => {
  try {
    const doctorId = req.user._id;

    // Find appointments that don't have case sheets
    const appointments = await Appointment.aggregate([
      {
        $match: {
          doctor: new mongoose.Types.ObjectId(doctorId),
          isActive: true,
          status: { $in: ['completed', 'in progress'] }
        }
      },
      {
        $lookup: {
          from: 'casesheets',
          let: { appointmentId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ['$appointment', '$$appointmentId'] },
                isActive: true
              }
            }
          ],
          as: 'caseSheets'
        }
      },
      {
        $match: {
          caseSheets: { $size: 0 }
        }
      },
      {
        $lookup: {
          from: 'patients',
          localField: 'patient',
          foreignField: '_id',
          as: 'patient'
        }
      },
      {
        $unwind: '$patient'
      },
      {
        $project: {
          _id: 1,
          date: 1,
          time: 1,
          reason: 1,
          status: 1,
          type: 1,
          patient: {
            _id: 1,
            firstName: 1,
            lastName: 1,
            email: 1,
            phoneNumber: 1,
            age: 1,
            gender: 1
          }
        }
      },
      {
        $sort: { date: -1, time: -1 }
      }
    ]);

    // Format for frontend
    const formattedAppointments = appointments.map(apt => ({
      id: apt._id.toString(),
      _id: apt._id.toString(),
      date: apt.date,
      time: apt.time,
      reason: apt.reason,
      status: apt.status,
      type: apt.type,
      patient: {
        id: apt.patient._id.toString(),
        name: `${apt.patient.firstName} ${apt.patient.lastName}`,
        firstName: apt.patient.firstName,
        lastName: apt.patient.lastName,
        email: apt.patient.email,
        phone: apt.patient.phoneNumber,
        age: apt.patient.age,
        gender: apt.patient.gender
      }
    }));

    res.json({
      success: true,
      data: formattedAppointments
    });
  } catch (error) {
    console.error('❌ Error fetching appointments without case sheets:', error);
    res.status(500).json({ 
      success: false,
      message: 'Failed to fetch appointments',
      error: error.message 
    });
  }
};