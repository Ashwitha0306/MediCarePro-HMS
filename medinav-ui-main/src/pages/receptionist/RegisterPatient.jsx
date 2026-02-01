import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { UserPlus, Save, Loader2, MapPin, Phone, User, Stethoscope, AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

// API base URL - adjust this to match your backend port
const API_BASE_URL = 'http://localhost:3001/api';

const RegisterPatient = () => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [recentPatients, setRecentPatients] = useState([]);
  const [stats, setStats] = useState(null);
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState('checking');
  const { toast } = useToast();
  
  const { register, handleSubmit, formState: { errors }, reset, setValue, watch } = useForm({
    defaultValues: {
      bloodGroup: 'Unknown',
      maritalStatus: 'single',
      address: {
        country: 'USA'
      },
      insuranceInfo: {
        planType: 'PPO'
      }
    }
  });

  // Check backend connection and fetch data
  useEffect(() => {
    checkBackendConnection();
    fetchPatientStats();
    fetchRecentPatients();
  }, []);

  const checkBackendConnection = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/health`);
      if (response.ok) {
        setConnectionStatus('connected');
        console.log('✅ Backend connection successful');
      } else {
        setConnectionStatus('error');
        console.error('❌ Backend health check failed');
      }
    } catch (error) {
      setConnectionStatus('error');
      console.error('❌ Backend connection failed:', error);
    }
  };

  const fetchPatientStats = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/patients/stats`);
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      } else {
        console.error('Failed to fetch patient stats:', response.status);
      }
    } catch (error) {
      console.error('Error fetching patient stats:', error);
    } finally {
      setIsLoadingStats(false);
    }
  };

  const fetchRecentPatients = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/patients?limit=5&page=1`);
      if (response.ok) {
        const data = await response.json();
        setRecentPatients(data.patients || []);
      } else {
        console.error('Failed to fetch recent patients:', response.status);
      }
    } catch (error) {
      console.error('Error fetching recent patients:', error);
    }
  };

  const calculateAge = (dateOfBirth) => {
    if (!dateOfBirth) return null;
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const onSubmit = async (data) => {
    if (connectionStatus !== 'connected') {
      toast({
        title: "❌ Connection Error",
        description: "Cannot connect to backend server. Please check if the server is running.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    
    try {
      // Calculate age from date of birth
      const age = calculateAge(data.dateOfBirth);
      
      // Transform data to match backend schema
      const patientData = {
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        email: data.email.toLowerCase().trim(),
        phoneNumber: data.phoneNumber.trim(),
        dateOfBirth: data.dateOfBirth,
        age: age || parseInt(data.age) || 0,
        gender: data.gender,
        bloodGroup: data.bloodGroup,
        address: {
          street: data.address?.street || '',
          city: data.address?.city || '',
          state: data.address?.state || '',
          zipCode: data.address?.zipCode || '',
          country: data.address?.country || 'USA'
        },
        emergencyContact: {
          name: data.emergencyContact?.name || '',
          relationship: data.emergencyContact?.relationship || '',
          phoneNumber: data.emergencyContact?.phoneNumber || '',
          email: data.emergencyContact?.email || '',
          address: data.emergencyContact?.address || ''
        },
        medicalHistory: data.medicalHistory ? [{
          condition: data.medicalHistory,
          diagnosedDate: new Date(),
          status: 'active',
          notes: data.medicalNotes
        }] : [],
        allergies: data.allergies ? data.allergies.split(',').map(a => a.trim()).filter(a => a) : [],
        insuranceInfo: {
          provider: data.insuranceInfo?.provider || '',
          policyNumber: data.insuranceInfo?.policyNumber || '',
          groupNumber: data.insuranceInfo?.groupNumber || '',
          effectiveDate: data.insuranceInfo?.effectiveDate,
          planType: data.insuranceInfo?.planType || 'PPO'
        },
        maritalStatus: data.maritalStatus,
        occupation: data.occupation,
        primaryCarePhysician: data.primaryCarePhysician
      };

      console.log('Submitting patient data to:', `${API_BASE_URL}/patients`);
      console.log('Patient data:', patientData);

      const response = await fetch(`${API_BASE_URL}/patients`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(patientData),
      });

      let result;
      try {
        result = await response.json();
      } catch (jsonError) {
        console.error('JSON parse error:', jsonError);
        throw new Error('Invalid response from server');
      }

      if (response.ok) {
        toast({
          title: "✅ Patient Registered Successfully",
          description: `${data.firstName} ${data.lastName} has been registered with ID: ${result.id}`,
          variant: "default",
        });
        
        reset();
        fetchPatientStats();
        fetchRecentPatients();
      } else {
        const errorMessage = result.error || result.details?.[0] || `Server returned ${response.status}`;
        throw new Error(errorMessage);
      }
    } catch (error) {
      console.error('Error registering patient:', error);
      toast({
        title: "❌ Registration Failed",
        description: error.message || 'Failed to register patient. Please try again.',
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const watchedDob = watch('dateOfBirth');
  const calculatedAge = watchedDob ? calculateAge(watchedDob) : null;

  return (
    <div className="space-y-6">
      {/* Header with Stats and Connection Status */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold text-foreground">Patient Registration</h1>
            <div className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs ${
              connectionStatus === 'connected' 
                ? 'bg-green-500/20 text-green-600 border border-green-500/30' 
                : connectionStatus === 'error'
                ? 'bg-red-500/20 text-red-600 border border-red-500/30'
                : 'bg-yellow-500/20 text-yellow-600 border border-yellow-500/30'
            }`}>
              <div className={`w-2 h-2 rounded-full ${
                connectionStatus === 'connected' ? 'bg-green-500' :
                connectionStatus === 'error' ? 'bg-red-500' : 'bg-yellow-500 animate-pulse'
              }`} />
              {connectionStatus === 'connected' ? 'Connected' :
               connectionStatus === 'error' ? 'Disconnected' : 'Connecting...'}
            </div>
          </div>
          <p className="text-muted-foreground">Register new patients in the healthcare system</p>
        </div>
        
        {stats && (
          <div className="flex gap-4 flex-wrap">
            <div className="text-center p-3 bg-primary/10 rounded-lg">
              <div className="text-2xl font-bold text-primary">{stats.total}</div>
              <div className="text-sm text-muted-foreground">Total Patients</div>
            </div>
            <div className="text-center p-3 bg-green-500/10 rounded-lg">
              <div className="text-2xl font-bold text-green-500">{stats.recentRegistrations}</div>
              <div className="text-sm text-muted-foreground">New (30d)</div>
            </div>
          </div>
        )}
      </div>

      {connectionStatus === 'error' && (
        <Card className="border-red-200 bg-red-50 dark:bg-red-950/20 dark:border-red-800">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 text-red-600 dark:text-red-400">
              <AlertTriangle className="h-5 w-5" />
              <div>
                <p className="font-medium">Backend Connection Issue</p>
                <p className="text-sm text-red-600/70 dark:text-red-400/70">
                  Cannot connect to the server. Please ensure the backend is running on port 3001.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Main Registration Form */}
        <div className="xl:col-span-2">
          <Card className="border-l-4 border-l-primary">
            <CardHeader className="bg-muted/50">
              <CardTitle className="flex items-center gap-2 text-xl">
                <UserPlus className="h-5 w-5" />
                New Patient Registration Form
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
                {/* Personal Information */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-primary" />
                    <h3 className="text-lg font-semibold">Personal Information</h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="firstName">First Name *</Label>
                      <Input 
                        id="firstName" 
                        {...register('firstName', { 
                          required: 'First name is required',
                          minLength: { value: 2, message: 'First name must be at least 2 characters' }
                        })}
                        className={errors.firstName ? 'border-red-500 focus-visible:ring-red-500' : ''}
                        placeholder="Enter first name"
                      />
                      {errors.firstName && (
                        <p className="text-sm text-red-500 flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          {errors.firstName.message}
                        </p>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="lastName">Last Name *</Label>
                      <Input 
                        id="lastName" 
                        {...register('lastName', { 
                          required: 'Last name is required',
                          minLength: { value: 2, message: 'Last name must be at least 2 characters' }
                        })}
                        className={errors.lastName ? 'border-red-500 focus-visible:ring-red-500' : ''}
                        placeholder="Enter last name"
                      />
                      {errors.lastName && (
                        <p className="text-sm text-red-500 flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          {errors.lastName.message}
                        </p>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="email">Email Address *</Label>
                      <Input 
                        id="email" 
                        type="email"
                        {...register('email', { 
                          required: 'Email is required',
                          pattern: {
                            value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                            message: 'Invalid email address'
                          }
                        })}
                        className={errors.email ? 'border-red-500 focus-visible:ring-red-500' : ''}
                        placeholder="patient@example.com"
                      />
                      {errors.email && (
                        <p className="text-sm text-red-500 flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          {errors.email.message}
                        </p>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="phoneNumber">Phone Number *</Label>
                      <Input 
                        id="phoneNumber" 
                        {...register('phoneNumber', { 
                          required: 'Phone number is required',
                          pattern: {
                            value: /^[+]?[\d\s\-()]+$/,
                            message: 'Invalid phone number'
                          }
                        })}
                        className={errors.phoneNumber ? 'border-red-500 focus-visible:ring-red-500' : ''}
                        placeholder="+1 (555) 123-4567"
                      />
                      {errors.phoneNumber && (
                        <p className="text-sm text-red-500 flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          {errors.phoneNumber.message}
                        </p>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="dateOfBirth">Date of Birth *</Label>
                      <Input 
                        id="dateOfBirth" 
                        type="date"
                        {...register('dateOfBirth', { required: 'Date of birth is required' })}
                        className={errors.dateOfBirth ? 'border-red-500 focus-visible:ring-red-500' : ''}
                      />
                      {calculatedAge !== null && (
                        <p className="text-sm text-muted-foreground">
                          Age: <span className="font-medium">{calculatedAge} years</span>
                        </p>
                      )}
                      {errors.dateOfBirth && (
                        <p className="text-sm text-red-500 flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          {errors.dateOfBirth.message}
                        </p>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="gender">Gender *</Label>
                      <Select onValueChange={(value) => setValue('gender', value, { shouldValidate: true })}>
                        <SelectTrigger className={errors.gender ? 'border-red-500 focus:ring-red-500' : ''}>
                          <SelectValue placeholder="Select gender" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="male">Male</SelectItem>
                          <SelectItem value="female">Female</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      {errors.gender && (
                        <p className="text-sm text-red-500 flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          Gender is required
                        </p>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="bloodGroup">Blood Group *</Label>
                      <Select onValueChange={(value) => setValue('bloodGroup', value)} defaultValue="Unknown">
                        <SelectTrigger>
                          <SelectValue placeholder="Select blood group" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="A+">A+</SelectItem>
                          <SelectItem value="A-">A-</SelectItem>
                          <SelectItem value="B+">B+</SelectItem>
                          <SelectItem value="B-">B-</SelectItem>
                          <SelectItem value="AB+">AB+</SelectItem>
                          <SelectItem value="AB-">AB-</SelectItem>
                          <SelectItem value="O+">O+</SelectItem>
                          <SelectItem value="O-">O-</SelectItem>
                          <SelectItem value="Unknown">Unknown</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="maritalStatus">Marital Status</Label>
                      <Select onValueChange={(value) => setValue('maritalStatus', value)} defaultValue="single">
                        <SelectTrigger>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="single">Single</SelectItem>
                          <SelectItem value="married">Married</SelectItem>
                          <SelectItem value="divorced">Divorced</SelectItem>
                          <SelectItem value="widowed">Widowed</SelectItem>
                          <SelectItem value="separated">Separated</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="occupation">Occupation</Label>
                      <Input 
                        id="occupation" 
                        {...register('occupation')}
                        placeholder="Enter occupation"
                      />
                    </div>
                  </div>
                </div>

                {/* Address Information */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-primary" />
                    <h3 className="text-lg font-semibold">Address Information</h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="address.street">Street Address *</Label>
                      <Input 
                        id="address.street" 
                        {...register('address.street', { required: 'Street address is required' })}
                        className={errors.address?.street ? 'border-red-500 focus-visible:ring-red-500' : ''}
                        placeholder="123 Main Street"
                      />
                      {errors.address?.street && (
                        <p className="text-sm text-red-500 flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          {errors.address.street.message}
                        </p>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="address.city">City *</Label>
                      <Input 
                        id="address.city" 
                        {...register('address.city', { required: 'City is required' })}
                        className={errors.address?.city ? 'border-red-500 focus-visible:ring-red-500' : ''}
                        placeholder="New York"
                      />
                      {errors.address?.city && (
                        <p className="text-sm text-red-500 flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          {errors.address.city.message}
                        </p>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="address.state">State *</Label>
                      <Input 
                        id="address.state" 
                        {...register('address.state', { required: 'State is required' })}
                        className={errors.address?.state ? 'border-red-500 focus-visible:ring-red-500' : ''}
                        placeholder="NY"
                      />
                      {errors.address?.state && (
                        <p className="text-sm text-red-500 flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          {errors.address.state.message}
                        </p>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="address.zipCode">ZIP Code *</Label>
                      <Input 
                        id="address.zipCode" 
                        {...register('address.zipCode', { 
                          required: 'ZIP code is required',
                          pattern: {
                            value: /^\d{5}(-\d{4})?$/,
                            message: 'Invalid ZIP code format'
                          }
                        })}
                        className={errors.address?.zipCode ? 'border-red-500 focus-visible:ring-red-500' : ''}
                        placeholder="10001"
                      />
                      {errors.address?.zipCode && (
                        <p className="text-sm text-red-500 flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          {errors.address.zipCode.message}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Emergency Contact */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-primary" />
                    <h3 className="text-lg font-semibold">Emergency Contact</h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="emergencyContact.name">Contact Name *</Label>
                      <Input 
                        id="emergencyContact.name" 
                        {...register('emergencyContact.name', { required: 'Emergency contact name is required' })}
                        className={errors.emergencyContact?.name ? 'border-red-500 focus-visible:ring-red-500' : ''}
                        placeholder="John Doe"
                      />
                      {errors.emergencyContact?.name && (
                        <p className="text-sm text-red-500 flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          {errors.emergencyContact.name.message}
                        </p>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="emergencyContact.relationship">Relationship *</Label>
                      <Input 
                        id="emergencyContact.relationship" 
                        {...register('emergencyContact.relationship', { required: 'Relationship is required' })}
                        className={errors.emergencyContact?.relationship ? 'border-red-500 focus-visible:ring-red-500' : ''}
                        placeholder="Spouse, Parent, etc."
                      />
                      {errors.emergencyContact?.relationship && (
                        <p className="text-sm text-red-500 flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          {errors.emergencyContact.relationship.message}
                        </p>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="emergencyContact.phoneNumber">Contact Phone *</Label>
                      <Input 
                        id="emergencyContact.phoneNumber" 
                        {...register('emergencyContact.phoneNumber', { required: 'Emergency contact phone is required' })}
                        className={errors.emergencyContact?.phoneNumber ? 'border-red-500 focus-visible:ring-red-500' : ''}
                        placeholder="+1 (555) 987-6543"
                      />
                      {errors.emergencyContact?.phoneNumber && (
                        <p className="text-sm text-red-500 flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          {errors.emergencyContact.phoneNumber.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="emergencyContact.email">Contact Email</Label>
                      <Input 
                        id="emergencyContact.email" 
                        type="email"
                        {...register('emergencyContact.email')}
                        placeholder="contact@example.com"
                      />
                    </div>
                  </div>
                </div>

                {/* Medical Information */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Stethoscope className="h-4 w-4 text-primary" />
                    <h3 className="text-lg font-semibold">Medical Information</h3>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="allergies">Allergies</Label>
                    <Input 
                      id="allergies" 
                      {...register('allergies')}
                      placeholder="List allergies separated by commas (e.g., Penicillin, Peanuts)"
                    />
                    <p className="text-sm text-muted-foreground">
                      Separate multiple allergies with commas
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="medicalHistory">Medical History</Label>
                    <Textarea 
                      id="medicalHistory" 
                      {...register('medicalHistory')}
                      placeholder="Previous surgeries, chronic conditions, major illnesses, etc."
                      rows={3}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="primaryCarePhysician">Primary Care Physician</Label>
                    <Input 
                      id="primaryCarePhysician" 
                      {...register('primaryCarePhysician')}
                      placeholder="Dr. Smith"
                    />
                  </div>
                </div>

                {/* Insurance Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Insurance Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="insuranceInfo.provider">Insurance Provider *</Label>
                      <Input 
                        id="insuranceInfo.provider" 
                        {...register('insuranceInfo.provider', { required: 'Insurance provider is required' })}
                        className={errors.insuranceInfo?.provider ? 'border-red-500 focus-visible:ring-red-500' : ''}
                        placeholder="ABC Insurance Co."
                      />
                      {errors.insuranceInfo?.provider && (
                        <p className="text-sm text-red-500 flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          {errors.insuranceInfo.provider.message}
                        </p>
                      )}
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="insuranceInfo.policyNumber">Policy Number *</Label>
                      <Input 
                        id="insuranceInfo.policyNumber" 
                        {...register('insuranceInfo.policyNumber', { required: 'Policy number is required' })}
                        className={errors.insuranceInfo?.policyNumber ? 'border-red-500 focus-visible:ring-red-500' : ''}
                        placeholder="POL123456789"
                      />
                      {errors.insuranceInfo?.policyNumber && (
                        <p className="text-sm text-red-500 flex items-center gap-1">
                          <AlertTriangle className="h-3 w-3" />
                          {errors.insuranceInfo.policyNumber.message}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="insuranceInfo.groupNumber">Group Number</Label>
                      <Input 
                        id="insuranceInfo.groupNumber" 
                        {...register('insuranceInfo.groupNumber')}
                        placeholder="GRP987654"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="insuranceInfo.planType">Plan Type</Label>
                      <Select onValueChange={(value) => setValue('insuranceInfo.planType', value)} defaultValue="PPO">
                        <SelectTrigger>
                          <SelectValue placeholder="Select plan type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="PPO">PPO</SelectItem>
                          <SelectItem value="HMO">HMO</SelectItem>
                          <SelectItem value="EPO">EPO</SelectItem>
                          <SelectItem value="POS">POS</SelectItem>
                          <SelectItem value="HDHP">HDHP</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                {/* Form Actions */}
                <div className="flex flex-col sm:flex-row justify-end gap-3 pt-6 border-t">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => reset()}
                    disabled={isSubmitting}
                    className="min-w-[120px]"
                  >
                    Clear Form
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={isSubmitting || connectionStatus !== 'connected'}
                    className="min-w-[160px]"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Registering...
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4 mr-2" />
                        Register Patient
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar with Recent Patients */}
        <div className="space-y-6">
          {/* Stats Card */}
          {!isLoadingStats && stats && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Patient Statistics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-3 bg-blue-500/10 rounded-lg">
                    <div className="text-xl font-bold text-blue-500">{stats.byGender?.male || 0}</div>
                    <div className="text-sm text-muted-foreground">Male</div>
                  </div>
                  <div className="text-center p-3 bg-pink-500/10 rounded-lg">
                    <div className="text-xl font-bold text-pink-500">{stats.byGender?.female || 0}</div>
                    <div className="text-sm text-muted-foreground">Female</div>
                  </div>
                </div>
                <div className="text-center">
                  <div className="text-sm text-muted-foreground mb-1">Registration Rate</div>
                  <div className="text-lg font-bold text-green-500">{stats.registrationRate}/day</div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Recent Patients */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <User className="h-4 w-4" />
                Recently Registered
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {recentPatients.length > 0 ? (
                  recentPatients.map((patient) => (
                    <div key={patient.id} className="flex items-center justify-between p-3 rounded-lg border">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                          <User className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <div className="font-medium text-sm">
                            {patient.firstName} {patient.lastName}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {patient.gender} • {patient.age}y
                          </div>
                        </div>
                      </div>
                      <Badge variant="secondary" className="text-xs">
                        {patient.bloodGroup}
                      </Badge>
                    </div>
                  ))
                ) : (
                  <div className="text-center text-muted-foreground py-4">
                    <User className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">No recent patients</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Quick Tips */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Registration Tips</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex items-start gap-2">
                <div className="w-2 h-2 bg-primary rounded-full mt-1.5 flex-shrink-0" />
                <span>Ensure all required fields (*) are completed</span>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-2 h-2 bg-primary rounded-full mt-1.5 flex-shrink-0" />
                <span>Verify email and phone number accuracy</span>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-2 h-2 bg-primary rounded-full mt-1.5 flex-shrink-0" />
                <span>Double-check insurance information</span>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-2 h-2 bg-primary rounded-full mt-1.5 flex-shrink-0" />
                <span>Include complete emergency contact details</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default RegisterPatient;