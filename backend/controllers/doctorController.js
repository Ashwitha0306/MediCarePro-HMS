const Appointment = require('../models/Appointment');
const Patient = require('../models/Patient');
const User = require('../models/User');
const ActivityLog = require('../models/ActivityLog');

// Get doctor dashboard stats
const getDoctorDashboard = async (req, res) => {
  try {
    const doctorId = req.user.id;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Get doctor's details to ensure they exist
    const doctor = await User.findById(doctorId);
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }

    // Today's appointments count
    const todaysAppointments = await Appointment.countDocuments({
      doctor: doctorId,
      date: {
        $gte: today,
        $lt: tomorrow
      }
    });

    // Completed appointments today
    const completedToday = await Appointment.countDocuments({
      doctor: doctorId,
      date: {
        $gte: today,
        $lt: tomorrow
      },
      status: 'completed'
    });

    // Pending cases today (scheduled, confirmed, in-progress)
    const pendingCases = await Appointment.countDocuments({
      doctor: doctorId,
      date: {
        $gte: today,
        $lt: tomorrow
      },
      status: { $in: ['scheduled', 'confirmed', 'in progress'] }
    });

    // Total unique patients treated by this doctor
    const patientsTreated = await Appointment.distinct('patient', {
      doctor: doctorId,
      status: 'completed'
    });

    const stats = {
      todaysAppointments,
      patientsTreated: patientsTreated.length,
      pendingCases,
      completedToday
    };

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Doctor dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching doctor dashboard data'
    });
  }
};

// Get today's appointments for doctor
const getTodaysAppointments = async (req, res) => {
  try {
    const doctorId = req.user.id;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const appointments = await Appointment.find({
      doctor: doctorId,
      date: {
        $gte: today,
        $lt: tomorrow
      }
    })
    .populate('patient', 'firstName lastName age phoneNumber gender')
    .sort({ time: 1 });

    const formattedAppointments = appointments.map(appointment => ({
      id: appointment._id,
      time: formatTime(appointment.time),
      patient: `${appointment.patient.firstName} ${appointment.patient.lastName}`,
      age: appointment.patient.age || 'N/A',
      phone: appointment.patient.phoneNumber || 'N/A',
      reason: appointment.reason || 'Consultation',
      status: formatStatus(appointment.status),
      priority: formatPriority(appointment.priority)
    }));

    res.json({
      success: true,
      data: formattedAppointments
    });
  } catch (error) {
    console.error('Doctor appointments error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching doctor appointments'
    });
  }
};

// Get doctor's pending tasks
const getPendingTasks = async (req, res) => {
  try {
    const doctorId = req.user.id;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get today's pending appointments that need attention
    const pendingAppointments = await Appointment.find({
      doctor: doctorId,
      date: { $gte: today },
      status: { $in: ['scheduled', 'confirmed'] }
    })
    .populate('patient', 'firstName lastName')
    .sort({ date: 1, time: 1 })
    .limit(4);

    const tasks = pendingAppointments.map(appointment => {
      const appointmentDate = new Date(appointment.date);
      const isToday = appointmentDate.toDateString() === today.toDateString();
      
      return {
        task: `Prepare for appointment with ${appointment.patient.firstName} ${appointment.patient.lastName}`,
        time: isToday ? formatTime(appointment.time) : appointmentDate.toLocaleDateString(),
        priority: appointment.priority === 'high' ? 'High' : 'Medium'
      };
    });

    // Add medical record tasks for completed appointments without notes
    const incompleteRecords = await Appointment.find({
      doctor: doctorId,
      status: 'completed',
      $or: [
        { notes: { $exists: false } },
        { notes: '' },
        { diagnosis: { $exists: false } },
        { diagnosis: '' }
      ]
    })
    .populate('patient', 'firstName lastName')
    .limit(4 - tasks.length); // Fill remaining slots

    incompleteRecords.forEach(appointment => {
      tasks.push({
        task: `Complete medical notes for ${appointment.patient.firstName} ${appointment.patient.lastName}`,
        time: 'Today',
        priority: 'High'
      });
    });

    // If no tasks, add a default task
    if (tasks.length === 0) {
      tasks.push({
        task: 'No pending tasks. All caught up!',
        time: 'Today',
        priority: 'Low'
      });
    }

    res.json({
      success: true,
      data: tasks
    });
  } catch (error) {
    console.error('Doctor tasks error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching doctor tasks'
    });
  }
};

// Update appointment status (for doctor)
const updateAppointmentStatus = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { status } = req.body;
    const doctorId = req.user.id;

    // Verify the appointment belongs to this doctor
    const appointment = await Appointment.findOne({
      _id: appointmentId,
      doctor: doctorId
    });

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found or access denied'
      });
    }

    const updatedAppointment = await Appointment.findByIdAndUpdate(
      appointmentId,
      { status },
      { new: true }
    ).populate('patient', 'firstName lastName');

    // Log the activity
    await ActivityLog.create({
      userId: doctorId,
      action: `Updated appointment status to ${status}`,
      details: `Appointment ID: ${appointmentId} with ${updatedAppointment.patient.firstName} ${updatedAppointment.patient.lastName}`,
      module: 'Appointment'
    });

    res.json({
      success: true,
      data: updatedAppointment,
      message: 'Appointment status updated successfully'
    });
  } catch (error) {
    console.error('Appointment status update error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating appointment status'
    });
  }
};

// Get doctor's upcoming appointments (next 7 days)
const getUpcomingAppointments = async (req, res) => {
  try {
    const doctorId = req.user.id;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);

    const appointments = await Appointment.find({
      doctor: doctorId,
      date: {
        $gte: today,
        $lt: nextWeek
      },
      status: { $in: ['scheduled', 'confirmed'] }
    })
    .populate('patient', 'firstName lastName age phoneNumber')
    .sort({ date: 1, time: 1 });

    res.json({
      success: true,
      data: appointments
    });
  } catch (error) {
    console.error('Upcoming appointments error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching upcoming appointments'
    });
  }
};

// Helper functions
const formatTime = (timeString) => {
  if (!timeString) return 'N/A';
  
  try {
    // Handle time string like "09:00"
    const [hours, minutes] = timeString.split(':');
    const time = new Date();
    time.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    
    return time.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  } catch (error) {
    return timeString;
  }
};

const formatStatus = (status) => {
  const statusMap = {
    'scheduled': 'Scheduled',
    'confirmed': 'Confirmed',
    'in progress': 'In Progress',
    'completed': 'Completed',
    'cancelled': 'Cancelled'
  };
  return statusMap[status] || status;
};

const formatPriority = (priority) => {
  const priorityMap = {
    'low': 'Low',
    'normal': 'Normal',
    'high': 'High'
  };
  return priorityMap[priority] || 'Normal';
};

module.exports = {
  getDoctorDashboard,
  getTodaysAppointments,
  getPendingTasks,
  updateAppointmentStatus,
  getUpcomingAppointments
};