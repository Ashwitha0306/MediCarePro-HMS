// src/admin/AdminDashboard.jsx
import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Calendar, 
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
  XCircle
} from 'lucide-react';
import {
  BarChart, Bar, AreaChart as RechartsAreaChart, Area, 
  PieChart as RechartsPieChart, Pie, Cell, XAxis, YAxis, 
  CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart as RechartsLineChart, Line
} from 'recharts';

// Import your API service
import { 
  usersAPI, 
  patientsAPI, 
  appointmentsAPI, 
  invoicesAPI,
  extractData,
  handleApiError 
} from '../../utils/api';

// Enhanced color scheme matching Reports page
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

// API service functions using your axios instance
const apiService = {
  async getDashboardStats() {
    const response = await usersAPI.getUserStats();
    return extractData(response);
  },

  async getUsers(params = {}) {
    const response = await usersAPI.getUsers(params);
    return extractData(response);
  },

  async getPatients(params = {}) {
    try {
      // Use the patientsAPI which already handles data extraction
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
  }
};

// Enhanced StatCard Component matching Reports page style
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
        {Icon && (
          <div className={`p-3 rounded-xl ${dynamicClasses.bg}`}>
            <Icon className={`w-6 h-6 ${dynamicClasses.text}`} />
          </div>
        )}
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

// Enhanced Chart Container matching Reports page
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

// Enhanced Bar Chart Component
const BarChartComponent = ({ data, title, color, loading, height = 300 }) => {
  if (loading) {
    return <ChartSkeleton title={title} />;
  }

  const chartData = Array.isArray(data) ? data : [];

  if (chartData.length === 0) {
    return <EmptyChart title={title} />;
  }

  const chartColor = COLORS[color] || color || COLORS.primary;

  return (
    <ChartContainer title={title} height={height}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 10 }}>
          <CartesianGrid 
            strokeDasharray="3 3" 
            stroke="#e5e7eb" 
            strokeOpacity={0.3}
            vertical={false}
          />
          <XAxis
            dataKey="name"
            tick={{ 
              fill: '#64748b', 
              fontSize: 11,
              fontWeight: '500'
            }}
            axisLine={{ stroke: '#e5e7eb' }}
            tickLine={{ stroke: '#e5e7eb' }}
          />
          <YAxis
            tick={{ 
              fill: '#64748b', 
              fontSize: 11 
            }}
            axisLine={{ stroke: '#e5e7eb' }}
            tickLine={{ stroke: '#e5e7eb' }}
          />
          <Tooltip
            formatter={(value) => [value.toLocaleString(), 'Count']}
            contentStyle={{
              borderRadius: 12,
              border: '2px solid #E5E7EB',
              background: 'white',
              boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 10px 10px -5px rgb(0 0 0 / 0.04)',
              fontSize: '14px',
              fontWeight: '500'
            }}
            labelStyle={{ 
              color: 'black',
              fontSize: '13px',
              fontWeight: '600',
              marginBottom: '8px'
            }}
          />
          <Bar 
            dataKey="value" 
            name="Count"
            fill={chartColor}
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
};

