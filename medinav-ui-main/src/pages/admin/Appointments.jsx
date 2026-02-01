import { useState, useEffect } from 'react';
import { 
  Calendar, 
  Clock, 
  User, 
  Search, 
  Filter, 
  Plus, 
  RefreshCw, 
  Eye, 
  Stethoscope, 
  Phone, 
  Mail, 
  MapPin,
  Edit,
  Trash2,
  MoreVertical,
  AlertCircle,
  CheckCircle,
  XCircle,
  Clock4
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useAppointments, useAppointmentStats } from '@/hooks/useAppointments';
import { appointmentsAPI, patientsAPI, usersAPI } from '@/utils/api';

const Appointments = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [appointmentToDelete, setAppointmentToDelete] = useState(null);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loadingPatients, setLoadingPatients] = useState(false);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [creatingAppointment, setCreatingAppointment] = useState(false);
  const [updatingAppointment, setUpdatingAppointment] = useState(false);
  const [deletingAppointment, setDeletingAppointment] = useState(false);
  const { toast } = useToast();

  // Form state for new/edit appointment
  const [appointmentForm, setAppointmentForm] = useState({
    patient: '',
    doctor: '',
    date: '',
    time: '',
    reason: '',
    type: 'consultation',
    priority: 'normal',
    status: 'scheduled',
    notes: ''
  });

  const [formErrors, setFormErrors] = useState({});

  const { 
    appointments, 
    loading, 
    error, 
    refetch,
    pagination 
  } = useAppointments({
    search: debouncedSearch,
    status: statusFilter === 'all' ? '' : statusFilter
  });

  const { stats } = useAppointmentStats();

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Load patients and doctors for dropdowns
  const loadPatientsAndDoctors = async () => {
    try {
      console.log('🔄 Loading patients and doctors for dropdowns...');
      
      // Load patients for dropdown
      setLoadingPatients(true);
      const patientsResponse = await patientsAPI.getPatients({ 
        limit: 1000,
        page: 1 
      });
      console.log('📋 Patients API raw response:', patientsResponse);
      
      let patientsData = patientsResponse;
      
      console.log('✅ Patients data structure:', patientsData);
      
      let actualPatients = [];
      if (patientsData?.patients && Array.isArray(patientsData.patients)) {
        actualPatients = patientsData.patients;
      } else if (patientsData?.data?.patients && Array.isArray(patientsData.data.patients)) {
        actualPatients = patientsData.data.patients;
      } else if (Array.isArray(patientsData)) {
        actualPatients = patientsData;
      } else if (patientsData?.data && Array.isArray(patientsData.data)) {
        actualPatients = patientsData.data;
      } else if (patientsData?.success && patientsData.data?.patients) {
        actualPatients = patientsData.data.patients;
      }
      
      console.log('✅ Final patients list:', actualPatients.length, actualPatients);
      setPatients(Array.isArray(actualPatients) ? actualPatients : []);

      // Load doctors (users with doctor role) for dropdown
      setLoadingDoctors(true);
      
      const usersResponse = await usersAPI.getUsers({ 
        limit: 1000,
        page: 1
      });
      console.log('👨‍⚕️ Users API raw response:', usersResponse);
      
      let usersData = usersResponse?.data || usersResponse;
      
      console.log('✅ Users data structure:', usersData);
      
      let actualUsers = [];
      if (usersData?.users && Array.isArray(usersData.users)) {
        actualUsers = usersData.users;
      } else if (usersData?.data?.users && Array.isArray(usersData.data.users)) {
        actualUsers = usersData.data.users;
      } else if (Array.isArray(usersData)) {
        actualUsers = usersData;
      } else if (usersData?.data && Array.isArray(usersData.data)) {
        actualUsers = usersData.data;
      } else if (usersData?.success && usersData.data?.users) {
        actualUsers = usersData.data.users;
      }
      
      // Filter for active doctors only
      const doctorsList = Array.isArray(actualUsers) ? actualUsers.filter(user => {
        const isDoctor = user.role?.toLowerCase() === 'doctor';
        const isActive = user.isActive !== false && user.status !== 'Inactive';
        console.log(`User ${user.firstName} ${user.lastName}: role=${user.role}, isActive=${user.isActive}, status=${user.status}`);
        return isDoctor && isActive;
      }) : [];
      
      console.log('✅ Loaded doctors:', doctorsList.length, doctorsList);
      setDoctors(doctorsList);
      
    } catch (error) {
      console.error('❌ Error loading patients or doctors:', error);
      toast({
        title: "Error",
        description: "Failed to load patients or doctors data",
        variant: "destructive"
      });
      setPatients([]);
      setDoctors([]);
    } finally {
      setLoadingPatients(false);
      setLoadingDoctors(false);
    }
  };

  // Enhanced loading with better error handling
  useEffect(() => {
    if (isCreateDialogOpen || isEditDialogOpen) {
      loadPatientsAndDoctors();
    }
  }, [isCreateDialogOpen, isEditDialogOpen]);

  const getStatusColor = (status) => {
    if (!status) return 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-700';
    
    switch (status.toLowerCase()) {
      case 'scheduled': 
        return 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800';
      case 'confirmed': 
        return 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800';
      case 'completed': 
        return 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800';
      case 'cancelled': 
        return 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800';
      case 'in progress': 
        return 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-300 dark:border-yellow-800';
      default: 
        return 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-700';
    }
  };

  const getStatusIcon = (status) => {
    if (!status) return Clock4;
    
    switch (status.toLowerCase()) {
      case 'scheduled': return Clock;
      case 'confirmed': return CheckCircle;
      case 'completed': return CheckCircle;
      case 'cancelled': return XCircle;
      case 'in progress': return Clock4;
      default: return Clock4;
    }
  };

  const getPriorityColor = (priority) => {
    if (!priority) return 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-700';
    
    switch (priority.toLowerCase()) {
      case 'high': 
        return 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800';
      case 'normal': 
        return 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800';
      case 'low': 
        return 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800';
      default: 
        return 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-700';
    }
  };

  const formatStatus = (status) => {
    if (!status) return 'Unknown';
    return status.split(' ').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  const handleStatusFilterChange = (value) => {
    setStatusFilter(value);
  };

  const resetForm = () => {
    setAppointmentForm({
      patient: '',
      doctor: '',
      date: '',
      time: '',
      reason: '',
      type: 'consultation',
      priority: 'normal',
      status: 'scheduled',
      notes: ''
    });
    setFormErrors({});
  };

  // FIXED: Properly handle form input changes for all input types
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setAppointmentForm(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user starts typing
    if (formErrors[name]) {
      setFormErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  // FIXED: Properly handle select changes
  const handleSelectChange = (field, value) => {
    setAppointmentForm(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Clear error when user selects something
    if (formErrors[field]) {
      setFormErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  // Validate form
  const validateForm = () => {
    const errors = {};
    
    if (!appointmentForm.patient) errors.patient = 'Please select a patient';
    if (!appointmentForm.doctor) errors.doctor = 'Please select a doctor';
    if (!appointmentForm.date) errors.date = 'Please select a date';
    if (!appointmentForm.time) errors.time = 'Please select a time';
    if (!appointmentForm.reason.trim()) errors.reason = 'Please provide a reason for visit';
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Get today's date in YYYY-MM-DD format
  const getTodayDate = () => {
    return new Date().toISOString().split('T')[0];
  };

  // Get default time (next available hour)
  const getDefaultTime = () => {
    const now = new Date();
    const nextHour = new Date(now.getTime() + 60 * 60 * 1000);
    const hours = nextHour.getHours().toString().padStart(2, '0');
    const minutes = '00';
    return `${hours}:${minutes}`;
  };

  const handleCreateAppointment = async () => {
    try {
      // Validate form first
      if (!validateForm()) {
        toast({
          title: "Validation Error",
          description: "Please fill all required fields correctly",
          variant: "destructive"
        });
        return;
      }

      setCreatingAppointment(true);
      
      // Prepare appointment data for backend
      const appointmentData = {
        patient: appointmentForm.patient,
        doctor: appointmentForm.doctor,
        date: appointmentForm.date,
        time: appointmentForm.time,
        reason: appointmentForm.reason,
        type: appointmentForm.type,
        priority: appointmentForm.priority,
        status: appointmentForm.status,
        notes: appointmentForm.notes
      };

      console.log('📝 Creating appointment:', appointmentData);
      const result = await appointmentsAPI.createAppointment(appointmentData);
      
      console.log('✅ Appointment created successfully:', result);
      
      // Reset form and close dialog
      resetForm();
      setIsCreateDialogOpen(false);
      
      // Refresh appointments list
      refetch();
      
      toast({
        title: "Success",
        description: "Appointment created successfully!",
        variant: "default"
      });
      
    } catch (error) {
      console.error('❌ Error creating appointment:', error);
      const errorMessage = error.response?.data?.message || error.response?.data?.error || error.message || 'Please try again.';
      toast({
        title: "Error",
        description: `Failed to create appointment: ${errorMessage}`,
        variant: "destructive"
      });
    } finally {
      setCreatingAppointment(false);
    }
  };

  const handleEditAppointment = async () => {
    if (!selectedAppointment) return;
    
    try {
      setUpdatingAppointment(true);
      
      // Validate required fields
      if (!appointmentForm.patient || !appointmentForm.doctor || !appointmentForm.date || !appointmentForm.time || !appointmentForm.reason) {
        toast({
          title: "Validation Error",
          description: "Please fill all required fields",
          variant: "destructive"
        });
        return;
      }

      const appointmentData = {
        patient: appointmentForm.patient,
        doctor: appointmentForm.doctor,
        date: appointmentForm.date,
        time: appointmentForm.time,
        reason: appointmentForm.reason,
        type: appointmentForm.type,
        priority: appointmentForm.priority,
        status: appointmentForm.status,
        notes: appointmentForm.notes
      };

      console.log('📝 Updating appointment:', appointmentData);
      const result = await appointmentsAPI.updateAppointment(selectedAppointment.id || selectedAppointment._id, appointmentData);
      
      console.log('✅ Appointment updated successfully:', result);
      
      // Reset and close
      resetForm();
      setIsEditDialogOpen(false);
      setSelectedAppointment(null);
      
      // Refresh appointments list
      refetch();
      
      toast({
        title: "Success",
        description: "Appointment updated successfully!",
        variant: "default"
      });
      
    } catch (error) {
      console.error('❌ Error updating appointment:', error);
      const errorMessage = error.response?.data?.message || error.response?.data?.error || error.message || 'Please try again.';
      toast({
        title: "Error",
        description: `Failed to update appointment: ${errorMessage}`,
        variant: "destructive"
      });
    } finally {
      setUpdatingAppointment(false);
    }
  };

  const handleDeleteAppointment = async () => {
    if (!appointmentToDelete) return;
    
    try {
      setDeletingAppointment(true);
      
      const appointmentId = appointmentToDelete.id || appointmentToDelete._id;
      console.log('🗑️ Deleting appointment:', appointmentId);
      
      const result = await appointmentsAPI.deleteAppointment(appointmentId);
      
      console.log('✅ Appointment deleted successfully:', result);
      
      // Close dialog and reset
      setIsDeleteDialogOpen(false);
      setAppointmentToDelete(null);
      
      // Refresh appointments list
      refetch();
      
      toast({
        title: "Success",
        description: "Appointment deleted successfully!",
        variant: "default"
      });
      
    } catch (error) {
      console.error('❌ Error deleting appointment:', error);
      const errorMessage = error.response?.data?.message || error.response?.data?.error || error.message || 'Please try again.';
      toast({
        title: "Error",
        description: `Failed to delete appointment: ${errorMessage}`,
        variant: "destructive"
      });
    } finally {
      setDeletingAppointment(false);
    }
  };

  const handleViewAppointment = (appointment) => {
    setSelectedAppointment(appointment);
    setIsViewDialogOpen(true);
  };

  const handleEditClick = (appointment) => {
    setSelectedAppointment(appointment);
    setAppointmentForm({
      patient: appointment.patient?._id || appointment.patient?.id || appointment.patient || '',
      doctor: appointment.doctor?._id || appointment.doctor?.id || appointment.doctor || '',
      date: appointment.date ? new Date(appointment.date).toISOString().split('T')[0] : '',
      time: appointment.time || '',
      reason: appointment.reason || '',
      type: appointment.type || 'consultation',
      priority: appointment.priority || 'normal',
      status: appointment.status || 'scheduled',
      notes: appointment.notes || ''
    });
    setIsEditDialogOpen(true);
  };

  const handleDeleteClick = (appointment) => {
    setAppointmentToDelete(appointment);
    setIsDeleteDialogOpen(true);
  };

  // Safe data extraction functions
  const getPatientName = (appointment) => {
    if (!appointment?.patient) return 'Unknown Patient';
    
    const patient = appointment.patient;
    
    if (patient.firstName && patient.lastName) {
      return `${patient.firstName} ${patient.lastName}`;
    }
    if (patient.name) {
      return patient.name;
    }
    if (patient.fullName) {
      return patient.fullName;
    }
    return 'Unknown Patient';
  };

  const getDoctorName = (appointment) => {
    if (!appointment?.doctor) return 'Unknown Doctor';
    
    const doctor = appointment.doctor;
    
    if (doctor.firstName && doctor.lastName) {
      return `${doctor.firstName} ${doctor.lastName}`;
    }
    if (doctor.name) {
      return doctor.name;
    }
    return 'Unknown Doctor';
  };

  const getDoctorSpecialization = (appointment) => {
    if (!appointment?.doctor) return 'General Medicine';
    
    const doctor = appointment.doctor;
    return doctor.specialization || doctor.department || 'General Medicine';
  };

  const getPatientContactInfo = (appointment) => {
    if (!appointment?.patient) return {};
    
    const patient = appointment.patient;
    return {
      email: patient.email,
      phone: patient.phoneNumber || patient.phone,
      age: patient.age,
      gender: patient.gender,
      bloodGroup: patient.bloodGroup
    };
  };

  const getDoctorContactInfo = (appointment) => {
    if (!appointment?.doctor) return {};
    
    const doctor = appointment.doctor;
    return {
      email: doctor.email,
      phone: doctor.phoneNumber || doctor.phone,
      department: doctor.department,
      specialization: doctor.specialization
    };
  };

  // Format time for display
  const formatDisplayTime = (timeString) => {
    if (!timeString) return 'Unknown Time';
    
    if (timeString.includes('AM') || timeString.includes('PM')) {
      return timeString;
    }
    
    try {
      const [hours, minutes] = timeString.split(':');
      const hour = parseInt(hours, 10);
      const ampm = hour >= 12 ? 'PM' : 'AM';
      const twelveHour = hour % 12 || 12;
      return `${twelveHour}:${minutes || '00'} ${ampm}`;
    } catch (error) {
      return timeString;
    }
  };

  // Format date for display
  const formatDisplayDate = (dateString) => {
    if (!dateString) return 'Unknown Date';
    
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch (error) {
      return 'Invalid Date';
    }
  };

  // Helper to get patient display name for dropdown
  const getPatientDisplayName = (patient) => {
    if (!patient) return 'Unknown Patient';
    
    if (patient.firstName && patient.lastName) {
      return `${patient.firstName} ${patient.lastName}${patient.age ? ` (${patient.age})` : ''}${patient.phoneNumber ? ` - ${patient.phoneNumber}` : ''}`;
    }
    if (patient.name) {
      return patient.name;
    }
    if (patient.fullName) {
      return patient.fullName;
    }
    return patient.email || `Patient ${(patient._id || patient.id)?.substring(0, 8)}`;
  };

  // Helper to get doctor display name for dropdown
  const getDoctorDisplayName = (doctor) => {
    if (!doctor) return 'Unknown Doctor';
    
    if (doctor.firstName && doctor.lastName) {
      return `Dr. ${doctor.firstName} ${doctor.lastName}${doctor.department ? ` - ${doctor.department}` : ''}${doctor.specialization ? ` (${doctor.specialization})` : ''}`;
    }
    if (doctor.name) {
      return `Dr. ${doctor.name}`;
    }
    return `Dr. ${doctor.email || (doctor._id || doctor.id)?.substring(0, 8)}`;
  };

  // Enhanced Appointment Form Component
  const AppointmentForm = ({ isEdit = false }) => {
    // FIXED: Create local handlers for text inputs to prevent re-renders
    const handleReasonChange = (e) => {
      const value = e.target.value;
      setAppointmentForm(prev => ({
        ...prev,
        reason: value
      }));
      
      if (formErrors.reason) {
        setFormErrors(prev => ({
          ...prev,
          reason: ''
        }));
      }
    };

    const handleNotesChange = (e) => {
      const value = e.target.value;
      setAppointmentForm(prev => ({
        ...prev,
        notes: value
      }));
    };

    const handleDateChange = (e) => {
      const value = e.target.value;
      setAppointmentForm(prev => ({
        ...prev,
        date: value
      }));
      
      if (formErrors.date) {
        setFormErrors(prev => ({
          ...prev,
          date: ''
        }));
      }
    };

    const handleTimeChange = (e) => {
      const value = e.target.value;
      setAppointmentForm(prev => ({
        ...prev,
        time: value
      }));
      
      if (formErrors.time) {
        setFormErrors(prev => ({
          ...prev,
          time: ''
        }));
      }
    };

    return (
      <div className="space-y-6 py-4">
        {/* Form Header with Progress */}
        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
          <h3 className="font-semibold text-blue-900 dark:text-blue-100 flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            {isEdit ? 'Edit Appointment Details' : 'New Appointment Details'}
          </h3>
          <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
            Please fill in all required fields marked with *
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Patient Selection - Enhanced */}
          <div className="space-y-3">
            <Label htmlFor="patient" className="text-sm font-medium flex items-center gap-1">
              Patient <span className="text-red-500">*</span>
            </Label>
            <div className="space-y-2">
              <Select 
                value={appointmentForm.patient} 
                onValueChange={(value) => handleSelectChange('patient', value)}
              >
                <SelectTrigger className={`w-full h-12 ${formErrors.patient ? 'border-red-500' : ''}`}>
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-gray-500" />
                    <SelectValue placeholder={
                      loadingPatients ? "Loading patients..." : 
                      patients.length === 0 ? "No patients available" : 
                      "Select patient"
                    } />
                  </div>
                </SelectTrigger>
                <SelectContent className="max-h-60">
                  {loadingPatients ? (
                    <SelectItem value="loading" disabled>
                      <div className="flex items-center gap-2">
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        Loading patients...
                      </div>
                    </SelectItem>
                  ) : patients.length > 0 ? (
                    patients.map(patient => (
                      <SelectItem key={patient._id || patient.id} value={patient._id || patient.id}>
                        <div className="flex flex-col">
                          <span className="font-medium">{getPatientDisplayName(patient)}</span>
                          {patient.email && (
                            <span className="text-xs text-gray-500">{patient.email}</span>
                          )}
                        </div>
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="no-patients" disabled>
                      No patients found
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
              {formErrors.patient && (
                <p className="text-xs text-red-500 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {formErrors.patient}
                </p>
              )}
              {patients.length === 0 && !loadingPatients && (
                <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  No patients available. Please register patients first.
                </p>
              )}
            </div>
          </div>

          {/* Doctor Selection - Enhanced */}
          <div className="space-y-3">
            <Label htmlFor="doctor" className="text-sm font-medium flex items-center gap-1">
              Doctor <span className="text-red-500">*</span>
            </Label>
            <div className="space-y-2">
              <Select 
                value={appointmentForm.doctor} 
                onValueChange={(value) => handleSelectChange('doctor', value)}
              >
                <SelectTrigger className={`w-full h-12 ${formErrors.doctor ? 'border-red-500' : ''}`}>
                  <div className="flex items-center gap-2">
                    <Stethoscope className="h-4 w-4 text-gray-500" />
                    <SelectValue placeholder={
                      loadingDoctors ? "Loading doctors..." : 
                      doctors.length === 0 ? "No doctors available" : 
                      "Select doctor"
                    } />
                  </div>
                </SelectTrigger>
                <SelectContent className="max-h-60">
                  {loadingDoctors ? (
                    <SelectItem value="loading" disabled>
                      <div className="flex items-center gap-2">
                        <RefreshCw className="h-4 w-4 animate-spin" />
                        Loading doctors...
                      </div>
                    </SelectItem>
                  ) : doctors.length > 0 ? (
                    doctors.map(doctor => (
                      <SelectItem key={doctor._id || doctor.id} value={doctor._id || doctor.id}>
                        <div className="flex flex-col">
                          <span className="font-medium">{getDoctorDisplayName(doctor)}</span>
                          {doctor.specialization && (
                            <span className="text-xs text-gray-500">{doctor.specialization}</span>
                          )}
                        </div>
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="no-doctors" disabled>
                      No doctors found
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
              {formErrors.doctor && (
                <p className="text-xs text-red-500 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {formErrors.doctor}
                </p>
              )}
              {doctors.length === 0 && !loadingDoctors && (
                <p className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  No doctors available. Please add doctors first.
                </p>
              )}
            </div>
          </div>

          {/* Date Selection - Enhanced */}
          <div className="space-y-3">
            <Label htmlFor="date" className="text-sm font-medium flex items-center gap-1">
              Date <span className="text-red-500">*</span>
            </Label>
            <div className="space-y-2">
              <div className="relative">
                <Calendar className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <Input
                  type="date"
                  id="date"
                  name="date"
                  value={appointmentForm.date}
                  onChange={handleDateChange}
                  min={getTodayDate()}
                  className={`w-full h-12 pl-10 ${formErrors.date ? 'border-red-500' : ''}`}
                  placeholder="Select appointment date"
                />
              </div>
              {formErrors.date && (
                <p className="text-xs text-red-500 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {formErrors.date}
                </p>
              )}
              {!appointmentForm.date && (
                <p className="text-xs text-gray-500">
                  Select a date from today onwards
                </p>
              )}
            </div>
          </div>

          {/* Time Selection - Enhanced */}
          <div className="space-y-3">
            <Label htmlFor="time" className="text-sm font-medium flex items-center gap-1">
              Time <span className="text-red-500">*</span>
            </Label>
            <div className="space-y-2">
              <div className="relative">
                <Clock className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <Input
                  type="time"
                  id="time"
                  name="time"
                  value={appointmentForm.time}
                  onChange={handleTimeChange}
                  className={`w-full h-12 pl-10 ${formErrors.time ? 'border-red-500' : ''}`}
                  placeholder="Select appointment time"
                />
              </div>
              {formErrors.time && (
                <p className="text-xs text-red-500 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {formErrors.time}
                </p>
              )}
              {!appointmentForm.time && (
                <p className="text-xs text-gray-500">
                  Select appointment time (e.g., 09:00 AM)
                </p>
              )}
            </div>
          </div>

          {/* Appointment Type - Enhanced */}
          <div className="space-y-3">
            <Label htmlFor="type" className="text-sm font-medium">Appointment Type</Label>
            <Select 
              value={appointmentForm.type} 
              onValueChange={(value) => handleSelectChange('type', value)}
            >
              <SelectTrigger className="w-full h-12">
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="consultation">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Consultation
                  </div>
                </SelectItem>
                <SelectItem value="checkup">
                  <div className="flex items-center gap-2">
                    <Stethoscope className="h-4 w-4" />
                    Checkup
                  </div>
                </SelectItem>
                <SelectItem value="follow-up">
                  <div className="flex items-center gap-2">
                    <RefreshCw className="h-4 w-4" />
                    Follow-up
                  </div>
                </SelectItem>
                <SelectItem value="emergency">
                  <div className="flex items-center gap-2 text-red-600">
                    <AlertCircle className="h-4 w-4" />
                    Emergency
                  </div>
                </SelectItem>
                <SelectItem value="routine">
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="h-4 w-4" />
                    Routine
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Priority - Enhanced */}
          <div className="space-y-3">
            <Label htmlFor="priority" className="text-sm font-medium">Priority Level</Label>
            <Select 
              value={appointmentForm.priority} 
              onValueChange={(value) => handleSelectChange('priority', value)}
            >
              <SelectTrigger className="w-full h-12">
                <SelectValue placeholder="Select priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">
                  <div className="flex items-center gap-2 text-green-600">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    Low Priority
                  </div>
                </SelectItem>
                <SelectItem value="normal">
                  <div className="flex items-center gap-2 text-blue-600">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    Normal Priority
                  </div>
                </SelectItem>
                <SelectItem value="high">
                  <div className="flex items-center gap-2 text-red-600">
                    <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                    High Priority
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Status (only for edit) */}
          {isEdit && (
            <div className="space-y-3">
              <Label htmlFor="status" className="text-sm font-medium">Appointment Status</Label>
              <Select 
                value={appointmentForm.status} 
                onValueChange={(value) => handleSelectChange('status', value)}
              >
                <SelectTrigger className="w-full h-12">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="scheduled">
                    <div className="flex items-center gap-2 text-blue-600">
                      <Clock className="h-4 w-4" />
                      Scheduled
                    </div>
                  </SelectItem>
                  <SelectItem value="confirmed">
                    <div className="flex items-center gap-2 text-green-600">
                      <CheckCircle className="h-4 w-4" />
                      Confirmed
                    </div>
                  </SelectItem>
                  <SelectItem value="in progress">
                    <div className="flex items-center gap-2 text-yellow-600">
                      <Clock4 className="h-4 w-4" />
                      In Progress
                    </div>
                  </SelectItem>
                  <SelectItem value="completed">
                    <div className="flex items-center gap-2 text-green-600">
                      <CheckCircle className="h-4 w-4" />
                      Completed
                    </div>
                  </SelectItem>
                  <SelectItem value="cancelled">
                    <div className="flex items-center gap-2 text-red-600">
                      <XCircle className="h-4 w-4" />
                      Cancelled
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        {/* Reason - FIXED: Using local handler to prevent re-renders */}
        <div className="space-y-3">
          <Label htmlFor="reason" className="text-sm font-medium flex items-center gap-1">
            Reason for Visit <span className="text-red-500">*</span>
          </Label>
          <div className="space-y-2">
            <Textarea
              id="reason"
              name="reason"
              placeholder="Describe the reason for the appointment in detail. For example: 'Routine checkup for diabetes management' or 'Follow-up for knee pain treatment'"
              value={appointmentForm.reason}
              onChange={handleReasonChange}
              rows={4}
              className={`w-full resize-vertical min-h-[100px] ${formErrors.reason ? 'border-red-500' : ''}`}
            />
            {formErrors.reason && (
              <p className="text-xs text-red-500 flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                {formErrors.reason}
              </p>
            )}
            <div className="flex justify-between text-xs text-gray-500">
              <span>Be specific about symptoms or concerns</span>
              <span>{appointmentForm.reason.length}/500 characters</span>
            </div>
          </div>
        </div>

        {/* Notes - FIXED: Using local handler to prevent re-renders */}
        <div className="space-y-3">
          <Label htmlFor="notes" className="text-sm font-medium">Additional Notes (Optional)</Label>
          <Textarea
            id="notes"
            name="notes"
            placeholder="Any additional information, special requirements, or instructions for the appointment..."
            value={appointmentForm.notes}
            onChange={handleNotesChange}
            rows={3}
            className="w-full resize-vertical min-h-[80px]"
          />
          <p className="text-xs text-gray-500">
            Add any relevant medical history, allergies, or special considerations
          </p>
        </div>

        {/* Quick Actions */}
        {!isEdit && (
          <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg border">
            <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">Quick Actions</h4>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setAppointmentForm(prev => ({
                    ...prev,
                    date: getTodayDate(),
                    time: getDefaultTime()
                  }));
                }}
                className="text-xs"
              >
                Set Today
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setAppointmentForm(prev => ({
                    ...prev,
                    type: 'follow-up',
                    priority: 'normal'
                  }));
                }}
                className="text-xs"
              >
                Follow-up Template
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setAppointmentForm(prev => ({
                    ...prev,
                    type: 'emergency',
                    priority: 'high'
                  }));
                }}
                className="text-xs"
              >
                Emergency Template
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  };

  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">All Appointments</h1>
          <p className="text-muted-foreground">Manage and view all hospital appointments</p>
        </div>
        <Card>
          <CardContent className="p-6">
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Error loading appointments: {error}
              </AlertDescription>
            </Alert>
            <Button onClick={refetch} className="mt-4">
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-foreground">All Appointments</h1>
          <p className="text-muted-foreground">Manage and view all hospital appointments</p>
          {stats && (
            <div className="flex gap-4 mt-2 text-sm text-muted-foreground">
              <span className="bg-blue-50 dark:bg-blue-900/20 px-3 py-1 rounded-full border dark:border-blue-800">
                Total: {stats.total}
              </span>
              <span className="bg-green-50 dark:bg-green-900/20 px-3 py-1 rounded-full border dark:border-green-800">
                Today: {stats.today}
              </span>
              <span className="bg-orange-50 dark:bg-orange-900/20 px-3 py-1 rounded-full border dark:border-orange-800">
                Upcoming: {stats.upcoming}
              </span>
            </div>
          )}
        </div>
        
        {/* Create Appointment Dialog - REPLACED WITH WORKING VERSION */}
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white">
              <Plus className="h-4 w-4 mr-2" />
              New Appointment
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-xl font-semibold">Create New Appointment</DialogTitle>
            </DialogHeader>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4">
              {/* Patient Selection */}
              <div className="space-y-2">
                <Label htmlFor="patient" className="text-sm font-medium">Patient *</Label>
                <Select 
                  value={appointmentForm.patient} 
                  onValueChange={(value) => handleSelectChange('patient', value)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select patient" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {loadingPatients ? (
                      <SelectItem value="loading" disabled>Loading patients...</SelectItem>
                    ) : patients.length > 0 ? (
                      patients.map(patient => (
                        <SelectItem key={patient._id || patient.id} value={patient._id || patient.id}>
                          {getPatientDisplayName(patient)}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="no-patients" disabled>No patients found</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>

              {/* Doctor Selection */}
              <div className="space-y-2">
                <Label htmlFor="doctor" className="text-sm font-medium">Doctor *</Label>
                <Select 
                  value={appointmentForm.doctor} 
                  onValueChange={(value) => handleSelectChange('doctor', value)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select doctor" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {loadingDoctors ? (
                      <SelectItem value="loading" disabled>Loading doctors...</SelectItem>
                    ) : doctors.length > 0 ? (
                      doctors.map(doctor => (
                        <SelectItem key={doctor._id || doctor.id} value={doctor._id || doctor.id}>
                          {getDoctorDisplayName(doctor)}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="no-doctors" disabled>No doctors found</SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>

              {/* Date and Time */}
              <div className="space-y-2">
                <Label htmlFor="date" className="text-sm font-medium">Date *</Label>
                <Input
                  type="date"
                  id="date"
                  name="date"
                  value={appointmentForm.date}
                  onChange={handleInputChange}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="time" className="text-sm font-medium">Time *</Label>
                <Input
                  type="time"
                  id="time"
                  name="time"
                  value={appointmentForm.time}
                  onChange={handleInputChange}
                  className="w-full"
                />
              </div>

              {/* Appointment Type and Priority */}
              <div className="space-y-2">
                <Label htmlFor="type" className="text-sm font-medium">Appointment Type</Label>
                <Select 
                  value={appointmentForm.type} 
                  onValueChange={(value) => handleSelectChange('type', value)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="consultation">Consultation</SelectItem>
                    <SelectItem value="checkup">Checkup</SelectItem>
                    <SelectItem value="follow-up">Follow-up</SelectItem>
                    <SelectItem value="emergency">Emergency</SelectItem>
                    <SelectItem value="routine">Routine</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="priority" className="text-sm font-medium">Priority</Label>
                <Select 
                  value={appointmentForm.priority} 
                  onValueChange={(value) => handleSelectChange('priority', value)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Reason */}
              <div className="md:col-span-2 space-y-2">
                <Label htmlFor="reason" className="text-sm font-medium">Reason for Visit *</Label>
                <Textarea
                  id="reason"
                  name="reason"
                  placeholder="Describe the reason for the appointment..."
                  value={appointmentForm.reason}
                  onChange={handleInputChange}
                  rows={3}
                  className="w-full resize-vertical"
                />
              </div>

              {/* Notes */}
              <div className="md:col-span-2 space-y-2">
                <Label htmlFor="notes" className="text-sm font-medium">Additional Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  name="notes"
                  placeholder="Any additional notes or instructions..."
                  value={appointmentForm.notes}
                  onChange={handleInputChange}
                  rows={2}
                  className="w-full resize-vertical"
                />
              </div>
            </div>
            <DialogFooter className="flex gap-2 sm:gap-0">
              <Button 
                variant="outline" 
                onClick={() => {
                  setIsCreateDialogOpen(false);
                  resetForm();
                }}
                className="flex-1 sm:flex-none"
              >
                Cancel
              </Button>
              <Button 
                onClick={handleCreateAppointment}
                disabled={
                  creatingAppointment || 
                  !appointmentForm.patient || 
                  !appointmentForm.doctor || 
                  !appointmentForm.date || 
                  !appointmentForm.time || 
                  !appointmentForm.reason ||
                  patients.length === 0 ||
                  doctors.length === 0
                }
                className="flex-1 sm:flex-none bg-blue-600 hover:bg-blue-700 text-white"
              >
                {creatingAppointment ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Appointment
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Rest of the component remains exactly the same */}
      <Card className="shadow-sm border-gray-200 dark:border-gray-800">
        <CardHeader className="pb-4">
          <CardTitle className="text-xl font-semibold">Appointment Management</CardTitle>
          <div className="flex flex-col sm:flex-row gap-4 mt-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by patient or doctor name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 border-gray-300 dark:border-gray-700 focus:border-blue-500 dark:focus:border-blue-400"
              />
            </div>
            <Select value={statusFilter} onValueChange={handleStatusFilterChange}>
              <SelectTrigger className="w-full sm:w-48 border-gray-300 dark:border-gray-700 focus:border-blue-500 dark:focus:border-blue-400">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="scheduled">Scheduled</SelectItem>
                <SelectItem value="confirmed">Confirmed</SelectItem>
                <SelectItem value="in progress">In Progress</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
            <Button 
              variant="outline" 
              onClick={refetch} 
              disabled={loading}
              className="border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="space-y-4 p-6">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center justify-between p-4 border rounded-lg animate-pulse bg-gray-50 dark:bg-gray-800">
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded-full"></div>
                    <div className="space-y-2">
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32"></div>
                      <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-24"></div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="space-y-2 text-right">
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-20"></div>
                      <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-16"></div>
                    </div>
                    <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-20"></div>
                    <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-16"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4 p-6">
              {!appointments || appointments.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-lg">
                  <Calendar className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium">No appointments found</p>
                  <p className="text-sm mt-2">Try changing your search or filters</p>
                </div>
              ) : (
                <>
                  {appointments.map((appointment) => {
                    const patientContact = getPatientContactInfo(appointment);
                    const doctorContact = getDoctorContactInfo(appointment);
                    const StatusIcon = getStatusIcon(appointment.status);
                    
                    return (
                      <div 
                        key={appointment.id || appointment._id} 
                        className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-blue-50/50 dark:hover:bg-blue-900/10 transition-all duration-200 hover:shadow-sm"
                      >
                        <div className="flex items-start space-x-4 flex-1 mb-4 sm:mb-0">
                          <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-full mt-1">
                            <Calendar className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-900 dark:text-gray-100">{getPatientName(appointment)}</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-1 mt-1">
                              <Stethoscope className="h-3 w-3" />
                              Dr. {getDoctorName(appointment)}
                              <span className="ml-2 text-xs bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 px-2 py-1 rounded-full border dark:border-gray-700">
                                {getDoctorSpecialization(appointment)}
                              </span>
                            </p>
                            {appointment.reason && (
                              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 line-clamp-1">
                                Reason: {appointment.reason}
                              </p>
                            )}
                            {patientContact.age && (
                              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                Patient: {patientContact.age}yrs {patientContact.gender ? `• ${patientContact.gender}` : ''}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full sm:w-auto">
                          <div className="text-right sm:text-left">
                            <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                              {appointment.formattedDate || formatDisplayDate(appointment.date)}
                            </p>
                            <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-1 mt-1">
                              <Clock className="h-3 w-3" />
                              {appointment.formattedTime || formatDisplayTime(appointment.time)}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge 
                              variant="outline" 
                              className={getStatusColor(appointment.status) + " px-3 py-1 text-xs font-medium flex items-center gap-1"}
                            >
                              <StatusIcon className="h-3 w-3" />
                              {formatStatus(appointment.status)}
                            </Badge>
                            {appointment.priority && appointment.priority !== 'normal' && (
                              <Badge 
                                variant="outline" 
                                className={getPriorityColor(appointment.priority) + " text-xs font-medium"}
                              >
                                {appointment.priority}
                              </Badge>
                            )}
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button 
                                variant="outline" 
                                size="sm"
                                className="h-8 w-8 p-0 border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
                              >
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuItem onClick={() => handleViewAppointment(appointment)}>
                                <Eye className="h-4 w-4 mr-2" />
                                View Details
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleEditClick(appointment)}>
                                <Edit className="h-4 w-4 mr-2" />
                                Edit Appointment
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem 
                                onClick={() => handleDeleteClick(appointment)}
                                className="text-red-600 dark:text-red-400 focus:text-red-600 dark:focus:text-red-400"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete Appointment
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                    );
                  })}
                  
                  {/* Pagination Info */}
                  <div className="flex flex-col sm:flex-row justify-between items-center pt-6 border-t border-gray-200 dark:border-gray-700 gap-4">
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Showing <span className="font-semibold">{appointments.length}</span> of <span className="font-semibold">{pagination?.total || appointments.length}</span> appointments
                    </p>
                    {pagination?.totalPages > 1 && (
                      <div className="flex gap-2">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          disabled={pagination.currentPage === 1}
                          className="border-gray-300 dark:border-gray-700"
                        >
                          Previous
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          disabled={pagination.currentPage === pagination.totalPages}
                          className="border-gray-300 dark:border-gray-700"
                        >
                          Next
                        </Button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Appointment Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">Edit Appointment</DialogTitle>
          </DialogHeader>
          <AppointmentForm isEdit={true} />
          <DialogFooter className="flex gap-2 sm:gap-0">
            <Button 
              variant="outline" 
              onClick={() => {
                setIsEditDialogOpen(false);
                resetForm();
                setSelectedAppointment(null);
              }}
              className="flex-1 sm:flex-none"
            >
              Cancel
            </Button>
            <Button 
              onClick={handleEditAppointment}
              disabled={
                updatingAppointment || 
                !appointmentForm.patient || 
                !appointmentForm.doctor || 
                !appointmentForm.date || 
                !appointmentForm.time || 
                !appointmentForm.reason
              }
              className="flex-1 sm:flex-none bg-blue-600 hover:bg-blue-700 text-white"
            >
              {updatingAppointment ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <Edit className="h-4 w-4 mr-2" />
                  Update Appointment
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Appointment Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">Appointment Details</DialogTitle>
          </DialogHeader>
          {selectedAppointment && (
            <div className="space-y-6 py-4">
              {/* Header with basic info */}
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    {getPatientName(selectedAppointment)}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    Appointment with Dr. {getDoctorName(selectedAppointment)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Badge className={getStatusColor(selectedAppointment.status)}>
                    {formatStatus(selectedAppointment.status)}
                  </Badge>
                  {selectedAppointment.priority && selectedAppointment.priority !== 'normal' && (
                    <Badge className={getPriorityColor(selectedAppointment.priority)}>
                      {selectedAppointment.priority}
                    </Badge>
                  )}
                </div>
              </div>

              {/* Date and Time */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <Calendar className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Date</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {selectedAppointment.formattedDate || formatDisplayDate(selectedAppointment.date)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                  <Clock className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Time</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {selectedAppointment.formattedTime || formatDisplayTime(selectedAppointment.time)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Patient and Doctor Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Patient Info */}
                <div className="space-y-4">
                  <h4 className="font-medium text-gray-900 dark:text-gray-100 flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Patient Information
                  </h4>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600 dark:text-gray-400">Name:</span>
                      <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {getPatientName(selectedAppointment)}
                      </span>
                    </div>
                    {selectedAppointment.patient?.email && (
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Email:</span>
                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100 flex items-center gap-1">
                          <Mail className="h-3 w-3" />
                          {selectedAppointment.patient.email}
                        </span>
                      </div>
                    )}
                    {selectedAppointment.patient?.phoneNumber && (
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Phone:</span>
                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100 flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {selectedAppointment.patient.phoneNumber}
                        </span>
                      </div>
                    )}
                    {selectedAppointment.patient?.age && (
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Age:</span>
                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {selectedAppointment.patient.age} years
                        </span>
                      </div>
                    )}
                    {selectedAppointment.patient?.gender && (
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Gender:</span>
                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {selectedAppointment.patient.gender}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Doctor Info */}
                <div className="space-y-4">
                  <h4 className="font-medium text-gray-900 dark:text-gray-100 flex items-center gap-2">
                    <Stethoscope className="h-4 w-4" />
                    Doctor Information
                  </h4>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600 dark:text-gray-400">Name:</span>
                      <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        Dr. {getDoctorName(selectedAppointment)}
                      </span>
                    </div>
                    {selectedAppointment.doctor?.specialization && (
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Specialization:</span>
                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {selectedAppointment.doctor.specialization}
                        </span>
                      </div>
                    )}
                    {selectedAppointment.doctor?.department && (
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Department:</span>
                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {selectedAppointment.doctor.department}
                        </span>
                      </div>
                    )}
                    {selectedAppointment.doctor?.email && (
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600 dark:text-gray-400">Email:</span>
                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100 flex items-center gap-1">
                          <Mail className="h-3 w-3" />
                          {selectedAppointment.doctor.email}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Appointment Details */}
              <div className="space-y-4">
                <h4 className="font-medium text-gray-900 dark:text-gray-100">Appointment Details</h4>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-400">Type:</span>
                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100 capitalize">
                      {selectedAppointment.type || 'Consultation'}
                    </span>
                  </div>
                  {selectedAppointment.reason && (
                    <div className="flex flex-col gap-2">
                      <span className="text-sm text-gray-600 dark:text-gray-400">Reason for Visit:</span>
                      <p className="text-sm text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-gray-800 p-3 rounded-lg">
                        {selectedAppointment.reason}
                      </p>
                    </div>
                  )}
                  {selectedAppointment.notes && (
                    <div className="flex flex-col gap-2">
                      <span className="text-sm text-gray-600 dark:text-gray-400">Additional Notes:</span>
                      <p className="text-sm text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-gray-800 p-3 rounded-lg">
                        {selectedAppointment.notes}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold flex items-center gap-2 text-red-600 dark:text-red-400">
              <AlertCircle className="h-5 w-5" />
              Confirm Deletion
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-gray-600 dark:text-gray-400">
              Are you sure you want to delete the appointment for{' '}
              <span className="font-semibold text-gray-900 dark:text-gray-100">
                {appointmentToDelete ? getPatientName(appointmentToDelete) : 'this patient'}
              </span>
              {' '}with{' '}
              <span className="font-semibold text-gray-900 dark:text-gray-100">
                Dr. {appointmentToDelete ? getDoctorName(appointmentToDelete) : 'the doctor'}
              </span>
              ?
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
              This action cannot be undone.
            </p>
          </div>
          <DialogFooter className="flex gap-2 sm:gap-0">
            <Button 
              variant="outline" 
              onClick={() => {
                setIsDeleteDialogOpen(false);
                setAppointmentToDelete(null);
              }}
              className="flex-1 sm:flex-none"
            >
              Cancel
            </Button>
            <Button 
              variant="destructive"
              onClick={handleDeleteAppointment}
              disabled={deletingAppointment}
              className="flex-1 sm:flex-none"
            >
              {deletingAppointment ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Appointment
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Appointments;