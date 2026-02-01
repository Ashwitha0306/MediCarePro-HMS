import { useState, useEffect } from 'react';
import { FileText, Calendar, User, Heart, Pill, Eye, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { caseSheetsAPI } from '@/utils/api';

const PatientCaseSheets = () => {
  const { user, token } = useAuth();
  const { toast } = useToast();
  const [selectedCaseSheet, setSelectedCaseSheet] = useState(null);
  const [caseSheets, setCaseSheets] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch patient's case sheets
  const fetchPatientCaseSheets = async () => {
    try {
      setLoading(true);
      
      console.log('📋 Fetching case sheets for patient:', user?.id);
      console.log('🔑 Auth token available:', !!token);
      console.log('👤 User role:', user?.role);

      if (!token) {
        throw new Error('Authentication required. Please log in again.');
      }

      if (user?.role !== 'patient') {
        throw new Error('This page is for patients only.');
      }

      // Use the API utility instead of direct fetch
      const result = await caseSheetsAPI.getPatientCaseSheets();
      
      console.log('📋 Case sheets API result:', result);

      if (result.success) {
        setCaseSheets(result.data.caseSheets || []);
        
        if (result.data.caseSheets?.length === 0) {
          toast({
            title: 'No records found',
            description: 'You don\'t have any medical records yet.',
          });
        }
      } else {
        throw new Error(result.message || 'Failed to fetch case sheets');
      }
    } catch (error) {
      console.error('❌ Error fetching case sheets:', error);
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
      setCaseSheets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    console.log('🎯 PatientCaseSheets mounted, user:', user);
    
    if (user?.id && user?.role === 'patient') {
      console.log('👤 Patient detected, fetching case sheets...');
      fetchPatientCaseSheets();
    } else {
      console.log('⏸️ Not a patient or user not logged in, waiting...');
      setLoading(false);
    }
  }, [user, token]);

  const CaseSheetCard = ({ caseSheet }) => (
    <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => setSelectedCaseSheet(caseSheet)}>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-primary/10 rounded-full">
              <FileText className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-medium">Medical Consultation</h3>
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {new Date(caseSheet.createdAt).toLocaleDateString()}
              </p>
              <p className="text-sm text-muted-foreground">
                Dr. {caseSheet.doctor?.name || 'Unknown Doctor'}
              </p>
            </div>
          </div>
          <Badge 
            variant={
              caseSheet.status === 'completed' ? 'default' : 
              caseSheet.status === 'draft' ? 'outline' : 'secondary'
            }
          >
            {caseSheet.status?.charAt(0).toUpperCase() + caseSheet.status?.slice(1)}
          </Badge>
        </div>
        
        {caseSheet.primaryDiagnosis && (
          <div className="mt-4">
            <div className="text-sm text-muted-foreground">
              <p className="font-medium">Diagnosis:</p>
              <p>{caseSheet.primaryDiagnosis}</p>
            </div>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between">
          <div className="text-xs text-muted-foreground">
            Created: {new Date(caseSheet.createdAt).toLocaleDateString()}
          </div>
          <Button variant="outline" size="sm">
            <Eye className="h-4 w-4 mr-1" />
            View Details
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">My Case Sheets</h1>
          <p className="text-muted-foreground">Loading your medical records...</p>
        </div>
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  if (!user || user.role !== 'patient') {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">My Case Sheets</h1>
          <p className="text-muted-foreground">Access your medical records and treatment history</p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <FileText className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="text-lg font-medium mb-2">Patient Access Required</h3>
              <p className="text-muted-foreground mb-4">
                {user ? `You are logged in as ${user.role}.` : 'You are not logged in.'} Please log in as a patient to view your medical records.
              </p>
              <Button onClick={() => window.location.href = '/login'}>
                Go to Login
              </Button>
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
          <h1 className="text-3xl font-bold text-foreground">My Case Sheets</h1>
          <p className="text-muted-foreground">
            Welcome back, {user.firstName}! Here are your medical records.
          </p>
        </div>
        <Button 
          variant="outline" 
          onClick={fetchPatientCaseSheets}
          disabled={loading}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Case Sheets List */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-lg">Medical Records</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {caseSheets.length > 0 ? (
                caseSheets.map((caseSheet) => (
                  <div 
                    key={caseSheet._id}
                    className={`p-3 rounded-lg cursor-pointer transition-colors border ${
                      selectedCaseSheet?._id === caseSheet._id 
                        ? 'border-primary bg-primary/5' 
                        : 'hover:bg-accent'
                    }`}
                    onClick={() => setSelectedCaseSheet(caseSheet)}
                  >
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-primary" />
                      <div className="flex-1">
                        <div className="font-medium text-sm">
                          {new Date(caseSheet.createdAt).toLocaleDateString()}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Dr. {caseSheet.doctor?.name}
                        </div>
                        {caseSheet.primaryDiagnosis && (
                          <div className="text-xs text-muted-foreground truncate">
                            {caseSheet.primaryDiagnosis}
                          </div>
                        )}
                      </div>
                      <Badge 
                        variant={
                          caseSheet.status === 'completed' ? 'default' : 
                          caseSheet.status === 'draft' ? 'outline' : 'secondary'
                        }
                        className="text-xs"
                      >
                        {caseSheet.status}
                      </Badge>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No case sheets available</p>
                  <p className="text-xs mt-1">Your medical records will appear here after consultations</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Case Sheet Details */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              {selectedCaseSheet 
                ? `Medical Record - ${new Date(selectedCaseSheet.createdAt).toLocaleDateString()}` 
                : 'Select a record'
              }
            </CardTitle>
          </CardHeader>
          <CardContent>
            {selectedCaseSheet ? (
              <Tabs defaultValue="overview" className="w-full">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="vitals">Vitals</TabsTrigger>
                  <TabsTrigger value="diagnosis">Diagnosis</TabsTrigger>
                  <TabsTrigger value="prescription">Prescription</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-4 mt-4">
                  <div className="space-y-4">
                    {/* Doctor Information */}
                    <div className="p-4 bg-accent/20 rounded-lg">
                      <h4 className="font-medium mb-2 flex items-center gap-2">
                        <User className="h-4 w-4" />
                        Consulting Doctor
                      </h4>
                      <p className="text-sm text-muted-foreground">
                        <strong>Name:</strong> Dr. {selectedCaseSheet.doctor?.name}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        <strong>Specialization:</strong> {selectedCaseSheet.doctor?.specialization}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        <strong>Department:</strong> {selectedCaseSheet.doctor?.department}
                      </p>
                    </div>

                    {/* Appointment Details */}
                    {selectedCaseSheet.appointment && (
                      <div className="p-4 bg-accent/20 rounded-lg">
                        <h4 className="font-medium mb-2 flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          Appointment Details
                        </h4>
                        <p className="text-sm text-muted-foreground">
                          <strong>Date:</strong> {new Date(selectedCaseSheet.appointment.date).toLocaleDateString()}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          <strong>Time:</strong> {selectedCaseSheet.appointment.time}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          <strong>Reason:</strong> {selectedCaseSheet.appointment.reason}
                        </p>
                      </div>
                    )}

                    {/* Clinical Notes */}
                    {selectedCaseSheet.clinicalNotes && (
                      <div className="p-4 bg-accent/20 rounded-lg">
                        <h4 className="font-medium mb-2">Clinical Notes</h4>
                        <p className="text-sm text-muted-foreground">
                          {selectedCaseSheet.clinicalNotes}
                        </p>
                      </div>
                    )}

                    {/* Examination Findings */}
                    {selectedCaseSheet.examinationFindings && (
                      <div className="p-4 bg-accent/20 rounded-lg">
                        <h4 className="font-medium mb-2">Examination Findings</h4>
                        <p className="text-sm text-muted-foreground">
                          {selectedCaseSheet.examinationFindings}
                        </p>
                      </div>
                    )}

                    {/* Follow-up Information */}
                    {selectedCaseSheet.followUpDate && (
                      <div className="p-4 bg-accent/20 rounded-lg">
                        <h4 className="font-medium mb-2">Follow-up Instructions</h4>
                        <p className="text-sm text-muted-foreground">
                          <strong>Next Follow-up:</strong> {new Date(selectedCaseSheet.followUpDate).toLocaleDateString()}
                        </p>
                        {selectedCaseSheet.followUpInstructions && (
                          <p className="text-sm text-muted-foreground mt-1">
                            <strong>Instructions:</strong> {selectedCaseSheet.followUpInstructions}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="vitals" className="mt-4">
                  {selectedCaseSheet.vitalSigns ? (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {selectedCaseSheet.vitalSigns.bloodPressure && (
                        <div className="text-center p-4 bg-accent/20 rounded-lg">
                          <Heart className="h-6 w-6 mx-auto mb-2 text-red-500" />
                          <div className="font-medium">
                            {selectedCaseSheet.vitalSigns.bloodPressure.systolic}/
                            {selectedCaseSheet.vitalSigns.bloodPressure.diastolic}
                          </div>
                          <div className="text-xs text-muted-foreground">Blood Pressure</div>
                        </div>
                      )}
                      {selectedCaseSheet.vitalSigns.pulseRate && (
                        <div className="text-center p-4 bg-accent/20 rounded-lg">
                          <div className="font-medium">{selectedCaseSheet.vitalSigns.pulseRate}</div>
                          <div className="text-xs text-muted-foreground">Pulse Rate (bpm)</div>
                        </div>
                      )}
                      {selectedCaseSheet.vitalSigns.temperature && (
                        <div className="text-center p-4 bg-accent/20 rounded-lg">
                          <div className="font-medium">{selectedCaseSheet.vitalSigns.temperature}°F</div>
                          <div className="text-xs text-muted-foreground">Temperature</div>
                        </div>
                      )}
                      {selectedCaseSheet.vitalSigns.oxygenSaturation && (
                        <div className="text-center p-4 bg-accent/20 rounded-lg">
                          <div className="font-medium">{selectedCaseSheet.vitalSigns.oxygenSaturation}%</div>
                          <div className="text-xs text-muted-foreground">Oxygen Saturation</div>
                        </div>
                      )}
                      {selectedCaseSheet.vitalSigns.weight && (
                        <div className="text-center p-4 bg-accent/20 rounded-lg">
                          <div className="font-medium">{selectedCaseSheet.vitalSigns.weight} kg</div>
                          <div className="text-xs text-muted-foreground">Weight</div>
                        </div>
                      )}
                      {selectedCaseSheet.vitalSigns.height && (
                        <div className="text-center p-4 bg-accent/20 rounded-lg">
                          <div className="font-medium">{selectedCaseSheet.vitalSigns.height} cm</div>
                          <div className="text-xs text-muted-foreground">Height</div>
                        </div>
                      )}
                      {selectedCaseSheet.vitalSigns.respiratoryRate && (
                        <div className="text-center p-4 bg-accent/20 rounded-lg">
                          <div className="font-medium">{selectedCaseSheet.vitalSigns.respiratoryRate}</div>
                          <div className="text-xs text-muted-foreground">Respiratory Rate</div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <Heart className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">No vital signs recorded</p>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="diagnosis" className="mt-4">
                  <div className="space-y-4">
                    {selectedCaseSheet.primaryDiagnosis && (
                      <div className="p-4 bg-accent/20 rounded-lg">
                        <h4 className="font-medium mb-2 flex items-center gap-2">
                          <FileText className="h-4 w-4" />
                          Primary Diagnosis
                        </h4>
                        <p className="text-sm text-muted-foreground">
                          {selectedCaseSheet.primaryDiagnosis}
                        </p>
                      </div>
                    )}
                    
                    {selectedCaseSheet.secondaryDiagnosis && selectedCaseSheet.secondaryDiagnosis.length > 0 && (
                      <div className="p-4 bg-accent/20 rounded-lg">
                        <h4 className="font-medium mb-2">Secondary Diagnoses</h4>
                        <div className="space-y-2">
                          {selectedCaseSheet.secondaryDiagnosis.map((diagnosis, index) => (
                            <div key={index} className="text-sm text-muted-foreground">
                              • {diagnosis}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {selectedCaseSheet.symptoms && selectedCaseSheet.symptoms.length > 0 && (
                      <div className="p-4 bg-accent/20 rounded-lg">
                        <h4 className="font-medium mb-2">Reported Symptoms</h4>
                        <div className="flex flex-wrap gap-2">
                          {selectedCaseSheet.symptoms.map((symptom, index) => (
                            <Badge key={index} variant="outline">{symptom}</Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="prescription" className="mt-4">
                  <div className="space-y-4">
                    <h4 className="font-medium flex items-center gap-2">
                      <Pill className="h-4 w-4" />
                      Prescribed Medications
                    </h4>
                    
                    {selectedCaseSheet.medications && selectedCaseSheet.medications.length > 0 ? (
                      <div className="space-y-3">
                        {selectedCaseSheet.medications.map((med, index) => (
                          <div key={index} className="p-4 border rounded-lg">
                            <div className="flex justify-between items-start">
                              <div>
                                <h5 className="font-medium">{med.medicineName}</h5>
                                <p className="text-sm text-muted-foreground">
                                  <span className="font-medium">Dosage:</span> {med.dosage}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  <span className="font-medium">Frequency:</span> {med.frequency}
                                </p>
                                <p className="text-sm text-muted-foreground">
                                  <span className="font-medium">Duration:</span> {med.duration}
                                </p>
                                {med.instructions && (
                                  <p className="text-sm text-muted-foreground">
                                    <span className="font-medium">Instructions:</span> {med.instructions}
                                  </p>
                                )}
                                {med.route && (
                                  <p className="text-sm text-muted-foreground">
                                    <span className="font-medium">Route:</span> {med.route}
                                  </p>
                                )}
                              </div>
                              <Badge variant="outline">{med.duration}</Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        <Pill className="h-8 w-8 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">No medications prescribed</p>
                      </div>
                    )}
                  </div>
                </TabsContent>
              </Tabs>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Select a medical record to view details</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PatientCaseSheets;