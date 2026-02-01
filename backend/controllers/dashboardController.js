// controllers/dashboardController.js
const Patient = require('../models/Patient');
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const Invoice = require('../models/Invoice');

// Get comprehensive dashboard analytics
exports.getDashboardAnalytics = async (req, res) => {
  try {
    console.log('📊 Fetching comprehensive dashboard analytics...');

    // Get current date and date ranges
    const today = new Date();
    const startOfToday = new Date(today);
    startOfToday.setHours(0, 0, 0, 0);
    
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const startOfYear = new Date(today.getFullYear(), 0, 1);

    // 1. Patient Statistics
    const totalPatients = await Patient.countDocuments({ isActive: true });
    const todayPatients = await Patient.countDocuments({
      isActive: true,
      createdAt: { $gte: startOfToday }
    });
    const weekPatients = await Patient.countDocuments({
      isActive: true,
      createdAt: { $gte: startOfWeek }
    });
    const monthPatients = await Patient.countDocuments({
      isActive: true,
      createdAt: { $gte: startOfMonth }
    });

    // 2. Doctor & Staff Statistics
    const totalDoctors = await User.countDocuments({ 
      role: 'doctor', 
      isActive: true 
    });
    const totalStaff = await User.countDocuments({ 
      role: { $in: ['nurse', 'receptionist', 'staff'] }, 
      isActive: true 
    });
    const totalAdmins = await User.countDocuments({ 
      role: 'admin', 
      isActive: true 
    });

    // Department-wise doctor counts
    const departmentStats = await User.aggregate([
      {
        $match: { 
          role: 'doctor', 
          isActive: true,
          department: { $exists: true, $ne: "" }
        }
      },
      {
        $group: {
          _id: '$department',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // 3. Appointment Statistics
    const totalAppointments = await Appointment.countDocuments({ isActive: true });
    const todayAppointments = await Appointment.countDocuments({
      isActive: true,
      date: { $gte: startOfToday }
    });
    
    const appointmentStatusCounts = await Appointment.aggregate([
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

    const appointmentTypeCounts = await Appointment.aggregate([
      {
        $match: { isActive: true }
      },
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 }
        }
      }
    ]);

    // 4. Revenue Statistics
    const revenueData = await Invoice.aggregate([
      {
        $match: { isActive: true }
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$totalAmount' },
          paidRevenue: { 
            $sum: {
              $cond: [{ $eq: ['$status', 'paid'] }, '$totalAmount', 0]
            }
          },
          pendingRevenue: {
            $sum: {
              $cond: [{ $eq: ['$status', 'pending'] }, '$totalAmount', 0]
            }
          },
          totalInvoices: { $sum: 1 },
          paidInvoices: {
            $sum: {
              $cond: [{ $eq: ['$status', 'paid'] }, 1, 0]
            }
          }
        }
      }
    ]);

    // Monthly revenue for charts
    const monthlyRevenue = await Invoice.aggregate([
      {
        $match: { isActive: true }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          revenue: { $sum: '$totalAmount' },
          count: { $sum: 1 }
        }
      },
      { 
        $sort: { '_id.year': 1, '_id.month': 1 } 
      },
      { 
        $limit: 12 
      }
    ]);

    // 5. Recent activities
    const recentAppointments = await Appointment.find({ isActive: true })
      .populate('patient', 'firstName lastName')
      .populate('doctor', 'firstName lastName specialization')
      .sort({ createdAt: -1 })
      .limit(5);

    const recentInvoices = await Invoice.find({ isActive: true })
      .populate('patient', 'firstName lastName')
      .sort({ createdAt: -1 })
      .limit(5);

    // Format the response
    const analytics = {
      // Patient Stats
      patients: {
        total: totalPatients,
        today: todayPatients,
        thisWeek: weekPatients,
        thisMonth: monthPatients,
        growthRate: monthPatients > 0 ? ((todayPatients / monthPatients) * 100).toFixed(1) : 0
      },

      // Staff Stats
      staff: {
        doctors: totalDoctors,
        staff: totalStaff,
        admins: totalAdmins,
        departments: departmentStats
      },

      // Appointment Stats
      appointments: {
        total: totalAppointments,
        today: todayAppointments,
        byStatus: appointmentStatusCounts.reduce((acc, curr) => {
          acc[curr._id] = curr.count;
          return acc;
        }, {}),
        byType: appointmentTypeCounts.reduce((acc, curr) => {
          acc[curr._id] = curr.count;
          return acc;
        }, {})
      },

      // Revenue Stats
      revenue: {
        total: revenueData[0]?.totalRevenue || 0,
        paid: revenueData[0]?.paidRevenue || 0,
        pending: revenueData[0]?.pendingRevenue || 0,
        totalInvoices: revenueData[0]?.totalInvoices || 0,
        paidInvoices: revenueData[0]?.paidInvoices || 0,
        monthly: monthlyRevenue.map(item => ({
          month: `${item._id.year}-${String(item._id.month).padStart(2, '0')}`,
          revenue: item.revenue,
          invoices: item.count
        }))
      },

      // Recent Activities
      recent: {
        appointments: recentAppointments.map(apt => ({
          id: apt._id,
          patientName: `${apt.patient?.firstName} ${apt.patient?.lastName}`,
          doctorName: `${apt.doctor?.firstName} ${apt.doctor?.lastName}`,
          date: apt.date,
          time: apt.time,
          status: apt.status,
          type: apt.type
        })),
        invoices: recentInvoices.map(inv => ({
          id: inv._id,
          invoiceNumber: inv.invoiceNumber,
          patientName: inv.patientName,
          amount: inv.totalAmount,
          status: inv.status,
          date: inv.createdAt
        }))
      },

      // Summary Cards for Dashboard
      summary: {
        totalPatients,
        totalDoctors,
        todayAppointments,
        totalRevenue: revenueData[0]?.totalRevenue || 0,
        pendingAppointments: appointmentStatusCounts.find(a => a._id === 'scheduled')?.count || 0,
        completedAppointments: appointmentStatusCounts.find(a => a._id === 'completed')?.count || 0
      }
    };

    console.log('✅ Dashboard analytics fetched successfully');
    res.json({
      success: true,
      data: analytics,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Error fetching dashboard analytics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch dashboard analytics',
      message: error.message
    });
  }
};

// Get real-time stats for dashboard cards
exports.getRealTimeStats = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalPatients,
      totalDoctors,
      todayAppointments,
      totalRevenue
    ] = await Promise.all([
      Patient.countDocuments({ isActive: true }),
      User.countDocuments({ role: 'doctor', isActive: true }),
      Appointment.countDocuments({ 
        isActive: true,
        date: { $gte: today }
      }),
      Invoice.aggregate([
        { $match: { isActive: true, status: 'paid' } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } }
      ])
    ]);

    const stats = {
      totalPatients,
      totalDoctors,
      todayAppointments,
      totalRevenue: totalRevenue[0]?.total || 0
    };

    res.json({ success: true, data: stats });
  } catch (error) {
    console.error('❌ Error fetching real-time stats:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch real-time stats' 
    });
  }
};