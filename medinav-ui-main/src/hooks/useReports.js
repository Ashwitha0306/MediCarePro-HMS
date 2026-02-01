import { useState, useEffect } from 'react';
import axios from 'axios';

export const useReports = ({ period = 'monthly', department = 'all' }) => {
  const [data, setData] = useState({
    stats: null,
    revenueData: [],
    patientGrowthData: [],
    departmentPerformance: [],
    dailyAppointments: [],
    topDoctors: [],
    revenueByDepartment: [],
    recentActivity: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchReportsData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch all required data in parallel
      const [
        appointmentStatsRes,
        invoiceStatsRes,
        patientStatsRes,
        userStatsRes,
        appointmentsRes,
        invoicesRes,
        patientsRes,
        usersRes
      ] = await Promise.all([
        axios.get('/api/appointments/stats'),
        axios.get('/api/invoices/stats'),
        axios.get('/api/patients/stats'),
        axios.get('/api/users/stats'),
        axios.get('/api/appointments?limit=1000'),
        axios.get('/api/invoices?limit=1000'),
        axios.get('/api/patients?limit=1000'),
        axios.get('/api/users?limit=1000')
      ]);

      // Process the data
      const processedData = processReportsData({
        appointmentStats: appointmentStatsRes.data,
        invoiceStats: invoiceStatsRes.data,
        patientStats: patientStatsRes.data,
        userStats: userStatsRes.data,
        appointments: appointmentsRes.data.appointments || [],
        invoices: invoicesRes.data.invoices || [],
        patients: patientsRes.data.patients || [],
        users: usersRes.data.data?.users || [],
        period,
        department
      });

      setData(processedData);
    } catch (err) {
      console.error('Error fetching reports data:', err);
      setError(err.response?.data?.error || 'Failed to fetch reports data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReportsData();
  }, [period, department]);

  const processReportsData = ({
    appointmentStats,
    invoiceStats,
    patientStats,
    userStats,
    appointments,
    invoices,
    patients,
    users,
    period,
    department
  }) => {
    // Calculate key metrics
    const totalRevenue = invoiceStats.totalRevenue || 0;
    const totalPatients = patientStats.total || 0;
    const totalDoctors = userStats.data?.roles?.doctor || 0;
    const totalAppointments = appointmentStats.total || 0;
    const completedAppointments = appointmentStats.byStatus?.completed || 0;

    // Calculate growth rates (simplified - in real app, compare with previous period)
    const revenueGrowth = 12.5; // This would be calculated based on previous period
    const patientGrowth = 8.2;
    const newPatientsGrowth = 15.7;
    const completionGrowth = 3.2;

    // Main stats
    const stats = {
      totalRevenue,
      revenueGrowth,
      patientVisits: totalAppointments,
      patientGrowth,
      newPatients: patientStats.recentRegistrations || 0,
      newPatientsGrowth,
      completionRate: totalAppointments > 0 ? Math.round((completedAppointments / totalAppointments) * 100) : 0,
      completionGrowth,
      totalAppointments,
      completedAppointments,
      doctorUtilization: calculateDoctorUtilization(users, appointments),
      totalDoctors,
      totalPatients
    };

    // Revenue trend data
    const revenueData = generateRevenueTrendData(invoices, period);
    
    // Patient growth data
    const patientGrowthData = generatePatientGrowthData(patients, period);
    
    // Department performance
    const departmentPerformance = generateDepartmentPerformance(users, appointments, invoices);
    
    // Daily appointments
    const dailyAppointments = generateDailyAppointments(appointments, period);
    
    // Top doctors
    const topDoctors = generateTopDoctors(users, appointments);
    
    // Revenue by department
    const revenueByDepartment = generateRevenueByDepartment(users, invoices);
    
    // Recent activity
    const recentActivity = generateRecentActivity(appointments, invoices, patients);

    return {
      stats,
      revenueData,
      patientGrowthData,
      departmentPerformance,
      dailyAppointments,
      topDoctors,
      revenueByDepartment,
      recentActivity
    };
  };

  // Helper functions for data processing
  const calculateDoctorUtilization = (users, appointments) => {
    const doctors = users.filter(user => user.role === 'doctor' && user.isActive);
    if (doctors.length === 0) return 0;
    
    const totalAppointments = appointments.length;
    const avgAppointmentsPerDoctor = totalAppointments / doctors.length;
    const maxCapacity = 20; // Assume 20 appointments per doctor as full capacity
    
    return Math.min(Math.round((avgAppointmentsPerDoctor / maxCapacity) * 100), 100);
  };

  const generateRevenueTrendData = (invoices, period) => {
    // Group invoices by period and calculate revenue
    const periodMap = {};
    
    invoices.forEach(invoice => {
      if (invoice.status === 'paid') {
        const date = new Date(invoice.createdAt);
        let periodKey;
        
        switch (period) {
          case 'daily':
            periodKey = date.toISOString().split('T')[0];
            break;
          case 'weekly':
            const week = getWeekNumber(date);
            periodKey = `${date.getFullYear()}-W${week}`;
            break;
          case 'monthly':
          default:
            periodKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            break;
        }
        
        if (!periodMap[periodKey]) {
          periodMap[periodKey] = 0;
        }
        periodMap[periodKey] += invoice.totalAmount || 0;
      }
    });

    return Object.entries(periodMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([period, revenue]) => ({
        period,
        revenue: Math.round(revenue)
      }));
  };

  const generatePatientGrowthData = (patients, period) => {
    const periodMap = {};
    
    patients.forEach(patient => {
      const date = new Date(patient.createdAt);
      let periodKey;
      
      switch (period) {
        case 'daily':
          periodKey = date.toISOString().split('T')[0];
          break;
        case 'weekly':
          const week = getWeekNumber(date);
          periodKey = `${date.getFullYear()}-W${week}`;
          break;
        case 'monthly':
        default:
          periodKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
          break;
      }
      
      if (!periodMap[periodKey]) {
        periodMap[periodKey] = 0;
      }
      periodMap[periodKey] += 1;
    });

    // Convert to cumulative growth
    let cumulative = 0;
    return Object.entries(periodMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([period, count]) => {
        cumulative += count;
        return {
          period,
          patients: cumulative
        };
      });
  };

  const generateDepartmentPerformance = (users, appointments) => {
    const departmentMap = {};
    
    appointments.forEach(appointment => {
      const doctor = users.find(u => u._id === appointment.doctor?._id);
      const department = doctor?.department || 'Unknown';
      
      if (!departmentMap[department]) {
        departmentMap[department] = { appointments: 0, completed: 0 };
      }
      
      departmentMap[department].appointments += 1;
      if (appointment.status === 'completed') {
        departmentMap[department].completed += 1;
      }
    });

    return Object.entries(departmentMap).map(([department, data]) => ({
      department,
      completionRate: Math.round((data.completed / data.appointments) * 100),
      appointments: data.appointments
    }));
  };

  const generateDailyAppointments = (appointments, period) => {
    const dailyMap = {};
    
    appointments.forEach(appointment => {
      const date = new Date(appointment.date).toISOString().split('T')[0];
      if (!dailyMap[date]) {
        dailyMap[date] = 0;
      }
      dailyMap[date] += 1;
    });

    return Object.entries(dailyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-30) // Last 30 days
      .map(([date, count]) => ({
        date,
        appointments: count
      }));
  };

  const generateTopDoctors = (users, appointments) => {
    const doctorMap = {};
    
    appointments.forEach(appointment => {
      const doctorId = appointment.doctor?._id;
      if (doctorId) {
        if (!doctorMap[doctorId]) {
          doctorMap[doctorId] = {
            appointments: 0,
            completed: 0,
            doctor: users.find(u => u._id === doctorId)
          };
        }
        doctorMap[doctorId].appointments += 1;
        if (appointment.status === 'completed') {
          doctorMap[doctorId].completed += 1;
        }
      }
    });

    return Object.values(doctorMap)
      .filter(data => data.doctor)
      .map(data => ({
        name: `${data.doctor.firstName} ${data.doctor.lastName}`,
        patients: data.appointments,
        specialization: data.doctor.specialization || 'General',
        satisfaction: `${Math.round((data.completed / data.appointments) * 100)}%`
      }))
      .sort((a, b) => b.patients - a.patients)
      .slice(0, 5);
  };

  const generateRevenueByDepartment = (users, invoices) => {
    const departmentMap = {};
    
    invoices.forEach(invoice => {
      if (invoice.status === 'paid') {
        // For simplicity, we'll use the doctor's department from the appointment
        // In a real app, you might want to store department directly in invoices
        const doctor = users.find(u => 
          u._id === invoice.appointment?.doctor?._id
        );
        const department = doctor?.department || 'General';
        
        if (!departmentMap[department]) {
          departmentMap[department] = {
            revenue: 0,
            patients: new Set()
          };
        }
        
        departmentMap[department].revenue += invoice.totalAmount || 0;
        if (invoice.patient?._id) {
          departmentMap[department].patients.add(invoice.patient._id);
        }
      }
    });

    return Object.entries(departmentMap).map(([department, data]) => ({
      name: department,
      revenue: data.revenue,
      patients: data.patients.size
    }))
    .sort((a, b) => b.revenue - a.revenue);
  };

  const generateRecentActivity = (appointments, invoices, patients) => {
    const activities = [];
    
    // Add appointment activities
    appointments.slice(-10).forEach(apt => {
      activities.push({
        action: `New appointment scheduled for ${apt.patient?.firstName} ${apt.patient?.lastName}`,
        time: formatTimeAgo(new Date(apt.createdAt)),
        type: 'info'
      });
    });
    
    // Add invoice activities
    invoices.filter(inv => inv.status === 'paid').slice(-5).forEach(inv => {
      activities.push({
        action: `Payment received for invoice ${inv.invoiceNumber}`,
        time: formatTimeAgo(new Date(inv.paymentDate || inv.updatedAt)),
        type: 'success'
      });
    });
    
    // Add patient activities
    patients.slice(-5).forEach(patient => {
      activities.push({
        action: `New patient registered: ${patient.firstName} ${patient.lastName}`,
        time: formatTimeAgo(new Date(patient.createdAt)),
        type: 'info'
      });
    });

    return activities
      .sort((a, b) => new Date(b.time) - new Date(a.time))
      .slice(0, 8);
  };

  // Utility functions
  const getWeekNumber = (date) => {
    const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
    const pastDaysOfYear = (date - firstDayOfYear) / 86400000;
    return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
  };

  const formatTimeAgo = (date) => {
    const now = new Date();
    const diffInSeconds = Math.floor((now - date) / 1000);
    
    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    return `${Math.floor(diffInSeconds / 86400)}d ago`;
  };

  return {
    ...data,
    loading,
    error,
    refetch: fetchReportsData
  };
};