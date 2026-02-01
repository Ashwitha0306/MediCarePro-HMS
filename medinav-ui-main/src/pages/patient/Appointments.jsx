import React, { useState, useEffect } from 'react';
import { Calendar, Clock, User, X, Eye, AlertCircle, Loader2, Edit, Save, ArrowLeft, Phone, Mail, MapPin, Stethoscope } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { appointmentsAPI } from '@/utils/api';
import { useNavigate } from 'react-router-dom';

const PatientAppointments = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState(null);
  const [saving, setSaving] = useState(false);

  // Get patient ID from logged-in user
  const getPatientId = () => {
    try {
      const patient = 
        JSON.parse(localStorage.getItem('patient') || 'null') ||
        JSON.parse(localStorage.getItem('hms_patient') || 'null') ||
        JSON.parse(localStorage.getItem('hms_user') || 'null');
      
      return patient?._id || patient?.id || user?._id || user?.id;
    } catch (error) {
      console.error('Error getting patient ID:', error);
      return null;
    }
  };

  // Fetch appointments for the current patient
  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const patientId = getPatientId();
      
      if (!patientId) {
        toast({
          title: "Authentication Error",
          description: "Please log in as a patient to view appointments.",
          variant: "destructive",
        });
        return;
      }

      console.log('🔄 Fetching appointments for patient:', patientId);

      // Fetch all appointments and filter by patient ID on frontend
      const response = await appointmentsAPI.getAppointments();
      console.log('📋 Appointments API response:', response);
      
      let allAppointments = [];
      
      // Handle different response structures
      if (response.data && response.data.appointments) {
        allAppointments = response.data.appointments;
      } else if (response.appointments) {
        allAppointments = response.appointments;
      } else if (Array.isArray(response.data)) {
        allAppointments = response.data;
      } else if (Array.isArray(response)) {
        allAppointments = response;
      }

      // Filter appointments for current patient
      const patientAppointments = allAppointments.filter(appointment => {
        const appointmentPatientId = appointment.patient?._id || appointment.patient?.id || appointment.patient;
        console.log('🔍 Comparing:', appointmentPatientId, 'with:', patientId);
        return appointmentPatientId === patientId;
      });

      console.log('👤 Filtered patient appointments:', patientAppointments);
      setAppointments(patientAppointments);
      
    } catch (error) {
      console.error('❌ Error fetching appointments:', error);
      toast({
        title: "Failed to load appointments",
        description: "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, [user]);

  const handleBookAppointment = () => {
    navigate('/patient/book-appointment');
  };

  const handleCancelAppointment = async (appointmentId) => {
    try {
      setCancellingId(appointmentId);
      
      console.log('🗑️ Cancelling appointment:', appointmentId);
      
      const response = await appointmentsAPI.updateAppointment(appointmentId, {
        status: 'cancelled'
      });

      console.log('✅ Cancel response:', response);

      if (response.data || response.success || response._id) {
        toast({
          title: "Appointment Cancelled",
          description: "Your appointment has been cancelled successfully.",
          variant: "default",
        });
        
        // Refresh appointments list
        await fetchAppointments();
      } else {
        throw new Error('Failed to cancel appointment');
      }
    } catch (error) {
      console.error('❌ Error cancelling appointment:', error);
      toast({
        title: "Cancellation Failed",
        description: error.response?.data?.error || error.response?.data?.message || "Failed to cancel appointment. Please try again.",
        variant: "destructive",
      });
    } finally {
      setCancellingId(null);
    }
  };

  const handleViewDetails = (appointment) => {
    console.log('👀 Viewing details for:', appointment);
    setSelectedAppointment(appointment);
    setIsDetailsOpen(true);
    setIsEditing(false);
  };

  const handleEditAppointment = (appointment) => {
    console.log('✏️ Editing appointment:', appointment);
    setEditingAppointment({ 
      ...appointment,
      symptoms: appointment.symptoms || []
    });
    setIsEditing(true);
    setIsDetailsOpen(false);
  };

  const handleSaveEdit = async () => {
    try {
      setSaving(true);
      
      if (!editingAppointment) {
        throw new Error('No appointment data to save');
      }

      const appointmentId = editingAppointment._id || editingAppointment.id;
      if (!appointmentId) {
        throw new Error('Invalid appointment ID');
      }

      console.log('💾 Saving appointment edit:', appointmentId, editingAppointment);
      
      const updateData = {
        reason: editingAppointment.reason || '',
        notes: editingAppointment.notes || '',
        symptoms: editingAppointment.symptoms || [],
        type: editingAppointment.type || 'consultation',
        priority: editingAppointment.priority || 'normal'
      };

      console.log('📤 Update data:', updateData);

      const response = await appointmentsAPI.updateAppointment(appointmentId, updateData);

      console.log('✅ Edit response:', response);

      // Handle different response structures
      const success = response.data || response.success || response._id;

      if (success) {
        toast({
          title: "Appointment Updated",
          description: "Your appointment has been updated successfully.",
          variant: "default",
        });
        
        // Refresh appointments list
        await fetchAppointments();
        setIsEditing(false);
        setEditingAppointment(null);
      } else {
        throw new Error('Failed to update appointment');
      }
    } catch (error) {
      console.error('❌ Error updating appointment:', error);
      toast({
        title: "Update Failed",
        description: error.response?.data?.error || error.response?.data?.message || error.message || "Failed to update appointment. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field, value) => {
    setEditingAppointment(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSymptomsChange = (symptom) => {
    const currentSymptoms = editingAppointment?.symptoms || [];
    const updatedSymptoms = currentSymptoms.includes(symptom)
      ? currentSymptoms.filter(s => s !== symptom)
      : [...currentSymptoms, symptom];
    
    setEditingAppointment(prev => ({
      ...prev,
      symptoms: updatedSymptoms
    }));
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'confirmed':
      case 'scheduled': 
        return 'bg-green-100 text-green-800 border-green-200';
      case 'pending': 
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'cancelled': 
        return 'bg-red-100 text-red-800 border-red-200';
      case 'completed': 
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'in progress': 
        return 'bg-purple-100 text-purple-800 border-purple-200';
      default: 
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Date not set';
    
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (error) {
      return 'Invalid date';
    }
  };

  const formatTime = (timeString) => {
    if (!timeString) return 'Time not set';
    
    // If time is already in 12h format with AM/PM, return as is
    if (timeString.includes('AM') || timeString.includes('PM')) {
      return timeString;
    }
    
    // Convert 24h format to 12h format
    try {
      const [hours, minutes] = timeString.split(':');
      const hour = parseInt(hours, 10);
      const ampm = hour >= 12 ? 'PM' : 'AM';
      const twelveHour = hour % 12 || 12;
      return `${twelveHour}:${minutes} ${ampm}`;
    } catch (error) {
      return timeString;
    }
  };

  // Common symptoms for selection
  const commonSymptoms = [
    'Fever', 'Headache', 'Cough', 'Cold', 'Body Pain', 'Fatigue',
    'Nausea', 'Dizziness', 'Chest Pain', 'Shortness of Breath',
    'Abdominal Pain', 'Joint Pain', 'Rash', 'Sore Throat'
  ];

  // Filter appointments
  const now = new Date();
  
  const upcomingAppointments = appointments.filter(apt => {
    if (apt.status === 'cancelled') return false;
    
    try {
      const aptDate = new Date(apt.date);
      return aptDate >= now;
    } catch (error) {
      return false;
    }
  });

  const pastAppointments = appointments.filter(apt => {
    if (apt.status === 'cancelled') return true;
    
    try {
      const aptDate = new Date(apt.date);
      return aptDate < now || apt.status === 'completed';
    } catch (error) {
      return true;
    }
  });

  const AppointmentCard = ({ appointment, showActions = true }) => {
    const doctorName = appointment.doctor 
      ? `Dr. ${appointment.doctor.firstName} ${appointment.doctor.lastName}`
      : 'Doctor not assigned';
    
    const specialization = appointment.doctor?.specialization || 'General Practitioner';

    return (
      <Card className="hover:shadow-md transition-shadow border-l-4 border-l-primary">
        <CardContent className="pt-6">
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-3 flex-1">
              <div className="p-2 bg-primary/10 rounded-full mt-1">
                <User className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-medium text-lg">{doctorName}</h3>
                    <p className="text-sm text-muted-foreground">{specialization}</p>
                    {appointment.doctor?.department && (
                      <p className="text-sm text-muted-foreground">{appointment.doctor.department}</p>
                    )}
                  </div>
                  <Badge className={`${getStatusColor(appointment.status)} border`}>
                    {appointment.status?.charAt(0).toUpperCase() + appointment.status?.slice(1) || 'Unknown'}
                  </Badge>
                </div>
                
                <div className="mt-3 space-y-2">
                  <p className="text-sm">
                    <span className="font-medium text-foreground">Reason:</span>{' '}
                    <span className="text-muted-foreground">{appointment.reason || 'Not specified'}</span>
                  </p>
                  <p className="text-sm">
                    <span className="font-medium text-foreground">Type:</span>{' '}
                    <span className="text-muted-foreground capitalize">{appointment.type || 'consultation'}</span>
                  </p>
                  {appointment.notes && (
                    <p className="text-sm">
                      <span className="font-medium text-foreground">Notes:</span>{' '}
                      <span className="text-muted-foreground">{appointment.notes}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
          
          <div className="mt-4 flex items-center justify-between">
            <div className="flex items-center gap-4 text-sm">
              <div className="flex items-center gap-1 bg-muted/50 px-3 py-1 rounded-full">
                <Calendar className="h-4 w-4 text-primary" />
                <span className="font-medium">{formatDate(appointment.date)}</span>
              </div>
              <div className="flex items-center gap-1 bg-muted/50 px-3 py-1 rounded-full">
                <Clock className="h-4 w-4 text-primary" />
                <span className="font-medium">{formatTime(appointment.time)}</span>
              </div>
            </div>
            
            {showActions && appointment.status !== 'cancelled' && appointment.status !== 'completed' && (
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => handleViewDetails(appointment)}
                >
                  <Eye className="h-4 w-4 mr-1" />
                  Details
                </Button>
                {(appointment.status === 'scheduled' || appointment.status === 'confirmed') && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button 
                        variant="destructive" 
                        size="sm"
                        disabled={cancellingId === (appointment._id || appointment.id)}
                      >
                        {cancellingId === (appointment._id || appointment.id) ? (
                          <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                        ) : (
                          <X className="h-4 w-4 mr-1" />
                        )}
                        Cancel
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Cancel Appointment</AlertDialogTitle>
                        <AlertDialogDescription>
                          Are you sure you want to cancel your appointment with {doctorName}? 
                          This action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Keep Appointment</AlertDialogCancel>
                        <AlertDialogAction 
                          onClick={() => handleCancelAppointment(appointment._id || appointment.id)}
                          className="bg-red-600 hover:bg-red-700"
                        >
                          Yes, Cancel Appointment
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>
            )}
          </div>
          
          {appointment.symptoms && appointment.symptoms.length > 0 && (
            <div className="mt-3">
              <p className="text-sm font-medium text-foreground mb-1">Symptoms:</p>
              <div className="flex flex-wrap gap-1">
                {appointment.symptoms.map((symptom, index) => (
                  <Badge key={index} variant="secondary" className="text-xs">
                    {symptom}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  // Appointment Details Dialog
  const AppointmentDetailsDialog = () => (
    <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5" />
              Appointment Details
            </DialogTitle>
            <div className="flex gap-2">
              {selectedAppointment?.status !== 'cancelled' && selectedAppointment?.status !== 'completed' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleEditAppointment(selectedAppointment)}
                >
                  <Edit className="h-4 w-4 mr-1" />
                  Edit
                </Button>
              )}
            </div>
          </div>
          <DialogDescription>
            Detailed information about your medical appointment
          </DialogDescription>
        </DialogHeader>

        {selectedAppointment && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Doctor Information */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Stethoscope className="h-5 w-5 text-primary" />
                  Doctor Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                    <User className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold">
                      Dr. {selectedAppointment.doctor?.firstName} {selectedAppointment.doctor?.lastName}
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {selectedAppointment.doctor?.specialization}
                    </p>
                    {selectedAppointment.doctor?.department && (
                      <p className="text-sm text-muted-foreground">
                        {selectedAppointment.doctor.department}
                      </p>
                    )}
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <span>{selectedAppointment.doctor?.email}</span>
                  </div>
                  {selectedAppointment.doctor?.phoneNumber && (
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span>{selectedAppointment.doctor.phoneNumber}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Appointment Details */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-primary" />
                  Appointment Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium">Date</Label>
                    <p className="text-sm">{formatDate(selectedAppointment.date)}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Time</Label>
                    <p className="text-sm">{formatTime(selectedAppointment.time)}</p>
                  </div>
                </div>
                
                <div>
                  <Label className="text-sm font-medium">Status</Label>
                  <Badge className={`${getStatusColor(selectedAppointment.status)} mt-1`}>
                    {selectedAppointment.status?.charAt(0).toUpperCase() + selectedAppointment.status?.slice(1)}
                  </Badge>
                </div>
                
                <div>
                  <Label className="text-sm font-medium">Type</Label>
                  <p className="text-sm capitalize">{selectedAppointment.type}</p>
                </div>
                
                <div>
                  <Label className="text-sm font-medium">Priority</Label>
                  <p className="text-sm capitalize">{selectedAppointment.priority}</p>
                </div>
              </CardContent>
            </Card>

            {/* Medical Information */}
            <Card className="lg:col-span-2">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Medical Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm font-medium">Reason for Visit</Label>
                  <p className="text-sm mt-1 p-3 bg-muted/50 rounded-md">
                    {selectedAppointment.reason || 'Not specified'}
                  </p>
                </div>
                
                {selectedAppointment.notes && (
                  <div>
                    <Label className="text-sm font-medium">Additional Notes</Label>
                    <p className="text-sm mt-1 p-3 bg-muted/50 rounded-md">
                      {selectedAppointment.notes}
                    </p>
                  </div>
                )}
                
                {selectedAppointment.symptoms && selectedAppointment.symptoms.length > 0 && (
                  <div>
                    <Label className="text-sm font-medium">Symptoms</Label>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {selectedAppointment.symptoms.map((symptom, index) => (
                        <Badge key={index} variant="secondary">
                          {symptom}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                
                {selectedAppointment.diagnosis && (
                  <div>
                    <Label className="text-sm font-medium">Diagnosis</Label>
                    <p className="text-sm mt-1 p-3 bg-blue-50 rounded-md border border-blue-200">
                      {selectedAppointment.diagnosis}
                    </p>
                  </div>
                )}
                
                {selectedAppointment.prescription && (
                  <div>
                    <Label className="text-sm font-medium">Prescription</Label>
                    <p className="text-sm mt-1 p-3 bg-green-50 rounded-md border border-green-200">
                      {selectedAppointment.prescription}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );

  // Edit Appointment Dialog
  const EditAppointmentDialog = () => (
    <Dialog open={isEditing} onOpenChange={(open) => {
      if (!open) {
        setIsEditing(false);
        setEditingAppointment(null);
      }
    }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Edit className="h-5 w-5" />
            Edit Appointment
          </DialogTitle>
          <DialogDescription>
            Update your appointment details
          </DialogDescription>
        </DialogHeader>

        {editingAppointment && (
          <div className="space-y-6">
            {/* Reason for Visit */}
            <div className="space-y-2">
              <Label htmlFor="reason">Reason for Visit *</Label>
              <Textarea
                id="reason"
                value={editingAppointment.reason || ''}
                onChange={(e) => handleInputChange('reason', e.target.value)}
                placeholder="Describe the reason for your appointment..."
                rows={3}
              />
            </div>

            {/* Appointment Type and Priority */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="type">Appointment Type</Label>
                <Select 
                  value={editingAppointment.type || 'consultation'} 
                  onValueChange={(value) => handleInputChange('type', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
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
                <Label htmlFor="priority">Priority Level</Label>
                <Select 
                  value={editingAppointment.priority || 'normal'} 
                  onValueChange={(value) => handleInputChange('priority', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Symptoms Selection */}
            <div className="space-y-2">
              <Label>Symptoms (Select all that apply)</Label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {commonSymptoms.map((symptom) => (
                  <div key={symptom} className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id={`edit-symptom-${symptom}`}
                      checked={editingAppointment.symptoms?.includes(symptom) || false}
                      onChange={() => handleSymptomsChange(symptom)}
                      className="rounded border-gray-300"
                    />
                    <Label 
                      htmlFor={`edit-symptom-${symptom}`} 
                      className="text-sm cursor-pointer"
                    >
                      {symptom}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            {/* Additional Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes">Additional Notes</Label>
              <Textarea
                id="notes"
                value={editingAppointment.notes || ''}
                onChange={(e) => handleInputChange('notes', e.target.value)}
                placeholder="Any additional information you'd like to share..."
                rows={3}
              />
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3 pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setIsEditing(false);
                  setEditingAppointment(null);
                }}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSaveEdit}
                disabled={saving || !editingAppointment.reason}
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Changes
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">My Appointments</h1>
          <p className="text-muted-foreground">View and manage your medical appointments</p>
        </div>
        <div className="flex items-center justify-center py-12">
          <div className="flex items-center space-x-2">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <span className="text-foreground">Loading your appointments...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">My Appointments</h1>
          <p className="text-muted-foreground">View and manage your medical appointments</p>
        </div>
        <Button onClick={handleBookAppointment}>
          <Calendar className="h-4 w-4 mr-2" />
          Book New Appointment
        </Button>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Upcoming</p>
                <p className="text-2xl font-bold">{upcomingAppointments.length}</p>
              </div>
              <Calendar className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Completed</p>
                <p className="text-2xl font-bold">
                  {pastAppointments.filter(apt => apt.status === 'completed').length}
                </p>
              </div>
              <User className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total</p>
                <p className="text-2xl font-bold">{appointments.length}</p>
              </div>
              <Clock className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Appointments */}
      <Card>
        <CardHeader>
          <CardTitle>Appointment History</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="upcoming" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="upcoming">
                Upcoming ({upcomingAppointments.length})
              </TabsTrigger>
              <TabsTrigger value="past">
                Past ({pastAppointments.length})
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="upcoming" className="space-y-4 mt-4">
              {upcomingAppointments.length > 0 ? (
                upcomingAppointments.map((appointment) => (
                  <AppointmentCard 
                    key={appointment._id || appointment.id} 
                    appointment={appointment} 
                    showActions={true}
                  />
                ))
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Calendar className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium">No upcoming appointments</p>
                  <p className="text-sm mt-1">Book your next appointment to get started</p>
                  <Button className="mt-4" onClick={handleBookAppointment}>
                    Book Appointment
                  </Button>
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="past" className="space-y-4 mt-4">
              {pastAppointments.length > 0 ? (
                pastAppointments.map((appointment) => (
                  <AppointmentCard 
                    key={appointment._id || appointment.id} 
                    appointment={appointment} 
                    showActions={false}
                  />
                ))
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Clock className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium">No past appointments</p>
                  <p className="text-sm mt-1">Your appointment history will appear here</p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Important Notice */}
      <Card className="border-yellow-200 bg-yellow-50">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5 flex-shrink-0" />
            <div>
              <h4 className="font-medium text-yellow-800">Cancellation Policy</h4>
              <p className="text-sm text-yellow-700 mt-1">
                Please cancel appointments at least 24 hours in advance. Late cancellations may incur charges.
                For emergency cancellations, please contact the hospital directly.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Dialogs */}
      <AppointmentDetailsDialog />
      <EditAppointmentDialog />
    </div>
  );
};

export default PatientAppointments;