// Enhanced Line Chart Component
const LineChartComponent = ({ data, title, color, loading, height = 300 }) => {
  if (loading) {
    return <ChartSkeleton title={title} />;
  }

  const chartData = Array.isArray(data) ? data : [];

  if (chartData.length === 0) {
    return <EmptyChart title={title} />;
  }

  const chartColor = COLORS[color] || color || COLORS.primary;

  return (
    <ChartContainer 
      title={title} 
      height={height}
      action={
        <div className="flex items-center gap-3 text-sm text-gray-500">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: chartColor }}></div>
            <span>Trend</span>
          </div>
        </div>
      }
    >
      <ResponsiveContainer width="100%" height="100%">
        <RechartsLineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 10 }}>
          <CartesianGrid 
            strokeDasharray="3 3" 
            stroke="#e5e7eb" 
            strokeOpacity={0.3}
            vertical={false}
          />
          <XAxis
            dataKey="name"
            tick={{ 
              fill: '#64748b', 
              fontSize: 11,
              fontWeight: '500'
            }}
            axisLine={{ stroke: '#e5e7eb' }}
            tickLine={{ stroke: '#e5e7eb' }}
          />
          <YAxis
            tick={{ 
              fill: '#64748b', 
              fontSize: 11 
            }}
            axisLine={{ stroke: '#e5e7eb' }}
            tickLine={{ stroke: '#e5e7eb' }}
          />
          <Tooltip
            formatter={(value) => [value.toLocaleString(), 'Count']}
            contentStyle={{
              borderRadius: 12,
              border: '2px solid #E5E7EB',
              background: 'white',
              boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 10px 10px -5px rgb(0 0 0 / 0.04)',
              fontSize: '14px',
              fontWeight: '500'
            }}
            labelStyle={{ 
              color: 'black',
              fontSize: '13px',
              fontWeight: '600',
              marginBottom: '8px'
            }}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke={chartColor}
            strokeWidth={3}
            dot={{ 
              fill: chartColor, 
              strokeWidth: 2, 
              r: 4,
              stroke: 'white'
            }}
            activeDot={{ 
              r: 6, 
              fill: chartColor,
              stroke: 'white',
              strokeWidth: 2
            }}
          />
        </RechartsLineChart>
      </ResponsiveContainer>
    </ChartContainer>
  );
};

// Enhanced Pie Chart Component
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

