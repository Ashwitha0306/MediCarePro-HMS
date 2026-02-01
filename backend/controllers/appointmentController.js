// appointmentController.js
const Appointment = require('../models/Appointment');
const Patient = require('../models/Patient');
const User = require('../models/User'); // Changed from Doctor to User

// Get all appointments with filtering
exports.getAllAppointments = async (req, res) => {
  try {
    const { search = '', status = '', page = 1, limit = 50 } = req.query;
    
    console.log('📋 Fetching appointments with filters:', { search, status, page, limit });

    // Build filter object
    let filter = { isActive: true };
    
    // Status filter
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
      
      // Find doctors (users with doctor role) matching search  
      const doctors = await User.find({
        role: 'doctor',
        $or: [
          { firstName: { $regex: search, $options: 'i' } },
          { lastName: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } },
          { specialization: { $regex: search, $options: 'i' } },
          { department: { $regex: search, $options: 'i' } }
        ]
      }).select('_id');
      
      const patientIds = patients.map(p => p._id);
      const doctorIds = doctors.map(d => d._id);
      
      if (patientIds.length > 0 || doctorIds.length > 0) {
        filter.$or = [
          { patient: { $in: patientIds } },
          { doctor: { $in: doctorIds } }
        ];
      } else {
        // If no matches, return empty array
        return res.json({
          appointments: [],
          totalPages: 0,
          currentPage: 1,
          total: 0
        });
      }
    }

    // Calculate pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const appointments = await Appointment.find(filter)
      .populate('patient', 'firstName lastName email phoneNumber age gender bloodGroup')
      .populate('doctor', 'firstName lastName email phoneNumber specialization department role') // Updated to User fields
      .sort({ date: -1, time: -1 })
      .limit(limitNum)
      .skip(skip);

    // Format appointments for frontend
    const formattedAppointments = appointments.map(apt => {
      const appointmentDate = new Date(apt.date);
      
      return {
        id: apt._id.toString(),
        _id: apt._id.toString(),
        patient: apt.patient ? {
          id: apt.patient._id.toString(),
          _id: apt.patient._id.toString(),
          firstName: apt.patient.firstName,
          lastName: apt.patient.lastName,
          email: apt.patient.email,
          phoneNumber: apt.patient.phoneNumber,
          age: apt.patient.age,
          gender: apt.patient.gender,
          bloodGroup: apt.patient.bloodGroup
        } : null,
        doctor: apt.doctor ? {
          id: apt.doctor._id.toString(),
          _id: apt.doctor._id.toString(),
          firstName: apt.doctor.firstName,
          lastName: apt.doctor.lastName,
          email: apt.doctor.email,
          phone: apt.doctor.phoneNumber, // Note: using phoneNumber from User model
          specialization: apt.doctor.specialization,
          department: apt.doctor.department,
          role: apt.doctor.role
        } : null,
        date: apt.date,
        time: apt.time,
        reason: apt.reason,
        status: apt.status,
        type: apt.type,
        priority: apt.priority,
        notes: apt.notes,
        diagnosis: apt.diagnosis,
        prescription: apt.prescription,
        duration: apt.duration,
        symptoms: apt.symptoms,
        isActive: apt.isActive,
        createdAt: apt.createdAt,
        updatedAt: apt.updatedAt,
        // Frontend formatted fields
        formattedDate: appointmentDate.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        }),
        formattedTime: formatTimeForDisplay(apt.time)
      };
    });

    // Get total count for pagination
    const total = await Appointment.countDocuments(filter);

    console.log(`✅ Found ${formattedAppointments.length} appointments out of ${total} total`);
    
    res.json({
      appointments: formattedAppointments,
      totalPages: Math.ceil(total / limitNum),
      currentPage: pageNum,
      total
    });
  } catch (error) {
    console.error('❌ Error fetching appointments:', error);
    res.status(500).json({ 
      error: 'Failed to fetch appointments',
      message: error.message 
    });
  }
};

