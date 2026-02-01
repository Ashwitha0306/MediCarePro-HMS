// backend/controllers/reportsController.js
const Appointment = require('../models/Appointment');
const Patient = require('../models/Patient');
const User = require('../models/User');
const Invoice = require('../models/Invoice');
const Department = require('../models/Department');
const ActivityLog = require('../models/ActivityLog');

// Get revenue trend data
exports.getRevenueTrend = async (req, res) => {
  try {
    const { months = 6 } = req.query;
    const data = [];
    const monthsList = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    for (let i = months - 1; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
      const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0);
      monthEnd.setHours(23, 59, 59, 999);

      const revenueData = await Invoice.aggregate([
        {
          $match: {
            paymentDate: { $gte: monthStart, $lte: monthEnd },
            status: 'paid'
          }
        },
        {
          $group: {
            _id: null,
            total: { $sum: '$totalAmount' }
          }
        }
      ]);

      data.push({
        month: monthsList[date.getMonth()],
        revenue: revenueData[0]?.total || 0
      });
    }

    res.json({
      success: true,
      data
    });
  } catch (error) {
    console.error('Error in getRevenueTrend:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch revenue trend data' 
    });
  }
};

// Get patient growth data
exports.getPatientGrowth = async (req, res) => {
  try {
    const { months = 6 } = req.query;
    const data = [];
    const monthsList = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    for (let i = months - 1; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
      const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0);
      monthEnd.setHours(23, 59, 59, 999);

      const patientCount = await Patient.countDocuments({
        createdAt: { $gte: monthStart, $lte: monthEnd }
      });

      data.push({
        month: monthsList[date.getMonth()],
        patients: patientCount
      });
    }

    res.json({
      success: true,
      data
    });
  } catch (error) {
    console.error('Error in getPatientGrowth:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch patient growth data' 
    });
  }
};

// Get department performance
exports.getDepartmentPerformance = async (req, res) => {
  try {
    const departments = await Department.find().lean();
    
    const departmentPerformance = await Promise.all(
      departments.map(async (dept) => {
        const doctors = await User.countDocuments({ 
          department: dept._id, 
          role: 'doctor' 
        });
        
        const appointments = await Appointment.countDocuments({
          doctor: { $in: await User.find({ department: dept._id }).distinct('_id') }
        });

        const revenue = await Invoice.aggregate([
          {
            $match: {
              status: 'paid'
            }
          },
          {
            $lookup: {
              from: 'appointments',
              localField: 'appointment',
              foreignField: '_id',
              as: 'appointmentData'
            }
          },
          {
            $unwind: '$appointmentData'
          },
          {
            $lookup: {
              from: 'users',
              localField: 'appointmentData.doctor',
              foreignField: '_id',
              as: 'doctorData'
            }
          },
          {
            $unwind: '$doctorData'
          },
          {
            $match: {
              'doctorData.department': dept._id.toString()
            }
          },
          {
            $group: {
              _id: null,
              total: { $sum: '$totalAmount' }
            }
          }
        ]);

        return {
          department: dept.name,
          doctors,
          appointments,
          revenue: revenue[0]?.total || 0,
          efficiency: appointments > 0 ? Math.round((appointments / doctors) * 10) / 10 : 0
        };
      })
    );

    res.json({
      success: true,
      data: departmentPerformance
    });
  } catch (error) {
    console.error('Error in getDepartmentPerformance:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch department performance data' 
    });
  }
};

// Get top doctors
exports.getTopDoctors = async (req, res) => {
  try {
    const topDoctors = await Appointment.aggregate([
      {
        $match: {
          status: 'completed'
        }
      },
      {
        $group: {
          _id: '$doctor',
          appointmentCount: { $sum: 1 },
          patientCount: { $addToSet: '$patient' }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'doctorInfo'
        }
      },
      {
        $unwind: '$doctorInfo'
      },
      {
        $project: {
          name: { $concat: ['$doctorInfo.firstName', ' ', '$doctorInfo.lastName'] },
          specialization: '$doctorInfo.specialization',
          appointmentCount: 1,
          patientCount: { $size: '$patientCount' },
          efficiency: { $round: [{ $divide: ['$appointmentCount', { $size: '$patientCount' }] }, 2] }
        }
      },
      {
        $sort: { appointmentCount: -1 }
      },
      {
        $limit: 10
      }
    ]);

    res.json({
      success: true,
      data: topDoctors
    });
  } catch (error) {
    console.error('Error in getTopDoctors:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch top doctors data' 
    });
  }
};

// Get daily appointments
exports.getDailyAppointments = async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const data = [];
    const daysList = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const start = new Date(date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(date);
      end.setHours(23, 59, 59, 999);

      const count = await Appointment.countDocuments({
        date: { $gte: start, $lte: end }
      });

      data.push({
        day: daysList[date.getDay()],
        appointments: count,
        date: date.toISOString().split('T')[0]
      });
    }

    res.json({
      success: true,
      data
    });
  } catch (error) {
    console.error('Error in getDailyAppointments:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch daily appointments data' 
    });
  }
};

