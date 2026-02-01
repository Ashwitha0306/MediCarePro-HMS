// src/pages/receptionist/ReceptionistDashboard.jsx
import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Calendar, 
  DollarSign, 
  Activity, 
  RefreshCw, 
  FileText,
  BarChart3,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Eye,
  Stethoscope,
  Building,
  UserCheck,
  Clock,
  CheckCircle,
  XCircle,
  Plus,
  CreditCard,
  UserPlus,
  Calendar as CalendarIcon
} from 'lucide-react';
import {
  BarChart, Bar, PieChart as RechartsPieChart, Pie, Cell, XAxis, YAxis, 
  CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { useNavigate } from 'react-router-dom';

// Import your API service
import { 
  patientsAPI, 
  appointmentsAPI, 
  invoicesAPI,
  usersAPI,
  extractData,
  handleApiError 
} from '../../utils/api';

// Enhanced color scheme matching Admin Dashboard
const COLORS = {
  primary: 'hsl(217, 91%, 60%)',
  secondary: 'hsl(263, 67%, 62%)',
  success: 'hsl(142, 70%, 50%)',
  warning: 'hsl(45, 93%, 67%)',
  danger: 'hsl(348, 83%, 47%)',
  info: 'hsl(194, 75%, 55%)',
};

const CHART_COLORS = [
  COLORS.primary, COLORS.secondary, COLORS.success, COLORS.warning, 
  COLORS.danger, COLORS.info, '#84cc16', '#f97316', '#ec4899', '#14b8a6'
];

const formatCurrency = (value) => {
  return `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
};

// API service functions
const apiService = {
  async getPatients(params = {}) {
    try {
      const data = await patientsAPI.getPatients(params);
      return data;
    } catch (error) {
      console.error('Error fetching patients:', error);
      throw error;
    }
  },

  async getPatientStats() {
    try {
      const data = await patientsAPI.getPatientStats();
      return data;
    } catch (error) {
      console.error('Error fetching patient stats:', error);
      throw error;
    }
  },

  async getAppointments(params = {}) {
    const response = await appointmentsAPI.getAppointments(params);
    return extractData(response);
  },

  async getInvoices(params = {}) {
    const response = await invoicesAPI.getInvoices(params);
    return extractData(response);
  },

  async getInvoiceStats() {
    const response = await invoicesAPI.getInvoiceStats();
    return extractData(response);
  },

  async getUsers(params = {}) {
    const response = await usersAPI.getUsers(params);
    return extractData(response);
  }
};

// Enhanced StatCard Component
const StatCard = ({ title, value, icon: Icon, trend, color = 'primary', description, loading, compact = false }) => {
  if (loading) {
    return (
      <div className={`bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 animate-pulse ${compact ? 'min-h-[100px]' : 'min-h-[120px]'}`}>
        <div className="flex items-center justify-between">
          <div className="space-y-2 flex-1">
            <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
            <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
            <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-2/3"></div>
          </div>
          <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-full"></div>
        </div>
      </div>
    );
  }

  const getDynamicClasses = (color) => {
    switch (color) {
      case 'primary': return { text: 'text-[#3B82F6]', bg: 'bg-[#3B82F6]/10', border: 'border-[#3B82F6]' };
      case 'secondary': return { text: 'text-[#A78BFA]', bg: 'bg-[#A78BFA]/10', border: 'border-[#A78BFA]' };
      case 'success': return { text: 'text-[#10B981]', bg: 'bg-[#10B981]/10', border: 'border-[#10B981]' };
      case 'warning': return { text: 'text-[#F59E0B]', bg: 'bg-[#F59E0B]/10', border: 'border-[#F59E0B]' };
      default: return { text: 'text-gray-500', bg: 'bg-gray-100', border: 'border-gray-300' };
    }
  };

  const dynamicClasses = getDynamicClasses(color);
  const IconTrend = trend?.isPositive ? TrendingUp : TrendingDown;
  const trendColorClass = trend?.isPositive 
    ? 'text-green-500 bg-green-500/10 dark:text-green-400 dark:bg-green-500/20' 
    : 'text-red-500 bg-red-500/10 dark:text-red-400 dark:bg-red-500/20';

  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6 shadow-lg transition-all duration-300 hover:shadow-xl hover:-translate-y-0.5">
      <div className="flex items-start justify-between">
        <div>
          <h2 className={`text-3xl font-extrabold ${dynamicClasses.text}`}>{value}</h2>
          <p className="text-lg font-semibold text-gray-900 dark:text-white mt-1">{title}</p>
          {description && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{description}</p>
          )}
        </div>
        <div className={`p-3 rounded-xl ${dynamicClasses.bg}`}>
          <Icon className={`w-6 h-6 ${dynamicClasses.text}`} />
        </div>
      </div>
      {trend && (
        <div className="flex items-center mt-3 text-sm font-medium">
          <div className={`flex items-center px-2 py-0.5 rounded-full ${trendColorClass} border border-transparent`}>
            <IconTrend className="w-4 h-4 mr-1" />
            <span>{Math.abs(trend.value)}%</span>
          </div>
          <span className="text-gray-500 dark:text-gray-400 ml-2">{trend.label}</span>
        </div>
      )}
    </div>
  );
};

// Enhanced Chart Container
const ChartContainer = ({ title, children, action, height = 320, className = "" }) => {
  return (
    <div className={`bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6 shadow-lg h-full flex flex-col transition-shadow duration-300 hover:shadow-xl ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <BarChart3 className="w-5 h-5" style={{ color: COLORS.primary }} />
          {title}
        </h2>
        {action}
      </div>
      <div style={{ height: `${height}px` }} className="flex-grow">
        {children}
      </div>
    </div>
  );
};

