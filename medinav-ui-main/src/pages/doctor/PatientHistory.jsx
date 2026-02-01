import { useState, useEffect } from 'react';
import { Search, Calendar, FileText, Pill, Heart, User, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/use-toast';
import { caseSheetsAPI, patientsAPI } from '@/utils/api';
import { useAuth } from '@/contexts/AuthContext';

const PatientHistory = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [patients, setPatients] = useState([]);
  const [caseSheets, setCaseSheets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [patientLoading, setPatientLoading] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  // Fetch case sheets for the current doctor
  const fetchCaseSheets = async () => {
    try {
      setLoading(true);
      console.log('📋 Fetching case sheets for doctor:', user?._id);
      
      const response = await caseSheetsAPI.getCaseSheets();
      console.log('📋 Case sheets API response:', response);
      
      if (response.success && response.data) {
        // Handle different response structures
        let caseSheetsData = [];
        
        if (Array.isArray(response.data)) {
          caseSheetsData = response.data;
        } else if (response.data.caseSheets && Array.isArray(response.data.caseSheets)) {
          caseSheetsData = response.data.caseSheets;
        } else if (response.data.data && Array.isArray(response.data.data)) {
          caseSheetsData = response.data.data;
        } else if (Array.isArray(response.data.data?.caseSheets)) {
          caseSheetsData = response.data.data.caseSheets;
        } else if (Array.isArray(response.data)) {
          caseSheetsData = response.data;
        }
        
        console.log('📋 Processed case sheets data:', caseSheetsData);
        setCaseSheets(caseSheetsData);
        
        // Extract unique patients from case sheets
        const uniquePatients = extractPatientsFromCaseSheets(caseSheetsData);
        setPatients(uniquePatients);
        console.log(`✅ Found ${uniquePatients.length} unique patients`);
        
      } else {
        console.warn('⚠️ No case sheets data found in response:', response);
        setCaseSheets([]);
        setPatients([]);
      }
    } catch (error) {
      console.error('❌ Error fetching case sheets:', error);
      toast({
        title: "Error",
        description: "Failed to fetch medical records",
        variant: "destructive",
      });
      setCaseSheets([]);
      setPatients([]);
    } finally {
      setLoading(false);
    }
  };

  // Extract unique patients from case sheets data
  const extractPatientsFromCaseSheets = (caseSheetsData) => {
    const patientMap = new Map();
    
    caseSheetsData.forEach(cs => {
      if (cs.patient && typeof cs.patient === 'object') {
        const patientId = cs.patient._id || cs.patient.id;
        if (patientId && !patientMap.has(patientId)) {
          // Handle different patient data structures
          const patientData = cs.patient;
          const fullName = patientData.name || 
                          `${patientData.firstName || ''} ${patientData.lastName || ''}`.trim() || 
                          'Unknown Patient';
          
          patientMap.set(patientId, {
            _id: patientId,
            id: patientId,
            fullName: fullName,
            firstName: patientData.firstName,
            lastName: patientData.lastName,
            name: patientData.name,
            email: patientData.email,
            phoneNumber: patientData.phoneNumber || patientData.phone,
            age: patientData.age,
            gender: patientData.gender,
            bloodGroup: patientData.bloodGroup,
            address: patientData.address
          });
        }
      }
    });
    
    return Array.from(patientMap.values());
  };

  // Fetch detailed patient information when selected - FIXED
  const fetchPatientDetails = async (patientId) => {
    try {
      setPatientLoading(true);
      console.log('🔍 Fetching details for patient:', patientId);
      
      const response = await patientsAPI.getPatientById(patientId);
      console.log('📋 Patient details response:', response);
      
      // FIX: Check if response has _id (direct patient data) OR has success property
      if (response && (response._id || response.success)) {
        const patientData = response.data || response;
        setSelectedPatient({
          ...patientData,
          id: patientData._id || patientData.id,
          fullName: patientData.fullName || 
                   `${patientData.firstName || ''} ${patientData.lastName || ''}`.trim() ||
                   patientData.name ||
                   'Unknown Patient',
          visits: getPatientVisits(patientId)
        });
      } else {
        throw new Error('Invalid patient response structure');
      }
    } catch (error) {
      console.error('❌ Error fetching patient details:', error);
      // Fallback to basic patient info from case sheets
      const basicPatientInfo = patients.find(p => (p._id || p.id) === patientId);
      if (basicPatientInfo) {
        setSelectedPatient({
          ...basicPatientInfo,
          visits: getPatientVisits(patientId)
        });
      }
      toast({
        title: "Warning",
        description: "Using basic patient information. Some details may be limited.",
        variant: "default",
      });
    } finally {
      setPatientLoading(false);
    }
  };

  // Initialize data on component mount
  useEffect(() => {
    if (user && user._id) {
      fetchCaseSheets();
    }
  }, [user]);

  // Filter patients based on search term
  const filteredPatients = patients.filter(patient => {
    const fullName = patient.fullName || `${patient.firstName || ''} ${patient.lastName || ''}`.trim();
    const searchLower = searchTerm.toLowerCase();
    
    return fullName.toLowerCase().includes(searchLower) ||
           patient.email?.toLowerCase().includes(searchLower) ||
           patient.phoneNumber?.toLowerCase().includes(searchLower) ||
           patient.name?.toLowerCase().includes(searchLower);
  });

  // Get visits for selected patient from case sheets
  const getPatientVisits = (patientId) => {
    if (!patientId || !caseSheets.length) return [];
    
    const patientCaseSheets = caseSheets.filter(cs => {
      if (!cs.patient) return false;
      const csPatientId = cs.patient._id || cs.patient.id || cs.patient;
      return csPatientId === patientId;
    });
    
    console.log(`📋 Found ${patientCaseSheets.length} case sheets for patient ${patientId}`);
    
    return patientCaseSheets.map(cs => {
      // Handle different date formats
      let appointmentDate = cs.createdAt;
      if (cs.appointment) {
        if (cs.appointment.date) {
          appointmentDate = cs.appointment.date;
        } else if (cs.appointment instanceof Date) {
          appointmentDate = cs.appointment;
        } else if (typeof cs.appointment === 'string') {
          appointmentDate = cs.appointment;
        }
      }

      const visitDate = new Date(appointmentDate);
      const formattedDate = visitDate.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });

      // Format vital signs with proper null checks
      const vitals = cs.vitalSigns ? {
        bp: cs.vitalSigns.bloodPressure ? 
          `${cs.vitalSigns.bloodPressure.systolic || 'N/A'}/${cs.vitalSigns.bloodPressure.diastolic || 'N/A'}` : 'N/A',
        pulse: cs.vitalSigns.pulseRate ? `${cs.vitalSigns.pulseRate} bpm` : 'N/A',
        temp: cs.vitalSigns.temperature ? `${cs.vitalSigns.temperature}°F` : 'N/A',
        weight: cs.vitalSigns.weight ? `${cs.vitalSigns.weight} kg` : 'N/A',
        height: cs.vitalSigns.height ? `${cs.vitalSigns.height} cm` : 'N/A',
        oxygen: cs.vitalSigns.oxygenSaturation ? `${cs.vitalSigns.oxygenSaturation}%` : 'N/A',
        respiratory: cs.vitalSigns.respiratoryRate ? `${cs.vitalSigns.respiratoryRate} rpm` : 'N/A'
      } : { 
        bp: 'N/A', 
        pulse: 'N/A', 
        temp: 'N/A',
        weight: 'N/A',
        height: 'N/A',
        oxygen: 'N/A',
        respiratory: 'N/A'
      };
      
      // Handle medications array
      const medications = Array.isArray(cs.medications) ? cs.medications : [];
      
      return {
        id: cs._id || cs.id,
        date: appointmentDate,
        formattedDate: formattedDate,
        diagnosis: cs.primaryDiagnosis || 'Not specified',
        treatment: medications.length > 0 
          ? medications.map(med => 
              `${med.medicineName || 'Unknown'} ${med.dosage || ''} - ${med.frequency || ''}`
            ).join(', ')
          : 'No treatment recorded',
        vitals: vitals,
        clinicalNotes: cs.clinicalNotes,
        examinationFindings: cs.examinationFindings,
        medications: medications,
        symptoms: Array.isArray(cs.symptoms) ? cs.symptoms : [],
        secondaryDiagnosis: Array.isArray(cs.secondaryDiagnosis) ? cs.secondaryDiagnosis : [],
        procedures: Array.isArray(cs.procedures) ? cs.procedures : [],
        recommendations: cs.recommendations,
        followUpDate: cs.followUpDate,
        followUpInstructions: cs.followUpInstructions,
        status: cs.status || 'draft'
      };
    }).sort((a, b) => new Date(b.date) - new Date(a.date)); // Sort by date, newest first
  };

  // Handle patient selection
  const handlePatientSelect = async (patient) => {
    const patientId = patient._id || patient.id;
    
    // Use basic info immediately for better UX
    const patientVisits = getPatientVisits(patientId);
    const immediatePatientInfo = {
      ...patient,
      id: patientId,
      fullName: patient.fullName || `${patient.firstName || ''} ${patient.lastName || ''}`.trim(),
      visits: patientVisits
    };
    setSelectedPatient(immediatePatientInfo);
    
    // Then fetch detailed information in background
    fetchPatientDetails(patientId);
  };

  // Refresh data
  const handleRefresh = () => {
    fetchCaseSheets();
    toast({
      title: "Refreshing",
      description: "Fetching latest patient data...",
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Patient History</h1>
          <p className="text-muted-foreground">View detailed patient medical history for Dr. {user?.firstName} {user?.lastName}</p>
        </div>
        <Button onClick={handleRefresh} disabled={loading}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Refresh'}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Patient Search & List */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-lg flex justify-between items-center">
              <span>My Patients ({patients.length})</span>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            </CardTitle>
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search my patients..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin" />
              </div>
            ) : filteredPatients.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <User className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>{searchTerm ? 'No patients found' : 'No patients in your care'}</p>
                {!searchTerm && (
                  <p className="text-sm mt-2">Patients will appear here after you create case sheets for them.</p>
                )}
              </div>
            ) : (
              <div className="space-y-3 max-h-[600px] overflow-y-auto">
                {filteredPatients.map((patient) => {
                  const fullName = patient.fullName || `${patient.firstName || ''} ${patient.lastName || ''}`.trim();
                  const patientId = patient._id || patient.id;
                  
                  return (
                    <div 
                      key={patientId}
                      className={`p-3 rounded-lg cursor-pointer transition-colors border ${
                        selectedPatient?.id === patientId 
                          ? 'border-primary bg-primary/5' 
                          : 'hover:bg-accent'
                      }`}
                      onClick={() => handlePatientSelect(patient)}
                    >
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-primary" />
                        <div className="flex-1 min-w-0">
                          <div className="font-medium truncate">{fullName}</div>
                          <div className="text-xs text-muted-foreground">
                            {patient.age ? `${patient.age}y` : 'Age unknown'}, {patient.gender || 'Gender unknown'}
                            {patient.bloodGroup && ` • ${patient.bloodGroup}`}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {getPatientVisits(patientId).length} visit(s) with you
                          </div>
                          {patient.email && (
                            <div className="text-xs text-muted-foreground truncate">
                              {patient.email}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Patient Details */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              {selectedPatient ? `${selectedPatient.fullName} - Medical History` : 'Select a patient'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {patientLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
            ) : selectedPatient ? (
              <div className="space-y-6">
                {/* Patient Info */}
                <div className="flex items-center gap-4 p-4 bg-accent/20 rounded-lg">
                  <div className="p-2 bg-primary/10 rounded-full">
                    <User className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg">{selectedPatient.fullName}</h3>
                    <div className="grid grid-cols-2 gap-2 text-sm text-muted-foreground">
                      <div>{selectedPatient.age ? `${selectedPatient.age} years old` : 'Age not specified'}</div>
                      <div>• {selectedPatient.gender || 'Gender not specified'}</div>
                      {selectedPatient.bloodGroup && (
                        <div>Blood Group: {selectedPatient.bloodGroup}</div>
                      )}
                      {selectedPatient.phoneNumber && (
                        <div>Phone: {selectedPatient.phoneNumber}</div>
                      )}
                    </div>
                    {selectedPatient.email && (
                      <div className="text-sm text-muted-foreground mt-1">
                        Email: {selectedPatient.email}
                      </div>
                    )}
                    {selectedPatient.address && (
                      <div className="text-sm text-muted-foreground mt-1">
                        Address: {selectedPatient.address.street}, {selectedPatient.address.city}, {selectedPatient.address.state}
                      </div>
                    )}
                  </div>
                  {patientLoading && (
                    <Loader2 className="h-4 w-4 animate-spin text-primary" />
                  )}
                </div>

                {/* Visit History */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium flex items-center gap-2">
                      <Calendar className="h-4 w-4" />
                      Visit History with Dr. {user?.firstName} {user?.lastName} ({selectedPatient.visits?.length || 0} visits)
                    </h4>
                    {selectedPatient.visits?.length > 0 && (
                      <Badge variant="outline">
                        Last visit: {selectedPatient.visits[0]?.formattedDate || 'Never'}
                      </Badge>
                    )}
                  </div>
                  
                  {selectedPatient.visits && selectedPatient.visits.length > 0 ? (
                    selectedPatient.visits.map((visit, index) => (
                      <Card key={visit.id || index} className="border-l-4 border-l-primary">
                        <CardContent className="pt-4">
                          <div className="flex justify-between items-start mb-3">
                            <div className="flex items-center gap-2">
                              <Badge variant="outline">{visit.formattedDate}</Badge>
                              <Badge variant={visit.status === 'completed' ? 'default' : 'secondary'}>
                                {visit.status || 'draft'}
                              </Badge>
                            </div>
                            <div className="flex gap-2">
                              {visit.clinicalNotes && (
                                <Badge variant="secondary">Has Notes</Badge>
                              )}
                              {visit.followUpDate && (
                                <Badge variant="outline" className="bg-green-50">
                                  Follow-up: {new Date(visit.followUpDate).toLocaleDateString()}
                                </Badge>
                              )}
                            </div>
                          </div>
                          
                          <Tabs defaultValue="diagnosis" className="w-full">
                            <TabsList className="grid w-full grid-cols-3">
                              <TabsTrigger value="diagnosis">Diagnosis</TabsTrigger>
                              <TabsTrigger value="vitals">Vitals</TabsTrigger>
                              <TabsTrigger value="treatment">Treatment</TabsTrigger>
                            </TabsList>
                            
                            <TabsContent value="diagnosis" className="mt-4">
                              <div className="space-y-3">
                                <div className="flex items-center gap-2">
                                  <FileText className="h-4 w-4 text-primary" />
                                  <span className="font-medium">Primary Diagnosis</span>
                                </div>
                                <p className="text-sm text-muted-foreground pl-6">
                                  {visit.diagnosis}
                                </p>
                                
                                {visit.secondaryDiagnosis && visit.secondaryDiagnosis.length > 0 && (
                                  <div className="pl-6 mt-2">
                                    <div className="font-medium text-sm mb-1">Secondary Diagnosis:</div>
                                    <div className="flex flex-wrap gap-1">
                                      {visit.secondaryDiagnosis.map((diagnosis, idx) => (
                                        <Badge key={idx} variant="outline" className="text-xs">
                                          {diagnosis}
                                        </Badge>
                                      ))}
                                    </div>
                                  </div>
                                )}
                                
                                {visit.symptoms && visit.symptoms.length > 0 && (
                                  <div className="pl-6 mt-2">
                                    <div className="font-medium text-sm mb-1">Symptoms:</div>
                                    <div className="flex flex-wrap gap-1">
                                      {visit.symptoms.map((symptom, idx) => (
                                        <Badge key={idx} variant="outline" className="text-xs">
                                          {symptom}
                                        </Badge>
                                      ))}
                                    </div>
                                  </div>
                                )}
                                
                                {visit.examinationFindings && (
                                  <div className="pl-6 mt-2">
                                    <div className="font-medium text-sm mb-1">Examination Findings:</div>
                                    <p className="text-sm text-muted-foreground">
                                      {visit.examinationFindings}
                                    </p>
                                  </div>
                                )}
                                
                                {visit.clinicalNotes && (
                                  <div className="pl-6 mt-2">
                                    <div className="font-medium text-sm mb-1">Clinical Notes:</div>
                                    <p className="text-sm text-muted-foreground">
                                      {visit.clinicalNotes}
                                    </p>
                                  </div>
                                )}
                                
                                {visit.recommendations && (
                                  <div className="pl-6 mt-2">
                                    <div className="font-medium text-sm mb-1">Recommendations:</div>
                                    <p className="text-sm text-muted-foreground">
                                      {visit.recommendations}
                                    </p>
                                  </div>
                                )}
                                
                                {visit.followUpInstructions && (
                                  <div className="pl-6 mt-2">
                                    <div className="font-medium text-sm mb-1">Follow-up Instructions:</div>
                                    <p className="text-sm text-muted-foreground">
                                      {visit.followUpInstructions}
                                    </p>
                                  </div>
                                )}
                              </div>
                            </TabsContent>
                            
                            <TabsContent value="vitals" className="mt-4">
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="text-center p-2 bg-accent/20 rounded">
                              
                                  <div className="text-sm font-medium">{visit.vitals.bp}</div>
                                  <div className="text-xs text-muted-foreground">BP</div>
                                </div>
                                <div className="text-center p-2 bg-accent/20 rounded">
                                  <div className="text-sm font-medium">{visit.vitals.pulse}</div>
                                  <div className="text-xs text-muted-foreground">Pulse</div>
                                </div>
                                <div className="text-center p-2 bg-accent/20 rounded">
                                  <div className="text-sm font-medium">{visit.vitals.temp}</div>
                                  <div className="text-xs text-muted-foreground">Temp</div>
                                </div>
                                
                                {visit.vitals.weight !== 'N/A' && (
                                  <div className="text-center p-2 bg-accent/20 rounded">
                                    <div className="text-sm font-medium">{visit.vitals.weight}</div>
                                    <div className="text-xs text-muted-foreground">Weight</div>
                                  </div>
                                )}
                                {visit.vitals.height !== 'N/A' && (
                                  <div className="text-center p-2 bg-accent/20 rounded">
                                    <div className="text-sm font-medium">{visit.vitals.height}</div>
                                    <div className="text-xs text-muted-foreground">Height</div>
                                  </div>
                                )}
                                {visit.vitals.respiratory !== 'N/A' && (
                                  <div className="text-center p-2 bg-accent/20 rounded">
                                    <div className="text-sm font-medium">{visit.vitals.respiratory}</div>
                                    <div className="text-xs text-muted-foreground">Resp. Rate</div>
                                  </div>
                                )}
                              </div>
                            </TabsContent>
                            
                            <TabsContent value="treatment" className="mt-4">
                              <div className="space-y-3">
                                <div className="flex items-center gap-2">
                                  <Pill className="h-4 w-4 text-primary" />
                                  <span className="font-medium">Treatment</span>
                                </div>
                                {visit.medications && visit.medications.length > 0 ? (
                                  <div className="pl-6 space-y-2">
                                    {visit.medications.map((med, idx) => (
                                      <div key={idx} className="text-sm text-muted-foreground border-l-2 border-primary pl-2">
                                        <div className="font-medium">{med.medicineName || 'Unknown Medication'}</div>
                                        <div>{med.dosage || 'Dosage not specified'} - {med.frequency || 'Frequency not specified'}</div>
                                        {med.duration && <div>Duration: {med.duration}</div>}
                                        {med.instructions && <div>Instructions: {med.instructions}</div>}
                                        {med.route && <div>Route: {med.route}</div>}
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <p className="text-sm text-muted-foreground pl-6">
                                    {visit.treatment}
                                  </p>
                                )}
                                
                                {visit.procedures && visit.procedures.length > 0 && (
                                  <div className="pl-6 mt-3">
                                    <div className="font-medium text-sm mb-2">Procedures:</div>
                                    <div className="space-y-2">
                                      {visit.procedures.map((procedure, idx) => (
                                        <div key={idx} className="text-sm text-muted-foreground border-l-2 border-green-500 pl-2">
                                          <div className="font-medium">{procedure.name || 'Unnamed Procedure'}</div>
                                          {procedure.description && <div>{procedure.description}</div>}
                                          {procedure.date && (
                                            <div>Date: {new Date(procedure.date).toLocaleDateString()}</div>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </TabsContent>
                          </Tabs>
                        </CardContent>
                      </Card>
                    ))
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No medical visits recorded for this patient</p>
                      <p className="text-sm mt-2">Create a case sheet after an appointment to start recording medical history.</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Select a patient to view their medical history</p>
                <p className="text-sm mt-2">Only patients you have treated will appear in the list.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PatientHistory;