// Get recent activity
exports.getRecentActivity = async (req, res) => {
  try {
    const recentActivities = await ActivityLog.find()
      .populate('userId', 'firstName lastName role')
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    const formattedActivities = recentActivities.map(activity => ({
      action: activity.action,
      details: activity.details,
      user: activity.userId ? `${activity.userId.firstName} ${activity.userId.lastName}` : 'System',
      role: activity.userId ? activity.userId.role : 'system',
      timestamp: activity.createdAt,
      module: activity.module || 'General'
    }));

    res.json({
      success: true,
      data: formattedActivities
    });
  } catch (error) {
    console.error('Error in getRecentActivity:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch recent activity data' 
    });
  }
};

// Get revenue by department
exports.getRevenueByDepartment = async (req, res) => {
  try {
    const revenueByDept = await Invoice.aggregate([
      {
        $match: {
          status: 'paid'
        }
      },
      {
        $lookup: {
          from: 'appointments',
          localField: 'appointment',
          foreignField: '_id',
          as: 'appointmentData'
        }
      },
      {
        $unwind: '$appointmentData'
      },
      {
        $lookup: {
          from: 'users',
          localField: 'appointmentData.doctor',
          foreignField: '_id',
          as: 'doctorData'
        }
      },
      {
        $unwind: '$doctorData'
      },
      {
        $lookup: {
          from: 'departments',
          localField: 'doctorData.department',
          foreignField: '_id',
          as: 'departmentData'
        }
      },
      {
        $unwind: '$departmentData'
      },
      {
        $group: {
          _id: '$departmentData.name',
          revenue: { $sum: '$totalAmount' },
          invoiceCount: { $sum: 1 }
        }
      },
      {
        $sort: { revenue: -1 }
      }
    ]);

    res.json({
      success: true,
      data: revenueByDept
    });
  } catch (error) {
    console.error('Error in getRevenueByDepartment:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch revenue by department data' 
    });
  }
};

// Generate custom report
exports.generateReport = async (req, res) => {
  try {
    const { reportType, startDate, endDate, filters } = req.body;
    
    // This is a simplified version - you can expand based on report types
    let reportData = [];

    switch (reportType) {
      case 'financial':
        reportData = await generateFinancialReport(startDate, endDate, filters);
        break;
      case 'appointments':
        reportData = await generateAppointmentsReport(startDate, endDate, filters);
        break;
      case 'patients':
        reportData = await generatePatientsReport(startDate, endDate, filters);
        break;
      default:
        reportData = await generateGeneralReport(startDate, endDate, filters);
    }

    res.json({
      success: true,
      data: reportData,
      generatedAt: new Date(),
      reportType,
      period: { startDate, endDate }
    });
  } catch (error) {
    console.error('Error in generateReport:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to generate report' 
    });
  }
};

// Get available report types
exports.getReportTypes = async (req, res) => {
  try {
    const reportTypes = [
      {
        id: 'financial',
        name: 'Financial Report',
        description: 'Revenue, expenses, and financial performance'
      },
      {
        id: 'appointments',
        name: 'Appointments Report',
        description: 'Appointment statistics and trends'
      },
      {
        id: 'patients',
        name: 'Patients Report',
        description: 'Patient demographics and growth'
      },
      {
        id: 'doctors',
        name: 'Doctors Performance',
        description: 'Doctor efficiency and workload'
      },
      {
        id: 'department',
        name: 'Department Analysis',
        description: 'Department-wise performance metrics'
      }
    ];

    res.json({
      success: true,
      data: reportTypes
    });
  } catch (error) {
    console.error('Error in getReportTypes:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch report types' 
    });
  }
};

// Helper functions for report generation
const generateFinancialReport = async (startDate, endDate, filters) => {
  const revenueData = await Invoice.aggregate([
    {
      $match: {
        paymentDate: {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        },
        status: 'paid'
      }
    },
    {
      $group: {
        _id: null,
        totalRevenue: { $sum: '$totalAmount' },
        totalInvoices: { $sum: 1 },
        averageInvoice: { $avg: '$totalAmount' }
      }
    }
  ]);

  return revenueData[0] || {};
};

const generateAppointmentsReport = async (startDate, endDate, filters) => {
  const appointmentStats = await Appointment.aggregate([
    {
      $match: {
        date: {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        }
      }
    },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    }
  ]);

  return appointmentStats;
};

const generatePatientsReport = async (startDate, endDate, filters) => {
  const patientStats = await Patient.aggregate([
    {
      $match: {
        createdAt: {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        }
      }
    },
    {
      $group: {
        _id: '$gender',
        count: { $sum: 1 }
      }
    }
  ]);

  return patientStats;
};

const generateGeneralReport = async (startDate, endDate, filters) => {
  // General report combining multiple metrics
  const [patients, appointments, revenue] = await Promise.all([
    Patient.countDocuments({
      createdAt: {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      }
    }),
    Appointment.countDocuments({
      date: {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      }
    }),
    Invoice.aggregate([
      {
        $match: {
          paymentDate: {
            $gte: new Date(startDate),
            $lte: new Date(endDate)
          },
          status: 'paid'
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$totalAmount' }
        }
      }
    ])
  ]);

  return {
    newPatients: patients,
    totalAppointments: appointments,
    totalRevenue: revenue[0]?.total || 0
  };
};