import React, { useState, useEffect, createContext, useContext, useMemo } from 'react';
import {
  Users, Calendar, DollarSign, Activity, TrendingUp, TrendingDown,
  Download, RefreshCw, BarChart3, PieChart, AlertTriangle, Eye, Clock,
  Droplets
} from 'lucide-react';
import {
  BarChart, Bar, AreaChart, Area, PieChart as RechartsPieChart, Pie,
  Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line
} from 'recharts';

// --- 1. THEME CONTEXT AND HOOK ---
const ThemeContext = createContext();

const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

const ThemeProvider = ({ children }) => {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const savedMode = localStorage.getItem('hms_theme');
    if (savedMode) {
      return savedMode === 'dark';
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    const root = document.documentElement;
    localStorage.setItem('hms_theme', isDarkMode ? 'dark' : 'light');
    root.classList.remove('light', 'dark');
    root.classList.add(isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  return (
    <ThemeContext.Provider value={{ isDarkMode }}>
      {children}
    </ThemeContext.Provider>
  );
};

// --- 2. UTILITY COMPONENTS & COLORS ---

const COLORS = {
  primary: 'hsl(217, 91%, 60%)',
  secondary: 'hsl(263, 67%, 62%)',
  success: 'hsl(142, 70%, 50%)',
  warning: 'hsl(45, 93%, 67%)',
  danger: 'hsl(348, 83%, 47%)',
  info: 'hsl(194, 75%, 55%)',
};

const formatCurrency = (value) => {
  return `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
};

const getDynamicClasses = (color) => {
  switch (color) {
    case 'primary': return { text: 'text-[#3B82F6]', bg: 'bg-[#3B82F6]/10', border: 'border-[#3B82F6]' };
    case 'secondary': return { text: 'text-[#A78BFA]', bg: 'bg-[#A78BFA]/10', border: 'border-[#A78BFA]' };
    case 'success': return { text: 'text-[#10B981]', bg: 'bg-[#10B981]/10', border: 'border-[#10B981]' };
    case 'warning': return { text: 'text-[#F59E0B]', bg: 'bg-[#F59E0B]/10', border: 'border-[#F59E0B]' };
    default: return { text: 'text-gray-500', bg: 'bg-gray-100', border: 'border-gray-300' };
  }
};

const StatCard = ({ title, value, icon: Icon, trend, color = 'primary', subtitle }) => {
  const dynamicClasses = getDynamicClasses(color);
  const IconTrend = trend?.value > 0 ? TrendingUp : TrendingDown;
  const trendColorClass = trend?.value > 0 
    ? 'text-green-500 bg-green-500/10 dark:text-green-400 dark:bg-green-500/20' 
    : 'text-red-500 bg-red-500/10 dark:text-red-400 dark:bg-red-500/20';
  
  return (
    <div className="bg-card text-card-foreground p-6 rounded-xl shadow-lg border border-border transition-all duration-300 hover:shadow-xl hover:-translate-y-0.5">
      <div className="flex items-start justify-between">
        <div>
          <h2 className={`text-3xl font-extrabold ${dynamicClasses.text}`}>{value}</h2>
          <p className="text-lg font-semibold text-foreground mt-1">{title}</p>
          {subtitle && (
            <p className="text-sm text-muted-foreground mt-0.5">{subtitle}</p>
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
          <span className="text-muted-foreground ml-2">{trend.label}</span>
        </div>
      )}
    </div>
  );
};

const ChartContainer = ({ title, children, action, height = 320 }) => {
  return (
    <div className="bg-card text-card-foreground p-6 rounded-xl shadow-lg border border-border h-full flex flex-col transition-shadow duration-300 hover:shadow-xl">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-primary" style={{ color: COLORS.primary }} />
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

// --- 3. THE REPORTS CONTENT COMPONENT ---

const ReportsContent = () => {
  const [analytics, setAnalytics] = useState(null);
  const [appointmentStats, setAppointmentStats] = useState(null);
  const [invoiceStats, setInvoiceStats] = useState(null);
  const [appointmentsData, setAppointmentsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [timeRange, setTimeRange] = useState('month');
  const { isDarkMode } = useTheme();

  const CHART_COLORS = [
    COLORS.primary, COLORS.secondary, COLORS.success, COLORS.warning, COLORS.danger, COLORS.info,
    '#84cc16', '#f97316', '#ec4899', '#14b8a6' 
  ];

  const STATUS_COLORS = {
    'scheduled': COLORS.warning, 'confirmed': COLORS.primary, 'in progress': COLORS.info,
    'completed': COLORS.success, 'cancelled': COLORS.danger,
    'Scheduled': COLORS.warning, 'Confirmed': COLORS.primary, 'In Progress': COLORS.info,
    'Completed': COLORS.success, 'Cancelled': COLORS.danger,
  };

  const fetchAllData = async () => {
    setError('');
    setLoading(true);
    
    try {
      // Fetch analytics data
      const analyticsResponse = await fetch(`http://localhost:3001/api/dashboard/analytics?range=${timeRange}`);
      if (!analyticsResponse.ok) throw new Error('Failed to fetch analytics');
      const analyticsResult = await analyticsResponse.json();

      // Fetch appointment statistics
      const appointmentResponse = await fetch('http://localhost:3001/api/appointments/stats');
      if (!appointmentResponse.ok) throw new Error('Failed to fetch appointment stats');
      const appointmentResult = await appointmentResponse.json();

      // Fetch invoice statistics
      const invoiceResponse = await fetch('http://localhost:3001/api/invoices/stats');
      if (!invoiceResponse.ok) throw new Error('Failed to fetch invoice stats');
      const invoiceResult = await invoiceResponse.json();

      // Fetch all appointments for detailed analysis
      const appointmentsResponse = await fetch('http://localhost:3001/api/appointments?page=1&limit=1000');
      if (!appointmentsResponse.ok) throw new Error('Failed to fetch appointments data');
      const appointmentsResult = await appointmentsResponse.json();

      if (analyticsResult.success && analyticsResult.data) {
        setAnalytics(analyticsResult.data);
        setAppointmentStats(appointmentResult);
        setInvoiceStats(invoiceResult);
        setAppointmentsData(appointmentsResult.appointments || []);
      } else {
        throw new Error('No comprehensive analytics data available for this period.');
      }
    } catch (err) {
      console.error('❌ Error fetching data:', err);
      setError(err.message || 'Failed to connect to the backend server. Is the server running on port 3001?');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [timeRange]);

  const exportToCSV = () => {
    if (!analytics || !appointmentStats || !invoiceStats) return;

    const summary = analytics.summary || {};
    const revenue = analytics.revenue || {};
    const staff = analytics.staff || {};

    const csvData = [
      ['Hospital Analytics Report', ''],
      ['Generated', new Date().toLocaleDateString()],
      ['Time Range', timeRange],
      [''],
      ['Metric', 'Value'],
      ['Total Patients', summary.totalPatients || '0'],
      ['Total Doctors', summary.totalDoctors || '0'],
      ['Total Appointments', appointmentStats.total || '0'],
      ['Total Revenue', formatCurrency(invoiceStats.totalRevenue || 0)],
      ['Paid Revenue', formatCurrency(invoiceStats.paidRevenue || 0)],
      ['Pending Revenue', formatCurrency(invoiceStats.pendingRevenue || 0)],
      ['Total Invoices', invoiceStats.total || '0'],
      ['Paid Invoices', invoiceStats.paid || '0'],
      [''],
      ['Department', 'Doctors Count'],
      ...(staff.departments?.map(dept => [dept._id, dept.count]) || [['No departments', '0']])
    ];

    const csvContent = csvData.map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hospital-analytics-report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  // Memoized data preparation for charts
  const { appointmentStatusData, appointmentTypeData, revenueTrendData, departmentMetrics, weeklyAppointmentsData, monthlyAppointmentsData } = useMemo(() => {
    if (!analytics || !invoiceStats || !appointmentsData.length) return {
      appointmentStatusData: [], appointmentTypeData: [], revenueTrendData: [], 
      departmentMetrics: [], weeklyAppointmentsData: [], monthlyAppointmentsData: []
    };

    // Appointment Status Data
    const appointmentStatusData = Object.entries(analytics.appointments?.byStatus || appointmentStats?.byStatus || {})
      .map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
        fill: STATUS_COLORS[name.toLowerCase()] || CHART_COLORS[0]
      }));

    // Appointment Type Data
    const appointmentTypeData = Object.entries(analytics.appointments?.byType || {})
      .map(([name, value], index) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value,
        fill: CHART_COLORS[index % CHART_COLORS.length]
      }));

    // Revenue Trend Data - Enhanced with actual invoice stats
    const revenueTrendData = invoiceStats.monthlyRevenue?.map((item, index) => ({
      name: `Month ${index + 1}`,
      revenue: item.revenue || 0,
      invoices: item.count || 0,
    })) || [];

    // If no monthly revenue data, create sample from total stats
    if (revenueTrendData.length === 0 && invoiceStats.totalRevenue) {
      revenueTrendData.push(
        { name: 'Current', revenue: invoiceStats.totalRevenue, invoices: invoiceStats.total || 0 },
        { name: 'Previous', revenue: invoiceStats.totalRevenue * 0.8, invoices: Math.floor((invoiceStats.total || 0) * 0.8) }
      );
    }

    const departmentMetrics = analytics.staff?.departments?.map((dept) => ({
      name: dept._id,
      doctors: dept.count,
    })) || [];

    // Calculate actual weekly appointments from fetched data
    const calculateWeeklyAppointments = (appointments) => {
      const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const weeklyCount = { Sun: 0, Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0 };
      
      // Get current week's appointments (last 7 days)
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

      appointments.forEach(apt => {
        if (apt.date) {
          const appointmentDate = new Date(apt.date);
          // Only count appointments from the last 7 days
          if (appointmentDate >= oneWeekAgo) {
            const dayName = daysOfWeek[appointmentDate.getDay()];
            weeklyCount[dayName]++;
          }
        }
      });

      return daysOfWeek.map(day => ({
        day,
        appointments: weeklyCount[day]
      }));
    };

    // Calculate monthly appointments for the last 6 months
    const calculateMonthlyAppointments = (appointments) => {
      const monthlyCount = {};
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      
      // Get appointments from last 6 months
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

      appointments.forEach(apt => {
        if (apt.date) {
          const appointmentDate = new Date(apt.date);
          // Only count appointments from the last 6 months
          if (appointmentDate >= sixMonthsAgo) {
            const month = monthNames[appointmentDate.getMonth()];
            const year = appointmentDate.getFullYear();
            const monthYear = `${month} ${year}`;
            monthlyCount[monthYear] = (monthlyCount[monthYear] || 0) + 1;
          }
        }
      });

      // Convert to array and sort by date
      return Object.entries(monthlyCount)
        .map(([month, appointments]) => ({ month, appointments }))
        .sort((a, b) => {
          const monthA = monthNames.indexOf(a.month.split(' ')[0]);
          const yearA = parseInt(a.month.split(' ')[1]);
          const monthB = monthNames.indexOf(b.month.split(' ')[0]);
          const yearB = parseInt(b.month.split(' ')[1]);
          return yearA === yearB ? monthA - monthB : yearA - yearB;
        })
        .slice(-6); // Last 6 months
    };

    const weeklyAppointmentsData = calculateWeeklyAppointments(appointmentsData);
    const monthlyAppointmentsData = calculateMonthlyAppointments(appointmentsData);

    return { 
      appointmentStatusData, 
      appointmentTypeData, 
      revenueTrendData, 
      departmentMetrics, 
      weeklyAppointmentsData,
      monthlyAppointmentsData
    };
  }, [analytics, appointmentStats, invoiceStats, appointmentsData, isDarkMode]);

  // Show loading state without the loading message
  if (loading) {
    return (
      <div className="min-h-screen bg-background transition-colors duration-300 p-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-border pb-6">
          <div>
            <h1 className="text-3xl font-extrabold text-foreground transition-colors duration-300">
              Advanced Hospital Analytics
            </h1>
            <p className="text-muted-foreground mt-1 max-w-3xl">
              Comprehensive insights and performance metrics for the selected period.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 mt-4 sm:mt-0">
            <div className="relative">
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="appearance-none bg-card border border-border text-foreground py-2.5 pl-4 pr-10 rounded-xl font-medium shadow-md transition-colors duration-200 focus:ring-primary focus:border-primary"
                disabled
              >
                <option value="week">Last Week</option>
                <option value="month">Last Month</option>
                <option value="quarter">Last Quarter</option>
                <option value="year">Last Year</option>
              </select>
              <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            </div>
            <button
              onClick={exportToCSV}
              className="flex items-center bg-primary text-primary-foreground font-semibold py-2.5 px-6 rounded-xl shadow-lg transition-all duration-300 opacity-50 cursor-not-allowed"
              style={{ backgroundColor: COLORS.primary }}
              disabled
            >
              <Download className="w-5 h-5 mr-2" />
              Export Report
            </button>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-8">
          {[1, 2, 3, 4].map((item) => (
            <div key={item} className="bg-card text-card-foreground p-6 rounded-xl shadow-lg border border-border animate-pulse">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <div className="h-8 bg-muted rounded w-20"></div>
                  <div className="h-6 bg-muted rounded w-32"></div>
                </div>
                <div className="p-3 rounded-xl bg-muted">
                  <div className="w-6 h-6 bg-muted rounded"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Show error if fetch failed or data was explicitly empty
  if (error || !analytics) { 
    return (
      <div className="p-8">
        <div className="bg-danger/10 border border-danger/30 p-4 rounded-xl shadow-md flex justify-between items-center transition-colors duration-300">
          <div className="flex items-center">
            <AlertTriangle className="w-6 h-6 text-danger mr-3" style={{ color: COLORS.danger }}/>
            <span className="text-danger font-semibold" style={{ color: COLORS.danger }}>
              {error || 'No comprehensive analytics data available for the selected period.'}
            </span>
          </div>
          <button
            onClick={fetchAllData}
            className="text-danger border border-danger px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-danger/10 transition-colors duration-200 flex items-center"
            style={{ color: COLORS.danger, borderColor: COLORS.danger }}
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            RETRY
          </button>
        </div>
        {error && (
            <p className="text-sm text-muted-foreground text-center mt-3">
            Please ensure your backend server is running on port 3001 and has data populated.
            </p>
        )}
      </div>
    );
  }

  // --- MAIN RENDER (Data is guaranteed to exist here) ---

  const summary = analytics.summary || {};
  const revenue = analytics.revenue || {};

  return (
    <div className="p-6 md:p-10 min-h-screen bg-background transition-colors duration-300 space-y-8">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-border pb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-foreground transition-colors duration-300">
            Advanced Hospital Analytics
          </h1>
          <p className="text-muted-foreground mt-1 max-w-3xl">
            Comprehensive insights and performance metrics for the selected period.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 mt-4 sm:mt-0">
          {/* Time Range Selector */}
          <div className="relative">
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="appearance-none bg-card border border-border text-foreground py-2.5 pl-4 pr-10 rounded-xl font-medium shadow-md transition-colors duration-200 focus:ring-primary focus:border-primary hover:border-primary/50 transition-all duration-200"
            >
              <option value="week">Last Week</option>
              <option value="month">Last Month</option>
              <option value="quarter">Last Quarter</option>
              <option value="year">Last Year</option>
            </select>
            <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          </div>

          {/* Export Button */}
          <button
            onClick={exportToCSV}
            className="flex items-center bg-primary text-primary-foreground font-semibold py-2.5 px-6 rounded-xl shadow-lg transition-all duration-300 hover:opacity-90 active:scale-[0.98] active:shadow-md hover:shadow-xl"
            style={{ backgroundColor: COLORS.primary }}
          >
            <Download className="w-5 h-5 mr-2" />
            Export Report
          </button>
        </div>
      </div>

      {/* Summary Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Patients"
          value={summary.totalPatients?.toLocaleString() || '0'}
          icon={Users}
          trend={{ value: 12, label: 'vs last month' }}
          subtitle="Registered in system"
          color="primary"
        />
        <StatCard
          title="Medical Staff"
          value={summary.totalDoctors?.toLocaleString() || '0'}
          icon={Activity}
          trend={{ value: 5, label: 'vs last month' }}
          subtitle="Active Doctors & specialists"
          color="secondary"
        />
        <StatCard
          title="Total Appointments"
          value={appointmentStats?.total?.toLocaleString() || '0'}
          icon={Calendar}
          trend={{ value: 15, label: 'vs last period' }}
          subtitle={`For ${timeRange}`}
          color="success"
        />
        <StatCard
          title="Total Revenue"
          value={formatCurrency(invoiceStats?.totalRevenue || 0)}
          icon={DollarSign}
          trend={{ value: 18, label: 'vs last period' }}
          subtitle="All-time earnings"
          color="warning"
        />
      </div>

{/* Charts Grid - Row 1 */}
<div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
  {/* Revenue & Invoice Analysis - Enhanced */}
  <div className="lg:col-span-2">
    <ChartContainer 
      title="Revenue & Invoice Analysis" 
      action={
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-primary" style={{ backgroundColor: COLORS.primary }}></div>
            <span>Revenue</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-success" style={{ backgroundColor: COLORS.success }}></div>
            <span>Invoices</span>
          </div>
        </div>
      }
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart 
          data={revenueTrendData} 
          margin={{ top: 20, right: 30, left: 20, bottom: 10 }}
        >
          <CartesianGrid 
            strokeDasharray="3 3" 
            stroke={isDarkMode ? '#374151' : '#e5e7eb'} 
            vertical={false}
          />
          <XAxis
            dataKey="name"
            tick={{ 
              fill: isDarkMode ? '#9ca3af' : '#64748b', 
              fontSize: 11,
              fontWeight: '500'
            }}
            axisLine={{ stroke: isDarkMode ? '#374151' : '#e5e7eb' }}
            tickLine={{ stroke: isDarkMode ? '#374151' : '#e5e7eb' }}
          />
          <YAxis
            yAxisId="left"
            tick={{ 
              fill: isDarkMode ? '#9ca3af' : '#64748b', 
              fontSize: 11 
            }}
            tickFormatter={(value) => `${formatCurrency(value)}`}
            axisLine={{ stroke: isDarkMode ? '#374151' : '#e5e7eb' }}
            tickLine={{ stroke: isDarkMode ? '#374151' : '#e5e7eb' }}
            width={80}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            tick={{ 
              fill: isDarkMode ? '#9ca3af' : '#64748b', 
              fontSize: 11 
            }}
            axisLine={{ stroke: isDarkMode ? '#374151' : '#e5e7eb' }}
            tickLine={{ stroke: isDarkMode ? '#374151' : '#e5e7eb' }}
            width={60}
          />
          <Tooltip
            formatter={(value, name) => {
              if (name === 'Revenue') return [formatCurrency(value), name];
              return [value, name];
            }}
            contentStyle={{
              borderRadius: 12,
              border: `2px solid ${isDarkMode ? '#4B5563' : '#E5E7EB'}`,
              background: isDarkMode ? '#1F2937' : 'white',
              boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 10px 10px -5px rgb(0 0 0 / 0.04)',
              fontSize: '14px',
              fontWeight: '500'
            }}
            labelStyle={{ 
              color: isDarkMode ? 'white' : 'black',
              fontSize: '13px',
              fontWeight: '600',
              marginBottom: '8px'
            }}
          />
          <Legend 
            wrapperStyle={{
              paddingTop: '10px',
              fontSize: '12px',
              fontWeight: '500'
            }}
          />
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="revenue"
            stroke={COLORS.primary}
            strokeWidth={4}
            dot={{ 
              fill: COLORS.primary, 
              strokeWidth: 2, 
              r: 5,
              stroke: 'white'
            }}
            activeDot={{ 
              r: 8, 
              fill: COLORS.primary,
              stroke: 'white',
              strokeWidth: 2
            }}
            name="Revenue"
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="invoices"
            stroke={COLORS.success}
            strokeWidth={3}
            strokeDasharray="5 5"
            dot={{ 
              fill: COLORS.success, 
              strokeWidth: 2, 
              r: 4,
              stroke: 'white'
            }}
            activeDot={{ 
              r: 7, 
              fill: COLORS.success,
              stroke: 'white',
              strokeWidth: 2
            }}
            name="Invoices"
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartContainer>
  </div>
        {/* Appointment Status Distribution */}
        <div className="lg:col-span-1">
          <ChartContainer title="Appointment Status" height={300}>
            <ResponsiveContainer width="100%" height="100%">
              <RechartsPieChart>
                <Pie
                  data={appointmentStatusData}
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  innerRadius={60}
                  paddingAngle={2}
                  dataKey="value"
                  labelLine={false}
                  label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
                >
                  {appointmentStatusData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.fill}
                      stroke={isDarkMode ? '#111827' : 'white'}
                      strokeWidth={2}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) => [value, 'Appointments']}
                  contentStyle={{
                    borderRadius: 8,
                    border: `1px solid ${isDarkMode ? '#374151' : '#e5e7eb'}`,
                    background: isDarkMode ? '#1f2937' : 'white'
                  }}
                  labelStyle={{ color: isDarkMode ? 'white' : 'black' }}
                />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  formatter={(value) => (
                    <span className="text-sm font-medium text-muted-foreground">
                      {value}
                    </span>
                  )}
                />
              </RechartsPieChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>
      </div>

      {/* Charts Grid - Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Appointments Distribution */}
        <ChartContainer 
          title="Weekly Appointments"
          action={
            <div className="text-sm text-muted-foreground bg-success/10 px-2 py-1 rounded-lg">
              Total: {weeklyAppointmentsData.reduce((sum, day) => sum + day.appointments, 0)}
            </div>
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyAppointmentsData}>
              <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#374151' : '#e5e7eb'} />
              <XAxis 
                dataKey="day" 
                tick={{ fill: isDarkMode ? '#9ca3af' : '#64748b', fontSize: 12 }}
              />
              <YAxis 
                tick={{ fill: isDarkMode ? '#9ca3af' : '#64748b', fontSize: 12 }}
              />
              <Tooltip
                formatter={(value) => [value, 'Appointments']}
                contentStyle={{
                  borderRadius: 8,
                  border: `1px solid ${isDarkMode ? '#374151' : '#e5e7eb'}`,
                  background: isDarkMode ? '#1f2937' : 'white',
                  boxShadow: '0 10px 25px -5px rgb(0 0 0 / 0.1)'
                }}
                labelStyle={{ color: isDarkMode ? 'white' : 'black' }}
              />
              <Bar 
                dataKey="appointments" 
                name="Appointments"
                fill={COLORS.success}
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </ChartContainer>

        {/* Appointment Types Distribution */}
<ChartContainer title="Appointment Types" height={300}>
  <ResponsiveContainer width="100%" height="100%">
    <RechartsPieChart>
      <Pie
        data={appointmentTypeData}
        cx="50%"
        cy="50%"
        outerRadius={80}
        innerRadius={40}
        paddingAngle={2}
        dataKey="value"
        label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
        labelLine={false}
      >
        {appointmentTypeData.map((entry, index) => (
          <Cell
            key={`cell-${index}`}
            fill={entry.fill}
            stroke={isDarkMode ? '#111827' : 'white'}
            strokeWidth={2}
          />
        ))}
      </Pie>
      <Tooltip
        formatter={(value, name) => [value, 'Appointments']}
        contentStyle={{
          borderRadius: 8,
          border: `1px solid ${isDarkMode ? '#374151' : '#e5e7eb'}`,
          background: isDarkMode ? '#1f2937' : 'white'
        }}
        labelStyle={{ color: isDarkMode ? 'white' : 'black' }}
      />
      <Legend 
        layout="vertical"
        verticalAlign="middle"
        align="right"
        wrapperStyle={{
          paddingLeft: '20px',
          fontSize: '12px'
        }}
        formatter={(value, entry) => (
          <span style={{ 
            color: isDarkMode ? '#9ca3af' : '#64748b',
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

        {/* Monthly Appointments Trend */}
        <ChartContainer 
          title="Monthly Appointments Trend"
          action={
            <div className="text-sm text-muted-foreground bg-primary/10 px-2 py-1 rounded-lg">
              Last 6 Months
            </div>
          }
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={monthlyAppointmentsData}>
              <defs>
                <linearGradient id="colorAppointments" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={COLORS.primary} stopOpacity={0.8}/>
                  <stop offset="95%" stopColor={COLORS.primary} stopOpacity={0.1}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#374151' : '#e5e7eb'} />
              <XAxis 
                dataKey="month" 
                tick={{ fill: isDarkMode ? '#9ca3af' : '#64748b', fontSize: 12 }}
              />
              <YAxis 
                tick={{ fill: isDarkMode ? '#9ca3af' : '#64748b', fontSize: 12 }}
              />
              <Tooltip
                formatter={(value) => [value, 'Appointments']}
                contentStyle={{
                  borderRadius: 8,
                  border: `1px solid ${isDarkMode ? '#374151' : '#e5e7eb'}`,
                  background: isDarkMode ? '#1f2937' : 'white',
                  boxShadow: '0 10px 25px -5px rgb(0 0 0 / 0.1)'
                }}
                labelStyle={{ color: isDarkMode ? 'white' : 'black' }}
              />
              <Area 
                type="monotone" 
                dataKey="appointments" 
                stroke={COLORS.primary} 
                fillOpacity={1} 
                fill="url(#colorAppointments)" 
                name="Appointments"
              />
            </AreaChart>
          </ResponsiveContainer>
        </ChartContainer>
      </div>

      {/* Financial Summary & Department Metrics - Row 3 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {/* Financial Overview */}
        <div className="lg:col-span-3 xl:col-span-1 space-y-4">
          <h3 className="text-xl font-bold text-foreground flex items-center gap-2">
            <Eye className="w-5 h-5 text-secondary" style={{ color: COLORS.secondary }} />
            Financial Overview
          </h3>
          <div className="space-y-4">
            <div className="bg-success/10 p-4 rounded-xl border-l-4 shadow-md transition-shadow duration-300 hover:shadow-lg hover:scale-[1.02] transform transition-all" style={{ borderColor: COLORS.success }}>
              <p className="text-sm font-medium text-muted-foreground">Paid Revenue</p>
              <h4 className="text-2xl font-extrabold text-success mt-1" style={{ color: COLORS.success }}>
                {formatCurrency(invoiceStats?.paidRevenue || 0)}
              </h4>
              <p className="text-xs font-semibold text-muted-foreground mt-0.5">
                ({invoiceStats?.paid || 0} Paid Invoices)
              </p>
            </div>
            <div className="bg-warning/10 p-4 rounded-xl border-l-4 shadow-md transition-shadow duration-300 hover:shadow-lg hover:scale-[1.02] transform transition-all" style={{ borderColor: COLORS.warning }}>
              <p className="text-sm font-medium text-muted-foreground">Pending Revenue</p>
              <h4 className="text-2xl font-extrabold text-warning mt-1" style={{ color: COLORS.warning }}>
                {formatCurrency(invoiceStats?.pendingRevenue || 0)}
              </h4>
              <p className="text-xs font-semibold text-muted-foreground mt-0.5">
                ({invoiceStats?.pending || 0} Pending Invoices)
              </p>
            </div>
            <div className="bg-info/10 p-4 rounded-xl border-l-4 shadow-md transition-shadow duration-300 hover:shadow-lg hover:scale-[1.02] transform transition-all" style={{ borderColor: COLORS.info }}>
              <p className="text-sm font-medium text-muted-foreground">Total Invoices</p>
              <h4 className="text-2xl font-extrabold text-info mt-1" style={{ color: COLORS.info }}>
                {invoiceStats?.total || 0}
              </h4>
              <p className="text-xs font-semibold text-muted-foreground mt-0.5">
                {invoiceStats?.overdue || 0} Overdue
              </p>
            </div>
          </div>
        </div>

        {/* Department Metrics */}
        <div className="lg:col-span-2 xl:col-span-3">
          <ChartContainer title="Department Staff Distribution" height={300}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentMetrics}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? '#374151' : '#e5e7eb'} />
                <XAxis
                  dataKey="name"
                  angle={-45}
                  textAnchor="end"
                  height={60}
                  interval={0}
                  tick={{ fill: isDarkMode ? '#9ca3af' : '#64748b', fontSize: 11 }}
                />
                <YAxis
                  tick={{ fill: isDarkMode ? '#9ca3af' : '#64748b', fontSize: 12 }}
                  label={{ value: 'Doctors', angle: -90, position: 'insideLeft', fill: isDarkMode ? '#9ca3af' : '#64748b', style: { textAnchor: 'middle', fontSize: 12 } }}
                />
                <Tooltip
                  formatter={(value) => [value, 'Doctors']}
                  contentStyle={{
                    borderRadius: 8,
                    border: `1px solid ${isDarkMode ? '#374151' : '#e5e7eb'}`,
                    background: isDarkMode ? '#1f2937' : 'white',
                    boxShadow: '0 10px 25px -5px rgb(0 0 0 / 0.1)'
                  }}
                  labelStyle={{ color: isDarkMode ? 'white' : 'black' }}
                />
                <Legend />
                <Bar
                  dataKey="doctors"
                  name="Doctors Count"
                  fill={COLORS.info}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </div>
      </div>
    </div>
  );
};

const Reports = () => (
  <ThemeProvider>
    <ReportsContent />
  </ThemeProvider>
);

export default Reports; 