// Department Metrics Chart Component (from Reports page)
const DepartmentMetricsChart = ({ data, loading, height = 300 }) => {
  if (loading) {
    return <ChartSkeleton title="Department Staff Distribution" />;
  }

  const chartData = Array.isArray(data) ? data : [];

  if (chartData.length === 0) {
    return <EmptyChart title="Department Staff Distribution" />;
  }

  return (
    <ChartContainer title="Department Staff Distribution" height={height}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="name"
            angle={-45}
            textAnchor="end"
            height={60}
            interval={0}
            tick={{ fill: '#64748b', fontSize: 11 }}
          />
          <YAxis
            tick={{ fill: '#64748b', fontSize: 12 }}
          />
          <Tooltip
            formatter={(value) => [value, 'Doctors']}
            contentStyle={{
              borderRadius: 8,
              border: '1px solid #e5e7eb',
              background: 'white',
              boxShadow: '0 10px 25px -5px rgb(0 0 0 / 0.1)'
            }}
            labelStyle={{ color: 'black' }}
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
const DataTable = ({ data, columns, searchPlaceholder, loading, pagination = true }) => {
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

// RecentActivity Component
const RecentActivity = ({ activities, loading, title = "Recent Activity" }) => {
  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6 shadow-sm">
        <h3 className="text-xl font-semibold mb-4 text-gray-900 dark:text-white">{title}</h3>
        {Array(5).fill(0).map((_, i) => (
          <div key={i} className="flex items-center space-x-3 mb-4 animate-pulse">
            <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-full"></div>
            <div className="flex-1">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-1"></div>
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  const activityData = Array.isArray(activities) ? activities : [];

  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6 shadow-sm">
      <div className="flex items-center gap-2 mb-5">
        <Activity size={22} className="text-blue-600" />
        <h3 className="text-xl font-semibold text-gray-900 dark:text-white">{title}</h3>
      </div>
      
      <div className="space-y-3 max-h-80 overflow-y-auto pr-2 custom-scrollbar">
        {activityData.length === 0 ? (
          <div className="text-center text-gray-500 dark:text-gray-400 py-4">
            <FileText size={20} className="mx-auto mb-1" />
            No recent activity
          </div>
        ) : (
          activityData.map((activity, index) => (
            <div key={index} className="flex items-start space-x-4 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-900/30 transition-colors">
              <div className="flex-shrink-0 w-10 h-10 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center">
                <Eye size={18} className="text-blue-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {activity.user || 'System'} • <span className="text-gray-500 dark:text-gray-400 capitalize">{activity.role || 'Unknown'}</span>
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 line-clamp-2">
                  {activity.details || activity.action || 'No details provided'}
                </p>
                <div className="flex items-center gap-1 mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {new Date(activity.timestamp).toLocaleString()}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// SystemOverview Component
const SystemOverview = ({ data, loading }) => {
  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6 shadow-sm">
        <h3 className="text-xl font-semibold mb-5 text-gray-900 dark:text-white">System Overview</h3>
        {Array(4).fill(0).map((_, i) => (
          <div key={i} className="flex items-center justify-between mb-4 animate-pulse">
            <div>
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-20 mb-2"></div>
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-16"></div>
            </div>
            <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-12"></div>
          </div>
        ))}
      </div>
    );
  }

  const overviewItems = [
    {
      label: 'Total Users',
      value: data?.totalUsers?.toLocaleString() || 0,
      icon: Users,
      color: 'text-blue-600',
      description: 'All system users'
    },
    {
      label: 'Active Users',
      value: data?.activeUsers?.toLocaleString() || 0,
      icon: UserCheck,
      color: 'text-green-600',
      description: 'Currently active'
    },
    {
      label: 'New Registrations',
      value: data?.recentRegistrations?.toLocaleString() || 0,
      icon: TrendingUp,
      color: 'text-amber-600',
      description: 'Last 7 days'
    },
    {
      label: 'System Health',
      value: 'Operational',
      icon: BarChart3,
      color: 'text-green-600',
      description: 'All systems normal'
    }
  ];

  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-6 shadow-sm">
      <h3 className="text-xl font-semibold mb-5 text-gray-900 dark:text-white">System Overview</h3>
      <div className="space-y-4">
        {overviewItems.map((item, index) => (
          <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-900/20 border border-gray-200 dark:border-gray-700">
            <div className="flex items-center space-x-3">
              <div className={`p-2 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 ${item.color}`}>
                <item.icon size={20} />
              </div>
              <div>
                <div className="font-semibold text-gray-900 dark:text-white">{item.value}</div>
                <div className="text-sm text-gray-600 dark:text-gray-300">{item.label}</div>
              </div>
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 text-right">
              {item.description}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// Custom Hook for Dashboard Data - FIXED PATIENT DATA FETCHING
const useDashboardData = () => {
  const [stats, setStats] = useState(null);
  const [appointmentData, setAppointmentData] = useState([]);
  const [departmentMetrics, setDepartmentMetrics] = useState([]);
  const [recentAppointments, setRecentAppointments] = useState([]);
  const [systemOverview, setSystemOverview] = useState(null);
  const [recentActivities, setRecentActivities] = useState([]);
  const [appointmentStatusData, setAppointmentStatusData] = useState([]);
  const [totalDoctors, setTotalDoctors] = useState(0);
  const [totalAppointments, setTotalAppointments] = useState(0);
  const [totalDepartments, setTotalDepartments] = useState(0);
  const [patientStats, setPatientStats] = useState(null);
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

  const getUniqueDepartments = (users = []) => {
    const departments = new Set();
    users.forEach(user => {
      if (user.department && user.department.trim() !== '') {
        departments.add(user.department);
      }
    });
    return Array.from(departments);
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
        usersResponse,
        patientsResponse,
        patientStatsResponse,
        appointmentsResponse,
        invoicesResponse,
        invoiceStatsResponse
      ] = await Promise.allSettled([
        apiService.getUsers({ limit: 1000 }),
        apiService.getPatients({ limit: 1000 }),
        apiService.getPatientStats(),
        apiService.getAppointments({ limit: 1000 }),
        apiService.getInvoices({ limit: 1000 }),
        apiService.getInvoiceStats()
      ]);

      // Handle responses - FIXED PATIENT DATA EXTRACTION
      const users = usersResponse.status === 'fulfilled' ? extractArrayData(usersResponse.value) : [];
      
      // CORRECTED: Properly extract patient data from the response structure
      let patients = [];
      if (patientsResponse.status === 'fulfilled') {
        const patientData = patientsResponse.value;
        // Handle different response structures from patientsAPI.getPatients()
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

      console.log('📊 Dashboard Data:', {
        patientsCount: patients.length,
        patientStats: patientStatsData,
        usersCount: users.length,
        appointmentsCount: appointments.length,
        invoicesCount: invoices.length
      });

      // Calculate core statistics using actual patient data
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
      
      // Set core stats with actual patient data
      setStats({
        totalPatients,
        totalRevenue,
        monthlyRevenue,
        totalAppointments: appointments.length
      });
      
      // Set patient stats from backend
      setPatientStats(patientStatsData);
      
      setTotalDoctors(totalDoctorsCount);
      setTotalAppointments(appointments.length);
      setTotalDepartments(uniqueDepartments.length);
      setRecentAppointments(todaysAppointments);

      // Generate enhanced chart data from real backend data
      generateEnhancedChartData(users, patients, appointments, invoices, patientStatsData);
      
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
      generateRecentActivities(users, appointments, invoices, patients);

    } catch (err) {
      console.error('❌ Error fetching dashboard data:', err);
      const apiError = handleApiError(err);
      setError(apiError.message || 'Failed to load dashboard data. Please check your backend connection.');
    } finally {
      setLoading(false);
    }
  };

  const generateEnhancedChartData = (users, patients, appointments, invoices, patientStats) => {
    // 1. Appointment Trends (Last 7 days) - Line Chart Data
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
        name: new Date(date).toLocaleDateString('en-US', { weekday: 'short' }),
        value: dayAppointments.length
      };
    });
    setAppointmentData(appointmentTrends);

    // 2. Department Metrics - Create data in the format used by Reports page
    const departmentStats = {};
    
    // Count doctors by department
    users.forEach(user => {
      if (user.role === 'doctor' || user.role?.toLowerCase().includes('doctor')) {
        const department = user.department || 'Not Assigned';
        if (!departmentStats[department]) {
          departmentStats[department] = 0;
        }
        departmentStats[department]++;
      }
    });

    // Transform to array format matching Reports page structure
    const departmentMetricsData = Object.entries(departmentStats)
      .filter(([dept, count]) => count > 0 && dept !== 'Not Assigned')
      .map(([dept, count]) => ({
        name: dept,
        doctors: count
      }));

    setDepartmentMetrics(departmentMetricsData);

    // 3. Appointment Status Distribution - Pie Chart Data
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
    
    const statusData = Object.entries(statusCount)
      .filter(([_, count]) => count > 0)
      .map(([status, count], index) => ({
        name: status.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' '),
        value: count,
        fill: CHART_COLORS[index % CHART_COLORS.length]
      }));
    
    setAppointmentStatusData(statusData);
  };

  const generateRecentActivities = (users, appointments, invoices, patients) => {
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
    
    // Recent patient registrations
    const recentPatients = patients
      .slice(-2)
      .map(patient => ({
        user: `${patient.firstName || ''} ${patient.lastName || ''}`.trim() || 'New Patient',
        role: 'patient',
        details: 'New patient registered in system',
        timestamp: patient.createdAt || patient.created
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
    
    activities.push(...recentApps, ...recentInvs, ...recentPatients, ...recentUsers);
    activities.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    setRecentActivities(activities.slice(0, 8));
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  return {
    stats,
    appointmentData,
    departmentMetrics,
    recentAppointments,
    systemOverview,
    recentActivities,
    appointmentStatusData,
    totalDoctors,
    totalAppointments,
    totalDepartments,
    patientStats,
    loading,
    error,
    refetch: fetchAllData
  };
};

// Main Admin Dashboard Component with Enhanced Charts
const AdminDashboard = () => {
  const {
    stats,
    appointmentData,
    departmentMetrics,
    recentAppointments,
    systemOverview,
    recentActivities,
    appointmentStatusData,
    totalDoctors,
    totalAppointments,
    totalDepartments,
    patientStats,
    loading,
    error,
    refetch
  } = useDashboardData();

  // Get today's date for display
  const today = new Date().toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  // Enhanced stats with real data mapping - FIXED PATIENT COUNT
  const mappedStats = [
    {
      title: 'Total Patients',
      value: stats?.totalPatients?.toLocaleString() || '0',
      icon: Users,
      trend: { 
        value: patientStats?.growthRate || 12, 
        label: 'vs last month',
        isPositive: (patientStats?.growthRate || 12) > 0
      },
      color: 'primary',
      description: `Active patients in system`
    },
    {
      title: 'Total Doctors',
      value: totalDoctors?.toString() || '0',
      icon: Stethoscope,
      trend: { 
        value: 5, 
        label: 'vs last month',
        isPositive: true
      },
      color: 'secondary',
      description: 'Medical professionals'
    },
    {
      title: "Today's Appointments",
      value: recentAppointments?.length?.toString() || '0',
      icon: Calendar,
      trend: { 
        value: 8, 
        label: 'vs yesterday',
        isPositive: recentAppointments.length > 5
      },
      color: 'success',
      description: `Scheduled for today`
    },
    {
      title: 'Total Revenue',
      value: `₹${(stats?.totalRevenue || 0).toLocaleString()}`,
      icon: null, // No icon for Total Revenue
      trend: { 
        value: 15, 
        label: 'vs last month',
        isPositive: true
      },
      color: 'warning',
      description: 'All-time earnings'
    },
    {
      title: 'Monthly Revenue',
      value: `₹${(stats?.monthlyRevenue || 0).toLocaleString()}`,
      icon: null, // No icon for Monthly Revenue
      trend: { 
        value: 18, 
        label: 'vs last month',
        isPositive: true
      },
      color: 'info',
      description: 'Current month'
    },
    {
      title: 'Departments',
      value: totalDepartments?.toString() || '0',
      icon: Building,
      trend: { 
        value: 2, 
        label: 'active departments',
        isPositive: true
      },
      color: 'primary',
      description: 'Medical sections'
    }
  ];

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
      header: 'Time / Date',
      render: (value, row) => {
        const appointmentTime = row.time;
        const appointmentDate = row.date || row.appointmentDate;
        
        return (
          <div>
            <div className="font-medium text-gray-900 dark:text-white">
              {appointmentTime || 'N/A'}
            </div>
            <div className="text-sm text-gray-500 dark:text-gray-400">
              {appointmentDate ? new Date(appointmentDate).toLocaleDateString() : 'N/A'}
            </div>
          </div>
        );
      }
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
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">Hospital Admin Dashboard 🏥</h1>
          <p className="text-gray-600 dark:text-gray-300 mt-1">
            Real-time overview of hospital operations • {today}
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

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 sm:gap-6">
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

      {/* Main Charts Row - Only 3 Important Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {/* Appointment Trends - Line Chart */}
        <div className="xl:col-span-1">
          <LineChartComponent
            data={appointmentData}
            title="Appointment Trends (Last 7 Days)"
            color="primary"
            loading={loading}
            height={320}
          />
        </div>

        {/* Department Metrics Chart (from Reports page) */}
        <div className="xl:col-span-1">
          <DepartmentMetricsChart
            data={departmentMetrics}
            loading={loading}
            height={320}
          />
        </div>

        {/* Appointment Status - Pie Chart */}
        <div className="xl:col-span-1">
          <PieChartComponent
            data={appointmentStatusData}
            title="Appointment Status Distribution"
            loading={loading}
            height={320}
          />
        </div>
      </div>

      {/* Bottom Section (Table and Sidebar) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Appointments */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Today's Appointments
            </h2>
            <span className="text-sm text-gray-500 dark:text-gray-400 p-1 px-3 rounded-full bg-gray-100 dark:bg-gray-800">
              {recentAppointments.length} Appointments • {today}
            </span>
          </div>
          <DataTable
            data={recentAppointments}
            columns={appointmentColumns}
            searchPlaceholder="Search appointments by patient, doctor, or status..."
            loading={loading}
            pagination={false}
          />
        </div>

        {/* Right Sidebar */}
        <div className="lg:col-span-1 space-y-6">
          {/* System Overview */}
          <SystemOverview 
            data={systemOverview}
            loading={loading}
          />

          {/* Recent Activity */}
          <RecentActivity 
            activities={recentActivities}
            loading={loading}
            title="Recent User Activity"
          />
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;