// Pie Chart Component
const PieChartComponent = ({ data, title, loading, height = 300 }) => {
  if (loading) {
    return <ChartSkeleton title={title} />;
  }

  const chartData = Array.isArray(data) ? data : [];

  if (chartData.length === 0) {
    return <EmptyChart title={title} />;
  }

  return (
    <ChartContainer title={title} height={height}>
      <ResponsiveContainer width="100%" height="100%">
        <RechartsPieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            outerRadius={80}
            innerRadius={40}
            paddingAngle={2}
            dataKey="value"
            label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
            labelLine={false}
          >
            {chartData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={entry.fill || CHART_COLORS[index % CHART_COLORS.length]}
                stroke="white"
                strokeWidth={2}
              />
            ))}
          </Pie>
          <Tooltip
            formatter={(value) => [value, 'Count']}
            contentStyle={{
              borderRadius: 8,
              border: '1px solid #e5e7eb',
              background: 'white'
            }}
            labelStyle={{ color: 'black' }}
          />
          <Legend
            layout="vertical"
            verticalAlign="middle"
            align="right"
            wrapperStyle={{
              paddingLeft: '20px',
              fontSize: '12px'
            }}
            formatter={(value) => (
              <span style={{ 
                color: '#64748b',
                fontSize: '12px',
                fontWeight: '500'
              }}>
                {value}
              </span>
            )}
          />
        </RechartsPieChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
};

// Helper Components
const ChartSkeleton = ({ title }) => (
  <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6 animate-pulse shadow-sm">
    <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-6"></div>
    <div className="h-[200px] bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
  </div>
);

const EmptyChart = ({ title }) => (
  <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6 shadow-sm">
    <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">{title}</h3>
    <div className="h-[200px] flex items-center justify-center text-gray-500 dark:text-gray-400 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
      <AlertCircle size={20} className="mr-2" /> No data available
    </div>
  </div>
);

