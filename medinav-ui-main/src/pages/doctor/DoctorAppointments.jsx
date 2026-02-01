import { useState, useEffect } from 'react';
import { 
  Calendar, 
  Clock, 
  User, 
  CheckCircle, 
  Loader2, 
  XCircle, 
  FileText,
  Stethoscope,
  AlertCircle,
  Pill,
  Heart,
  MapPin,
  Phone,
  Mail,
  X
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { useAuth } from '@/contexts/AuthContext';
import { appointmentsAPI } from '@/utils/api';
import { useToast } from '@/components/ui/use-toast';

const DoctorAppointments = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  useEffect(() => {
    if (user) {
      fetchDoctorAppointments();
    }
  }, [user]);

  const fetchDoctorAppointments = async () => {
    try {
      setLoading(true);
      console.log('🩺 Fetching appointments for doctor:', user?._id);
      
      const response = await appointmentsAPI.getAppointments({
        status: '',
        search: '',
        page: 1,
        limit: 100
      });

      console.log('📋 Full appointments response:', response);
      
      // Handle different response structures
      let appointmentsData = [];
      
      if (response && response.appointments) {
        // Direct appointments array in response
        appointmentsData = response.appointments;
      } else if (response && response.data && response.data.appointments) {
        // Nested appointments in data object
        appointmentsData = response.data.appointments;
      } else if (Array.isArray(response)) {
        // Response is directly an array
        appointmentsData = response;
      } else if (response && response.data && Array.isArray(response.data)) {
        // Response has data as array
        appointmentsData = response.data;
      }
      
      console.log('🔍 Extracted appointments data:', appointmentsData);

      // Filter appointments for the current logged-in doctor
      const doctorAppointments = appointmentsData.filter(appointment => {
        const doctorId = appointment.doctor?._id || appointment.doctor;
        return doctorId === user?._id;
      });
      
      console.log('👨‍⚕️ Filtered doctor appointments:', doctorAppointments);
      setAppointments(doctorAppointments);
      
    } catch (error) {
      console.error('❌ Error fetching appointments:', error);
      toast({
        title: "Error",
        description: "Failed to fetch appointments",
        variant: "destructive",
      });
      setAppointments([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteAppointment = async (appointmentId) => {
    try {
      setUpdating(appointmentId);
      
      await appointmentsAPI.updateAppointment(appointmentId, {
        status: 'completed'
      });

      // Update local state
      setAppointments(prev => prev.map(apt => 
        apt._id === appointmentId 
          ? { ...apt, status: 'completed' }
          : apt
      ));

      toast({
        title: "Success",
        description: "Appointment marked as completed",
        variant: "default",
      });
    } catch (error) {
      console.error('❌ Error completing appointment:', error);
      toast({
        title: "Error",
        description: "Failed to update appointment",
        variant: "destructive",
      });
    } finally {
      setUpdating(null);
    }
  };

  const handleStartAppointment = async (appointmentId) => {
    try {
      setUpdating(appointmentId);
      
      await appointmentsAPI.updateAppointment(appointmentId, {
        status: 'in progress'
      });

      // Update local state
      setAppointments(prev => prev.map(apt => 
        apt._id === appointmentId 
          ? { ...apt, status: 'in progress' }
          : apt
      ));

      toast({
        title: "Success",
        description: "Appointment started",
        variant: "default",
      });
    } catch (error) {
      console.error('❌ Error starting appointment:', error);
      toast({
        title: "Error",
        description: "Failed to start appointment",
        variant: "destructive",
      });
    } finally {
      setUpdating(null);
    }
  };

  const handleCancelAppointment = async (appointmentId) => {
    try {
      setUpdating(appointmentId);
      
      await appointmentsAPI.updateAppointment(appointmentId, {
        status: 'cancelled'
      });

      // Update local state
      setAppointments(prev => prev.map(apt => 
        apt._id === appointmentId 
          ? { ...apt, status: 'cancelled' }
          : apt
      ));

      toast({
        title: "Success",
        description: "Appointment cancelled",
        variant: "default",
      });
    } catch (error) {
      console.error('❌ Error cancelling appointment:', error);
      toast({
        title: "Error",
        description: "Failed to cancel appointment",
        variant: "destructive",
      });
    } finally {
      setUpdating(null);
    }
  };

  const handleViewDetails = (appointment) => {
    setSelectedAppointment(appointment);
    setIsDetailsOpen(true);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'scheduled': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 border-blue-200 dark:border-blue-700';
      case 'confirmed': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 border-green-200 dark:border-green-700';
      case 'in progress': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 border-yellow-200 dark:border-yellow-700';
      case 'completed': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 border-green-200 dark:border-green-700';
      case 'cancelled': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 border-red-200 dark:border-red-700';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200 border-gray-200 dark:border-gray-700';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'normal': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'low': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200';
    }
  };

  const formatTime = (timeString) => {
    if (!timeString) return 'Unknown Time';
    
    if (timeString.includes('AM') || timeString.includes('PM')) {
      return timeString;
    }
    
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const twelveHour = hour % 12 || 12;
    return `${twelveHour}:${minutes} ${ampm}`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown Date';
    
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Calculate statistics
  const totalAppointments = appointments.length;
  const completedAppointments = appointments.filter(a => a.status === 'completed').length;
  const scheduledAppointments = appointments.filter(a => a.status === 'scheduled' || a.status === 'confirmed').length;
  const inProgressAppointments = appointments.filter(a => a.status === 'in progress').length;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2 text-lg">Loading appointments...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">My Appointments</h1>
        <p className="text-muted-foreground">Manage your patient appointments</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Statistics Card */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-lg">Appointment Statistics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center p-4 bg-primary/5 dark:bg-primary/10 rounded-lg border">
              <div className="text-2xl font-bold text-primary">{totalAppointments}</div>
              <div className="text-sm text-muted-foreground">Total Appointments</div>
            </div>
            <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                {completedAppointments}
              </div>
              <div className="text-sm text-muted-foreground">Completed</div>
            </div>
            <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {scheduledAppointments}
              </div>
              <div className="text-sm text-muted-foreground">Scheduled</div>
            </div>
            <div className="text-center p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
              <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                {inProgressAppointments}
              </div>
              <div className="text-sm text-muted-foreground">In Progress</div>
            </div>
          </CardContent>
        </Card>

        {/* Appointments List */}
        <Card className="lg:col-span-3">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Appointment Schedule</CardTitle>
            <Button 
              variant="outline" 
              onClick={fetchDoctorAppointments}
              disabled={loading}
              className="flex items-center gap-2"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Refresh'}
            </Button>
          </CardHeader>
          <CardContent>
            {appointments.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <User className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No appointments found</p>
                <p className="text-sm">Your appointments will appear here when scheduled.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {appointments.map((appointment) => (
                  <div 
                    key={appointment._id} 
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 dark:hover:bg-accent/20 transition-colors"
                  >
                    <div className="flex items-center space-x-4 flex-1">
                      <div className="p-2 bg-primary/10 rounded-full">
                        <User className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-medium text-foreground">
                          {appointment.patient ? 
                            `${appointment.patient.firstName} ${appointment.patient.lastName}` : 
                            'Patient Not Found'
                          }
                        </h3>
                        <p className="text-sm text-muted-foreground capitalize">
                          {appointment.type || 'consultation'} • {appointment.reason}
                        </p>
                        {appointment.patient && (
                          <div className="flex gap-4 mt-1 text-xs text-muted-foreground">
                            <span>Age: {appointment.patient.age}</span>
                            <span>Gender: {appointment.patient.gender}</span>
                            {appointment.patient.bloodGroup && appointment.patient.bloodGroup !== 'Unknown' && (
                              <span>Blood: {appointment.patient.bloodGroup}</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <p className="text-sm font-medium flex items-center gap-1 text-foreground">
                          <Calendar className="h-3 w-3" />
                          {formatDate(appointment.date)}
                        </p>
                        <p className="text-sm text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatTime(appointment.time)}
                        </p>
                        {appointment.duration && (
                          <p className="text-xs text-muted-foreground">
                            {appointment.duration} mins
                          </p>
                        )}
                      </div>
                      
                      <Badge 
                        variant="outline" 
                        className={`capitalize ${getStatusColor(appointment.status)}`}
                      >
                        {appointment.status}
                      </Badge>
                      
                      <div className="flex gap-2">
                        {appointment.status === 'scheduled' && (
                          <Button 
                            size="sm" 
                            onClick={() => handleStartAppointment(appointment._id)}
                            disabled={updating === appointment._id}
                            className="flex items-center gap-1"
                          >
                            {updating === appointment._id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              'Start'
                            )}
                          </Button>
                        )}
                        
                        {appointment.status === 'in progress' && (
                          <Button 
                            size="sm" 
                            onClick={() => handleCompleteAppointment(appointment._id)}
                            disabled={updating === appointment._id}
                            className="flex items-center gap-1"
                          >
                            {updating === appointment._id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <CheckCircle className="h-3 w-3" />
                            )}
                            Complete
                          </Button>
                        )}
                        
                        {(appointment.status === 'scheduled' || appointment.status === 'confirmed') && (
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleCancelAppointment(appointment._id)}
                            disabled={updating === appointment._id}
                            className="flex items-center gap-1"
                          >
                            {updating === appointment._id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <XCircle className="h-3 w-3" />
                            )}
                            Cancel
                          </Button>
                        )}
                        
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleViewDetails(appointment)}
                        >
                          View Details
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Appointment Details Dialog */}
      <Dialog open={isDetailsOpen} onOpenChange={setIsDetailsOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Appointment Details
            </DialogTitle>
            <DialogDescription>
              Complete information about the appointment
            </DialogDescription>
          </DialogHeader>

          {selectedAppointment && (
            <div className="space-y-6">
              {/* Header Section */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <User className="h-4 w-4" />
                      Patient Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Name:</span>
                      <span className="text-sm font-medium text-foreground">
                        {selectedAppointment.patient?.firstName} {selectedAppointment.patient?.lastName}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Age:</span>
                      <span className="text-sm font-medium text-foreground">
                        {selectedAppointment.patient?.age}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Gender:</span>
                      <span className="text-sm font-medium text-foreground capitalize">
                        {selectedAppointment.patient?.gender}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Blood Group:</span>
                      <span className="text-sm font-medium text-foreground">
                        {selectedAppointment.patient?.bloodGroup || 'Not specified'}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      Appointment Details
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Date:</span>
                      <span className="text-sm font-medium text-foreground">
                        {formatDate(selectedAppointment.date)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Time:</span>
                      <span className="text-sm font-medium text-foreground">
                        {formatTime(selectedAppointment.time)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Duration:</span>
                      <span className="text-sm font-medium text-foreground">
                        {selectedAppointment.duration || 30} minutes
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Type:</span>
                      <Badge variant="outline" className="capitalize">
                        {selectedAppointment.type || 'consultation'}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <AlertCircle className="h-4 w-4" />
                      Status & Priority
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Status:</span>
                      <Badge className={`capitalize ${getStatusColor(selectedAppointment.status)}`}>
                        {selectedAppointment.status}
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Priority:</span>
                      <Badge className={`capitalize ${getPriorityColor(selectedAppointment.priority)}`}>
                        {selectedAppointment.priority || 'normal'}
                      </Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Created:</span>
                      <span className="text-sm font-medium text-foreground">
                        {new Date(selectedAppointment.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Last Updated:</span>
                      <span className="text-sm font-medium text-foreground">
                        {new Date(selectedAppointment.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Separator />

              {/* Medical Information Section */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Stethoscope className="h-4 w-4" />
                      Appointment Reason & Symptoms
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <h4 className="text-sm font-medium text-foreground mb-2">Reason for Visit</h4>
                      <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
                        {selectedAppointment.reason || 'No reason provided'}
                      </p>
                    </div>
                    
                    {selectedAppointment.symptoms && selectedAppointment.symptoms.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium text-foreground mb-2">Symptoms</h4>
                        <div className="flex flex-wrap gap-2">
                          {selectedAppointment.symptoms.map((symptom, index) => (
                            <Badge key={index} variant="secondary" className="capitalize">
                              {symptom}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      Medical Notes & Diagnosis
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <h4 className="text-sm font-medium text-foreground mb-2">Doctor's Notes</h4>
                      <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg min-h-[80px]">
                        {selectedAppointment.notes || 'No notes recorded yet'}
                      </p>
                    </div>
                    
                    <div>
                      <h4 className="text-sm font-medium text-foreground mb-2">Diagnosis</h4>
                      <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg min-h-[60px]">
                        {selectedAppointment.diagnosis || 'No diagnosis recorded yet'}
                      </p>
                    </div>

                    {selectedAppointment.prescription && (
                      <div>
                        <h4 className="text-sm font-medium text-foreground mb-2 flex items-center gap-2">
                          <Pill className="h-4 w-4" />
                          Prescription
                        </h4>
                        <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
                          {selectedAppointment.prescription}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Contact Information */}
              {selectedAppointment.patient && (
                <>
                  <Separator />
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Phone className="h-4 w-4" />
                        Contact Information
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <Mail className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm text-foreground">
                              {selectedAppointment.patient.email}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Phone className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm text-foreground">
                              {selectedAppointment.patient.phoneNumber}
                            </span>
                          </div>
                        </div>
                        {selectedAppointment.patient.address && (
                          <div className="flex items-start gap-2">
                            <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
                            <div className="text-sm text-foreground">
                              <div>{selectedAppointment.patient.address.street}</div>
                              <div>
                                {selectedAppointment.patient.address.city}, {selectedAppointment.patient.address.state} {selectedAppointment.patient.address.zipCode}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </>
              )}

              {/* Action Buttons */}
              <div className="flex justify-end gap-2 pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={() => setIsDetailsOpen(false)}
                >
                  Close
                </Button>
                {(selectedAppointment.status === 'scheduled' || selectedAppointment.status === 'confirmed') && (
                  <Button
                    onClick={() => {
                      handleStartAppointment(selectedAppointment._id);
                      setIsDetailsOpen(false);
                    }}
                    disabled={updating === selectedAppointment._id}
                  >
                    {updating === selectedAppointment._id ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : null}
                    Start Appointment
                  </Button>
                )}
                {selectedAppointment.status === 'in progress' && (
                  <Button
                    onClick={() => {
                      handleCompleteAppointment(selectedAppointment._id);
                      setIsDetailsOpen(false);
                    }}
                    disabled={updating === selectedAppointment._id}
                  >
                    {updating === selectedAppointment._id ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : null}
                    Complete Appointment
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DoctorAppointments;