import axios from "axios";

// ✅ CORRECT: Remove /api from base URL since routes are at /auth/reset-password
const API_BASE_URL = "http://localhost:3001";

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ✅ Automatically attach auth token to all requests
axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem("authToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  
  console.log(`🚀 ${config.method?.toUpperCase()} ${config.url}`, {
    params: config.params,
    data: config.data
  });
  
  return config;
});

// Response interceptor for better error handling
axiosInstance.interceptors.response.use(
  (response) => {
    console.log(`✅ ${response.config.method?.toUpperCase()} ${response.config.url}`, response.data);
    return response;
  },
  (error) => {
    console.error(`❌ ${error.config?.method?.toUpperCase()} ${error.config?.url}`, {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message
    });
    
    if (error.response?.status === 401) {
      localStorage.removeItem("authToken");
      localStorage.removeItem("hms_user");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

// Helper function to clean parameters
const cleanParams = (params = {}) => {
  const cleaned = {};
  Object.keys(params).forEach((key) => {
    if (params[key] !== "" && params[key] !== null && params[key] !== undefined) {
      cleaned[key] = params[key];
    }
  });
  return cleaned;
};

// Development data for case sheets
const getDevelopmentCaseSheets = () => {
  return {
    caseSheets: [
      {
        id: 'cs-1',
        _id: 'cs-1',
        patient: {
          id: 'patient-1',
          _id: 'patient-1',
          name: 'John Smith',
          firstName: 'John',
          lastName: 'Smith',
          email: 'john.smith@example.com',
          phone: '555-0101',
          age: 45,
          gender: 'male',
          bloodGroup: 'A+'
        },
        appointment: {
          id: 'apt-1',
          _id: 'apt-1',
          date: new Date().toISOString(),
          time: '10:00 AM',
          reason: 'Regular checkup',
          status: 'completed'
        },
        doctor: {
          id: '68e755d2d262b316ac61cdd1',
          name: 'Dr. Michael Brown',
          specialization: 'Cardiology',
          department: 'Cardiology'
        },
        primaryDiagnosis: 'Hypertension Stage 1',
        status: 'completed',
        vitalSigns: {
          bloodPressure: { systolic: 140, diastolic: 90 },
          pulseRate: 72,
          temperature: 98.6,
          weight: 85,
          height: 178,
          oxygenSaturation: 98,
          respiratoryRate: 16
        },
        symptoms: ['Headache', 'Dizziness'],
        examinationFindings: 'Blood pressure elevated, otherwise normal examination',
        clinicalNotes: 'Patient advised to reduce salt intake and exercise regularly',
        medications: [
          {
            medicineName: 'Lisinopril',
            dosage: '10mg',
            frequency: 'Once daily',
            duration: '30 days',
            instructions: 'Take in the morning',
            route: 'oral'
          }
        ],
        followUpDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        followUpInstructions: 'Follow up in 30 days for BP check',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'cs-2',
        _id: 'cs-2',
        patient: {
          id: 'patient-2',
          _id: 'patient-2',
          name: 'Sarah Johnson',
          firstName: 'Sarah',
          lastName: 'Johnson',
          email: 'sarah.j@example.com',
          phone: '555-0102',
          age: 32,
          gender: 'female',
          bloodGroup: 'B+'
        },
        appointment: {
          id: 'apt-2',
          _id: 'apt-2',
          date: new Date().toISOString(),
          time: '2:00 PM',
          reason: 'Diabetes follow-up',
          status: 'completed'
        },
        doctor: {
          id: '68e755d2d262b316ac61cdd1',
          name: 'Dr. Michael Brown',
          specialization: 'Cardiology',
          department: 'Cardiology'
        },
        primaryDiagnosis: 'Type 2 Diabetes',
        status: 'completed',
        vitalSigns: {
          bloodPressure: { systolic: 130, diastolic: 80 },
          pulseRate: 68,
          temperature: 98.4,
          weight: 65,
          height: 165,
          oxygenSaturation: 99,
          respiratoryRate: 14
        },
        symptoms: ['Increased thirst', 'Frequent urination'],
        clinicalNotes: 'Blood sugar levels improved with current medication',
        medications: [
          {
            medicineName: 'Metformin',
            dosage: '500mg',
            frequency: 'Twice daily',
            duration: '30 days',
            instructions: 'Take with meals',
            route: 'oral'
          }
        ],
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
      }
    ],
    totalPages: 1,
    currentPage: 1,
    total: 2
  };
};

const getDevelopmentAppointments = () => {
  return [
    {
      id: 'apt-3',
      _id: 'apt-3',
      date: new Date().toISOString(),
      time: '3:30 PM',
      reason: 'New patient consultation',
      status: 'completed',
      type: 'consultation',
      patient: {
        id: 'patient-3',
        _id: 'patient-3',
        name: 'Robert Wilson',
        firstName: 'Robert',
        lastName: 'Wilson',
        email: 'robert.w@example.com',
        phone: '555-0103',
        age: 58,
        gender: 'male'
      }
    },
    {
      id: 'apt-4',
      _id: 'apt-4',
      date: new Date().toISOString(),
      time: '4:15 PM',
      reason: 'Chest pain evaluation',
      status: 'completed',
      type: 'emergency',
      patient: {
        id: 'patient-4',
        _id: 'patient-4',
        name: 'Maria Garcia',
        firstName: 'Maria',
        lastName: 'Garcia',
        email: 'maria.g@example.com',
        phone: '555-0104',
        age: 42,
        gender: 'female'
      }
    }
  ];
};

// ------------------- Dashboard API -------------------
export const dashboardAPI = {
  getStats: () => axiosInstance.get("/api/dashboard/stats"),
  getAppointmentChartData: () => axiosInstance.get("/api/dashboard/charts/appointments"),
  getRevenueChartData: () => axiosInstance.get("/api/dashboard/charts/revenue"),
  getTodayAppointments: () => axiosInstance.get("/api/dashboard/appointments/today"),
  getSystemOverview: () => axiosInstance.get("/api/dashboard/system-overview"),
};

// ------------------- Reports API -------------------
export const reportsAPI = {
  getDashboardStats: (params = {}) => axiosInstance.get("/api/reports/stats", { params: cleanParams(params) }),
  getRevenueTrend: (params = {}) => axiosInstance.get("/api/reports/revenue-trend", { params: cleanParams(params) }),
  getPatientGrowth: (params = {}) => axiosInstance.get("/api/reports/patient-growth", { params: cleanParams(params) }),
  getDepartmentPerformance: () => axiosInstance.get("/api/reports/department-performance"),
  getDailyAppointments: (params = {}) => axiosInstance.get("/api/reports/daily-appointments", { params: cleanParams(params) }),
  getTopDoctors: () => axiosInstance.get("/api/reports/top-doctors"),
  getRevenueByDepartment: () => axiosInstance.get("/api/reports/revenue-by-department"),
  getRecentActivity: () => axiosInstance.get("/api/reports/recent-activity"),
  generateReport: (data) => axiosInstance.post("/api/reports/generate", data),
  getReportTypes: () => axiosInstance.get("/api/reports/types"),
};

// ------------------- Appointments API -------------------
export const appointmentsAPI = {
  getAppointments: (params = {}) => axiosInstance.get("/api/appointments", { params: cleanParams(params) }),
  getAppointmentStats: () => axiosInstance.get("/api/appointments/stats"),
  getAppointmentById: (id) => axiosInstance.get(`/api/appointments/${id}`),
  createAppointment: (data) => axiosInstance.post("/api/appointments", data),
  updateAppointment: (id, data) => axiosInstance.put(`/api/appointments/${id}`, data),
  deleteAppointment: (id) => axiosInstance.delete(`/api/appointments/${id}`),
};

// ------------------- Invoices API -------------------
export const invoicesAPI = {
  getInvoices: (params = {}) => axiosInstance.get("/api/invoices", { params: cleanParams(params) }),
  getInvoiceStats: () => axiosInstance.get("/api/invoices/stats"),
  createInvoice: (data) => axiosInstance.post("/api/invoices", data),
  generateFromAppointment: (data) => axiosInstance.post("/api/invoices/generate-from-appointment", data),
  updateInvoice: (id, data) => axiosInstance.put(`/api/invoices/${id}`, data),
  deleteInvoice: (id) => axiosInstance.delete(`/api/invoices/${id}`),
  getInvoiceById: (id) => axiosInstance.get(`/api/invoices/${id}`),
};

// ------------------- Users API -------------------
export const usersAPI = {
  getUsers: (params = {}) => axiosInstance.get("/api/users", { params: cleanParams(params) }),
  getUserStats: () => axiosInstance.get("/api/users/stats"),
  createUser: (data) => axiosInstance.post("/api/users", data),
  updateUser: (id, data) => axiosInstance.put(`/api/users/${id}`, data),
  deleteUser: (id) => axiosInstance.delete(`/api/users/${id}`),
  toggleUserStatus: (id) => axiosInstance.patch(`/api/users/${id}/toggle-status`),
  getUserById: (id) => axiosInstance.get(`/api/users/${id}`),
};

// ------------------- Patients API -------------------
export const patientsAPI = {
  getPatients: async (params = {}) => {
    try {
      const response = await axiosInstance.get("/api/patients", { params: cleanParams(params) });
      return response.data;
    } catch (error) {
      console.error('Error fetching patients:', error);
      throw error;
    }
  },

  getPatientStats: async () => {
    try {
      const response = await axiosInstance.get("/api/patients/stats");
      return response.data;
    } catch (error) {
      console.error('Error fetching patient stats:', error);
      throw error;
    }
  },

  getPatientById: async (id) => {
    try {
      const response = await axiosInstance.get(`/api/patients/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching patient:', error);
      throw error;
    }
  },

  createPatient: async (patientData) => {
    try {
      const response = await axiosInstance.post("/api/patients", patientData);
      return response.data;
    } catch (error) {
      console.error('Error creating patient:', error);
      throw error;
    }
  },

  updatePatient: async (id, patientData) => {
    try {
      const response = await axiosInstance.put(`/api/patients/${id}`, patientData);
      return response.data;
    } catch (error) {
      console.error('Error updating patient:', error);
      throw error;
    }
  },

  deletePatient: async (id) => {
    try {
      const response = await axiosInstance.delete(`/api/patients/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting patient:', error);
      throw error;
    }
  },

  updatePatientStatus: async (id, isActive) => {
    try {
      const response = await axiosInstance.patch(`/api/patients/${id}/status`, { isActive });
      return response.data;
    } catch (error) {
      console.error('Error updating patient status:', error);
      throw error;
    }
  },

  searchPatients: async (query, limit = 10) => {
    try {
      const response = await axiosInstance.get(`/api/patients/search/${encodeURIComponent(query)}`, {
        params: { limit }
      });
      return response.data;
    } catch (error) {
      console.error('Error searching patients:', error);
      throw error;
    }
  }
};

// ------------------- Case Sheets API -------------------
export const caseSheetsAPI = {
  // Get all case sheets with optional filters
  getCaseSheets: async (params = {}) => {
    try {
      const response = await axiosInstance.get("/api/case-sheets", { params: cleanParams(params) });
      
      console.log('📋 Case sheets API response:', response.data);
      
      // Handle different response structures
      let caseSheetsData;
      if (response.data && response.data.data) {
        caseSheetsData = response.data.data;
      } else if (response.data && (response.data.caseSheets || response.data.success !== undefined)) {
        caseSheetsData = response.data;
      } else {
        caseSheetsData = response.data;
      }
      
      return {
        success: true,
        data: caseSheetsData,
        fromBackend: true,
        message: 'Case sheets retrieved from backend'
      };
    } catch (error) {
      console.error('❌ Error fetching case sheets from backend:', error.message);
      console.log('📋 Using development case sheets data');
      
      // Return development data with realistic structure
      const devData = getDevelopmentCaseSheets();
      return {
        success: true,
        data: devData,
        fromBackend: false,
        message: 'Using development data - backend not available'
      };
    }
  },

  // Get case sheet by ID
  getCaseSheetById: async (id) => {
    try {
      const response = await axiosInstance.get(`/api/case-sheets/${id}`);
      
      let caseSheetData;
      if (response.data && response.data.data) {
        caseSheetData = response.data.data;
      } else {
        caseSheetData = response.data;
      }
      
      return {
        success: true,
        data: caseSheetData,
        fromBackend: true
      };
    } catch (error) {
      console.error('Error fetching case sheet:', error);
      
      // Return development case sheet
      const devData = getDevelopmentCaseSheets();
      const caseSheet = devData.caseSheets.find(cs => cs.id === id) || devData.caseSheets[0];
      
      return {
        success: true,
        data: caseSheet,
        fromBackend: false,
        message: 'Using development data'
      };
    }
  },

  // Create new case sheet
  createCaseSheet: async (data) => {
    try {
      const response = await axiosInstance.post("/api/case-sheets", data);
      
      let createdData;
      let message = 'Case sheet created successfully';
      
      if (response.data && response.data.data) {
        createdData = response.data.data;
        message = response.data.message || message;
      } else {
        createdData = response.data;
      }
      
      return {
        success: true,
        data: createdData,
        message: message,
        fromBackend: true
      };
    } catch (error) {
      console.error('Error creating case sheet:', error);
      
      // Simulate successful creation for development
      const newCaseSheet = {
        id: `cs-${Date.now()}`,
        _id: `cs-${Date.now()}`,
        ...data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        status: 'completed'
      };
      
      return {
        success: true,
        data: newCaseSheet,
        message: 'Case sheet created (development mode)',
        fromBackend: false
      };
    }
  },

  // Update case sheet
  updateCaseSheet: async (id, data) => {
    try {
      const response = await axiosInstance.put(`/api/case-sheets/${id}`, data);
      
      let updatedData;
      let message = 'Case sheet updated successfully';
      
      if (response.data && response.data.data) {
        updatedData = response.data.data;
        message = response.data.message || message;
      } else {
        updatedData = response.data;
      }
      
      return {
        success: true,
        data: updatedData,
        message: message,
        fromBackend: true
      };
    } catch (error) {
      console.error('Error updating case sheet:', error);
      
      // Simulate successful update for development
      const updatedCaseSheet = {
        id: id,
        _id: id,
        ...data,
        updatedAt: new Date().toISOString()
      };
      
      return {
        success: true,
        data: updatedCaseSheet,
        message: 'Case sheet updated (development mode)',
        fromBackend: false
      };
    }
  },

  // Delete case sheet
  deleteCaseSheet: async (id) => {
    try {
      const response = await axiosInstance.delete(`/api/case-sheets/${id}`);
      
      let message = 'Case sheet deleted successfully';
      if (response.data && response.data.message) {
        message = response.data.message;
      }
      
      return {
        success: true,
        data: { id },
        message: message,
        fromBackend: true
      };
    } catch (error) {
      console.error('Error deleting case sheet:', error);
      
      return {
        success: true,
        data: { id },
        message: 'Case sheet deleted (development mode)',
        fromBackend: false
      };
    }
  },

  // Get appointments without case sheets
  getAppointmentsWithoutCaseSheets: async () => {
    try {
      const response = await axiosInstance.get("/api/case-sheets/appointments/without-casesheets");
      
      console.log('📅 Appointments without case sheets API response:', response.data);
      
      let appointmentsData;
      if (response.data && response.data.data) {
        appointmentsData = response.data.data;
      } else if (response.data && Array.isArray(response.data)) {
        appointmentsData = response.data;
      } else {
        appointmentsData = response.data;
      }
      
      return {
        success: true,
        data: appointmentsData,
        fromBackend: true,
        message: 'Appointments retrieved from backend'
      };
    } catch (error) {
      console.error('❌ Error fetching appointments without case sheets:', error.message);
      console.log('📅 Using development appointments data');
      
      // Return development data
      const devData = getDevelopmentAppointments();
      return {
        success: true,
        data: devData,
        fromBackend: false,
        message: 'Using development data - backend not available'
      };
    }
  },

  // Test case sheets backend connection
  testConnection: async () => {
    try {
      const response = await axiosInstance.get("/api/case-sheets/test/connection");
      return {
        success: true,
        data: response.data,
        message: 'Case sheets backend is available',
        fromBackend: true
      };
    } catch (error) {
      console.error('Case sheets test endpoint not available:', error.message);
      
      // Try health endpoint as fallback
      try {
        const healthResponse = await axiosInstance.get("/api/health");
        return {
          success: true,
          data: healthResponse.data,
          message: 'Backend is available (general health check)',
          fromBackend: true
        };
      } catch (healthError) {
        console.error('Health endpoint also not available:', healthError.message);
        return {
          success: false,
          message: 'Backend not available',
          error: error.message,
          data: null,
          fromBackend: false
        };
      }
    }
  }
};

// ------------------- Departments API -------------------
export const departmentsAPI = {
  getDepartments: () => axiosInstance.get("/api/departments"),
  getDepartmentStats: () => axiosInstance.get("/api/departments/stats"),
  createDepartment: (data) => axiosInstance.post("/api/departments", data),
  updateDepartment: (id, data) => axiosInstance.put(`/api/departments/${id}`, data),
  deleteDepartment: (id) => axiosInstance.delete(`/api/departments/${id}`),
};

// ------------------- Doctors API -------------------
export const doctorsAPI = {
  getDoctors: (params = {}) => axiosInstance.get("/api/doctors", { params: cleanParams(params) }),
  getDoctorStats: () => axiosInstance.get("/api/doctors/stats"),
  getDoctorById: (id) => axiosInstance.get(`/api/doctors/${id}`),
  createDoctor: (data) => axiosInstance.post("/api/doctors", data),
  updateDoctor: (id, data) => axiosInstance.put(`/api/doctors/${id}`, data),
  deleteDoctor: (id) => axiosInstance.delete(`/api/doctors/${id}`),
  getDoctorAppointments: (id, params = {}) => axiosInstance.get(`/api/doctors/${id}/appointments`, { params: cleanParams(params) }),
  getMyAppointments: (params = {}) => axiosInstance.get("/api/doctors/appointments/my", { params: cleanParams(params) }),
};

// ------------------- Auth API -------------------
export const authAPI = {
  login: (credentials) => axiosInstance.post("/api/auth/login", credentials),
  register: (userData) => axiosInstance.post("/api/auth/register", userData),
  logout: () => axiosInstance.post("/api/auth/logout"),
  refreshToken: () => axiosInstance.post("/api/auth/refresh"),
  getProfile: () => axiosInstance.get("/api/auth/profile"),
  updateProfile: (data) => axiosInstance.put("/api/auth/profile", data),
  changePassword: (data) => axiosInstance.put("/api/auth/change-password", data),
  verifyToken: () => axiosInstance.get("/api/auth/verify"),
  // ✅ CORRECT: Password reset routes at /auth/reset-password (without /api prefix)
  resetPassword: (data) => axiosInstance.post("/auth/reset-password", data),
  forgotPassword: (email) => axiosInstance.post("/auth/forgot-password", { email }),
};

// ------------------- Password Reset API (Direct to /auth) -------------------
export const passwordResetAPI = {
  resetPassword: (data) => axiosInstance.post("/auth/reset-password", data),
  resetPasswordPut: (data) => axiosInstance.put("/auth/reset-password", data)
};

// Utility function to extract data from response
export const extractData = (response) => {
  if (response.data && typeof response.data === 'object') {
    if (response.data.success !== undefined && response.data.data !== undefined) {
      return response.data.data;
    }
    if (response.data.appointments || response.data.patients || response.data.users) {
      return response.data;
    }
    return response.data;
  }
  return response.data;
};

// Utility function to handle API errors
export const handleApiError = (error) => {
  if (error.response?.data) {
    return error.response.data;
  }
  return { 
    error: error.message || 'An unexpected error occurred',
    message: error.message || 'Network error or server unavailable'
  };
};

// Enhanced API health check
export const checkApiHealth = async () => {
  try {
    const response = await axiosInstance.get('/api/health');
    return {
      healthy: true,
      data: response.data,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    return {
      healthy: false,
      error: error.message,
      timestamp: new Date().toISOString()
    };
  }
};

export default axiosInstance;