// DataTable Component
const DataTable = ({ data, columns, searchPlaceholder, loading, pagination = true, title }) => {
  const [searchTerm, setSearchTerm] = useState('');

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6 shadow-sm animate-pulse">
        <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded mb-6"></div>
        {Array(5).fill(0).map((_, i) => (
          <div key={i} className="h-12 bg-gray-100 dark:bg-gray-800 rounded mb-2"></div>
        ))}
      </div>
    );
  }

  const tableData = Array.isArray(data) ? data : [];

  const filteredData = tableData.filter(item =>
    columns.some(column =>
      String(item[column.key] || '').toLowerCase().includes(searchTerm.toLowerCase())
    )
  );
  
  if (tableData.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6 shadow-sm">
        <div className="text-center text-gray-500 dark:text-gray-400 py-8">
          <Calendar size={24} className="mx-auto mb-2" />
          No data available
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-sm">
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{title}</h3>
          <div className="text-sm text-gray-500 dark:text-gray-400">
            {filteredData.length} of {tableData.length} entries
          </div>
        </div>
        <input
          type="text"
          placeholder={searchPlaceholder}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 bg-white dark:bg-gray-800 text-gray-900 dark:text-white transition-shadow"
        />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/20">
              {columns.map((column, index) => (
                <th key={index} className="text-left p-4 text-sm font-semibold text-gray-900 dark:text-white whitespace-nowrap">
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredData.map((row, rowIndex) => (
              <tr key={rowIndex} className="border-b border-gray-200 dark:border-gray-700 last:border-b-0 hover:bg-gray-50 dark:hover:bg-gray-900/30 transition-colors">
                {columns.map((column, colIndex) => (
                  <td key={colIndex} className="p-4 text-sm text-gray-900 dark:text-white">
                    {column.render ? column.render(row[column.key], row) : row[column.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pagination && filteredData.length > 0 && (
        <div className="p-4 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between text-sm">
          <div className="text-gray-500 dark:text-gray-400">
            Showing {filteredData.length} of {tableData.length} entries
          </div>
          <div className="flex gap-2">
            <button className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-gray-700 dark:text-gray-300">Previous</button>
            <button className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-lg text-sm hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors text-gray-700 dark:text-gray-300">Next</button>
          </div>
        </div>
      )}
    </div>
  );
};

// Quick Actions Component
const QuickActions = ({ onAction }) => {
  const actions = [
    {
      title: 'Register New Patient',
      description: 'Add new patient to system',
      icon: UserPlus,
      color: 'bg-blue-500',
      action: 'register-patient'
    },
    {
      title: 'Schedule Appointment',
      description: 'Book new appointment',
      icon: CalendarIcon,
      color: 'bg-green-500',
      action: 'schedule-appointment'
    },
    {
      title: 'Process Payment',
      description: 'Handle billing and payments',
      icon: CreditCard,
      color: 'bg-purple-500',
      action: 'process-payment'
    },
    {
      title: 'Patient Details',
      description: 'View patient profiles',
      icon: Users,
      color: 'bg-orange-500',
      action: 'patient-details'
    }
  ];

  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6 shadow-sm">
      <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Quick Actions</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {actions.map((action, index) => (
          <button
            key={index}
            onClick={() => onAction(action.action)}
            className="flex flex-col items-center p-4 bg-gray-50 dark:bg-gray-900/50 border border-gray-200 dark:border-gray-700 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-all duration-300 hover:scale-105 group"
          >
            <div className={`p-3 rounded-xl ${action.color} text-white mb-3 group-hover:scale-110 transition-transform`}>
              <action.icon size={24} />
            </div>
            <h4 className="font-semibold text-gray-900 dark:text-white text-center mb-1">
              {action.title}
            </h4>
            <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
              {action.description}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
};

// Custom Hook for Dashboard Data
const useReceptionistDashboardData = () => {
  const [stats, setStats] = useState(null);
  const [todaysAppointments, setTodaysAppointments] = useState([]);
  const [pendingInvoices, setPendingInvoices] = useState([]);
  const [appointmentStatusData, setAppointmentStatusData] = useState([]);
  const [paymentStatusData, setPaymentStatusData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Helper functions
  const getTodayAppointments = (appointments = []) => {
    const today = new Date().toISOString().split('T')[0];
    return appointments.filter(apt => {
      const appointmentDate = new Date(apt.date || apt.appointmentDate || apt.createdAt).toISOString().split('T')[0];
      return appointmentDate === today;
    });
  };

  const getPendingInvoices = (invoices = []) => {
    return invoices.filter(inv => inv.status === 'pending' || inv.status === 'overdue');
  };

  const extractArrayData = (response) => {
    if (!response) return [];
    if (Array.isArray(response)) return response;
    if (Array.isArray(response.data)) return response.data;
    if (response.success && Array.isArray(response.data)) return response.data;
    if (response.appointments) return response.appointments;
    if (response.patients && Array.isArray(response.patients)) return response.patients;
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
        patientsResponse,
        patientStatsResponse,
        appointmentsResponse,
        invoicesResponse,
        invoiceStatsResponse,
        usersResponse
      ] = await Promise.allSettled([
        apiService.getPatients({ limit: 1000 }),
        apiService.getPatientStats(),
        apiService.getAppointments({ limit: 1000 }),
        apiService.getInvoices({ limit: 1000 }),
        apiService.getInvoiceStats(),
        apiService.getUsers({ role: 'doctor' })
      ]);

      // Handle responses
      let patients = [];
      if (patientsResponse.status === 'fulfilled') {
        const patientData = patientsResponse.value;
        if (patientData && patientData.patients && Array.isArray(patientData.patients)) {
          patients = patientData.patients;
        } else if (Array.isArray(patientData)) {
          patients = patientData;
        } else if (patientData && Array.isArray(patientData.data)) {
          patients = patientData.data;
        }
      }
      
      const patientStatsData = patientStatsResponse.status === 'fulfilled' ? patientStatsResponse.value : {};
      const appointments = appointmentsResponse.status === 'fulfilled' ? extractArrayData(appointmentsResponse.value) : [];
      const invoices = invoicesResponse.status === 'fulfilled' ? extractArrayData(invoicesResponse.value) : [];
      const invoiceStats = invoiceStatsResponse.status === 'fulfilled' ? invoiceStatsResponse.value : {};
      const doctors = usersResponse.status === 'fulfilled' ? extractArrayData(usersResponse.value) : [];

      console.log('📊 Receptionist Dashboard Data:', {
        patientsCount: patients.length,
        doctorsCount: doctors.length,
        appointmentsCount: appointments.length,
        invoicesCount: invoices.length
      });

      // Calculate core statistics
      const totalPatients = patients.length;
      const totalDoctors = doctors.length;
      const todaysAppts = getTodayAppointments(appointments);
      const pendingPayments = getPendingInvoices(invoices);
      const pendingPaymentsAmount = pendingPayments.reduce((sum, inv) => sum + (inv.totalAmount || 0), 0);

      // Set core stats
      setStats({
        totalPatients,
        totalDoctors,
        todaysAppointments: todaysAppts.length,
        pendingPayments: pendingPayments.length,
        pendingPaymentsAmount
      });
      
      setTodaysAppointments(todaysAppts);
      setPendingInvoices(pendingPayments);

      // Generate chart data
      generateChartData(appointments, invoices);
      
    } catch (err) {
      console.error('❌ Error fetching receptionist dashboard data:', err);
      const apiError = handleApiError(err);
      setError(apiError.message || 'Failed to load dashboard data. Please check your backend connection.');
    } finally {
      setLoading(false);
    }
  };

  const generateChartData = (appointments, invoices) => {
    // Appointment Status Distribution
    const statusCount = { 
      scheduled: 0, confirmed: 0, 'in-progress': 0, 
      completed: 0, cancelled: 0
    };
    
    appointments.forEach(apt => {
      const status = (apt.status?.toLowerCase() || 'scheduled').replace(' ', '-');
      if (statusCount[status] !== undefined) {
        statusCount[status]++;
      } else {
        statusCount.scheduled++;
      }
    });
    
    const appointmentStatusChartData = Object.entries(statusCount)
      .filter(([_, count]) => count > 0)
      .map(([status, count], index) => ({
        name: status.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' '),
        value: count,
        fill: CHART_COLORS[index % CHART_COLORS.length]
      }));
    
    setAppointmentStatusData(appointmentStatusChartData);

    // Payment Status Distribution
    const paymentStatusCount = { paid: 0, pending: 0, overdue: 0 };
    
    invoices.forEach(inv => {
      const status = inv.status?.toLowerCase() || 'pending';
      if (paymentStatusCount[status] !== undefined) {
        paymentStatusCount[status]++;
      }
    });
    
    const paymentStatusChartData = Object.entries(paymentStatusCount)
      .filter(([_, count]) => count > 0)
      .map(([status, count], index) => ({
        name: status.charAt(0).toUpperCase() + status.slice(1),
        value: count,
        fill: status === 'paid' ? COLORS.success : 
              status === 'pending' ? COLORS.warning : COLORS.danger
      }));
    
    setPaymentStatusData(paymentStatusChartData);
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  return {
    stats,
    todaysAppointments,
    pendingInvoices,
    appointmentStatusData,
    paymentStatusData,
    loading,
    error,
    refetch: fetchAllData
  };
};

// Main Receptionist Dashboard Component
const ReceptionistDashboard = () => {
  const {
    stats,
    todaysAppointments,
    pendingInvoices,
    appointmentStatusData,
    paymentStatusData,
    loading,
    error,
    refetch
  } = useReceptionistDashboardData();

  const navigate = useNavigate();

  // Get today's date for display
  const today = new Date().toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  // Handle quick actions
  const handleQuickAction = (action) => {
    switch (action) {
      case 'register-patient':
        navigate('/receptionist/register-patient');
        break;
      case 'schedule-appointment':
        navigate('/receptionist/appointments');
        break;
      case 'process-payment':
        navigate('/receptionist/billing');
        break;
      case 'patient-details':
        navigate('/receptionist/patients');
        break;
      default:
        break;
    }
  };

  // Enhanced stats with real data mapping
  const mappedStats = [
    {
      title: 'Total Patients',
      value: stats?.totalPatients?.toLocaleString() || '0',
      icon: Users,
      trend: { 
        value: 8, 
        label: 'this month',
        isPositive: true
      },
      color: 'primary',
      description: 'Registered patients'
    },
    {
      title: 'Total Doctors',
      value: stats?.totalDoctors?.toLocaleString() || '0',
      icon: Stethoscope,
      trend: { 
        value: 2, 
        label: 'active',
        isPositive: true
      },
      color: 'secondary',
      description: 'Medical professionals'
    },
    {
      title: "Today's Appointments",
      value: stats?.todaysAppointments?.toString() || '0',
      icon: Calendar,
      trend: { 
        value: 12, 
        label: 'scheduled',
        isPositive: true
      },
      color: 'success',
      description: `Appointments for today`
    },
    {
      title: 'Pending Payments',
      value: stats?.pendingPayments?.toString() || '0',
      icon: DollarSign,
      trend: { 
        value: -5, 
        label: 'need attention',
        isPositive: false
      },
      color: 'warning',
      description: formatCurrency(stats?.pendingPaymentsAmount || 0)
    }
  ];

  // Appointment table columns
  const appointmentColumns = [
    { 
      key: 'patientName', 
      header: 'Patient',
      render: (value, row) => (
        <div>
          <div className="font-medium text-gray-900 dark:text-white">
            {row.patient?.firstName ? `${row.patient.firstName} ${row.patient.lastName}` : 
             row.patientName || 'Unknown Patient'}
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400">
            {row.reason || 'No reason provided'}
          </div>
        </div>
      )
    },
    { 
      key: 'doctorName', 
      header: 'Doctor',
      render: (value, row) => (
        <span className="font-medium text-gray-900 dark:text-white">
          {row.doctor?.firstName ? `Dr. ${row.doctor.firstName} ${row.doctor.lastName}` : 
           row.doctorName || 'Unassigned'}
        </span>
      )
    },
    { 
      key: 'time', 
      header: 'Time',
      render: (value, row) => (
        <div className="font-medium text-gray-900 dark:text-white">
          {row.time || 'N/A'}
        </div>
      )
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => {
        const status = value?.toLowerCase() || 'scheduled';
        const statusConfig = {
          scheduled: { color: 'bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-300', icon: Clock },
          confirmed: { color: 'bg-green-100 text-green-600 dark:bg-green-900/40 dark:text-green-300', icon: CheckCircle },
          'inprogress': { color: 'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/40 dark:text-yellow-300', icon: Activity },
          completed: { color: 'bg-purple-100 text-purple-600 dark:bg-purple-900/40 dark:text-purple-300', icon: CheckCircle },
          cancelled: { color: 'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300', icon: XCircle }
        };
        
        const normalizedStatus = status.replace(' ', '');
        const config = statusConfig[normalizedStatus] || statusConfig.scheduled;
        const Icon = config.icon;
        
        return (
          <span className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${config.color}`}>
            <Icon size={12} />
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </span>
        );
      }
    }
  ];

  // Invoice table columns
  const invoiceColumns = [
    { 
      key: 'patientName', 
      header: 'Patient',
      render: (value, row) => (
        <div>
          <div className="font-medium text-gray-900 dark:text-white">
            {row.patientName || 'Unknown Patient'}
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400">
            {row.patientEmail || 'No email'}
          </div>
        </div>
      )
    },
    { 
      key: 'invoiceNumber', 
      header: 'Invoice No.',
      render: (value) => (
        <span className="font-mono text-sm text-gray-900 dark:text-white">
          {value}
        </span>
      )
    },
    { 
      key: 'totalAmount', 
      header: 'Amount',
      render: (value) => (
        <span className="font-semibold text-gray-900 dark:text-white">
          {formatCurrency(value)}
        </span>
      )
    },
    { 
      key: 'status', 
      header: 'Status',
      render: (value) => {
        const status = value?.toLowerCase() || 'pending';
        const statusConfig = {
          paid: { color: 'bg-green-100 text-green-600 dark:bg-green-900/40 dark:text-green-300', text: 'Paid' },
          pending: { color: 'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/40 dark:text-yellow-300', text: 'Pending' },
          overdue: { color: 'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-300', text: 'Overdue' }
        };
        
        const config = statusConfig[status] || statusConfig.pending;
        
        return (
          <span className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${config.color}`}>
            {config.text}
          </span>
        );
      }
    }
  ];

  if (error && !stats && !loading) {
    return (
      <div className="p-8 min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-8 text-center max-w-lg shadow-xl">
          <AlertCircle className="w-16 h-16 text-red-600 dark:text-red-400 mx-auto mb-6" />
          <div className="text-xl font-bold text-red-600 dark:text-red-400 mb-3">
            Dashboard Loading Error
          </div>
          <div className="text-gray-600 dark:text-gray-300 mb-6">{error}</div>
          <button 
            onClick={refetch}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 transition-colors shadow-md"
          >
            <RefreshCw size={18} />
            Try Refreshing Data
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 space-y-8 bg-gray-50 dark:bg-gray-900 min-h-screen">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">Receptionist Dashboard 🏥</h1>
          <p className="text-gray-600 dark:text-gray-300 mt-1">
            Manage appointments, patients, and payments • {today}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {error && (
            <div className="text-amber-500 text-sm flex items-center gap-1 p-2 px-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
              <AlertCircle size={16} />
              Partial data loaded
            </div>
          )}
          <button
            onClick={refetch}
            disabled={loading}
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 shadow-md hover:shadow-lg transform hover:scale-105 transition-all duration-300"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            {loading ? 'Refreshing...' : 'Refresh Data'}
          </button>
        </div>
      </div>

      {/* Quick Actions */}
      <QuickActions onAction={handleQuickAction} />

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {mappedStats.map((stat, index) => (
          <StatCard 
            key={index} 
            {...stat} 
            loading={loading && !stats}
            compact
          />
        ))}
      </div>

      <hr className="border-t border-gray-200 dark:border-gray-700" />

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Appointment Status Distribution */}
        <PieChartComponent
          data={appointmentStatusData}
          title="Appointment Status Distribution"
          loading={loading}
          height={320}
        />

        {/* Payment Status Distribution */}
        <PieChartComponent
          data={paymentStatusData}
          title="Payment Status Distribution"
          loading={loading}
          height={320}
        />
      </div>

      {/* Tables Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Appointments */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Today's Appointments
            </h2>
            <span className="text-sm text-gray-500 dark:text-gray-400 p-1 px-3 rounded-full bg-gray-100 dark:bg-gray-800">
              {todaysAppointments.length} Appointments
            </span>
          </div>
          <DataTable
            data={todaysAppointments}
            columns={appointmentColumns}
            searchPlaceholder="Search appointments..."
            loading={loading}
            pagination={false}
            title=""
          />
        </div>

        {/* Pending Payments */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Pending Payments
            </h2>
            <span className="text-sm text-gray-500 dark:text-gray-400 p-1 px-3 rounded-full bg-gray-100 dark:bg-gray-800">
              {pendingInvoices.length} Invoices
            </span>
          </div>
          <DataTable
            data={pendingInvoices}
            columns={invoiceColumns}
            searchPlaceholder="Search invoices..."
            loading={loading}
            pagination={false}
            title=""
          />
        </div>
      </div>
    </div>
  );
};

export default ReceptionistDashboard;