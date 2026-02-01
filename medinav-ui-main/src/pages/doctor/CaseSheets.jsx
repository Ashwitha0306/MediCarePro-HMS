// pages/doctor/CaseSheets.jsx
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { caseSheetsAPI } from '@/utils/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Save, 
  Plus, 
  FileText, 
  Heart, 
  Pill, 
  Search, 
  RefreshCw, 
  AlertCircle, 
  User, 
  Calendar, 
  Stethoscope, 
  Eye, 
  Edit, 
  ArrowLeft, 
  Download, 
  Filter, 
  MoreVertical, 
  CheckCircle, 
  Archive, 
  FileEdit 
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator,
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';

const CaseSheets = () => {
  const { user } = useAuth();
  const [caseSheets, setCaseSheets] = useState([]);
  const [selectedCaseSheet, setSelectedCaseSheet] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [backendStatus, setBackendStatus] = useState('checking');
  const [viewMode, setViewMode] = useState('list'); // 'list', 'view', 'create', 'edit'
  const [statusFilter, setStatusFilter] = useState('all');
  
  const [formData, setFormData] = useState({
    appointmentId: '',
    vitalSigns: {
      bloodPressure: { systolic: '', diastolic: '' },
      pulseRate: '',
      temperature: '',
      weight: '',
      height: '',
      oxygenSaturation: '',
      respiratoryRate: ''
    },
    symptoms: [''],
    examinationFindings: '',
    primaryDiagnosis: '',
    secondaryDiagnosis: [''],
    clinicalNotes: '',
    medications: [{
      medicineName: '',
      dosage: '',
      frequency: '',
      duration: '',
      instructions: '',
      route: 'oral'
    }],
    procedures: [],
    recommendations: '',
    followUpDate: '',
    followUpInstructions: '',
    status: 'draft'
  });

  // Check backend status and load data
  useEffect(() => {
    checkBackendStatus();
  }, []);

  useEffect(() => {
    if (backendStatus === 'connected') {
      fetchCaseSheets();
      fetchAppointmentsWithoutCaseSheets();
    }
  }, [searchTerm, backendStatus, statusFilter]);

  const checkBackendStatus = async () => {
    try {
      setBackendStatus('checking');
      console.log('🔍 Checking case sheets backend status...');
      
      const result = await caseSheetsAPI.testConnection();
      
      if (result.success) {
        console.log('✅ Case sheets backend is working!');
        setBackendStatus('connected');
      } else {
        console.log('❌ Case sheets backend not available');
        setBackendStatus('error');
      }
    } catch (error) {
      console.error('❌ Case sheets backend not available:', error.message);
      setBackendStatus('error');
    } finally {
      setLoading(false);
    }
  };

  const fetchCaseSheets = async () => {
    try {
      setLoading(true);
      const response = await caseSheetsAPI.getCaseSheets({ 
        search: searchTerm,
        status: statusFilter !== 'all' ? statusFilter : ''
      });
      
      if (response.success) {
        // Handle different response structures
        let caseSheetsData = [];
        if (response.data && response.data.caseSheets) {
          caseSheetsData = response.data.caseSheets;
        } else if (response.data && Array.isArray(response.data)) {
          caseSheetsData = response.data;
        } else if (response.data && response.data.data && response.data.data.caseSheets) {
          caseSheetsData = response.data.data.caseSheets;
        }
        
        console.log('📋 Fetched case sheets:', caseSheetsData);
        setCaseSheets(caseSheetsData);
      } else {
        toast({
          title: 'Error',
          description: response.message || 'Failed to fetch case sheets',
          variant: 'destructive'
        });
      }
    } catch (error) {
      console.error('Error fetching case sheets:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch case sheets',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchAppointmentsWithoutCaseSheets = async () => {
    try {
      const response = await caseSheetsAPI.getAppointmentsWithoutCaseSheets();
      
      if (response.success) {
        setAppointments(response.data || []);
      } else {
        setAppointments([]);
        toast({
          title: 'Error',
          description: response.message || 'Failed to fetch appointments',
          variant: 'destructive'
        });
      }
    } catch (error) {
      console.error('Error fetching appointments:', error);
      setAppointments([]);
    }
  };

  const handleViewCaseSheet = async (caseSheetId) => {
    try {
      const response = await caseSheetsAPI.getCaseSheetById(caseSheetId);
      
      if (response.success && response.data) {
        const caseSheetData = response.data;
        setSelectedCaseSheet(caseSheetData);
        setViewMode('view');
      }
    } catch (error) {
      console.error('Error fetching case sheet:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch case sheet details',
        variant: 'destructive'
      });
    }
  };

  const handleEditCaseSheet = (caseSheet) => {
    setSelectedCaseSheet(caseSheet);
    setFormData({
      appointmentId: caseSheet.appointment?._id || caseSheet.appointment?.id || '',
      vitalSigns: caseSheet.vitalSigns || {
        bloodPressure: { systolic: '', diastolic: '' },
        pulseRate: '',
        temperature: '',
        weight: '',
        height: '',
        oxygenSaturation: '',
        respiratoryRate: ''
      },
      symptoms: caseSheet.symptoms && caseSheet.symptoms.length > 0 ? caseSheet.symptoms : [''],
      examinationFindings: caseSheet.examinationFindings || '',
      primaryDiagnosis: caseSheet.primaryDiagnosis || '',
      secondaryDiagnosis: caseSheet.secondaryDiagnosis && caseSheet.secondaryDiagnosis.length > 0 ? caseSheet.secondaryDiagnosis : [''],
      clinicalNotes: caseSheet.clinicalNotes || '',
      medications: caseSheet.medications && caseSheet.medications.length > 0 ? caseSheet.medications : [{
        medicineName: '',
        dosage: '',
        frequency: '',
        duration: '',
        instructions: '',
        route: 'oral'
      }],
      procedures: caseSheet.procedures || [],
      recommendations: caseSheet.recommendations || '',
      followUpDate: caseSheet.followUpDate || '',
      followUpInstructions: caseSheet.followUpInstructions || '',
      status: caseSheet.status || 'draft'
    });
    setViewMode('edit');
  };

  const handleCreateNew = () => {
    setSelectedCaseSheet(null);
    setFormData({
      appointmentId: '',
      vitalSigns: {
        bloodPressure: { systolic: '', diastolic: '' },
        pulseRate: '',
        temperature: '',
        weight: '',
        height: '',
        oxygenSaturation: '',
        respiratoryRate: ''
      },
      symptoms: [''],
      examinationFindings: '',
      primaryDiagnosis: '',
      secondaryDiagnosis: [''],
      clinicalNotes: '',
      medications: [{
        medicineName: '',
        dosage: '',
        frequency: '',
        duration: '',
        instructions: '',
        route: 'oral'
      }],
      procedures: [],
      recommendations: '',
      followUpDate: '',
      followUpInstructions: '',
      status: 'draft'
    });
    setViewMode('create');
  };

  const handleSaveCaseSheet = async () => {
    try {
      setSaving(true);
      
      // Prepare data for backend - clean up empty values
      const dataToSend = {
        appointmentId: formData.appointmentId,
        vitalSigns: formData.vitalSigns,
        symptoms: formData.symptoms.filter(s => s.trim() !== ''),
        examinationFindings: formData.examinationFindings,
        primaryDiagnosis: formData.primaryDiagnosis,
        secondaryDiagnosis: formData.secondaryDiagnosis.filter(d => d.trim() !== ''),
        clinicalNotes: formData.clinicalNotes,
        medications: formData.medications.filter(med => 
          med.medicineName && med.medicineName.trim() !== ''
        ),
        procedures: formData.procedures,
        recommendations: formData.recommendations,
        followUpDate: formData.followUpDate,
        followUpInstructions: formData.followUpInstructions,
        status: formData.status
      };

      console.log('📤 Sending case sheet data:', dataToSend);

      if (selectedCaseSheet && viewMode === 'edit') {
        // Update existing
        const response = await caseSheetsAPI.updateCaseSheet(selectedCaseSheet._id || selectedCaseSheet.id, dataToSend);
        if (response.success) {
          toast({
            title: 'Success',
            description: 'Case sheet updated successfully',
          });
          fetchCaseSheets();
          setViewMode('view');
          // Refresh the selected case sheet data
          handleViewCaseSheet(selectedCaseSheet._id || selectedCaseSheet.id);
        } else {
          throw new Error(response.message);
        }
      } else {
        // Create new
        const response = await caseSheetsAPI.createCaseSheet(dataToSend);
        if (response.success) {
          toast({
            title: 'Success',
            description: 'Case sheet created successfully',
          });
          setSelectedCaseSheet(response.data);
          setViewMode('view');
          fetchCaseSheets();
          fetchAppointmentsWithoutCaseSheets();
        } else {
          throw new Error(response.message);
        }
      }
    } catch (error) {
      console.error('❌ Error saving case sheet:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to save case sheet',
        variant: 'destructive'
      });
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    if (!selectedCaseSheet) return;
    
    try {
      setUpdatingStatus(true);
      
      const updateData = {
        ...selectedCaseSheet,
        status: newStatus
      };

      const response = await caseSheetsAPI.updateCaseSheet(selectedCaseSheet._id || selectedCaseSheet.id, updateData);
      
      if (response.success) {
        toast({
          title: 'Status Updated',
          description: `Case sheet marked as ${newStatus}`,
        });
        
        // Update local state
        setSelectedCaseSheet(prev => ({
          ...prev,
          status: newStatus
        }));
        
        // Refresh the list
        fetchCaseSheets();
      } else {
        throw new Error(response.message);
      }
    } catch (error) {
      console.error('❌ Error updating status:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to update status',
        variant: 'destructive'
      });
    } finally {
      setUpdatingStatus(false);
    }
  };

  const getStatusBadge = (status) => {
    const statusConfig = {
      draft: { 
        variant: 'secondary', 
        label: 'Draft', 
        className: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
        icon: FileEdit
      },
      completed: { 
        variant: 'default', 
        label: 'Completed', 
        className: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
        icon: CheckCircle
      },
      archived: { 
        variant: 'outline', 
        label: 'Archived', 
        className: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300',
        icon: Archive
      }
    };
    
    const config = statusConfig[status] || statusConfig.draft;
    const StatusIcon = config.icon;
    
    return (
      <Badge variant={config.variant} className={`${config.className} font-medium flex items-center gap-1`}>
        <StatusIcon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const getStatusOptions = (currentStatus) => {
    const allStatuses = [
      { value: 'draft', label: 'Mark as Draft', icon: FileEdit, description: 'Return to draft for editing' },
      { value: 'completed', label: 'Mark as Completed', icon: CheckCircle, description: 'Finalize the case sheet' },
      { value: 'archived', label: 'Archive', icon: Archive, description: 'Move to archived records' }
    ];

    return allStatuses.filter(status => status.value !== currentStatus);
  };

  const getBackendStatusBadge = () => {
    const statusConfig = {
      checking: { variant: 'secondary', label: 'Checking...', className: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300' },
      connected: { variant: 'default', label: 'Connected', className: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' },
      error: { variant: 'destructive', label: 'Offline', className: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' }
    };
    
    const config = statusConfig[backendStatus];
    return (
      <Badge variant={config.variant} className={`${config.className} font-medium`}>
        {config.label}
      </Badge>
    );
  };

  const formatPatientName = (patient) => {
    if (!patient) return 'Unknown Patient';
    
    if (patient.name) return patient.name;
    if (patient.firstName && patient.lastName) return `${patient.firstName} ${patient.lastName}`;
    if (patient.firstName) return patient.firstName;
    return 'Unknown Patient';
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (backendStatus === 'checking') {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-center space-y-4">
          <RefreshCw className="h-12 w-12 animate-spin mx-auto text-primary" />
          <div>
            <h3 className="text-lg font-semibold text-foreground">Loading Case Sheets</h3>
            <p className="text-muted-foreground">Please wait while we connect to the server...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Case Sheets</h1>
          <p className="text-lg text-muted-foreground">Manage patient medical records and clinical documentation</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex items-center gap-2">
            {getBackendStatusBadge()}
            <Button 
              onClick={checkBackendStatus} 
              variant="outline" 
              size="sm"
              className="h-9 w-9 p-0"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
          {viewMode !== 'list' && (
            <Button 
              onClick={() => {
                setViewMode('list');
                setSelectedCaseSheet(null);
              }} 
              variant="outline" 
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to List
            </Button>
          )}
          <Button 
            onClick={handleCreateNew} 
            className="flex items-center gap-2 bg-primary hover:bg-primary/90" 
            disabled={backendStatus !== 'connected'}
          >
            <Plus className="h-4 w-4" />
            New Case Sheet
          </Button>
        </div>
      </div>

      {/* Status Alert */}
      {backendStatus === 'error' && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 dark:bg-red-900/20 dark:border-red-800">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 mt-0.5" />
            <div className="flex-1">
              <h3 className="font-semibold text-red-800 dark:text-red-300">Connection Issue</h3>
              <p className="text-red-700 dark:text-red-400 text-sm mt-1">
                Unable to connect to case sheets backend. Please check if the server is running and try again.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* List View */}
      {viewMode === 'list' && (
        <Card className="shadow-sm border-border/50">
          <CardHeader className="pb-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle className="text-xl font-semibold">Medical Records</CardTitle>
                <CardDescription>
                  {caseSheets.length} case sheet{caseSheets.length !== 1 ? 's' : ''} found
                </CardDescription>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex gap-2">
                  <div className="relative flex-1 sm:w-64">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search patients..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 h-9 bg-background"
                    />
                  </div>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-32 h-9">
                      <Filter className="h-4 w-4 mr-2" />
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="archived">Archived</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex justify-center items-center h-32">
                <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : (
              <div className="divide-y divide-border/50">
                {caseSheets.map((caseSheet) => (
                  <div 
                    key={caseSheet.id || caseSheet._id}
                    className="p-6 hover:bg-muted/30 transition-colors cursor-pointer group"
                    onClick={() => handleViewCaseSheet(caseSheet.id || caseSheet._id)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4 flex-1">
                        <div className="bg-primary/10 p-2 rounded-lg">
                          <FileText className="h-5 w-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="font-semibold text-foreground truncate">
                              {formatPatientName(caseSheet.patient)}
                            </h3>
                            {getStatusBadge(caseSheet.status)}
                          </div>
                          <p className="text-muted-foreground text-sm mb-2 line-clamp-2">
                            {caseSheet.primaryDiagnosis || 'No diagnosis entered'}
                          </p>
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            {caseSheet.appointment && (
                              <>
                                <div className="flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  <span>{formatDate(caseSheet.appointment.date)}</span>
                                </div>
                                <div>{caseSheet.appointment.time}</div>
                              </>
                            )}
                            <div className="flex items-center gap-1">
                              <Stethoscope className="h-3 w-3" />
                              <span>{caseSheet.doctor?.name || 'Dr. Unknown'}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEditCaseSheet(caseSheet);
                          }}
                          className="h-8 w-8 p-0"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleViewCaseSheet(caseSheet.id || caseSheet._id)}>
                              <Eye className="h-4 w-4 mr-2" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleEditCaseSheet(caseSheet)}>
                              <Edit className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {getStatusOptions(caseSheet.status).map((statusOption) => (
                              <DropdownMenuItem 
                                key={statusOption.value}
                                onClick={() => {
                                  setSelectedCaseSheet(caseSheet);
                                  handleStatusChange(statusOption.value);
                                }}
                              >
                                <statusOption.icon className="h-4 w-4 mr-2" />
                                <div>
                                  <div>{statusOption.label}</div>
                                  <div className="text-xs text-muted-foreground">{statusOption.description}</div>
                                </div>
                              </DropdownMenuItem>
                            ))}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem>
                              <Download className="h-4 w-4 mr-2" />
                              Export
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  </div>
                ))}
                {caseSheets.length === 0 && (
                  <div className="text-center py-12">
                    <FileText className="h-16 w-16 mx-auto mb-4 text-muted-foreground/50" />
                    <h3 className="font-semibold text-lg text-foreground mb-2">No case sheets found</h3>
                    <p className="text-muted-foreground mb-6 max-w-sm mx-auto">
                      {searchTerm || statusFilter !== 'all' 
                        ? 'Try adjusting your search or filter criteria' 
                        : 'Get started by creating your first case sheet'
                      }
                    </p>
                    <Button onClick={handleCreateNew} variant="default" disabled={backendStatus !== 'connected'}>
                      <Plus className="h-4 w-4 mr-2" />
                      Create Case Sheet
                    </Button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* View Case Sheet Details */}
      {viewMode === 'view' && selectedCaseSheet && (
        <div className="space-y-6">
          <Card className="shadow-sm border-border/50">
            <CardHeader className="pb-4">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div className="space-y-1">
                  <CardTitle className="text-2xl font-bold flex items-center gap-3">
                    <div className="bg-primary/10 p-2 rounded-lg">
                      <FileText className="h-6 w-6 text-primary" />
                    </div>
                    Medical Record
                  </CardTitle>
                  <CardDescription>
                    Case sheet for {formatPatientName(selectedCaseSheet.patient)} • Created {formatDate(selectedCaseSheet.createdAt)}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    {getStatusBadge(selectedCaseSheet.status)}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm" disabled={updatingStatus}>
                          {updatingStatus ? (
                            <RefreshCw className="h-4 w-4 animate-spin" />
                          ) : (
                            <>Change Status</>
                          )}
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {getStatusOptions(selectedCaseSheet.status).map((statusOption) => (
                          <DropdownMenuItem 
                            key={statusOption.value}
                            onClick={() => handleStatusChange(statusOption.value)}
                          >
                            <statusOption.icon className="h-4 w-4 mr-2" />
                            <div>
                              <div>{statusOption.label}</div>
                              <div className="text-xs text-muted-foreground">{statusOption.description}</div>
                            </div>
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <Button 
                    onClick={() => handleEditCaseSheet(selectedCaseSheet)}
                    className="flex items-center gap-2"
                  >
                    <Edit className="h-4 w-4" />
                    Edit Record
                  </Button>
                </div>
              </div>
            </CardHeader>
          </Card>

          <div className="grid gap-6 md:grid-cols-3">
            {/* Patient Information */}
            <Card className="md:col-span-1 shadow-sm border-border/50">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <User className="h-5 w-5 text-primary" />
                  Patient Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Full Name</Label>
                    <p className="font-medium text-foreground">{formatPatientName(selectedCaseSheet.patient)}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Age</Label>
                      <p className="font-medium text-foreground">{selectedCaseSheet.patient?.age || 'N/A'}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Gender</Label>
                      <p className="font-medium text-foreground">{selectedCaseSheet.patient?.gender || 'N/A'}</p>
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-muted-foreground">Blood Group</Label>
                    <p className="font-medium text-foreground">{selectedCaseSheet.patient?.bloodGroup || 'N/A'}</p>
                  </div>
                  {selectedCaseSheet.patient?.email && (
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Email</Label>
                      <p className="font-medium text-foreground text-sm">{selectedCaseSheet.patient.email}</p>
                    </div>
                  )}
                  {selectedCaseSheet.patient?.phoneNumber && (
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Phone</Label>
                      <p className="font-medium text-foreground">{selectedCaseSheet.patient.phoneNumber}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Medical Information */}
            <div className="md:col-span-2 space-y-6">
              {/* Appointment Information */}
              {selectedCaseSheet.appointment && (
                <Card className="shadow-sm border-border/50">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Calendar className="h-5 w-5 text-primary" />
                      Appointment Details
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Date</Label>
                        <p className="font-medium text-foreground">{formatDate(selectedCaseSheet.appointment.date)}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">Time</Label>
                        <p className="font-medium text-foreground">{selectedCaseSheet.appointment.time}</p>
                      </div>
                      <div className="md:col-span-1">
                        <Label className="text-sm font-medium text-muted-foreground">Reason</Label>
                        <p className="font-medium text-foreground">{selectedCaseSheet.appointment.reason}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Vital Signs */}
              {selectedCaseSheet.vitalSigns && Object.keys(selectedCaseSheet.vitalSigns).some(key => 
                selectedCaseSheet.vitalSigns[key] !== null && selectedCaseSheet.vitalSigns[key] !== ''
              ) && (
                <Card className="shadow-sm border-border/50">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Heart className="h-5 w-5 text-primary" />
                      Vital Signs
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {selectedCaseSheet.vitalSigns.bloodPressure && selectedCaseSheet.vitalSigns.bloodPressure.systolic && (
                        <div className="bg-muted/30 p-3 rounded-lg text-center">
                          <div className="text-2xl font-bold text-foreground">
                            {selectedCaseSheet.vitalSigns.bloodPressure.systolic}/{selectedCaseSheet.vitalSigns.bloodPressure.diastolic}
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">Blood Pressure</div>
                        </div>
                      )}
                      {selectedCaseSheet.vitalSigns.pulseRate && (
                        <div className="bg-muted/30 p-3 rounded-lg text-center">
                          <div className="text-2xl font-bold text-foreground">
                            {selectedCaseSheet.vitalSigns.pulseRate}
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">Pulse Rate (bpm)</div>
                        </div>
                      )}
                      {selectedCaseSheet.vitalSigns.temperature && (
                        <div className="bg-muted/30 p-3 rounded-lg text-center">
                          <div className="text-2xl font-bold text-foreground">
                            {selectedCaseSheet.vitalSigns.temperature}°F
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">Temperature</div>
                        </div>
                      )}
                      {selectedCaseSheet.vitalSigns.weight && (
                        <div className="bg-muted/30 p-3 rounded-lg text-center">
                          <div className="text-2xl font-bold text-foreground">
                            {selectedCaseSheet.vitalSigns.weight}kg
                          </div>
                          <div className="text-xs text-muted-foreground mt-1">Weight</div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Diagnosis & Notes */}
              <Card className="shadow-sm border-border/50">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Stethoscope className="h-5 w-5 text-primary" />
                    Diagnosis & Clinical Notes
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {selectedCaseSheet.primaryDiagnosis && (
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Primary Diagnosis</Label>
                      <p className="font-medium text-foreground bg-muted/30 p-3 rounded-lg mt-1">
                        {selectedCaseSheet.primaryDiagnosis}
                      </p>
                    </div>
                  )}
                  {selectedCaseSheet.clinicalNotes && (
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">Clinical Notes</Label>
                      <div className="bg-muted/30 p-3 rounded-lg mt-1">
                        <p className="text-foreground whitespace-pre-wrap leading-relaxed">
                          {selectedCaseSheet.clinicalNotes}
                        </p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Medications */}
              {selectedCaseSheet.medications && selectedCaseSheet.medications.length > 0 && (
                <Card className="shadow-sm border-border/50">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Pill className="h-5 w-5 text-primary" />
                      Medications
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {selectedCaseSheet.medications.map((med, index) => (
                        <div key={index} className="bg-muted/30 p-4 rounded-lg border-l-4 border-primary">
                          <div className="font-semibold text-foreground text-lg mb-2">{med.medicineName}</div>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                              <span className="font-medium text-muted-foreground">Dosage:</span>
                              <span className="ml-1 text-foreground">{med.dosage}</span>
                            </div>
                            <div>
                              <span className="font-medium text-muted-foreground">Frequency:</span>
                              <span className="ml-1 text-foreground">{med.frequency}</span>
                            </div>
                            <div>
                              <span className="font-medium text-muted-foreground">Duration:</span>
                              <span className="ml-1 text-foreground">{med.duration}</span>
                            </div>
                            <div>
                              <span className="font-medium text-muted-foreground">Route:</span>
                              <span className="ml-1 text-foreground capitalize">{med.route}</span>
                            </div>
                          </div>
                          {med.instructions && (
                            <div className="mt-2 text-sm">
                              <span className="font-medium text-muted-foreground">Instructions:</span>
                              <span className="ml-1 text-foreground">{med.instructions}</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Follow-up */}
              {selectedCaseSheet.followUpDate && (
                <Card className="shadow-sm border-border/50">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg">Follow-up Information</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="bg-muted/30 p-4 rounded-lg">
                      <div className="font-semibold text-foreground mb-2">
                        Follow-up Date: {formatDate(selectedCaseSheet.followUpDate)}
                      </div>
                      {selectedCaseSheet.followUpInstructions && (
                        <p className="text-foreground text-sm leading-relaxed">
                          {selectedCaseSheet.followUpInstructions}
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create/Edit Form */}
      {(viewMode === 'create' || viewMode === 'edit') && (
        <Card className="shadow-sm border-border/50">
          <CardHeader className="border-b border-border/50">
            <CardTitle className="text-2xl font-bold flex items-center gap-3">
              <div className="bg-primary/10 p-2 rounded-lg">
                {viewMode === 'create' ? <Plus className="h-6 w-6 text-primary" /> : <Edit className="h-6 w-6 text-primary" />}
              </div>
              {viewMode === 'create' ? 'Create New Case Sheet' : `Edit Case Sheet - ${formatPatientName(selectedCaseSheet?.patient)}`}
            </CardTitle>
            <CardDescription>
              {viewMode === 'create' 
                ? 'Create a new medical record for a patient appointment' 
                : 'Update the medical record details'
              }
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-8">
              {/* Status Selection */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-primary" />
                  <Label className="text-lg font-semibold">Status</Label>
                </div>
                <div className="space-y-3">
                  <Select 
                    value={formData.status} 
                    onValueChange={(value) => setFormData({...formData, status: value})}
                  >
                    <SelectTrigger className="h-11 bg-background max-w-xs">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">
                        <div className="flex items-center gap-2">
                          <FileEdit className="h-4 w-4" />
                          <span>Draft</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="completed">
                        <div className="flex items-center gap-2">
                          <CheckCircle className="h-4 w-4" />
                          <span>Completed</span>
                        </div>
                      </SelectItem>
                      <SelectItem value="archived">
                        <div className="flex items-center gap-2">
                          <Archive className="h-4 w-4" />
                          <span>Archived</span>
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-sm text-muted-foreground">
                    {formData.status === 'draft' && 'Case sheet is in draft mode and can be edited'}
                    {formData.status === 'completed' && 'Case sheet is completed and ready for review'}
                    {formData.status === 'archived' && 'Case sheet is archived and read-only'}
                  </p>
                </div>
              </div>

              {/* Appointment Selection - Only for create mode */}
              {viewMode === 'create' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 mb-4">
                    <Calendar className="h-5 w-5 text-primary" />
                    <Label className="text-lg font-semibold">Select Appointment</Label>
                  </div>
                  <div className="space-y-3">
                    <Label htmlFor="appointment" className="text-base">Appointment *</Label>
                    <Select 
                      value={formData.appointmentId} 
                      onValueChange={(value) => setFormData({...formData, appointmentId: value})}
                    >
                      <SelectTrigger className="h-11 bg-background">
                        <SelectValue placeholder="Choose an appointment..." />
                      </SelectTrigger>
                      <SelectContent>
                        {appointments.map((appointment) => (
                          <SelectItem key={appointment.id} value={appointment.id}>
                            <div className="flex flex-col">
                              <span className="font-medium">{formatPatientName(appointment.patient)}</span>
                              <span className="text-sm text-muted-foreground">
                                {formatDate(appointment.date)} • {appointment.reason}
                              </span>
                            </div>
                          </SelectItem>
                        ))}
                        {appointments.length === 0 && (
                          <SelectItem value="no-appointments" disabled>
                            No appointments available without case sheets
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                    <p className="text-sm text-muted-foreground">
                      Only completed appointments without existing case sheets are shown
                    </p>
                  </div>
                </div>
              )}

              {/* Vital Signs */}
              <div className="space-y-6">
                <div className="flex items-center gap-2">
                  <Heart className="h-5 w-5 text-primary" />
                  <Label className="text-lg font-semibold">Vital Signs</Label>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <Label>Blood Pressure</Label>
                      <div className="flex gap-3 mt-1">
                        <div className="flex-1">
                          <Input 
                            placeholder="Systolic" 
                            value={formData.vitalSigns.bloodPressure.systolic}
                            onChange={(e) => setFormData({
                              ...formData, 
                              vitalSigns: {
                                ...formData.vitalSigns,
                                bloodPressure: {
                                  ...formData.vitalSigns.bloodPressure,
                                  systolic: e.target.value
                                }
                              }
                            })}
                            className="h-11 bg-background"
                          />
                        </div>
                        <div className="flex-1">
                          <Input 
                            placeholder="Diastolic" 
                            value={formData.vitalSigns.bloodPressure.diastolic}
                            onChange={(e) => setFormData({
                              ...formData, 
                              vitalSigns: {
                                ...formData.vitalSigns,
                                bloodPressure: {
                                  ...formData.vitalSigns.bloodPressure,
                                  diastolic: e.target.value
                                }
                              }
                            })}
                            className="h-11 bg-background"
                          />
                        </div>
                      </div>
                    </div>
                    <div>
                      <Label>Pulse Rate (bpm)</Label>
                      <Input 
                        placeholder="Enter pulse rate" 
                        value={formData.vitalSigns.pulseRate}
                        onChange={(e) => setFormData({
                          ...formData, 
                          vitalSigns: {
                            ...formData.vitalSigns,
                            pulseRate: e.target.value
                          }
                        })}
                        className="h-11 bg-background mt-1"
                      />
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <Label>Temperature (°F)</Label>
                      <Input 
                        placeholder="Enter temperature" 
                        value={formData.vitalSigns.temperature}
                        onChange={(e) => setFormData({
                          ...formData, 
                          vitalSigns: {
                            ...formData.vitalSigns,
                            temperature: e.target.value
                          }
                        })}
                        className="h-11 bg-background mt-1"
                      />
                    </div>
                    <div>
                      <Label>Weight (kg)</Label>
                      <Input 
                        placeholder="Enter weight" 
                        value={formData.vitalSigns.weight}
                        onChange={(e) => setFormData({
                          ...formData, 
                          vitalSigns: {
                            ...formData.vitalSigns,
                            weight: e.target.value
                          }
                        })}
                        className="h-11 bg-background mt-1"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Diagnosis and Notes */}
              <div className="space-y-6">
                <div className="flex items-center gap-2">
                  <Stethoscope className="h-5 w-5 text-primary" />
                  <Label className="text-lg font-semibold">Diagnosis & Clinical Notes</Label>
                </div>
                <div className="space-y-4">
                  <div>
                    <Label className="text-base">Primary Diagnosis</Label>
                    <Input 
                      placeholder="Enter primary diagnosis" 
                      value={formData.primaryDiagnosis}
                      onChange={(e) => setFormData({...formData, primaryDiagnosis: e.target.value})}
                      className="h-11 bg-background mt-1"
                    />
                  </div>
                  <div>
                    <Label className="text-base">Clinical Notes</Label>
                    <Textarea 
                      placeholder="Enter detailed clinical notes, observations, and findings..." 
                      value={formData.clinicalNotes}
                      onChange={(e) => setFormData({...formData, clinicalNotes: e.target.value})}
                      rows={6}
                      className="bg-background mt-1 resize-none"
                    />
                  </div>
                </div>
              </div>

              {/* Medications */}
              <div className="space-y-6">
                <div className="flex items-center gap-2">
                  <Pill className="h-5 w-5 text-primary" />
                  <Label className="text-lg font-semibold">Medications</Label>
                </div>
                <div className="space-y-4">
                  {formData.medications.map((med, index) => (
                    <div key={index} className="border border-border/50 p-6 rounded-lg bg-muted/10 space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label>Medicine Name *</Label>
                          <Input 
                            placeholder="Enter medicine name" 
                            value={med.medicineName}
                            onChange={(e) => {
                              const newMeds = [...formData.medications];
                              newMeds[index].medicineName = e.target.value;
                              setFormData({...formData, medications: newMeds});
                            }}
                            className="h-11 bg-background mt-1"
                          />
                        </div>
                        <div>
                          <Label>Dosage *</Label>
                          <Input 
                            placeholder="e.g., 500mg" 
                            value={med.dosage}
                            onChange={(e) => {
                              const newMeds = [...formData.medications];
                              newMeds[index].dosage = e.target.value;
                              setFormData({...formData, medications: newMeds});
                            }}
                            className="h-11 bg-background mt-1"
                          />
                        </div>
                        <div>
                          <Label>Frequency *</Label>
                          <Input 
                            placeholder="e.g., Twice daily" 
                            value={med.frequency}
                            onChange={(e) => {
                              const newMeds = [...formData.medications];
                              newMeds[index].frequency = e.target.value;
                              setFormData({...formData, medications: newMeds});
                            }}
                            className="h-11 bg-background mt-1"
                          />
                        </div>
                        <div>
                          <Label>Duration *</Label>
                          <Input 
                            placeholder="e.g., 7 days" 
                            value={med.duration}
                            onChange={(e) => {
                              const newMeds = [...formData.medications];
                              newMeds[index].duration = e.target.value;
                              setFormData({...formData, medications: newMeds});
                            }}
                            className="h-11 bg-background mt-1"
                          />
                        </div>
                      </div>
                      <div>
                        <Label>Special Instructions</Label>
                        <Input 
                          placeholder="Any special instructions..." 
                          value={med.instructions}
                          onChange={(e) => {
                            const newMeds = [...formData.medications];
                            newMeds[index].instructions = e.target.value;
                            setFormData({...formData, medications: newMeds});
                          }}
                          className="h-11 bg-background mt-1"
                        />
                      </div>
                    </div>
                  ))}
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setFormData({
                      ...formData,
                      medications: [...formData.medications, {
                        medicineName: '',
                        dosage: '',
                        frequency: '',
                        duration: '',
                        instructions: '',
                        route: 'oral'
                      }]
                    })}
                    className="w-full"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Another Medication
                  </Button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-6 border-t border-border/50">
                <Button 
                  onClick={handleSaveCaseSheet} 
                  disabled={saving || (viewMode === 'create' && !formData.appointmentId)}
                  className="flex items-center gap-2 h-11 px-6"
                  size="lg"
                >
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving...' : (viewMode === 'create' ? 'Create Case Sheet' : 'Update Case Sheet')}
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => {
                    if (selectedCaseSheet) {
                      setViewMode('view');
                    } else {
                      setViewMode('list');
                    }
                  }}
                  className="h-11 px-6"
                  size="lg"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default CaseSheets;