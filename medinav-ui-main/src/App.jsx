import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import ProtectedRoute from "@/components/ui/ProtectedRoute";
import Layout from "@/components/layout/Layout";

// Pages
import Login from "@/pages/Login";
import Unauthorized from "@/pages/Unauthorized";
import NotFound from "@/pages/NotFound";
import ResetPassword from "@/pages/ResetPassword"; // Add this import

// Admin Pages
import AdminDashboard from "@/pages/admin/AdminDashboard";
import UserManagement from "@/pages/admin/UserManagement";
import Reports from "@/pages/admin/Reports";
import AdminAppointments from "@/pages/admin/Appointments";
import AdminInvoices from "@/pages/admin/Invoices";

// Doctor Pages  
import DoctorDashboard from "@/pages/doctor/DoctorDashboard";
import DoctorAppointments from "@/pages/doctor/DoctorAppointments";
import CaseSheets from "@/pages/doctor/CaseSheets";
import PatientHistory from "@/pages/doctor/PatientHistory";

// Receptionist Pages
import ReceptionistDashboard from "@/pages/receptionist/ReceptionistDashboard";
import RegisterPatient from "@/pages/receptionist/RegisterPatient";
import ReceptionistAppointments from "@/pages/receptionist/Appointments";
import ReceptionistBilling from "@/pages/receptionist/Billing";
import Patients from "@/pages/receptionist/Patients";

// Patient Pages
import PatientDashboard from "@/pages/patient/PatientDashboard";
import BookAppointment from "@/pages/patient/BookAppointment";
import PatientAppointments from "@/pages/patient/Appointments";
import PatientCaseSheets from "@/pages/patient/CaseSheets";
import PatientBilling from "@/pages/patient/Billing";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              {/* Public Routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/reset-password" element={<ResetPassword />} /> {/* Add this route */}
              <Route path="/unauthorized" element={<Unauthorized />} />
              
              {/* Protected Routes */}
              <Route path="/" element={
                <ProtectedRoute fallback="/login">
                  <Layout />
                </ProtectedRoute>
              }>
                {/* Redirect root to role-based dashboard */}
                <Route index element={<Navigate to="/dashboard" replace />} />
                
                {/* Admin Routes */}
                <Route path="admin/dashboard" element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                } />
                <Route path="admin/users" element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <UserManagement />
                  </ProtectedRoute>
                } />
                <Route path="admin/appointments" element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminAppointments />
                  </ProtectedRoute>
                } />
                <Route path="admin/invoices" element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminInvoices />
                  </ProtectedRoute>
                } />
                <Route path="admin/reports" element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <Reports />
                  </ProtectedRoute>
                } />
                
                {/* Doctor Routes */}
                <Route path="doctor/dashboard" element={
                  <ProtectedRoute allowedRoles={['doctor']}>
                    <DoctorDashboard />
                  </ProtectedRoute>
                } />
                <Route path="doctor/appointments" element={
                  <ProtectedRoute allowedRoles={['doctor']}>
                    <DoctorAppointments />
                  </ProtectedRoute>
                } />
                <Route path="doctor/case-sheets" element={
                  <ProtectedRoute allowedRoles={['doctor']}>
                    <CaseSheets />
                  </ProtectedRoute>
                } />
                <Route path="doctor/patient-history" element={
                  <ProtectedRoute allowedRoles={['doctor']}>
                    <PatientHistory />
                  </ProtectedRoute>
                } />
                
                {/* Receptionist Routes */}
                <Route path="receptionist/dashboard" element={
                  <ProtectedRoute allowedRoles={['receptionist']}>
                    <ReceptionistDashboard />
                  </ProtectedRoute>
                } />
                <Route path="receptionist/register-patient" element={
                  <ProtectedRoute allowedRoles={['receptionist']}>
                    <RegisterPatient />
                  </ProtectedRoute>
                } />
                <Route path="receptionist/appointments" element={
                  <ProtectedRoute allowedRoles={['receptionist']}>
                    <ReceptionistAppointments />
                  </ProtectedRoute>
                } />
                <Route path="receptionist/billing" element={
                  <ProtectedRoute allowedRoles={['receptionist']}>
                    <ReceptionistBilling />
                  </ProtectedRoute>
                } />
                <Route path="receptionist/patients" element={
                  <ProtectedRoute allowedRoles={['receptionist']}>
                    <Patients />
                  </ProtectedRoute>
                } />
                
                {/* Patient Routes */}
                <Route path="patient/dashboard" element={
                  <ProtectedRoute allowedRoles={['patient']}>
                    <PatientDashboard />
                  </ProtectedRoute>
                } />
                <Route path="patient/book-appointment" element={
                  <ProtectedRoute allowedRoles={['patient']}>
                    <BookAppointment />
                  </ProtectedRoute>
                } />
                <Route path="patient/appointments" element={
                  <ProtectedRoute allowedRoles={['patient']}>
                    <PatientAppointments />
                  </ProtectedRoute>
                } />
                <Route path="patient/case-sheets" element={
                  <ProtectedRoute allowedRoles={['patient']}>
                    <PatientCaseSheets />
                  </ProtectedRoute>
                } />
                <Route path="patient/billing" element={
                  <ProtectedRoute allowedRoles={['patient']}>
                    <PatientBilling />
                  </ProtectedRoute>
                } />
                
                {/* Generic dashboard route that redirects based on user role */}
                <Route path="dashboard" element={<DashboardRedirect />} />
              </Route>
              
              {/* Catch all route */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

// Component to redirect to role-based dashboard
const DashboardRedirect = () => {
  const { user } = useAuth();
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  
  const roleBasedRedirect = {
    admin: '/admin/dashboard',
    doctor: '/doctor/dashboard', 
    receptionist: '/receptionist/dashboard',
    patient: '/patient/dashboard',
    nurse: '/doctor/dashboard',
    staff: '/admin/dashboard'
  };
  
  return <Navigate to={roleBasedRedirect[user.role] || '/dashboard'} replace />;
};

export default App;