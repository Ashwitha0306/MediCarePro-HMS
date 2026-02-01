import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar, Clock, Users, Phone, Loader2, User, Stethoscope, Mail } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { appointmentsAPI } from '@/utils/api';

const BookAppointment = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState('');
  
  // State for patient data
  const [patientData, setPatientData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    age: '',
    gender: '',
    fullName: ''
  });

  // Fetch patient data on component mount
  useEffect(() => {
    const fetchPatientData = async () => {
      try {
        // Try multiple possible storage locations for patient data
        const patientFromStorage = 
          JSON.parse(localStorage.getItem('patient') || 'null') ||
          JSON.parse(localStorage.getItem('hms_patient') || 'null') ||
          JSON.parse(localStorage.getItem('hms_user') || 'null');

        if (patientFromStorage) {
          console.log('📋 Patient data from storage:', patientFromStorage);
          
          setPatientData({
            firstName: patientFromStorage.firstName || patientFromStorage.firstName || '',
            lastName: patientFromStorage.lastName || patientFromStorage.lastName || '',
            email: patientFromStorage.email || patientFromStorage.email || '',
            phoneNumber: patientFromStorage.phoneNumber || patientFromStorage.phone || '',
            age: patientFromStorage.age || patientFromStorage.age || '',
            gender: patientFromStorage.gender || patientFromStorage.gender || '',
            fullName: patientFromStorage.fullName || 
                     `${patientFromStorage.firstName || ''} ${patientFromStorage.lastName || ''}`.trim()
          });
        } else {
          // If no patient data in storage, try to fetch from API
          try {
            const response = await fetch('http://localhost:3001/api/auth/profile', {
              headers: {
                'Authorization': `Bearer ${localStorage.getItem('authToken')}`
              }
            });
            
            if (response.ok) {
              const userData = await response.json();
              console.log('👤 User data from API:', userData);
              
              if (userData.role === 'patient' || userData.userType === 'patient') {
                setPatientData({
                  firstName: userData.firstName || userData.firstName || '',
                  lastName: userData.lastName || userData.lastName || '',
                  email: userData.email || userData.email || '',
                  phoneNumber: userData.phoneNumber || userData.phone || '',
                  age: userData.age || userData.age || '',
                  gender: userData.gender || userData.gender || '',
                  fullName: userData.fullName || 
                           `${userData.firstName || ''} ${userData.lastName || ''}`.trim()
                });
                
                // Store in localStorage for future use
                localStorage.setItem('patient', JSON.stringify(userData));
              }
            }
          } catch (apiError) {
            console.error('Error fetching patient profile:', apiError);
          }
        }
      } catch (error) {
        console.error('Error loading patient data:', error);
        toast({
          title: "Data Loading Error",
          description: "Could not load your information. Please refresh the page.",
          variant: "destructive",
        });
      }
    };

    fetchPatientData();
  }, [toast]);

  const [formData, setFormData] = useState({
    doctorId: '',
    reason: '',
    type: 'consultation',
    priority: 'normal',
    symptoms: [],
    notes: ''
  });

  // Get patient ID from storage
  const getPatientId = () => {
    try {
      const patient = 
        JSON.parse(localStorage.getItem('patient') || 'null') ||
        JSON.parse(localStorage.getItem('hms_patient') || 'null') ||
        JSON.parse(localStorage.getItem('hms_user') || 'null');
      
      return patient?._id || patient?.id || null;
    } catch (error) {
      console.error('Error getting patient ID:', error);
      return null;
    }
  };

  // Fetch doctors (users with doctor role)
  const { data: doctorsData, isLoading: doctorsLoading } = useQuery({
    queryKey: ['doctors'],
    queryFn: async () => {
      try {
        const response = await fetch('http://localhost:3001/api/users?role=doctor&limit=100', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('authToken')}`
          }
        });
        const data = await response.json();
        
        if (data.success && data.data) {
          return data.data.users || data.users || [];
        }
        return [];
      } catch (error) {
        console.error('Error fetching doctors:', error);
        return [];
      }
    },
  });

  // Fetch available time slots for selected date and doctor
  const { data: availableSlots, isLoading: slotsLoading, refetch: refetchSlots } = useQuery({
    queryKey: ['available-slots', selectedDate.toISOString().split('T')[0], formData.doctorId],
    queryFn: async () => {
      try {
        if (!formData.doctorId) return [];

        const response = await appointmentsAPI.getAppointments({
          date: selectedDate.toISOString().split('T')[0],
          doctor: formData.doctorId
        });
        
        const appointments = response.data?.appointments || response.appointments || [];
        
        // Generate time slots (9 AM to 5 PM, 30-minute intervals)
        const timeSlots = [];
        for (let hour = 9; hour <= 17; hour++) {
          for (let minute = 0; minute < 60; minute += 30) {
            if (hour === 17 && minute === 30) break;
            
            const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
            const displayTime = formatTimeForDisplay(timeString);
            
            // Check if slot is booked for this doctor
            const isBooked = appointments.some(apt => 
              apt.time === timeString && 
              apt.doctor?._id === formData.doctorId &&
              ['scheduled', 'confirmed', 'in progress'].includes(apt.status)
            );
            
            timeSlots.push({
              time: timeString,
              displayTime,
              available: !isBooked
            });
          }
        }
        
        return timeSlots;
      } catch (error) {
        console.error('Error fetching available slots:', error);
        return [];
      }
    },
    enabled: !!selectedDate && !!formData.doctorId,
  });

  // Create appointment mutation
  const createAppointmentMutation = useMutation({
    mutationFn: (appointmentData) => appointmentsAPI.createAppointment(appointmentData),
    onSuccess: (response) => {
      toast({
        title: "Appointment Booked Successfully! 🎉",
        description: "Your appointment has been scheduled. The doctor and receptionist have been notified.",
        variant: "success",
      });
      
      // Reset form
      setFormData({
        doctorId: '',
        reason: '',
        type: 'consultation',
        priority: 'normal',
        symptoms: [],
        notes: ''
      });
      setSelectedTime('');
      setSelectedDate(new Date());
      
      // Invalidate relevant queries
      queryClient.invalidateQueries(['available-slots']);
      queryClient.invalidateQueries(['patient-appointments']);
      queryClient.invalidateQueries(['appointments']);
    },
    onError: (error) => {
      console.error('Appointment booking error:', error);
      toast({
        title: "Booking Failed",
        description: error.response?.data?.error || error.response?.data?.message || "Failed to book appointment. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    // Refetch available slots when doctor changes
    if (field === 'doctorId') {
      setSelectedTime(''); // Reset selected time when doctor changes
    }
  };

  const handleSymptomChange = (symptom) => {
    const currentSymptoms = formData.symptoms || [];
    const updatedSymptoms = currentSymptoms.includes(symptom)
      ? currentSymptoms.filter(s => s !== symptom)
      : [...currentSymptoms, symptom];
    
    setFormData(prev => ({
      ...prev,
      symptoms: updatedSymptoms
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate required fields
    if (!formData.doctorId || !formData.reason || !selectedTime) {
      toast({
        title: "Missing Information",
        description: "Please select a doctor, provide reason for visit, and choose a time slot.",
        variant: "destructive",
      });
      return;
    }

    const patientId = getPatientId();
    if (!patientId) {
      toast({
        title: "Authentication Required",
        description: "Please log in as a patient to book appointments.",
        variant: "destructive",
      });
      return;
    }

    try {
      // Prepare appointment data according to backend model
      const appointmentData = {
        patient: patientId, // Use logged-in patient's ID
        doctor: formData.doctorId,
        date: selectedDate.toISOString().split('T')[0],
        time: selectedTime,
        reason: formData.reason,
        type: formData.type,
        priority: formData.priority,
        symptoms: formData.symptoms,
        notes: formData.notes,
        status: 'scheduled' // Default status for new appointments
      };

      console.log('Sending appointment data:', appointmentData);

      await createAppointmentMutation.mutateAsync(appointmentData);
    } catch (error) {
      console.error('Error submitting appointment:', error);
    }
  };

  // Helper function to format time for display
  function formatTimeForDisplay(timeString) {
    if (!timeString) return 'Unknown Time';
    
    if (timeString.includes('AM') || timeString.includes('PM')) {
      return timeString;
    }
    
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const twelveHour = hour % 12 || 12;
    return `${twelveHour}:${minutes} ${ampm}`;
  }

  // Common symptoms for quick selection
  const commonSymptoms = [
    'Fever', 'Headache', 'Cough', 'Cold', 'Body Pain', 'Fatigue',
    'Nausea', 'Dizziness', 'Chest Pain', 'Shortness of Breath',
    'Abdominal Pain', 'Joint Pain', 'Rash', 'Sore Throat'
  ];

  const isLoading = createAppointmentMutation.isLoading;

  if (doctorsLoading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-64">
        <div className="flex items-center space-x-2">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <span className="text-foreground">Loading doctors...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Book Appointment</h1>
          <p className="text-muted-foreground">Schedule your visit with our healthcare professionals</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Appointment Form */}
        <div className="lg:col-span-2">
          <div className="medical-card">
            {/* Patient Information Display */}
            <div className="mb-6 p-4 border border-primary/20 rounded-lg bg-primary/5">
              <h3 className="text-lg font-semibold mb-3 text-foreground flex items-center">
                <User className="h-5 w-5 mr-2 text-primary" />
                Your Information
              </h3>
              {patientData.firstName ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm text-muted-foreground">Full Name</Label>
                    <p className="font-medium text-foreground">
                      {patientData.fullName || `${patientData.firstName} ${patientData.lastName}`}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">Email</Label>
                    <p className="font-medium text-foreground">{patientData.email}</p>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">Phone</Label>
                    <p className="font-medium text-foreground">
                      {patientData.phoneNumber || 'Not provided'}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">Age & Gender</Label>
                    <p className="font-medium text-foreground">
                      {patientData.age ? `${patientData.age} years` : 'Not specified'}, 
                      {patientData.gender ? ` ${patientData.gender}` : ' Not specified'}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4">
                  <Loader2 className="h-6 w-6 animate-spin text-primary mx-auto mb-2" />
                  <p className="text-muted-foreground">Loading your information...</p>
                </div>
              )}
            </div>

            <h3 className="text-xl font-semibold mb-6 text-foreground">
              Appointment Details
            </h3>
            
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Doctor Selection */}
              <div className="space-y-2">
                <Label htmlFor="doctorId" className="flex items-center">
                  <Stethoscope className="h-4 w-4 mr-2" />
                  Select Doctor *
                </Label>
                <Select 
                  value={formData.doctorId} 
                  onValueChange={(value) => handleInputChange('doctorId', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a doctor for your appointment" />
                  </SelectTrigger>
                  <SelectContent>
                    {doctorsData?.map((doctor) => (
                      <SelectItem key={doctor._id} value={doctor._id}>
                        <div className="flex flex-col">
                          <span className="font-medium">
                            Dr. {doctor.firstName} {doctor.lastName}
                          </span>
                          {doctor.specialization && (
                            <span className="text-sm text-muted-foreground">
                              {doctor.specialization}
                              {doctor.department && ` • ${doctor.department}`}
                            </span>
                          )}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Date and Time Selection */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="flex items-center">
                    <Calendar className="h-4 w-4 mr-2" />
                    Appointment Date *
                  </Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !selectedDate && "text-muted-foreground"
                        )}
                      >
                        <Calendar className="mr-2 h-4 w-4" />
                        {selectedDate ? format(selectedDate, "PPP") : "Pick a date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <CalendarComponent
                        mode="single"
                        selected={selectedDate}
                        onSelect={setSelectedDate}
                        disabled={(date) => date < new Date()}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center">
                    <Clock className="h-4 w-4 mr-2" />
                    Available Time Slots *
                  </Label>
                  {formData.doctorId ? (
                    <Select 
                      value={selectedTime} 
                      onValueChange={setSelectedTime}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder={
                          slotsLoading ? "Loading slots..." : "Select time slot"
                        } />
                      </SelectTrigger>
                      <SelectContent>
                        {slotsLoading ? (
                          <div className="flex items-center justify-center py-4">
                            <Loader2 className="h-4 w-4 animate-spin text-primary" />
                          </div>
                        ) : availableSlots?.length > 0 ? (
                          availableSlots.map((slot, index) => (
                            <SelectItem 
                              key={index} 
                              value={slot.time}
                              disabled={!slot.available}
                              className={!slot.available ? "text-muted-foreground" : ""}
                            >
                              <div className="flex justify-between items-center">
                                <span>{slot.displayTime}</span>
                                {!slot.available && (
                                  <span className="text-xs text-muted-foreground">Booked</span>
                                )}
                              </div>
                            </SelectItem>
                          ))
                        ) : (
                          <div className="p-2 text-sm text-muted-foreground text-center">
                            No slots available for selected date
                          </div>
                        )}
                      </SelectContent>
                    </Select>
                  ) : (
                    <p className="text-sm text-muted-foreground">Select a doctor first to see available time slots</p>
                  )}
                </div>
              </div>

              {/* Appointment Type and Priority */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="type">Appointment Type</Label>
                  <Select 
                    value={formData.type} 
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
                    value={formData.priority} 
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
                        id={`symptom-${symptom}`}
                        checked={formData.symptoms.includes(symptom)}
                        onChange={() => handleSymptomChange(symptom)}
                        className="rounded border-gray-300"
                      />
                      <Label 
                        htmlFor={`symptom-${symptom}`} 
                        className="text-sm cursor-pointer"
                      >
                        {symptom}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              {/* Reason for Visit */}
              <div className="space-y-2">
                <Label htmlFor="reason">Reason for Visit *</Label>
                <Textarea
                  id="reason"
                  placeholder="Please describe the reason for your appointment in detail..."
                  value={formData.reason}
                  onChange={(e) => handleInputChange('reason', e.target.value)}
                  required
                  rows={3}
                />
              </div>

              {/* Additional Notes */}
              <div className="space-y-2">
                <Label htmlFor="notes">Additional Notes</Label>
                <Textarea
                  id="notes"
                  placeholder="Any additional information you'd like to share with the doctor..."
                  value={formData.notes}
                  onChange={(e) => handleInputChange('notes', e.target.value)}
                  rows={2}
                />
              </div>

              {/* Submit Button */}
              <Button 
                type="submit" 
                className="w-full" 
                size="lg"
                disabled={isLoading || !formData.doctorId || !selectedTime || !formData.reason || !getPatientId()}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Booking Your Appointment...
                  </>
                ) : (
                  <>
                    <Calendar className="mr-2 h-4 w-4" />
                    Book Appointment
                  </>
                )}
              </Button>
            </form>
          </div>
        </div>

        {/* Information Panel */}
        <div className="space-y-6">
          {/* Selected Doctor Info */}
          {formData.doctorId && (
            <div className="medical-card">
              <h3 className="text-lg font-semibold mb-4 text-foreground flex items-center">
                <Stethoscope className="h-5 w-5 mr-2 text-primary" />
                Selected Doctor
              </h3>
              {doctorsData?.map((doctor) => 
                doctor._id === formData.doctorId && (
                  <div key={doctor._id} className="space-y-3">
                    <div className="text-center">
                      <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-3">
                        <User className="h-8 w-8 text-primary" />
                      </div>
                      <div className="font-bold text-lg text-foreground">
                        Dr. {doctor.firstName} {doctor.lastName}
                      </div>
                      {doctor.specialization && (
                        <div className="text-primary font-medium">{doctor.specialization}</div>
                      )}
                      {doctor.department && (
                        <div className="text-sm text-muted-foreground">{doctor.department}</div>
                      )}
                    </div>
                  </div>
                )
              )}
            </div>
          )}

          {/* Available Slots Summary */}
          <div className="medical-card">
            <h3 className="text-lg font-semibold mb-4 text-foreground flex items-center">
              <Clock className="h-5 w-5 mr-2 text-primary" />
              Available Slots
            </h3>
            {formData.doctorId ? (
              <>
                <div className="text-center mb-4">
                  <div className="text-2xl font-bold text-success">
                    {availableSlots?.filter(slot => slot.available).length || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">Available slots</div>
                </div>
                <p className="text-xs text-muted-foreground text-center">
                  for {selectedDate.toLocaleDateString()}
                </p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground text-center">
                Select a doctor to see available slots
              </p>
            )}
          </div>

          {/* Booking Guidelines */}
          <div className="medical-card">
            <h3 className="text-lg font-semibold mb-4 text-foreground">
              📋 Booking Guidelines
            </h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-start space-x-3">
                <Calendar className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                <div>
                  <span className="font-medium">Advance Booking:</span>
                  <p className="text-muted-foreground">Book at least 24 hours in advance</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <Clock className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                <div>
                  <span className="font-medium">Punctuality:</span>
                  <p className="text-muted-foreground">Arrive 15 minutes before your appointment</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <Mail className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                <div>
                  <span className="font-medium">Confirmation:</span>
                  <p className="text-muted-foreground">You'll receive email confirmation</p>
                </div>
              </div>
            </div>
          </div>

          {/* Emergency Contact */}
          <div className="medical-card bg-destructive/10 border-destructive/30">
            <h3 className="text-lg font-semibold mb-2 text-destructive">
              🚨 Emergency Contact
            </h3>
            <p className="text-sm text-muted-foreground mb-3">
              For medical emergencies, please call immediately:
            </p>
            <div className="text-xl font-bold text-destructive text-center">
              (555) 911-HELP
            </div>
            <p className="text-xs text-muted-foreground mt-2 text-center">
              Available 24/7 for emergency consultations
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookAppointment;