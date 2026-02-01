// utils/dashboardData.js
// Fallback data generator for when APIs are not available
export const generateFallbackData = () => {
  const currentDate = new Date();
  
  // Generate last 7 days for charts
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - i);
    return {
      day: date.toLocaleDateString('en-US', { weekday: 'short' }),
      appointments: Math.floor(Math.random() * 20) + 5
    };
  }).reverse();

  // Generate last 6 months for revenue
  const last6Months = Array.from({ length: 6 }, (_, i) => {
    const date = new Date();
    date.setMonth(date.getMonth() - i);
    return {
      month: date.toLocaleDateString('en-US', { month: 'short' }),
      revenue: Math.floor(Math.random() * 50000) + 10000
    };
  }).reverse();

  // Sample departments
  const departments = [
    { name: 'Cardiology', value: 45000, appointments: 45, doctors: 5 },
    { name: 'Neurology', value: 38000, appointments: 38, doctors: 4 },
    { name: 'Pediatrics', value: 32000, appointments: 32, doctors: 3 },
    { name: 'Orthopedics', value: 28000, appointments: 28, doctors: 3 },
  ];

  // Patient demographics
  const patientDemographics = [
    { ageGroup: '0-18', value: 25 },
    { ageGroup: '19-35', value: 45 },
    { ageGroup: '36-50', value: 35 },
    { ageGroup: '51-65', value: 28 },
    { ageGroup: '65+', value: 22 },
  ];

  // Appointment status
  const appointmentStatusData = [
    { status: 'Scheduled', value: 15 },
    { status: 'Confirmed', value: 25 },
    { status: 'In Progress', value: 8 },
    { status: 'Completed', value: 42 },
    { status: 'Cancelled', value: 5 },
  ];

  // Today's appointments sample
  const todaysAppointments = [
    {
      _id: '1',
      patient: { firstName: 'John', lastName: 'Doe' },
      doctor: { firstName: 'Sarah', lastName: 'Smith' },
      time: '09:00 AM',
      date: currentDate.toISOString(),
      reason: 'Regular checkup',
      status: 'confirmed'
    },
    {
      _id: '2',
      patient: { firstName: 'Maria', lastName: 'Garcia' },
      doctor: { firstName: 'Mike', lastName: 'Johnson' },
      time: '10:30 AM',
      date: currentDate.toISOString(),
      reason: 'Follow-up consultation',
      status: 'scheduled'
    },
    {
      _id: '3',
      patient: { firstName: 'David', lastName: 'Brown' },
      doctor: { firstName: 'Lisa', lastName: 'Wang' },
      time: '02:15 PM',
      date: currentDate.toISOString(),
      reason: 'Emergency visit',
      status: 'in progress'
    }
  ];

  // Recent activities
  const recentActivities = [
    {
      user: 'Dr. Sarah Smith',
      role: 'doctor',
      details: 'Completed patient consultation',
      timestamp: new Date(Date.now() - 30 * 60000).toISOString()
    },
    {
      user: 'Admin System',
      role: 'system',
      details: 'New patient registration completed',
      timestamp: new Date(Date.now() - 45 * 60000).toISOString()
    },
    {
      user: 'Maria Garcia',
      role: 'patient',
      details: 'Appointment scheduled for tomorrow',
      timestamp: new Date(Date.now() - 60 * 60000).toISOString()
    }
  ];

  return {
    stats: {
      totalPatients: 155,
      totalRevenue: 245000,
      monthlyRevenue: 45000,
      totalAppointments: 95
    },
    appointmentData: last7Days,
    revenueData: last6Months,
    recentAppointments: todaysAppointments,
    systemOverview: {
      totalUsers: 28,
      activeUsers: 24,
      recentRegistrations: 8,
      systemHealth: 'operational'
    },
    recentActivities,
    departmentData: departments,
    patientDemographics,
    appointmentStatusData,
    totalDoctors: 15,
    totalAppointments: 95,
    totalDepartments: departments.length
  };
};