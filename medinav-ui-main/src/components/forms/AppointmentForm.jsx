import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Calendar, Clock, Users, Phone, Loader2, User, Stethoscope } from 'lucide-react';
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
  const [formData, setFormData] = useState({
    patientName: '',
    patientEmail: '',
    patientPhone: '',
    patientAge: '',
    patientGender: '',
    doctorId: '',
    reason: '',
    type: 'consultation',
    notes: ''
  });

  // Fetch doctors (users with doctor role)
  const { data: doctorsData, isLoading: doctorsLoading } = useQuery({
    queryKey: ['doctors'],
    queryFn: async () => {
      try {
        const response = await fetch('http://localhost:3001/api/users?role=doctor&limit=100');
        const data = await response.json();
        
        if (data.success && data.data) {
          return data.data.users || [];
        }
        return [];
      } catch (error) {
        console.error('Error fetching doctors:', error);
        return [];
      }
    },
  });

  // Fetch available time slots for selected date and doctor
  const { data: availableSlots, isLoading: slotsLoading } = useQuery({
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
        title: "Appointment Booked Successfully!",
        description: "The appointment has been scheduled and will appear in all dashboards.",
        variant: "success",
      });
      
      // Reset form
      setFormData({
        patientName: '',
        patientEmail: '',
        patientPhone: '',
        patientAge: '',
        patientGender: '',
        doctorId: '',
        reason: '',
        type: 'consultation',
        notes: ''
      });
      setSelectedTime('');
      setSelectedDate(new Date());
      
      // Invalidate relevant queries to refresh all dashboards
      queryClient.invalidateQueries(['available-slots']);
      queryClient.invalidateQueries(['appointments']);
      queryClient.invalidateQueries(['dashboard-stats']);
      queryClient.invalidateQueries(['doctor-appointments']);
    },
    onError: (error) => {
      toast({
        title: "Booking Failed",
        description: error.response?.data?.error || "Failed to book appointment. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate required fields
    if (!formData.patientName || !formData.patientEmail || !formData.patientPhone || 
        !formData.doctorId || !formData.reason || !selectedTime) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    try {
      // Prepare data for backend - this will create a new patient and appointment
      const appointmentData = {
        patient: {
          // Patient details for creating new patient
          firstName: formData.patientName.split(' ')[0],
          lastName: formData.patientName.split(' ').slice(1).join(' ') || '',
          email: formData.patientEmail,
          phoneNumber: formData.patientPhone,
          age: parseInt(formData.patientAge) || 0,
          gender: formData.patientGender,
          bloodGroup: 'Unknown', // Default value
          address: {
            street: 'Not provided',
            city: 'Not provided',
            state: 'Not provided',
            zipCode: '00000',
            country: 'USA'
          },
          emergencyContact: {
            name: 'Not provided',
            relationship: 'Not provided',
            phoneNumber: '0000000000'
          },
          insuranceInfo: {
            provider: 'Not provided',
            policyNumber: 'Not provided'
          },
          password: 'tempPassword123' // Temporary password
        },
        doctor: formData.doctorId,
        date: selectedDate.toISOString().split('T')[0],
        time: selectedTime,
        reason: formData.reason,
        type: formData.type,
        priority: 'normal',
        symptoms: [],
        notes: formData.notes,
        status: 'scheduled'
      };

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
          <p className="text-muted-foreground">Schedule an appointment for a patient</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Appointment Form */}
        <div className="lg:col-span-2">
          <div className="medical-card">
            <h3 className="text-xl font-semibold mb-6 text-foreground">
              Patient & Appointment Details
            </h3>
            
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Patient Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="patientName" className="flex items-center">
                    <User className="h-4 w-4 mr-2" />
                    Patient Full Name *
                  </Label>
                  <Input
                    id="patientName"
                    type="text"
                    placeholder="Enter patient's full name"
                    value={formData.patientName}
                    onChange={(e) => handleInputChange('patientName', e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="patientEmail">Email Address *</Label>
                  <Input
                    id="patientEmail"
                    type="email"
                    placeholder="patient@example.com"
                    value={formData.patientEmail}
                    onChange={(e) => handleInputChange('patientEmail', e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="patientPhone">Phone Number *</Label>
                  <Input
                    id="patientPhone"
                    type="tel"
                    placeholder="+1 (555) 000-0000"
                    value={formData.patientPhone}
                    onChange={(e) => handleInputChange('patientPhone', e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="patientAge">Age</Label>
                  <Input
                    id="patientAge"
                    type="number"
                    placeholder="Age"
                    value={formData.patientAge}
                    onChange={(e) => handleInputChange('patientAge', e.target.value)}
                    min="0"
                    max="120"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="patientGender">Gender</Label>
                  <Select 
                    value={formData.patientGender} 
                    onValueChange={(value) => handleInputChange('patientGender', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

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
                    <SelectValue placeholder="Choose a doctor" />
                  </SelectTrigger>
                  <SelectContent>
                    {doctorsData?.map((doctor) => (
                      <SelectItem key={doctor._id} value={doctor._id}>
                        Dr. {doctor.firstName} {doctor.lastName}
                        {doctor.specialization && ` - ${doctor.specialization}`}
                        {doctor.department && ` (${doctor.department})`}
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
                        <SelectValue placeholder="Select time slot" />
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
                            >
                              {slot.displayTime} {!slot.available && '(Booked)'}
                            </SelectItem>
                          ))
                        ) : (
                          <div className="p-2 text-sm text-muted-foreground">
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

              {/* Appointment Type */}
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

              {/* Reason for Visit */}
              <div className="space-y-2">
                <Label htmlFor="reason">Reason for Visit *</Label>
                <Textarea
                  id="reason"
                  placeholder="Please describe the reason for the appointment..."
                  value={formData.reason}
                  onChange={(e) => handleInputChange('reason', e.target.value)}
                  required
                />
              </div>

              {/* Additional Notes */}
              <div className="space-y-2">
                <Label htmlFor="notes">Additional Notes</Label>
                <Textarea
                  id="notes"
                  placeholder="Any additional information..."
                  value={formData.notes}
                  onChange={(e) => handleInputChange('notes', e.target.value)}
                />
              </div>

              {/* Submit Button */}
              <Button 
                type="submit" 
                className="w-full" 
                size="lg"
                disabled={createAppointmentMutation.isLoading}
              >
                {createAppointmentMutation.isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Booking Appointment...
                  </>
                ) : (
                  'Book Appointment'
                )}
              </Button>
            </form>
          </div>
        </div>

        {/* Information Panel */}
        <div className="space-y-6">
          {/* Available Doctors */}
          <div className="medical-card">
            <h3 className="text-lg font-semibold mb-4 text-foreground flex items-center">
              <Stethoscope className="h-5 w-5 mr-2 text-primary" />
              Available Doctors
            </h3>
            <div className="space-y-3 max-h-60 overflow-y-auto">
              {doctorsData?.map((doctor) => (
                <div key={doctor._id} className="p-3 border rounded-lg">
                  <div className="font-medium text-foreground">
                    Dr. {doctor.firstName} {doctor.lastName}
                  </div>
                  {doctor.specialization && (
                    <div className="text-sm text-primary">{doctor.specialization}</div>
                  )}
                  {doctor.department && (
                    <div className="text-sm text-muted-foreground">{doctor.department}</div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Booking Guidelines */}
          <div className="medical-card">
            <h3 className="text-lg font-semibold mb-4 text-foreground">
              Booking Guidelines
            </h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-start space-x-3">
                <Calendar className="h-4 w-4 text-primary mt-0.5" />
                <div>
                  <span className="font-medium">Advance Booking:</span>
                  <p className="text-muted-foreground">Book appointments at least 24 hours in advance</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <Clock className="h-4 w-4 text-primary mt-0.5" />
                <div>
                  <span className="font-medium">Punctuality:</span>
                  <p className="text-muted-foreground">Please arrive 15 minutes before appointment</p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <Users className="h-4 w-4 text-primary mt-0.5" />
                <div>
                  <span className="font-medium">Rescheduling:</span>
                  <p className="text-muted-foreground">Cancel or reschedule at least 2 hours before</p>
                </div>
              </div>
            </div>
          </div>

          {/* Emergency Contact */}
          <div className="medical-card bg-destructive/10 border-destructive/30">
            <h3 className="text-lg font-semibold mb-2 text-destructive">
              Emergency Contact
            </h3>
            <p className="text-sm text-muted-foreground mb-3">
              For medical emergencies, please call:
            </p>
            <div className="text-xl font-bold text-destructive">
              (555) 911-HELP
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Available 24/7 for emergency consultations
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookAppointment;