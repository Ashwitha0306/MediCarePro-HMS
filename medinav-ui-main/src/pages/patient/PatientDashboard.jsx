import React, { useState, useEffect } from 'react';
import { Calendar, FileText, User, Clock, ArrowRight, LogIn } from 'lucide-react';
import StatCard from '@/components/ui/StatCard';
import DataTable from '@/components/ui/DataTable';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

// Enhanced API service with better patient data handling
const apiService = {
  async request(method, url, data = null) {
    try {
      // Try multiple token locations
      const token = 
        localStorage.getItem('token') ||
        localStorage.getItem('patientToken') ||
        sessionStorage.getItem('token') ||
        sessionStorage.getItem('patientToken');

      const headers = {
        'Content-Type': 'application/json',
      };
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const config = {
        method,
        headers,
      };

      if (data && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
        config.body = JSON.stringify(data);
      }

      console.log(`🚀 ${method} ${url}`, { hasToken: !!token });
      const response = await fetch(`http://localhost:3001${url}`, config);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const result = await response.json();
      console.log(`✅ ${method} ${url}`, result);
      return result;
    } catch (error) {
      console.error(`❌ ${method} ${url} error:`, error);
      throw error;
    }
  },

  get(url) {
    return this.request('GET', url);
  },
};

// Enhanced patient data retrieval
const getCurrentPatient = () => {
  try {
    console.log('🔍 Searching for patient data in storage...');
    
    // Check all possible storage locations and keys
    const storageKeys = [
      'patient', 'user', 'currentPatient', 'currentUser',
      'medinav_patient', 'medinav_user'
    ];

    const tokenKeys = [
      'token', 'patientToken', 'authToken', 'accessToken',
      'medinav_token', 'medinav_patientToken'
    ];

    let patientData = null;
    let token = null;

    // Search in localStorage first
    for (const key of storageKeys) {
      const data = localStorage.getItem(key);
      if (data) {
        console.log(`📁 Found patient data in localStorage.${key}`);
        patientData = data;
        break;
      }
    }

    // Search in sessionStorage
    if (!patientData) {
      for (const key of storageKeys) {
        const data = sessionStorage.getItem(key);
        if (data) {
          console.log(`📁 Found patient data in sessionStorage.${key}`);
          patientData = data;
          break;
        }
      }
    }

    // Search for token
    for (const key of tokenKeys) {
      const t = localStorage.getItem(key) || sessionStorage.getItem(key);
      if (t) {
        console.log(`🔑 Found token in ${key}`);
        token = t;
        break;
      }
    }

    if (patientData && token) {
      const patient = JSON.parse(patientData);
      console.log('✅ Patient authenticated:', { 
        id: patient.id || patient._id, 
        name: `${patient.firstName} ${patient.lastName}`,
        email: patient.email 
      });
      return patient;
    }

    // If we have patient data but no token, try to find the patient by email
    if (patientData && !token) {
      console.log('⚠️ Patient data found but no token. Checking for active session...');
      const patient = JSON.parse(patientData);
      
      // Check if we can make an API call without token (some endpoints might work)
      // This is a fallback for development
      if (patient.id || patient._id) {
        console.log('🔄 Using patient ID for data fetching:', patient.id || patient._id);
        return patient;
      }
    }

  } catch (error) {
    console.error('❌ Error parsing patient data:', error);
  }
  
  console.log('❌ No patient data found in any storage location');
  return null;
};

// Function to manually set patient data (for testing)
const setPatientDataForTesting = () => {
  const testPatient = {
    id: '68e7565cd262b316ac61cdd6',
    _id: '68e7565cd262b316ac61cdd6',
    firstName: 'Robert',
    lastName: 'Davis',
    email: 'robert.davis@email.com',
    phoneNumber: '+1234567890',
    role: 'patient'
  };
  
  localStorage.setItem('patient', JSON.stringify(testPatient));
  localStorage.setItem('token', 'test-token-' + Date.now());
  console.log('🧪 Test patient data set:', testPatient);
  return testPatient;
};

