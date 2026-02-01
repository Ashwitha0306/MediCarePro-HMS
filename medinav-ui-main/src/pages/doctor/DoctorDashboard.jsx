// src/pages/doctor/DoctorDashboard.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Users, Clock, CheckCircle, AlertCircle, Eye, FileText, DollarSign, ChevronLeft, ChevronRight, List } from 'lucide-react';
import StatCard from '@/components/ui/StatCard';
import DataTable from '@/components/ui/DataTable';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useAuth } from '@/contexts/AuthContext';
import { appointmentsAPI, patientsAPI, invoicesAPI, usersAPI } from '@/utils/api';

const DoctorDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState([
    {
      title: 'Today\'s Appointments',
      value: '0',
      icon: Calendar,
      color: 'primary'
    },
    {
      title: 'Patients Treated',
      value: '0',
      icon: Users,
      color: 'success'
    },
    {
      title: 'Pending Cases',
      value: '0',
      icon: Clock,
      color: 'warning'
    },
    {
      title: 'Completed Today',
      value: '0',
      icon: CheckCircle,
      color: 'secondary'
    },
  ]);
  const [todayAppointments, setTodayAppointments] = useState([]);
  const [upcomingTasks, setUpcomingTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Get today's date in the required format
      const today = new Date();
      const todayStart = new Date(today);
      todayStart.setHours(0, 0, 0, 0);
      
      const todayEnd = new Date(today);
      todayEnd.setHours(23, 59, 59, 999);

      // Fetch appointments for the current doctor
      const appointmentsResponse = await appointmentsAPI.getAppointments({
        page: 1,
        limit: 100,
        status: 'all'
      });

      console.log('📋 Appointments API Response:', appointmentsResponse);

      const appointments = appointmentsResponse.data?.appointments || appointmentsResponse.appointments || [];
      
      // Filter appointments for current doctor and today
      const doctorAppointments = appointments.filter(apt => 
        apt.doctor && apt.doctor._id === user._id
      );

      console.log('👨‍⚕️ Doctor Appointments:', doctorAppointments);

      const todayDoctorAppointments = doctorAppointments.filter(apt => {
        if (!apt.date) return false;
        const appointmentDate = new Date(apt.date);
        return appointmentDate >= todayStart && appointmentDate <= todayEnd;
      });

      console.log('📅 Today\'s Appointments:', todayDoctorAppointments);

      // Calculate stats
      const todayCount = todayDoctorAppointments.length;
      const completedToday = todayDoctorAppointments.filter(apt => 
        apt.status === 'completed'
      ).length;
      const pendingCases = todayDoctorAppointments.filter(apt => 
        ['scheduled', 'confirmed', 'in progress'].includes(apt.status)
      ).length;

      // Update stats
      setStats([
        {
          title: 'Today\'s Appointments',
          value: todayCount.toString(),
          icon: Calendar,
          color: 'primary'
        },
        {
          title: 'Patients Treated',
          value: completedToday.toString(),
          icon: Users,
          color: 'success'
        },
        {
          title: 'Pending Cases',
          value: pendingCases.toString(),
          icon: Clock,
          color: 'warning'
        },
        {
          title: 'Completed Today',
          value: completedToday.toString(),
          icon: CheckCircle,
          color: 'secondary'
        },
      ]);

      // Format today's appointments for display
      const formattedAppointments = todayDoctorAppointments.map(apt => ({
        id: apt._id,
        time: apt.formattedTime || formatTime(apt.time),
        patient: apt.patient ? `${apt.patient.firstName} ${apt.patient.lastName}` : 'Unknown Patient',
        age: apt.patient?.age || 'N/A',
        phone: apt.patient?.phoneNumber || 'N/A',
        reason: apt.reason || 'Consultation',
        status: apt.status,
        priority: apt.priority || 'normal',
        originalData: apt
      }));

      setTodayAppointments(formattedAppointments);

      // Generate tasks from pending appointments
      const tasks = todayDoctorAppointments
        .filter(apt => ['scheduled', 'confirmed'].includes(apt.status))
        .map(apt => ({
          task: `Appointment with ${apt.patient ? `${apt.patient.firstName} ${apt.patient.lastName}` : 'Patient'}`,
          time: apt.formattedTime || formatTime(apt.time),
          priority: apt.priority === 'high' ? 'High' : 'Medium',
          appointmentId: apt._id
        }));

      setUpcomingTasks(tasks);

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (timeString) => {
    if (!timeString) return 'Unknown Time';
    
    if (timeString.includes('AM') || timeString.includes('PM')) {
      return timeString;
    }
    
    // Convert 24h format to 12h format
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const twelveHour = hour % 12 || 12;
    return `${twelveHour}:${minutes} ${ampm}`;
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

  const getStatusColor = (status) => {
    const colorMap = {
      'scheduled': 'bg-blue-100 text-blue-800',
      'confirmed': 'bg-green-100 text-green-800',
      'in progress': 'bg-yellow-100 text-yellow-800',
      'completed': 'bg-gray-100 text-gray-800',
      'cancelled': 'bg-red-100 text-red-800'
    };
    return colorMap[status] || 'bg-gray-100 text-gray-800';
  };

  // Navigation handlers
  const navigateToAppointments = () => {
    navigate('/doctor/appointments');
  };

  const navigateToCaseSheets = () => {
    navigate('/doctor/case-sheets');
  };

  const navigateToPatientHistory = () => {
    navigate('/doctor/patient-history');
  };

  const handleViewAppointment = (appointmentId) => {
    navigate(`/doctor/appointments?view=${appointmentId}`);
  };

  const handleStartAppointment = (appointmentId) => {
    navigate(`/doctor/appointments?action=start&id=${appointmentId}`);
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading dashboard data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Welcome, Dr. {user?.firstName} {user?.lastName}
          </h1>
          <p className="text-muted-foreground">Manage your appointments and patient care</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <Button 
            className="bg-primary hover:bg-primary-dark"
            onClick={navigateToAppointments}
          >
            <Calendar className="h-4 w-4 mr-2" />
            View All Appointments
          </Button>
          <Button 
            variant="outline"
            onClick={fetchDashboardData}
          >
            Refresh Data
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <StatCard key={index} {...stat} />
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left Column - Main Content */}
        <div className="xl:col-span-2 space-y-6">
          {/* Today's Appointments Component */}
          <TodaysAppointments 
            appointments={todayAppointments}
            onViewAppointment={handleViewAppointment}
            onStatusChange={fetchDashboardData}
            doctorId={user?._id}
          />

          {/* Patient Invoices Component */}
          <PatientInvoices doctorId={user?._id} />
        </div>

        {/* Right Column - Sidebar */}
        <div className="space-y-6">
          {/* Tasks & Reminders */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-warning" />
                Today's Schedule
              </CardTitle>
              <CardDescription>
                Your upcoming appointments and tasks
              </CardDescription>
            </CardHeader>
            <CardContent>
              {upcomingTasks.length > 0 ? (
                <div className="space-y-3">
                  {upcomingTasks.map((task, index) => (
                    <div 
                      key={index} 
                      className="p-3 bg-accent/50 rounded-lg border-l-4 border-warning cursor-pointer hover:bg-accent/70 transition-colors"
                      onClick={() => handleViewAppointment(task.appointmentId)}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          task.priority === 'High' ? 'bg-destructive/20 text-destructive' :
                          task.priority === 'Medium' ? 'bg-warning/20 text-warning' :
                          'bg-muted text-muted-foreground'
                        }`}>
                          {task.priority}
                        </span>
                        <span className="text-xs text-muted-foreground">{task.time}</span>
                      </div>
                      <p className="text-sm text-foreground">{task.task}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4">
                  <CheckCircle className="h-8 w-8 text-success mx-auto mb-2" />
                  <p className="text-muted-foreground">No pending tasks for today</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>
                Frequently used features
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-3">
                <Button 
                  variant="outline" 
                  className="w-full justify-start h-12"
                  onClick={navigateToAppointments}
                >
                  <Calendar className="h-4 w-4 mr-3" />
                  <div className="text-left">
                    <div className="font-medium">Manage Appointments</div>
                    <div className="text-xs text-muted-foreground">View and manage schedule</div>
                  </div>
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full justify-start h-12"
                  onClick={navigateToCaseSheets}
                >
                  <Users className="h-4 w-4 mr-3" />
                  <div className="text-left">
                    <div className="font-medium">Case Sheets</div>
                    <div className="text-xs text-muted-foreground">Patient records</div>
                  </div>
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full justify-start h-12"
                  onClick={navigateToPatientHistory}
                >
                  <CheckCircle className="h-4 w-4 mr-3" />
                  <div className="text-left">
                    <div className="font-medium">Patient History</div>
                    <div className="text-xs text-muted-foreground">Medical history</div>
                  </div>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

// Today's Appointments Component with Pagination
const TodaysAppointments = ({ appointments, onViewAppointment, onStatusChange, doctorId }) => {
  const [loading, setLoading] = useState(false);
  const [updatingAppointment, setUpdatingAppointment] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [viewAll, setViewAll] = useState(false);
  const itemsPerPage = 5;

  // Calculate pagination
  const totalPages = Math.ceil(appointments.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const displayedAppointments = viewAll 
    ? appointments 
    : appointments.slice(startIndex, endIndex);

  const handleStatusChange = async (appointmentId, newStatus) => {
    try {
      setLoading(true);
      setUpdatingAppointment(appointmentId);
      
      console.log(`🔄 Updating appointment ${appointmentId} to status: ${newStatus}`);
      
      // Use PUT request to update the appointment
      const response = await appointmentsAPI.updateAppointment(appointmentId, { status: newStatus });
      
      console.log('✅ Appointment update response:', response);
      
      // Show success message
      alert(`Appointment status updated to ${formatStatus(newStatus)} successfully!`);
      
      // Refresh the data to ensure all users see the updated status
      if (onStatusChange) {
        await onStatusChange();
      }
      
    } catch (error) {
      console.error('❌ Error updating appointment status:', error);
      alert(`Failed to update appointment status: ${error.response?.data?.error || error.message}`);
    } finally {
      setLoading(false);
      setUpdatingAppointment(null);
    }
  };

  const getStatusOptions = (currentStatus) => {
    const statusFlow = {
      'scheduled': ['confirmed', 'cancelled'],
      'confirmed': ['in progress', 'cancelled'],
      'in progress': ['completed', 'cancelled'],
      'completed': ['scheduled'],
      'cancelled': ['scheduled']
    };
    return statusFlow[currentStatus] || [];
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

  const getStatusColor = (status) => {
    const colorMap = {
      'scheduled': 'bg-blue-100 text-blue-800 border-blue-200',
      'confirmed': 'bg-green-100 text-green-800 border-green-200',
      'in progress': 'bg-yellow-100 text-yellow-800 border-yellow-200',
      'completed': 'bg-gray-100 text-gray-800 border-gray-200',
      'cancelled': 'bg-red-100 text-red-800 border-red-200'
    };
    return colorMap[status] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Today's Appointments
            </CardTitle>
            <CardDescription>
              Manage your appointments for today. Status changes are reflected across all users.
            </CardDescription>
          </div>
          {appointments.length > itemsPerPage && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setViewAll(!viewAll)}
              className="flex items-center gap-2"
            >
              <List className="h-4 w-4" />
              {viewAll ? 'Show Less' : `View All (${appointments.length})`}
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {appointments.length === 0 ? (
          <div className="text-center py-8">
            <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No appointments scheduled for today</p>
          </div>
        ) : (
          <div className="space-y-0">
            {displayedAppointments.map((appointment, index) => (
              <div
                key={appointment.id}
                className={`flex items-center justify-between p-4 transition-colors ${
                  index !== displayedAppointments.length - 1 ? 'border-b' : ''
                } hover:bg-accent/50`}
              >
                <div className="flex items-center space-x-4 flex-1">
                  <div className="text-center min-w-16">
                    <div className="font-semibold text-sm">{appointment.time}</div>
                    <Badge variant="outline" className={`text-xs ${getStatusColor(appointment.status)}`}>
                      {formatStatus(appointment.status)}
                    </Badge>
                  </div>
                  
                  <div className="flex-1">
                    <div className="font-semibold">{appointment.patient}</div>
                    <div className="text-sm text-muted-foreground">
                      {appointment.reason} • {appointment.age} years • {appointment.phone}
                    </div>
                    {appointment.priority !== 'normal' && (
                      <Badge 
                        variant={appointment.priority === 'high' ? 'destructive' : 'secondary'}
                        className="mt-1"
                      >
                        {appointment.priority} priority
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onViewAppointment(appointment.id)}
                    disabled={loading}
                  >
                    <Eye className="h-4 w-4 mr-1" />
                    View
                  </Button>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        disabled={loading && updatingAppointment === appointment.id}
                      >
                        {loading && updatingAppointment === appointment.id ? (
                          <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-primary mr-1"></div>
                        ) : null}
                        Status
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      {getStatusOptions(appointment.status).map((status) => (
                        <DropdownMenuItem
                          key={status}
                          onClick={() => handleStatusChange(appointment.id, status)}
                          disabled={loading}
                        >
                          {formatStatus(status)}
                        </DropdownMenuItem>
                      ))}
                      {getStatusOptions(appointment.status).length === 0 && (
                        <DropdownMenuItem disabled>
                          No status changes available
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
      {!viewAll && totalPages > 1 && (
        <CardFooter className="flex items-center justify-between px-4 py-3 border-t">
          <div className="text-sm text-muted-foreground">
            Showing {startIndex + 1}-{Math.min(endIndex, appointments.length)} of {appointments.length}
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="h-8 w-8 p-0"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm text-muted-foreground mx-2">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="h-8 w-8 p-0"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </CardFooter>
      )}
    </Card>
  );
};

// Patient Invoices Component with Pagination
const PatientInvoices = ({ doctorId }) => {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [viewAll, setViewAll] = useState(false);
  const itemsPerPage = 5;
  const [stats, setStats] = useState({
    total: 0,
    paid: 0,
    pending: 0,
    totalRevenue: 0
  });

  useEffect(() => {
    fetchDoctorInvoices();
  }, [doctorId]);

  const fetchDoctorInvoices = async () => {
    try {
      setLoading(true);
      
      console.log('🧾 Fetching invoices for doctor:', doctorId);
      
      // Get all invoices with proper filtering
      const invoicesResponse = await invoicesAPI.getInvoices({
        page: 1,
        limit: 100,
        status: 'all'
      });

      console.log('📋 Invoices API Response:', invoicesResponse);

      const allInvoices = invoicesResponse.data?.invoices || invoicesResponse.invoices || [];
      
      console.log('📊 All invoices found:', allInvoices.length);

      // Filter invoices where the appointment was with this doctor
      const doctorInvoices = allInvoices.filter(invoice => {
        // Check if invoice has appointment data and doctor matches
        const hasDoctorMatch = invoice.appointment?.doctor?._id === doctorId || 
                              invoice.appointment?.doctor?.id === doctorId;
        
        console.log(`Invoice ${invoice.invoiceNumber}:`, {
          appointment: invoice.appointment,
          doctorId: invoice.appointment?.doctor?._id,
          matches: hasDoctorMatch
        });
        
        return hasDoctorMatch;
      });

      console.log('👨‍⚕️ Doctor invoices:', doctorInvoices);

      setInvoices(doctorInvoices);

      // Calculate stats
      const total = doctorInvoices.length;
      const paid = doctorInvoices.filter(inv => inv.status === 'paid').length;
      const pending = doctorInvoices.filter(inv => inv.status === 'pending').length;
      const totalRevenue = doctorInvoices.reduce((sum, inv) => sum + (inv.totalAmount || 0), 0);

      setStats({
        total,
        paid,
        pending,
        totalRevenue
      });

    } catch (error) {
      console.error('❌ Error fetching invoices:', error);
      alert(`Failed to fetch invoices: ${error.response?.data?.error || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Calculate pagination
  const totalPages = Math.ceil(invoices.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const displayedInvoices = viewAll 
    ? invoices 
    : invoices.slice(startIndex, endIndex);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount || 0);
  };

  const getStatusColor = (status) => {
    const colorMap = {
      'paid': 'bg-green-100 text-green-800 border-green-200',
      'pending': 'bg-yellow-100 text-yellow-800 border-yellow-200',
      'overdue': 'bg-red-100 text-red-800 border-red-200'
    };
    return colorMap[status] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-IN');
    } catch (error) {
      return 'Invalid Date';
    }
  };

  const getPatientName = (invoice) => {
    // Try multiple possible fields for patient name
    return invoice.patientName || 
           (invoice.patient?.fullName) || 
           (invoice.patient ? `${invoice.patient.firstName || ''} ${invoice.patient.lastName || ''}`.trim() : 'Unknown Patient') ||
           'Unknown Patient';
  };

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Patient Invoices
          </CardTitle>
          <CardDescription>
            Loading invoices for your patients...
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="mt-2 text-muted-foreground">Loading invoices...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5" />
              Patient Invoices
            </CardTitle>
            <CardDescription>
              Invoices for patients you have treated. Data is synced with the main database.
            </CardDescription>
          </div>
          {invoices.length > itemsPerPage && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setViewAll(!viewAll)}
              className="flex items-center gap-2"
            >
              <List className="h-4 w-4" />
              {viewAll ? 'Show Less' : `View All (${invoices.length})`}
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="text-center p-3 border rounded-lg">
            <div className="text-2xl font-bold text-primary">{stats.total}</div>
            <div className="text-sm text-muted-foreground">Total Invoices</div>
          </div>
          <div className="text-center p-3 border rounded-lg">
            <div className="text-2xl font-bold text-green-600">{stats.paid}</div>
            <div className="text-sm text-muted-foreground">Paid</div>
          </div>
          <div className="text-center p-3 border rounded-lg">
            <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
            <div className="text-sm text-muted-foreground">Pending</div>
          </div>
          <div className="text-center p-3 border rounded-lg">
            <div className="text-2xl font-bold text-blue-600">{formatCurrency(stats.totalRevenue)}</div>
            <div className="text-sm text-muted-foreground">Total Revenue</div>
          </div>
        </div>

        {invoices.length === 0 ? (
          <div className="text-center py-8">
            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No invoices found for your patients</p>
            <p className="text-sm text-muted-foreground mt-2">
              Invoices will appear here once appointments are completed and invoices are generated.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {displayedInvoices.map((invoice) => (
              <div
                key={invoice.id || invoice._id}
                className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 transition-colors"
              >
                <div className="flex items-center space-x-4 flex-1">
                  <div className="text-center min-w-20">
                    <div className="font-mono text-sm font-semibold">{invoice.invoiceNumber}</div>
                    <Badge variant="outline" className={`text-xs ${getStatusColor(invoice.status)}`}>
                      {invoice.status?.toUpperCase() || 'UNKNOWN'}
                    </Badge>
                  </div>
                  
                  <div className="flex-1">
                    <div className="font-semibold">{getPatientName(invoice)}</div>
                    <div className="text-sm text-muted-foreground">
                      {invoice.appointment?.type || 'Consultation'} • {formatDate(invoice.createdAt)}
                    </div>
                    {invoice.appointment?.reason && (
                      <div className="text-xs text-muted-foreground mt-1">
                        Reason: {invoice.appointment.reason}
                      </div>
                    )}
                    {invoice.patientEmail && (
                      <div className="text-xs text-muted-foreground">
                        Email: {invoice.patientEmail}
                      </div>
                    )}
                  </div>
                </div>

                <div className="text-right">
                  <div className="font-semibold text-lg">{formatCurrency(invoice.totalAmount)}</div>
                  <div className="text-sm text-muted-foreground">
                    Due: {formatDate(invoice.dueDate)}
                  </div>
                  {invoice.paymentDate && (
                    <div className="text-xs text-green-600">
                      Paid: {formatDate(invoice.paymentDate)}
                    </div>
                  )}
                  {invoice.paymentMethod && (
                    <div className="text-xs text-muted-foreground">
                      Method: {invoice.paymentMethod}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
      {!viewAll && totalPages > 1 && (
        <CardFooter className="flex items-center justify-between px-4 py-3 border-t">
          <div className="text-sm text-muted-foreground">
            Showing {startIndex + 1}-{Math.min(endIndex, invoices.length)} of {invoices.length}
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="h-8 w-8 p-0"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm text-muted-foreground mx-2">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="h-8 w-8 p-0"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </CardFooter>
      )}
    </Card>
  );
};

export default DoctorDashboard;