// Custom Hook for Dashboard Data
const useDashboardData = () => {
  const [stats, setStats] = useState(null);
  const [appointmentData, setAppointmentData] = useState([]);
  const [revenueData, setRevenueData] = useState([]);
  const [recentAppointments, setRecentAppointments] = useState([]);
  const [systemOverview, setSystemOverview] = useState(null);
  const [recentActivities, setRecentActivities] = useState([]);
  const [departmentData, setDepartmentData] = useState([]);
  const [patientDemographics, setPatientDemographics] = useState([]);
  const [appointmentStatusData, setAppointmentStatusData] = useState([]);
  const [totalDoctors, setTotalDoctors] = useState(0);
  const [totalAppointments, setTotalAppointments] = useState(0);
  const [totalDepartments, setTotalDepartments] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Helper function to filter today's appointments
  const getTodayAppointments = (appointments = []) => {
    const today = new Date().toISOString().split('T')[0];
    return appointments.filter(apt => {
      const appointmentDate = new Date(apt.date || apt.appointmentDate || apt.createdAt).toISOString().split('T')[0];
      return appointmentDate === today;
    });
  };

  // Helper function to extract unique departments from users
  const getUniqueDepartments = (users = []) => {
    const departments = new Set();
    users.forEach(user => {
      if (user.department && user.department.trim() !== '') {
        departments.add(user.department);
      }
    });
    return Array.from(departments);
  };

  // Safe data extraction function
  const extractArrayData = (response) => {
    if (!response) return [];
    if (Array.isArray(response)) return response;
    if (Array.isArray(response.data)) return response.data;
    if (response.success && Array.isArray(response.data)) return response.data;
    if (response.appointments) return response.appointments;
    if (response.patients) return response.patients;
    if (response.users) return response.users;
    if (response.invoices) return response.invoices;
    return [];
  };

  const fetchAllData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch all data from your backend APIs
      const [
        usersResponse,
        patientsResponse,
        appointmentsResponse,
        invoicesResponse,
        invoiceStatsResponse
      ] = await Promise.allSettled([
        apiService.getUsers({ limit: 1000 }),
        apiService.getPatients({ limit: 1000 }),
        apiService.getAppointments({ limit: 1000 }),
        apiService.getInvoices({ limit: 1000 }),
        apiService.getInvoiceStats()
      ]);

      // Handle responses with Promise.allSettled to prevent one failure from breaking everything
      const users = usersResponse.status === 'fulfilled' ? extractArrayData(usersResponse.value) : [];
      const patients = patientsResponse.status === 'fulfilled' ? extractArrayData(patientsResponse.value) : [];
      const appointments = appointmentsResponse.status === 'fulfilled' ? extractArrayData(appointmentsResponse.value) : [];
      const invoices = invoicesResponse.status === 'fulfilled' ? extractArrayData(invoicesResponse.value) : [];
      const invoiceStats = invoiceStatsResponse.status === 'fulfilled' ? invoiceStatsResponse.value : {};

      // Calculate core statistics
      const totalPatients = patients.length;
      const totalRevenue = invoiceStats?.totalRevenue || invoiceStats?.total || 0;
      const monthlyRevenue = invoiceStats?.paidRevenue || invoiceStats?.monthly || 0;
      
      // Calculate doctors count
      const doctors = users.filter(user => 
        user.role === 'doctor' || user.role?.toLowerCase().includes('doctor')
      );
      const totalDoctorsCount = doctors.length;
      
      // Get today's appointments
      const todaysAppointments = getTodayAppointments(appointments);
      
      // Calculate departments
      const uniqueDepartments = getUniqueDepartments(users);
      
      // Set core stats
      setStats({
        totalPatients,
        totalRevenue,
        monthlyRevenue,
        totalAppointments: appointments.length
      });
      
      setTotalDoctors(totalDoctorsCount);
      setTotalAppointments(appointments.length);
      setTotalDepartments(uniqueDepartments.length);
      setRecentAppointments(todaysAppointments);

      // Generate chart data from real data
      generateChartData(users, patients, appointments, invoices);
      
      // Set system overview
      setSystemOverview({
        totalUsers: users.length,
        activeUsers: users.filter(user => user.isActive !== false).length,
        recentRegistrations: patients.filter(patient => {
          const weekAgo = new Date();
          weekAgo.setDate(weekAgo.getDate() - 7);
          return new Date(patient.createdAt || patient.created) > weekAgo;
        }).length,
        systemHealth: 'operational'
      });

      // Generate recent activities
      generateRecentActivities(users, appointments, invoices);

    } catch (err) {
      console.error('❌ Error fetching dashboard data:', err);
      const apiError = handleApiError(err);
      setError(apiError.message || 'Failed to load dashboard data. Please check your backend connection.');
    } finally {
      setLoading(false);
    }
  };

  const generateChartData = (users, patients, appointments, invoices) => {
    // Appointment trends (last 7 days)
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - i);
      return date.toISOString().split('T')[0];
    }).reverse();

    const appointmentTrends = last7Days.map(date => {
      const dayAppointments = appointments.filter(apt => {
        const aptDate = new Date(apt.date || apt.appointmentDate || apt.createdAt);
        return aptDate.toISOString().split('T')[0] === date;
      });
      return {
        day: new Date(date).toLocaleDateString('en-US', { weekday: 'short' }),
        appointments: dayAppointments.length
      };
    });
    setAppointmentData(appointmentTrends);

    // Revenue data (monthly)
    const monthlyRevenueData = Array.from({ length: 6 }, (_, i) => {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const month = date.toLocaleDateString('en-US', { month: 'short' });
      
      const monthInvoices = invoices.filter(inv => {
        const invDate = new Date(inv.createdAt || inv.created);
        return invDate.getMonth() === date.getMonth() && 
               invDate.getFullYear() === date.getFullYear();
      });
      
      const revenue = monthInvoices.reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0);
      
      return {
        month,
        revenue
      };
    }).reverse();
    setRevenueData(monthlyRevenueData);

    // Department performance
    const departmentStats = getUniqueDepartments(users).map(dept => {
      const deptDoctors = users.filter(user => user.department === dept);
      const deptAppointments = appointments.filter(apt => 
        deptDoctors.some(doctor => doctor._id === apt.doctor || doctor.id === apt.doctorId)
      );
      const deptRevenue = invoices.filter(inv => 
        deptAppointments.some(apt => apt._id === inv.appointment || apt.id === inv.appointmentId)
      ).reduce((sum, inv) => sum + (inv.totalAmount || inv.amount || 0), 0);
      
      return {
        name: dept,
        value: deptRevenue,
        appointments: deptAppointments.length,
        doctors: deptDoctors.length
      };
    });
    setDepartmentData(departmentStats);

    // Patient demographics (age groups)
    const ageGroups = { '0-18': 0, '19-35': 0, '36-50': 0, '51-65': 0, '65+': 0 };
    patients.forEach(patient => {
      const age = patient.age || 0;
      if (age <= 18) ageGroups['0-18']++;
      else if (age <= 35) ageGroups['19-35']++;
      else if (age <= 50) ageGroups['36-50']++;
      else if (age <= 65) ageGroups['51-65']++;
      else ageGroups['65+']++;
    });
    
    const demographics = Object.entries(ageGroups).map(([ageGroup, count]) => ({
      ageGroup,
      value: count
    }));
    setPatientDemographics(demographics);

    // Appointment status distribution
    const statusCount = { scheduled: 0, confirmed: 0, completed: 0, cancelled: 0, 'in progress': 0 };
    appointments.forEach(apt => {
      const status = (apt.status?.toLowerCase() || 'scheduled').replace(' ', '');
      if (statusCount[status] !== undefined) {
        statusCount[status]++;
      }
    });
    
    const statusData = Object.entries(statusCount)
      .filter(([_, count]) => count > 0)
      .map(([status, count]) => ({
        status: status.charAt(0).toUpperCase() + status.slice(1),
        value: count
      }));
    setAppointmentStatusData(statusData);
  };

  const generateRecentActivities = (users, appointments, invoices) => {
    const activities = [];
    
    // Recent appointments
    const recentApps = appointments
      .slice(-5)
      .map(apt => ({
        user: apt.patient?.firstName ? `${apt.patient.firstName} ${apt.patient.lastName}` : 
              apt.patientName || 'Patient',
        role: 'patient',
        details: `New appointment scheduled with Dr. ${apt.doctor?.firstName || apt.doctorName || 'Unknown'}`,
        timestamp: apt.createdAt || apt.created
      }));
    
    // Recent invoices
    const recentInvs = invoices
      .slice(-3)
      .map(inv => ({
        user: inv.patientName || 'Patient',
        role: 'billing',
        details: `New invoice generated - ₹${inv.totalAmount || inv.amount || 0}`,
        timestamp: inv.createdAt || inv.created
      }));
    
    // Recent user registrations
    const recentUsers = users
      .slice(-2)
      .map(user => ({
        user: `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'New User',
        role: user.role || 'user',
        details: `New ${user.role || 'user'} registered in system`,
        timestamp: user.createdAt || user.created
      }));
    
    activities.push(...recentApps, ...recentInvs, ...recentUsers);
    activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    setRecentActivities(activities.slice(0, 8));
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Ensure we always return an object with all expected properties
  return {
    stats: stats || {
      totalPatients: 0,
      totalRevenue: 0,
      monthlyRevenue: 0,
      totalAppointments: 0
    },
    appointmentData: appointmentData || [],
    revenueData: revenueData || [],
    recentAppointments: recentAppointments || [],
    systemOverview: systemOverview || {
      totalUsers: 0,
      activeUsers: 0,
      recentRegistrations: 0,
      systemHealth: 'loading'
    },
    recentActivities: recentActivities || [],
    departmentData: departmentData || [],
    patientDemographics: patientDemographics || [],
    appointmentStatusData: appointmentStatusData || [],
    totalDoctors: totalDoctors || 0,
    totalAppointments: totalAppointments || 0,
    totalDepartments: totalDepartments || 0,
    loading,
    error,
    refetch: fetchAllData
  };
};