const PatientDashboard = () => {
  const [stats, setStats] = useState([]);
  const [upcomingAppointments, setUpcomingAppointments] = useState([]);
  const [recentVisits, setRecentVisits] = useState([]);
  const [patientData, setPatientData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [usingFallback, setUsingFallback] = useState(false);
  
  const navigate = useNavigate();

  useEffect(() => {
    initializeDashboard();
  }, []);

  const initializeDashboard = async () => {
    let patient = getCurrentPatient();
    
    if (!patient) {
      console.log('🔄 No patient found in storage, checking if we can fetch patient data...');
      
      // Try to fetch patient data directly from API
      try {
        // This is a fallback - try to get patients and use the first one
        const patientsResponse = await apiService.get('/api/patients');
        if (patientsResponse.patients && patientsResponse.patients.length > 0) {
          patient = patientsResponse.patients[0];
          console.log('🎯 Using first patient from API:', patient);
          setUsingFallback(true);
        }
      } catch (apiError) {
        console.log('❌ Could not fetch patient data from API');
      }
    }

    if (patient) {
      await fetchDashboardData(patient);
    } else {
      setLoading(false);
      setError('Please log in to view your dashboard. No patient data found.');
    }
  };

  const fetchDashboardData = async (patient) => {
    try {
      setLoading(true);
      setError(null);
      
      const patientId = patient.id || patient._id;
      console.log('🔄 Fetching dashboard data for patient:', patientId);

      // Set patient data
      setPatientData(patient);

      // Fetch appointments
      console.log('📅 Fetching appointments...');
      const appointmentsResponse = await apiService.get('/api/appointments');
      console.log('📅 Appointments found:', appointmentsResponse.appointments?.length || 0);
      
      // Filter appointments for current patient
      const patientAppointments = appointmentsResponse.appointments?.filter(apt => {
        const aptPatientId = apt.patient?.id || apt.patient?._id;
        const matches = aptPatientId === patientId;
        if (matches) {
          console.log('✅ Appointment matches patient:', { 
            id: apt.id, 
            date: apt.date, 
            doctor: apt.doctor ? `${apt.doctor.firstName} ${apt.doctor.lastName}` : 'Unknown' 
          });
        }
        return matches;
      }) || [];

      console.log('👤 Filtered patient appointments:', patientAppointments.length);

      // Process data for dashboard
      processDashboardData(patientAppointments);
      
    } catch (error) {
      console.error('❌ Error fetching dashboard data:', error);
      setError(`Failed to load dashboard data: ${error.message}. Please try logging in again.`);
    } finally {
      setLoading(false);
    }
  };

  const processDashboardData = (appointments) => {
    const now = new Date();
    
    // Filter upcoming appointments (today and future)
    const upcoming = appointments
      .filter(apt => {
        try {
          const appointmentDate = new Date(apt.date);
          return appointmentDate >= now && apt.status !== 'cancelled';
        } catch {
          return false;
        }
      })
      .sort((a, b) => new Date(a.date) - new Date(b.date));

    // Filter recent visits (completed appointments or past appointments)
    const recent = appointments
      .filter(apt => {
        try {
          const appointmentDate = new Date(apt.date);
          return appointmentDate < now || apt.status === 'completed';
        } catch {
          return false;
        }
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 5);

    // Calculate stats
    const totalAppointments = appointments.length;
    const completedVisits = appointments.filter(apt => 
      apt.status === 'completed' || new Date(apt.date) < new Date()
    ).length;
    
    const upcomingCount = upcoming.length;
    const nextAppointment = upcomingCount > 0 ? upcoming[0] : null;

    // Update stats
    setStats([
      {
        title: 'Upcoming Appointments',
        value: upcomingCount.toString(),
        icon: Calendar,
        color: 'primary',
        description: 'Scheduled visits'
      },
      {
        title: 'Completed Visits',
        value: completedVisits.toString(),
        icon: User,
        color: 'success',
        description: 'Past appointments'
      },
      {
        title: 'Total Appointments',
        value: totalAppointments.toString(),
        icon: FileText,
        color: 'secondary',
        description: 'All time visits'
      },
      {
        title: 'Next Appointment',
        value: nextAppointment ? 'Scheduled' : 'None',
        icon: Clock,
        color: 'warning',
        description: nextAppointment ? 
          `${formatDate(nextAppointment.date)} at ${formatTime(nextAppointment.time)}` : 
          'No upcoming visits'
      },
    ]);

    // Format upcoming appointments
    setUpcomingAppointments(upcoming.map(apt => ({
      id: apt.id || apt._id,
      date: apt.date,
      time: apt.time,
      doctor: formatDoctorName(apt.doctor),
      specialization: apt.doctor?.specialization || 'General',
      type: apt.type || 'consultation',
      status: apt.status || 'scheduled',
      location: apt.doctor?.department || 'Main Building',
      formattedDate: formatDate(apt.date),
      formattedTime: formatTime(apt.time)
    })));

    // Format recent visits
    setRecentVisits(recent.map(visit => ({
      id: visit.id || visit._id,
      date: visit.date,
      doctor: formatDoctorName(visit.doctor),
      reason: visit.reason || 'Checkup',
      diagnosis: visit.diagnosis || 'Not specified',
      status: visit.status || 'completed',
      formattedDate: formatDate(visit.date),
      formattedTime: formatTime(visit.time)
    })));
  };

  // Helper functions
  const formatDoctorName = (doctor) => {
    if (!doctor) return 'Unknown Doctor';
    const firstName = doctor.firstName || '';
    const lastName = doctor.lastName || '';
    return `${firstName} ${lastName}`.trim() || 'Unknown Doctor';
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return 'Invalid Date';
    }
  };

  const formatTime = (timeString) => {
    if (!timeString) return 'N/A';
    
    if (timeString.includes('AM') || timeString.includes('PM')) {
      return timeString;
    }
    
    try {
      const [hours, minutes] = timeString.split(':');
      const hour = parseInt(hours, 10);
      const ampm = hour >= 12 ? 'PM' : 'AM';
      const twelveHour = hour % 12 || 12;
      return `${twelveHour}:${minutes || '00'} ${ampm}`;
    } catch {
      return timeString;
    }
  };

  // Table columns
  const appointmentColumns = [
    { 
      key: 'formattedDate', 
      header: 'Date'
    },
    { 
      key: 'formattedTime', 
      header: 'Time'
    },
    { key: 'doctor', header: 'Doctor' },
    { key: 'specialization', header: 'Department' },
    { 
      key: 'type', 
      header: 'Type',
      render: (value) => value ? value.charAt(0).toUpperCase() + value.slice(1).replace('-', ' ') : 'Consultation'
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
          value === 'confirmed' || value === 'scheduled' ? 
            'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' :
          value === 'in progress' ? 
            'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300' :
          value === 'cancelled' ? 
            'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300' :
            'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
        }`}>
          {value ? value.charAt(0).toUpperCase() + value.slice(1) : 'Scheduled'}
        </span>
      )
    },
  ];

  const visitColumns = [
    { 
      key: 'formattedDate', 
      header: 'Date'
    },
    { key: 'doctor', header: 'Doctor' },
    { 
      key: 'reason', 
      header: 'Reason',
      render: (value) => value || 'Routine Checkup'
    },
    { 
      key: 'diagnosis', 
      header: 'Diagnosis',
      render: (value) => value && value !== 'Not specified' ? value : 'Not specified'
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
          value === 'completed' ? 
            'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' :
            'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
        }`}>
          {value ? value.charAt(0).toUpperCase() + value.slice(1) : 'Completed'}
        </span>
      )
    },
  ];

  // Navigation handlers
  const handleBookAppointment = () => {
    navigate('/book-appointment');
  };

  const handleViewMyAppointments = () => {
    navigate('/my-appointments');
  };

  const handleLoginRedirect = () => {
    navigate('/login');
  };

  const handleRetry = () => {
    initializeDashboard();
  };

  const handleUseTestData = () => {
    console.log('🧪 Using test patient data');
    const testPatient = setPatientDataForTesting();
    setPatientData(testPatient);
    setUsingFallback(true);
    fetchDashboardData(testPatient);
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 flex items-center justify-center min-h-96">
        <div className="text-center max-w-md">
          <div className="text-destructive text-4xl mb-4">⚠️</div>
          <h3 className="text-lg font-semibold text-foreground mb-2">Authentication Required</h3>
          <p className="text-muted-foreground mb-4">{error}</p>
          <div className="space-y-3">
            <Button onClick={handleLoginRedirect} className="w-full">
              <LogIn className="h-4 w-4 mr-2" />
              Go to Login
            </Button>
            <Button onClick={handleUseTestData} variant="outline" className="w-full">
              Use Test Data (Development)
            </Button>
            <Button onClick={handleRetry} variant="ghost" className="w-full">
              Try Again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Fallback Mode Banner */}
      {usingFallback && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 dark:bg-yellow-900/20 dark:border-yellow-800">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <span className="text-yellow-600">🔧</span>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-yellow-800 dark:text-yellow-300">
                Development Mode
              </h3>
              <div className="mt-1 text-sm text-yellow-700 dark:text-yellow-400">
                <p>Using fallback data. Please log in for full functionality.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Welcome back, {patientData?.firstName || 'Patient'}!
          </h1>
          <p className="text-muted-foreground">Manage your appointments and medical information</p>
        </div>
        <Button 
          onClick={handleBookAppointment}
          className="bg-primary hover:bg-primary/90"
        >
          <Calendar className="h-4 w-4 mr-2" />
          Book Appointment
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <StatCard 
            key={index} 
            title={stat.title}
            value={stat.value}
            icon={stat.icon}
            color={stat.color}
            description={stat.description}
          />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Appointments */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-foreground">Upcoming Appointments</h2>
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-primary flex items-center"
              onClick={handleViewMyAppointments}
            >
              View All
              <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
          {upcomingAppointments.length > 0 ? (
            <div className="border rounded-lg bg-card">
              <DataTable
                data={upcomingAppointments}
                columns={appointmentColumns}
                searchPlaceholder="Search appointments..."
                compact={true}
              />
            </div>
          ) : (
            <div className="text-center py-8 border-2 border-dashed rounded-lg bg-muted/20">
              <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground mb-2">No upcoming appointments</p>
              <Button 
                onClick={handleBookAppointment}
                variant="outline"
              >
                Book Your First Appointment
              </Button>
            </div>
          )}
        </div>

        {/* Recent Visits */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-foreground">Recent Visits</h2>
            <Button 
              variant="ghost" 
              size="sm" 
              className="text-primary flex items-center"
            >
              View History
              <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
          {recentVisits.length > 0 ? (
            <div className="border rounded-lg bg-card">
              <DataTable
                data={recentVisits}
                columns={visitColumns}
                searchPlaceholder="Search visits..."
                compact={true}
              />
            </div>
          ) : (
            <div className="text-center py-8 border-2 border-dashed rounded-lg bg-muted/20">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No recent visits found</p>
            </div>
          )}
        </div>
      </div>

      {/* Patient Information */}
      {patientData && (
        <div className="border rounded-lg p-6 bg-card">
          <h3 className="text-lg font-semibold mb-4 text-foreground">Your Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Full Name</p>
              <p className="font-medium text-foreground">{patientData.firstName} {patientData.lastName}</p>
            </div>
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Email</p>
              <p className="font-medium text-foreground">{patientData.email}</p>
            </div>
            {patientData.phoneNumber && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Phone</p>
                <p className="font-medium text-foreground">{patientData.phoneNumber}</p>
              </div>
            )}
            {patientData.bloodGroup && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Blood Group</p>
                <p className="font-medium text-foreground">{patientData.bloodGroup}</p>
              </div>
            )}
            {patientData.age && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Age</p>
                <p className="font-medium text-foreground">{patientData.age}</p>
              </div>
            )}
            {patientData.gender && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Gender</p>
                <p className="font-medium text-foreground">{patientData.gender}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div className="border rounded-lg p-6 bg-card">
        <h3 className="text-lg font-semibold mb-4 text-foreground">Quick Actions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Button 
            variant="outline" 
            className="h-16 flex items-center justify-start p-4 hover:bg-accent"
            onClick={handleBookAppointment}
          >
            <Calendar className="h-5 w-5 mr-3 text-primary" />
            <div className="text-left">
              <div className="font-medium text-foreground">Book Appointment</div>
              <div className="text-sm text-muted-foreground">Schedule a new visit</div>
            </div>
          </Button>
          <Button 
            variant="outline" 
            className="h-16 flex items-center justify-start p-4 hover:bg-accent"
            onClick={handleViewMyAppointments}
          >
            <FileText className="h-5 w-5 mr-3 text-primary" />
            <div className="text-left">
              <div className="font-medium text-foreground">My Appointments</div>
              <div className="text-sm text-muted-foreground">View all appointments</div>
            </div>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default PatientDashboard;