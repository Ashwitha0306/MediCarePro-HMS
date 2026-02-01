// src/pages/receptionist/Patients.jsx
import { useState, useEffect } from 'react';
import { 
  Search, 
  User, 
  Phone, 
  Mail, 
  Eye, 
  Edit, 
  Trash2, 
  Calendar, 
  Heart, 
  MapPin, 
  Plus,
  Filter,
  X,
  RefreshCw,
  Save,
  Loader2
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter,
  DialogDescription 
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle 
} from '@/components/ui/alert-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { patientsAPI } from '@/utils/api';

const Patients = () => {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [patientToDelete, setPatientToDelete] = useState(null);
  const [filters, setFilters] = useState({
    gender: '',
    bloodGroup: '',
    city: ''
  });
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    total: 0
  });
  const [showFilters, setShowFilters] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [patientForm, setPatientForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    dateOfBirth: '',
    age: '',
    gender: '',
    bloodGroup: '',
    address: {
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: 'USA'
    },
    emergencyContact: {
      name: '',
      relationship: '',
      phoneNumber: '',
      email: ''
    },
    insuranceInfo: {
      provider: '',
      policyNumber: '',
      groupNumber: '',
      planType: ''
    },
    allergies: [],
    maritalStatus: 'single',
    occupation: ''
  });

  // Fetch patients on component mount
  useEffect(() => {
    fetchPatients(1);
  }, []);

  // Debounce search term and filters
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPatients(1);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm, filters]);

  // Fetch patients from backend
  const fetchPatients = async (page = 1) => {
    try {
      setLoading(true);
      setRefreshing(true);
      
      const cleanFilters = Object.fromEntries(
        Object.entries(filters).filter(([_, value]) => value !== '')
      );

      const params = {
        search: searchTerm,
        page: page,
        limit: 12,
        ...cleanFilters
      };

      const data = await patientsAPI.getPatients(params);
      
      setPatients(data.patients || []);
      setPagination({
        currentPage: data.currentPage || 1,
        totalPages: data.totalPages || 1,
        total: data.total || 0
      });
    } catch (error) {
      console.error('❌ Error fetching patients:', error);
      handleApiError(error, 'Failed to load patients');
      setPatients([]);
      setPagination({ currentPage: 1, totalPages: 1, total: 0 });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Handle API errors
  const handleApiError = (error, defaultMessage) => {
    if (error.code === 'NETWORK_ERROR' || error.message === 'Network Error') {
      toast.error('Cannot connect to server. Please check if the backend is running.');
    } else if (error.response?.status === 404) {
      toast.error('API endpoint not found. Check backend routes.');
    } else if (error.response?.status >= 500) {
      toast.error('Server error. Please try again later.');
    } else if (error.response?.data?.error) {
      toast.error(error.response.data.error);
    } else if (error.response?.data?.details) {
      toast.error(error.response.data.details.join(', '));
    } else {
      toast.error(defaultMessage);
    }
  };

  // Refresh patients
  const handleRefresh = () => {
    fetchPatients(pagination.currentPage);
  };

  // Handle patient deletion
  const handleDeletePatient = async () => {
    if (!patientToDelete) return;

    try {
      await patientsAPI.deletePatient(patientToDelete.id);
      toast.success('Patient deactivated successfully');
      fetchPatients(pagination.currentPage);
      setIsDeleteDialogOpen(false);
      setPatientToDelete(null);
    } catch (error) {
      console.error('Error deleting patient:', error);
      handleApiError(error, 'Failed to delete patient');
    }
  };

  // Handle status update
  const handleStatusUpdate = async (patientId, isActive) => {
    try {
      await patientsAPI.updatePatientStatus(patientId, isActive);
      toast.success(`Patient ${isActive ? 'activated' : 'deactivated'} successfully`);
      fetchPatients(pagination.currentPage);
      
      if (selectedPatient && selectedPatient.id === patientId) {
        setSelectedPatient(prev => ({ ...prev, isActive }));
      }
    } catch (error) {
      console.error('Error updating patient status:', error);
      handleApiError(error, 'Failed to update patient status');
    }
  };

  // Handle add patient
  const handleAddPatient = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      // Prepare data for API
      const patientData = {
        ...patientForm,
        age: parseInt(patientForm.age),
        // Ensure required fields are present
        address: {
          street: patientForm.address.street || 'Not provided',
          city: patientForm.address.city || 'Not provided',
          state: patientForm.address.state || 'Not provided',
          zipCode: patientForm.address.zipCode || '00000',
          country: patientForm.address.country || 'USA'
        },
        emergencyContact: {
          name: patientForm.emergencyContact.name || 'Not provided',
          relationship: patientForm.emergencyContact.relationship || 'Not provided',
          phoneNumber: patientForm.emergencyContact.phoneNumber || '000-000-0000',
          email: patientForm.emergencyContact.email || ''
        },
        insuranceInfo: {
          provider: patientForm.insuranceInfo.provider || 'Not provided',
          policyNumber: patientForm.insuranceInfo.policyNumber || 'Not provided',
          groupNumber: patientForm.insuranceInfo.groupNumber || '',
          planType: patientForm.insuranceInfo.planType || ''
        }
      };

      await patientsAPI.createPatient(patientData);
      toast.success('Patient created successfully');
      setIsAddDialogOpen(false);
      resetForm();
      fetchPatients(1);
    } catch (error) {
      console.error('Error creating patient:', error);
      handleApiError(error, 'Failed to create patient');
    } finally {
      setSubmitting(false);
    }
  };

  // Handle edit patient
  const handleEditPatient = async (e) => {
    e.preventDefault();
    if (!selectedPatient) return;

    setSubmitting(true);

    try {
      const patientData = {
        ...patientForm,
        age: parseInt(patientForm.age)
      };

      await patientsAPI.updatePatient(selectedPatient.id, patientData);
      toast.success('Patient updated successfully');
      setIsEditDialogOpen(false);
      resetForm();
      fetchPatients(pagination.currentPage);
    } catch (error) {
      console.error('Error updating patient:', error);
      handleApiError(error, 'Failed to update patient');
    } finally {
      setSubmitting(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setPatientForm({
      firstName: '',
      lastName: '',
      email: '',
      phoneNumber: '',
      dateOfBirth: '',
      age: '',
      gender: '',
      bloodGroup: '',
      address: {
        street: '',
        city: '',
        state: '',
        zipCode: '',
        country: 'USA'
      },
      emergencyContact: {
        name: '',
        relationship: '',
        phoneNumber: '',
        email: ''
      },
      insuranceInfo: {
        provider: '',
        policyNumber: '',
        groupNumber: '',
        planType: ''
      },
      allergies: [],
      maritalStatus: 'single',
      occupation: ''
    });
  };

  // Open edit dialog with patient data
  const openEditDialog = (patient) => {
    setSelectedPatient(patient);
    setPatientForm({
      firstName: patient.firstName || '',
      lastName: patient.lastName || '',
      email: patient.email || '',
      phoneNumber: patient.phoneNumber || '',
      dateOfBirth: patient.dateOfBirth || '',
      age: patient.age?.toString() || '',
      gender: patient.gender || '',
      bloodGroup: patient.bloodGroup || '',
      address: patient.address || {
        street: '',
        city: '',
        state: '',
        zipCode: '',
        country: 'USA'
      },
      emergencyContact: patient.emergencyContact || {
        name: '',
        relationship: '',
        phoneNumber: '',
        email: ''
      },
      insuranceInfo: patient.insuranceInfo || {
        provider: '',
        policyNumber: '',
        groupNumber: '',
        planType: ''
      },
      allergies: patient.allergies || [],
      maritalStatus: patient.maritalStatus || 'single',
      occupation: patient.occupation || ''
    });
    setIsEditDialogOpen(true);
  };

  // Open add dialog
  const openAddDialog = () => {
    resetForm();
    setIsAddDialogOpen(true);
  };

  // Handle form input changes
  const handleInputChange = (field, value) => {
    setPatientForm(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Handle nested object changes
  const handleNestedChange = (parent, field, value) => {
    setPatientForm(prev => ({
      ...prev,
      [parent]: {
        ...prev[parent],
        [field]: value
      }
    }));
  };

  // Clear all filters
  const clearFilters = () => {
    setFilters({
      gender: '',
      bloodGroup: '',
      city: ''
    });
    setSearchTerm('');
  };

  // Handle page change
  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      fetchPatients(newPage);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (error) {
      return 'Invalid Date';
    }
  };

  const getStatusVariant = (isActive) => {
    return isActive ? 'default' : 'secondary';
  };

  const getBloodGroupColor = (bloodGroup) => {
    const colors = {
      'A+': 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300 border-red-200 dark:border-red-800',
      'A-': 'bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-400 border-red-100 dark:border-red-900',
      'B+': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300 border-blue-200 dark:border-blue-800',
      'B-': 'bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400 border-blue-100 dark:border-blue-900',
      'AB+': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300 border-purple-200 dark:border-purple-800',
      'AB-': 'bg-purple-50 text-purple-600 dark:bg-purple-950 dark:text-purple-400 border-purple-100 dark:border-purple-900',
      'O+': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300 border-green-200 dark:border-green-800',
      'O-': 'bg-green-50 text-green-600 dark:bg-green-950 dark:text-green-400 border-green-100 dark:border-green-900',
      'Unknown': 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300 border-gray-200 dark:border-gray-700'
    };
    return colors[bloodGroup] || colors['Unknown'];
  };

  // Loading skeleton
  if (loading && patients.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <Skeleton className="h-8 w-64 mb-2" />
            <Skeleton className="h-4 w-96" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48 mb-4" />
            <div className="flex flex-col lg:flex-row gap-4">
              <Skeleton className="h-10 flex-1" />
              <div className="flex gap-2">
                <Skeleton className="h-10 w-32" />
                <Skeleton className="h-10 w-32" />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {[...Array(8)].map((_, i) => (
                <Card key={i} className="hover:shadow-md transition-shadow">
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center space-x-3">
                        <Skeleton className="h-12 w-12 rounded-full" />
                        <div>
                          <Skeleton className="h-4 w-32 mb-2" />
                          <Skeleton className="h-3 w-24" />
                        </div>
                      </div>
                      <Skeleton className="h-6 w-16 rounded-full" />
                    </div>
                    <div className="space-y-2 mb-4">
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="h-3 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                    <div className="flex gap-2">
                      <Skeleton className="h-9 flex-1" />
                      <Skeleton className="h-9 w-9" />
                      <Skeleton className="h-9 w-9" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Patient Management</h1>
          <p className="text-muted-foreground">
            {pagination.total > 0 
              ? `Managing ${pagination.total} patient records` 
              : 'No patient records found'
            }
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button onClick={openAddDialog}>
            <Plus className="h-4 w-4 mr-2" />
            Add Patient
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Patient Directory</CardTitle>
            <div className="flex items-center gap-2">
              {(searchTerm || Object.values(filters).some(f => f)) && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={clearFilters}
                  className="flex items-center gap-2"
                >
                  <X className="h-4 w-4" />
                  Clear Filters
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-2"
              >
                <Filter className="h-4 w-4" />
                Filters
              </Button>
            </div>
          </div>
          
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search patients by name, email, or phone..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            {showFilters && (
              <div className="flex flex-col sm:flex-row gap-2 p-4 bg-muted/50 rounded-lg">
                <select
                  value={filters.gender}
                  onChange={(e) => setFilters(prev => ({ ...prev, gender: e.target.value }))}
                  className="px-3 py-2 border rounded-md bg-background text-sm"
                >
                  <option value="">All Genders</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>

                <select
                  value={filters.bloodGroup}
                  onChange={(e) => setFilters(prev => ({ ...prev, bloodGroup: e.target.value }))}
                  className="px-3 py-2 border rounded-md bg-background text-sm"
                >
                  <option value="">All Blood Types</option>
                  <option value="A+">A+</option>
                  <option value="A-">A-</option>
                  <option value="B+">B+</option>
                  <option value="B-">B-</option>
                  <option value="AB+">AB+</option>
                  <option value="AB-">AB-</option>
                  <option value="O+">O+</option>
                  <option value="O-">O-</option>
                </select>

                <Input
                  placeholder="City"
                  value={filters.city}
                  onChange={(e) => setFilters(prev => ({ ...prev, city: e.target.value }))}
                  className="w-full sm:w-32"
                />
              </div>
            )}
          </div>
        </CardHeader>
        
        <CardContent>
          {patients.length === 0 && !loading ? (
            <div className="text-center py-12">
              <User className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium text-foreground">No patients found</h3>
              <p className="text-muted-foreground mt-2 mb-4">
                {searchTerm || Object.values(filters).some(f => f) 
                  ? 'Try adjusting your search or filters' 
                  : 'Get started by adding your first patient'
                }
              </p>
              <div className="flex gap-2 justify-center">
                {(searchTerm || Object.values(filters).some(f => f)) && (
                  <Button variant="outline" onClick={clearFilters}>
                    Clear Filters
                  </Button>
                )}
                <Button onClick={handleRefresh}>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh
                </Button>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {patients.map((patient) => (
                  <Card key={patient.id} className="hover:shadow-md transition-shadow border">
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-primary/10 rounded-full">
                            <User className="h-6 w-6 text-primary" />
                          </div>
                          <div>
                            <h3 className="font-medium text-foreground">{patient.fullName}</h3>
                            <p className="text-sm text-muted-foreground">
                              {patient.age} years, {patient.gender}
                            </p>
                          </div>
                        </div>
                        <Badge className={`${getBloodGroupColor(patient.bloodGroup)} border`}>
                          {patient.bloodGroup}
                        </Badge>
                      </div>
                      
                      <div className="space-y-2 mb-4">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Mail className="h-3 w-3 flex-shrink-0" />
                          <span className="truncate">{patient.email}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Phone className="h-3 w-3 flex-shrink-0" />
                          <span>{patient.phoneNumber}</span>
                        </div>
                        {patient.address?.city && (
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <MapPin className="h-3 w-3 flex-shrink-0" />
                            <span>{patient.address.city}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between mb-4">
                        <Badge variant={getStatusVariant(patient.isActive)}>
                          {patient.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          Since {formatDate(patient.createdAt)}
                        </span>
                      </div>
                      
                      <div className="flex gap-2">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="flex-1"
                          onClick={() => {
                            setSelectedPatient(patient);
                            setIsViewDialogOpen(true);
                          }}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => openEditDialog(patient)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            setPatientToDelete(patient);
                            setIsDeleteDialogOpen(true);
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Pagination */}
              {pagination.totalPages > 1 && (
                <div className="flex justify-between items-center mt-6">
                  <p className="text-sm text-muted-foreground">
                    Showing {patients.length} of {pagination.total} patients
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={pagination.currentPage === 1}
                      onClick={() => handlePageChange(pagination.currentPage - 1)}
                    >
                      Previous
                    </Button>
                    <span className="flex items-center px-3 text-sm text-muted-foreground">
                      Page {pagination.currentPage} of {pagination.totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={pagination.currentPage === pagination.totalPages}
                      onClick={() => handlePageChange(pagination.currentPage + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* View Patient Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Patient Profile - {selectedPatient?.fullName}
            </DialogTitle>
          </DialogHeader>
          {selectedPatient && (
            <Tabs defaultValue="profile" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="profile">Profile</TabsTrigger>
                <TabsTrigger value="medical">Medical Info</TabsTrigger>
                <TabsTrigger value="contact">Contact</TabsTrigger>
                <TabsTrigger value="insurance">Insurance</TabsTrigger>
              </TabsList>
              
              <TabsContent value="profile" className="space-y-4 pt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-foreground">Full Name</label>
                    <p className="text-sm text-muted-foreground mt-1">{selectedPatient.fullName}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground">Email</label>
                    <p className="text-sm text-muted-foreground mt-1">{selectedPatient.email}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground">Age</label>
                    <p className="text-sm text-muted-foreground mt-1">{selectedPatient.age} years</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground">Gender</label>
                    <p className="text-sm text-muted-foreground mt-1 capitalize">{selectedPatient.gender}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground">Blood Group</label>
                    <p className="text-sm text-muted-foreground mt-1">{selectedPatient.bloodGroup}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground">Status</label>
                    <div className="mt-1">
                      <Badge variant={getStatusVariant(selectedPatient.isActive)}>
                        {selectedPatient.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                  </div>
                </div>
                {selectedPatient.address && (
                  <div>
                    <label className="text-sm font-medium text-foreground">Address</label>
                    <p className="text-sm text-muted-foreground mt-1">
                      {selectedPatient.address.street}, {selectedPatient.address.city}, {selectedPatient.address.state} {selectedPatient.address.zipCode}
                    </p>
                  </div>
                )}
              </TabsContent>
              
              <TabsContent value="medical" className="space-y-4 pt-4">
                <div>
                  <label className="text-sm font-medium text-foreground flex items-center gap-2">
                    <Heart className="h-4 w-4" />
                    Allergies
                  </label>
                  <div className="flex gap-2 mt-2 flex-wrap">
                    {selectedPatient.allergies?.length > 0 ? (
                      selectedPatient.allergies.map((allergy, index) => (
                        <Badge key={index} variant="outline" className="capitalize">
                          {allergy}
                        </Badge>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground">No allergies recorded</p>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-foreground">Medical History Records</label>
                    <p className="text-sm text-muted-foreground mt-1">{selectedPatient.medicalHistoryCount || 0}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground">Current Medications</label>
                    <p className="text-sm text-muted-foreground mt-1">{selectedPatient.currentMedicationsCount || 0}</p>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Registration Date</label>
                  <p className="text-sm text-muted-foreground mt-1">{formatDate(selectedPatient.createdAt)}</p>
                </div>
              </TabsContent>
              
              <TabsContent value="contact" className="space-y-4 pt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-foreground">Email</label>
                    <p className="text-sm text-muted-foreground mt-1">{selectedPatient.email}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground">Phone</label>
                    <p className="text-sm text-muted-foreground mt-1">{selectedPatient.phoneNumber}</p>
                  </div>
                </div>
                
                {selectedPatient.emergencyContact && (
                  <div>
                    <label className="text-sm font-medium text-foreground">Emergency Contact</label>
                    <div className="mt-2 p-3 bg-accent/20 rounded-lg border">
                      <p className="font-medium text-foreground">{selectedPatient.emergencyContact.name}</p>
                      <p className="text-sm text-muted-foreground capitalize">{selectedPatient.emergencyContact.relationship}</p>
                      <p className="text-sm text-muted-foreground">{selectedPatient.emergencyContact.phoneNumber}</p>
                      {selectedPatient.emergencyContact.email && (
                        <p className="text-sm text-muted-foreground">{selectedPatient.emergencyContact.email}</p>
                      )}
                    </div>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="insurance" className="space-y-4 pt-4">
                {selectedPatient.insuranceInfo ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-foreground">Provider</label>
                      <p className="text-sm text-muted-foreground mt-1">{selectedPatient.insuranceInfo.provider}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-foreground">Policy Number</label>
                      <p className="text-sm text-muted-foreground mt-1">{selectedPatient.insuranceInfo.policyNumber}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-foreground">Group Number</label>
                      <p className="text-sm text-muted-foreground mt-1">{selectedPatient.insuranceInfo.groupNumber || 'N/A'}</p>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-foreground">Plan Type</label>
                      <p className="text-sm text-muted-foreground mt-1">{selectedPatient.insuranceInfo.planType || 'N/A'}</p>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No insurance information available</p>
                )}
              </TabsContent>
            </Tabs>
          )}
          <DialogFooter className="flex gap-2 pt-4">
            <Button
              variant="outline"
              onClick={() => selectedPatient && handleStatusUpdate(selectedPatient.id, !selectedPatient.isActive)}
              className="flex-1"
            >
              {selectedPatient?.isActive ? 'Deactivate' : 'Activate'} Patient
            </Button>
            <Button 
              className="flex-1"
              onClick={() => selectedPatient && openEditDialog(selectedPatient)}
            >
              <Edit className="h-4 w-4 mr-2" />
              Edit Profile
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Patient Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Add New Patient
            </DialogTitle>
            <DialogDescription>
              Fill in the patient details below. All fields marked with * are required.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddPatient}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[60vh] overflow-y-auto p-1">
              {/* Personal Information */}
              <div className="space-y-4">
                <h3 className="font-medium text-foreground">Personal Information</h3>
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name *</Label>
                  <Input
                    id="firstName"
                    value={patientForm.firstName}
                    onChange={(e) => handleInputChange('firstName', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name *</Label>
                  <Input
                    id="lastName"
                    value={patientForm.lastName}
                    onChange={(e) => handleInputChange('lastName', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={patientForm.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phoneNumber">Phone Number *</Label>
                  <Input
                    id="phoneNumber"
                    value={patientForm.phoneNumber}
                    onChange={(e) => handleInputChange('phoneNumber', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="age">Age *</Label>
                  <Input
                    id="age"
                    type="number"
                    min="0"
                    max="120"
                    value={patientForm.age}
                    onChange={(e) => handleInputChange('age', e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Additional Information */}
              <div className="space-y-4">
                <h3 className="font-medium text-foreground">Additional Information</h3>
                <div className="space-y-2">
                  <Label htmlFor="gender">Gender *</Label>
                  <Select value={patientForm.gender} onValueChange={(value) => handleInputChange('gender', value)}>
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
                <div className="space-y-2">
                  <Label htmlFor="bloodGroup">Blood Group *</Label>
                  <Select value={patientForm.bloodGroup} onValueChange={(value) => handleInputChange('bloodGroup', value)}>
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
                  <Select value={patientForm.maritalStatus} onValueChange={(value) => handleInputChange('maritalStatus', value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select marital status" />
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
                    value={patientForm.occupation}
                    onChange={(e) => handleInputChange('occupation', e.target.value)}
                  />
                </div>
              </div>

              {/* Address Information */}
              <div className="space-y-4">
                <h3 className="font-medium text-foreground">Address Information</h3>
                <div className="space-y-2">
                  <Label htmlFor="street">Street *</Label>
                  <Input
                    id="street"
                    value={patientForm.address.street}
                    onChange={(e) => handleNestedChange('address', 'street', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="city">City *</Label>
                  <Input
                    id="city"
                    value={patientForm.address.city}
                    onChange={(e) => handleNestedChange('address', 'city', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="state">State *</Label>
                  <Input
                    id="state"
                    value={patientForm.address.state}
                    onChange={(e) => handleNestedChange('address', 'state', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="zipCode">ZIP Code *</Label>
                  <Input
                    id="zipCode"
                    value={patientForm.address.zipCode}
                    onChange={(e) => handleNestedChange('address', 'zipCode', e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Emergency Contact & Insurance */}
              <div className="space-y-4">
                <h3 className="font-medium text-foreground">Emergency Contact</h3>
                <div className="space-y-2">
                  <Label htmlFor="emergencyName">Name *</Label>
                  <Input
                    id="emergencyName"
                    value={patientForm.emergencyContact.name}
                    onChange={(e) => handleNestedChange('emergencyContact', 'name', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emergencyRelationship">Relationship *</Label>
                  <Input
                    id="emergencyRelationship"
                    value={patientForm.emergencyContact.relationship}
                    onChange={(e) => handleNestedChange('emergencyContact', 'relationship', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emergencyPhone">Phone *</Label>
                  <Input
                    id="emergencyPhone"
                    value={patientForm.emergencyContact.phoneNumber}
                    onChange={(e) => handleNestedChange('emergencyContact', 'phoneNumber', e.target.value)}
                    required
                  />
                </div>

                <h3 className="font-medium text-foreground mt-4">Insurance Information</h3>
                <div className="space-y-2">
                  <Label htmlFor="insuranceProvider">Provider *</Label>
                  <Input
                    id="insuranceProvider"
                    value={patientForm.insuranceInfo.provider}
                    onChange={(e) => handleNestedChange('insuranceInfo', 'provider', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="policyNumber">Policy Number *</Label>
                  <Input
                    id="policyNumber"
                    value={patientForm.insuranceInfo.policyNumber}
                    onChange={(e) => handleNestedChange('insuranceInfo', 'policyNumber', e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>
            <DialogFooter className="mt-6">
              <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Create Patient
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Patient Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="h-5 w-5" />
              Edit Patient - {selectedPatient?.fullName}
            </DialogTitle>
            <DialogDescription>
              Update the patient information below.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditPatient}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[60vh] overflow-y-auto p-1">
              {/* Personal Information */}
              <div className="space-y-4">
                <h3 className="font-medium text-foreground">Personal Information</h3>
                <div className="space-y-2">
                  <Label htmlFor="edit-firstName">First Name *</Label>
                  <Input
                    id="edit-firstName"
                    value={patientForm.firstName}
                    onChange={(e) => handleInputChange('firstName', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-lastName">Last Name *</Label>
                  <Input
                    id="edit-lastName"
                    value={patientForm.lastName}
                    onChange={(e) => handleInputChange('lastName', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-email">Email *</Label>
                  <Input
                    id="edit-email"
                    type="email"
                    value={patientForm.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-phoneNumber">Phone Number *</Label>
                  <Input
                    id="edit-phoneNumber"
                    value={patientForm.phoneNumber}
                    onChange={(e) => handleInputChange('phoneNumber', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-age">Age *</Label>
                  <Input
                    id="edit-age"
                    type="number"
                    min="0"
                    max="120"
                    value={patientForm.age}
                    onChange={(e) => handleInputChange('age', e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Additional Information */}
              <div className="space-y-4">
                <h3 className="font-medium text-foreground">Additional Information</h3>
                <div className="space-y-2">
                  <Label htmlFor="edit-gender">Gender *</Label>
                  <Select value={patientForm.gender} onValueChange={(value) => handleInputChange('gender', value)}>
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
                <div className="space-y-2">
                  <Label htmlFor="edit-bloodGroup">Blood Group *</Label>
                  <Select value={patientForm.bloodGroup} onValueChange={(value) => handleInputChange('bloodGroup', value)}>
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
                  <Label htmlFor="edit-maritalStatus">Marital Status</Label>
                  <Select value={patientForm.maritalStatus} onValueChange={(value) => handleInputChange('maritalStatus', value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select marital status" />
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
                  <Label htmlFor="edit-occupation">Occupation</Label>
                  <Input
                    id="edit-occupation"
                    value={patientForm.occupation}
                    onChange={(e) => handleInputChange('occupation', e.target.value)}
                  />
                </div>
              </div>

              {/* Address Information */}
              <div className="space-y-4">
                <h3 className="font-medium text-foreground">Address Information</h3>
                <div className="space-y-2">
                  <Label htmlFor="edit-street">Street *</Label>
                  <Input
                    id="edit-street"
                    value={patientForm.address.street}
                    onChange={(e) => handleNestedChange('address', 'street', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-city">City *</Label>
                  <Input
                    id="edit-city"
                    value={patientForm.address.city}
                    onChange={(e) => handleNestedChange('address', 'city', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-state">State *</Label>
                  <Input
                    id="edit-state"
                    value={patientForm.address.state}
                    onChange={(e) => handleNestedChange('address', 'state', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-zipCode">ZIP Code *</Label>
                  <Input
                    id="edit-zipCode"
                    value={patientForm.address.zipCode}
                    onChange={(e) => handleNestedChange('address', 'zipCode', e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Emergency Contact & Insurance */}
              <div className="space-y-4">
                <h3 className="font-medium text-foreground">Emergency Contact</h3>
                <div className="space-y-2">
                  <Label htmlFor="edit-emergencyName">Name *</Label>
                  <Input
                    id="edit-emergencyName"
                    value={patientForm.emergencyContact.name}
                    onChange={(e) => handleNestedChange('emergencyContact', 'name', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-emergencyRelationship">Relationship *</Label>
                  <Input
                    id="edit-emergencyRelationship"
                    value={patientForm.emergencyContact.relationship}
                    onChange={(e) => handleNestedChange('emergencyContact', 'relationship', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-emergencyPhone">Phone *</Label>
                  <Input
                    id="edit-emergencyPhone"
                    value={patientForm.emergencyContact.phoneNumber}
                    onChange={(e) => handleNestedChange('emergencyContact', 'phoneNumber', e.target.value)}
                    required
                  />
                </div>

                <h3 className="font-medium text-foreground mt-4">Insurance Information</h3>
                <div className="space-y-2">
                  <Label htmlFor="edit-insuranceProvider">Provider *</Label>
                  <Input
                    id="edit-insuranceProvider"
                    value={patientForm.insuranceInfo.provider}
                    onChange={(e) => handleNestedChange('insuranceInfo', 'provider', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-policyNumber">Policy Number *</Label>
                  <Input
                    id="edit-policyNumber"
                    value={patientForm.insuranceInfo.policyNumber}
                    onChange={(e) => handleNestedChange('insuranceInfo', 'policyNumber', e.target.value)}
                    required
                  />
                </div>
              </div>
            </div>
            <DialogFooter className="mt-6">
              <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Updating...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Update Patient
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will deactivate {patientToDelete?.fullName}. This action can be reversed by activating the patient later.
              Patient records will be preserved but hidden from active lists.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setPatientToDelete(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeletePatient} 
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Deactivate Patient
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Patients;