// Helper function to format time for display
function formatTimeForDisplay(timeString) {
  if (!timeString) return 'Unknown Time';
  
  // If time is already in 12h format with AM/PM, return as is
  if (timeString.includes('AM') || timeString.includes('PM')) {
    return timeString;
  }
  
  // Convert 24h format to 12h format
  const [hours, minutes] = timeString.split(':');
  const hour = parseInt(hours, 10);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const twelveHour = hour % 12 || 12;
  return `${twelveHour}:${minutes} ${ampm}`;
}

// Get appointment statistics
exports.getAppointmentStats = async (req, res) => {
  try {
    console.log('📊 Fetching appointment statistics...');
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const total = await Appointment.countDocuments({ isActive: true });
    const todayCount = await Appointment.countDocuments({ 
      date: { $gte: today, $lt: tomorrow },
      isActive: true 
    });
    const upcoming = await Appointment.countDocuments({ 
      date: { $gte: new Date() }, 
      status: 'scheduled',
      isActive: true 
    });

    // Get counts by status
    const statusCounts = await Appointment.aggregate([
      {
        $match: { isActive: true }
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const byStatus = statusCounts.reduce((acc, curr) => {
      acc[curr._id?.toLowerCase() || 'unknown'] = curr.count;
      return acc;
    }, {});

    const stats = {
      total,
      today: todayCount,
      upcoming,
      byStatus
    };

    console.log('✅ Appointment stats:', stats);
    res.json(stats);
  } catch (error) {
    console.error('❌ Error fetching appointment stats:', error);
    res.status(500).json({ 
      error: 'Failed to fetch appointment statistics',
      message: error.message 
    });
  }
};

// Create new appointment
exports.createAppointment = async (req, res) => {
  try {
    const appointmentData = {
      ...req.body,
      isActive: true
    };

    // Validate that the doctor exists and is actually a doctor
    const doctor = await User.findOne({ 
      _id: appointmentData.doctor, 
      role: 'doctor',
      isActive: true 
    });
    
    if (!doctor) {
      return res.status(400).json({ 
        error: 'Invalid doctor selected or doctor not found' 
      });
    }

    // Validate that the patient exists
    const patient = await Patient.findOne({ 
      _id: appointmentData.patient, 
      isActive: true 
    });
    
    if (!patient) {
      return res.status(400).json({ 
        error: 'Invalid patient selected or patient not found' 
      });
    }

    const appointment = new Appointment(appointmentData);
    await appointment.save();
    
    const populatedAppointment = await Appointment.findById(appointment._id)
      .populate('patient', 'firstName lastName email phoneNumber age gender bloodGroup')
      .populate('doctor', 'firstName lastName email phoneNumber specialization department role');

    res.status(201).json(populatedAppointment);
  } catch (error) {
    console.error('❌ Error creating appointment:', error);
    res.status(400).json({ error: error.message });
  }
};

// Update appointment
exports.updateAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('patient', 'firstName lastName email phoneNumber age gender bloodGroup')
     .populate('doctor', 'firstName lastName email phoneNumber specialization department role');

    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    res.json(appointment);
  } catch (error) {
    console.error('❌ Error updating appointment:', error);
    res.status(400).json({ error: error.message });
  }
};

// Delete appointment (soft delete)
exports.deleteAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    
    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    res.json({ message: 'Appointment deleted successfully' });
  } catch (error) {
    console.error('❌ Error deleting appointment:', error);
    res.status(400).json({ error: error.message });
  }
};

// Get single appointment by ID
exports.getAppointmentById = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id)
      .populate('patient', 'firstName lastName email phoneNumber age gender bloodGroup')
      .populate('doctor', 'firstName lastName email phoneNumber specialization department role');

    if (!appointment || !appointment.isActive) {
      return res.status(404).json({ error: 'Appointment not found' });
    }

    res.json(appointment);
  } catch (error) {
    console.error('❌ Error fetching appointment:', error);
    res.status(400).json({ error: error.message });
  }
};