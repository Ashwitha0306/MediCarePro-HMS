import { useState, useEffect } from 'react';
import { DollarSign, Plus, Search, Download, Eye, Calculator, Loader2, FileText, Calendar, User, IndianRupee, Receipt, CheckCircle, XCircle, Clock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription } from '@/components/ui/alert';

const API_BASE_URL = 'http://localhost:3001/api';

const Billing = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [services, setServices] = useState([{ description: '', quantity: 1, price: 0, total: 0 }]);
  const [invoices, setInvoices] = useState([]);
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState('');
  const [selectedAppointment, setSelectedAppointment] = useState('');
  const [connectionStatus, setConnectionStatus] = useState('checking');
  const [newStatus, setNewStatus] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paymentReference, setPaymentReference] = useState('');
  const { toast } = useToast();

  // Fetch all data
  useEffect(() => {
    checkBackendConnection();
    fetchInvoices();
    fetchPatients();
    fetchAppointments();
    fetchInvoiceStats();
  }, []);

  const checkBackendConnection = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/health`);
      if (response.ok) {
        setConnectionStatus('connected');
      } else {
        setConnectionStatus('error');
      }
    } catch (error) {
      setConnectionStatus('error');
    }
  };

  const fetchInvoices = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`${API_BASE_URL}/invoices?limit=100`);
      if (response.ok) {
        const data = await response.json();
        setInvoices(data.invoices || []);
      } else {
        throw new Error('Failed to fetch invoices');
      }
    } catch (error) {
      console.error('Error fetching invoices:', error);
      toast({
        title: "Error",
        description: "Failed to load invoices",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchPatients = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/patients?limit=100`);
      if (response.ok) {
        const data = await response.json();
        setPatients(data.patients || []);
      }
    } catch (error) {
      console.error('Error fetching patients:', error);
    }
  };

  const fetchAppointments = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/appointments?limit=100`);
      if (response.ok) {
        const data = await response.json();
        setAppointments(data.appointments || []);
      }
    } catch (error) {
      console.error('Error fetching appointments:', error);
    }
  };

  const fetchInvoiceStats = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/invoices/stats`);
      if (response.ok) {
        const data = await response.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Error fetching invoice stats:', error);
    }
  };

  const filteredInvoices = invoices.filter(invoice => 
    invoice.patientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    invoice.invoiceNumber?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const addService = () => {
    setServices([...services, { description: '', quantity: 1, price: 0, total: 0 }]);
  };

  const updateService = (index, field, value) => {
    const updated = services.map((service, i) => {
      if (i === index) {
        const updatedService = { ...service, [field]: value };
        if (field === 'quantity' || field === 'price') {
          updatedService.total = (updatedService.quantity || 1) * (updatedService.price || 0);
        }
        return updatedService;
      }
      return service;
    });
    setServices(updated);
  };

  const removeService = (index) => {
    setServices(services.filter((_, i) => i !== index));
  };

  const getSubtotal = () => {
    return services.reduce((total, service) => total + (service.total || 0), 0);
  };

  const getTax = () => {
    return getSubtotal() * 0.18; // 18% GST
  };

  const getTotalAmount = () => {
    return getSubtotal() + getTax();
  };

  const handleGenerateInvoice = async () => {
    if (!selectedPatient) {
      toast({
        title: "Error",
        description: "Please select a patient",
        variant: "destructive",
      });
      return;
    }

    if (services.some(service => !service.description || service.price <= 0)) {
      toast({
        title: "Error",
        description: "Please fill all service details with valid amounts",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const selectedPatientData = patients.find(p => p.id === selectedPatient);
      
      const invoiceData = {
        patient: selectedPatient,
        patientName: `${selectedPatientData.firstName} ${selectedPatientData.lastName}`,
        patientEmail: selectedPatientData.email,
        appointment: selectedAppointment || undefined,
        amount: getSubtotal(),
        tax: getTax(),
        discount: 0,
        totalAmount: getTotalAmount(),
        items: services.map(service => ({
          description: service.description,
          quantity: service.quantity,
          price: service.price,
          total: service.total
        })),
        status: 'pending',
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        paymentMethod: 'cash'
      };

      const response = await fetch(`${API_BASE_URL}/invoices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(invoiceData),
      });

      const result = await response.json();

      if (response.ok) {
        toast({
          title: "✅ Invoice Generated",
          description: `Invoice ${result.invoiceNumber} has been created successfully.`,
        });
        setIsDialogOpen(false);
        setServices([{ description: '', quantity: 1, price: 0, total: 0 }]);
        setSelectedPatient('');
        setSelectedAppointment('');
        fetchInvoices();
        fetchInvoiceStats();
      } else {
        throw new Error(result.error || 'Failed to generate invoice');
      }
    } catch (error) {
      console.error('Error generating invoice:', error);
      toast({
        title: "❌ Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleViewInvoice = (invoice) => {
    setSelectedInvoice(invoice);
    setIsViewDialogOpen(true);
  };

  const handleStatusUpdate = (invoice) => {
    setSelectedInvoice(invoice);
    setNewStatus(invoice.status);
    setPaymentMethod(invoice.paymentMethod || 'cash');
    setPaymentReference(invoice.paymentReference || '');
    setIsStatusDialogOpen(true);
  };

  const updateInvoiceStatus = async () => {
    if (!selectedInvoice || !newStatus) return;

    setIsUpdatingStatus(true);

    try {
      const updateData = {
        status: newStatus,
        paymentMethod: newStatus === 'paid' ? paymentMethod : selectedInvoice.paymentMethod,
        paymentReference: newStatus === 'paid' ? paymentReference : selectedInvoice.paymentReference
      };

      // If status is being changed to paid and payment date is not set, set it to now
      if (newStatus === 'paid' && !selectedInvoice.paymentDate) {
        updateData.paymentDate = new Date().toISOString();
      }

      const response = await fetch(`${API_BASE_URL}/invoices/${selectedInvoice.id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      const result = await response.json();

      if (response.ok) {
        toast({
          title: "✅ Status Updated",
          description: `Invoice ${selectedInvoice.invoiceNumber} status updated to ${newStatus}.`,
        });
        setIsStatusDialogOpen(false);
        fetchInvoices();
        fetchInvoiceStats();
      } else {
        throw new Error(result.error || 'Failed to update invoice status');
      }
    } catch (error) {
      console.error('Error updating invoice status:', error);
      toast({
        title: "❌ Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handlePrintInvoice = (invoice) => {
    const printWindow = window.open('', '_blank');
    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Invoice ${invoice.invoiceNumber}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 40px; }
          .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #333; padding-bottom: 20px; }
          .details { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px; }
          .table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
          .table th, .table td { border: 1px solid #ddd; padding: 12px; text-align: left; }
          .table th { background-color: #f5f5f5; }
          .total { text-align: right; font-size: 1.2em; font-weight: bold; margin-top: 20px; }
          .status { display: inline-block; padding: 4px 12px; border-radius: 12px; font-size: 0.9em; }
          .paid { background-color: #d4edda; color: #155724; }
          .pending { background-color: #fff3cd; color: #856404; }
          .overdue { background-color: #f8d7da; color: #721c24; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>MEDICAL INVOICE</h1>
          <h2>${invoice.invoiceNumber}</h2>
        </div>
        
        <div class="details">
          <div>
            <h3>Patient Information</h3>
            <p><strong>Name:</strong> ${invoice.patientName}</p>
            <p><strong>Email:</strong> ${invoice.patientEmail}</p>
            ${invoice.patientPhone ? `<p><strong>Phone:</strong> ${invoice.patientPhone}</p>` : ''}
          </div>
          <div>
            <h3>Invoice Details</h3>
            <p><strong>Date:</strong> ${new Date(invoice.createdAt).toLocaleDateString()}</p>
            <p><strong>Due Date:</strong> ${new Date(invoice.dueDate).toLocaleDateString()}</p>
            <p><strong>Status:</strong> <span class="status ${invoice.status}">${invoice.status.toUpperCase()}</span></p>
            ${invoice.paymentMethod ? `<p><strong>Payment Method:</strong> ${invoice.paymentMethod}</p>` : ''}
            ${invoice.paymentReference ? `<p><strong>Reference:</strong> ${invoice.paymentReference}</p>` : ''}
          </div>
        </div>

        <table class="table">
          <thead>
            <tr>
              <th>Description</th>
              <th>Quantity</th>
              <th>Price</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            ${invoice.items?.map(item => `
              <tr>
                <td>${item.description}</td>
                <td>${item.quantity}</td>
                <td>₹${item.price.toFixed(2)}</td>
                <td>₹${item.total.toFixed(2)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="total">
          <p>Subtotal: ₹${invoice.amount?.toFixed(2) || '0.00'}</p>
          <p>Tax (18%): ₹${invoice.tax?.toFixed(2) || '0.00'}</p>
          <p>Discount: ₹${invoice.discount?.toFixed(2) || '0.00'}</p>
          <p><strong>Total Amount: ₹${invoice.totalAmount?.toFixed(2) || '0.00'}</strong></p>
        </div>
      </body>
      </html>
    `;
    
    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.print();
  };

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'paid': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      case 'pending': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
      case 'overdue': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
    }
  };

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case 'paid': return <CheckCircle className="h-4 w-4" />;
      case 'pending': return <Clock className="h-4 w-4" />;
      case 'overdue': return <XCircle className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const formatCurrency = (amount) => {
    return `₹${amount?.toFixed(2) || '0.00'}`;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading billing data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Billing & Invoices</h1>
          <p className="text-muted-foreground">Manage patient billing and generate invoices</p>
        </div>
        
        <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs ${
          connectionStatus === 'connected' 
            ? 'bg-green-500/20 text-green-600 border border-green-500/30' 
            : 'bg-red-500/20 text-red-600 border border-red-500/30'
        }`}>
          <div className={`w-2 h-2 rounded-full ${
            connectionStatus === 'connected' ? 'bg-green-500' : 'bg-red-500'
          }`} />
          {connectionStatus === 'connected' ? 'Connected' : 'Disconnected'}
        </div>
      </div>

      {connectionStatus === 'error' && (
        <Alert variant="destructive">
          <AlertDescription>
            Cannot connect to backend server. Please check if the server is running on port 3001.
          </AlertDescription>
        </Alert>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-l-4 border-l-green-500">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Revenue</p>
                <p className="text-2xl font-bold">{formatCurrency(stats?.totalRevenue)}</p>
              </div>
              <div className="p-3 bg-green-500/10 rounded-full">
                <DollarSign className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Invoices</p>
                <p className="text-2xl font-bold">{stats?.total || 0}</p>
              </div>
              <div className="p-3 bg-blue-500/10 rounded-full">
                <FileText className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-l-4 border-l-yellow-500">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pending</p>
                <p className="text-2xl font-bold">{stats?.pending || 0}</p>
              </div>
              <div className="p-3 bg-yellow-500/10 rounded-full">
                <Calculator className="h-6 w-6 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-l-4 border-l-green-500">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Paid</p>
                <p className="text-2xl font-bold">{stats?.paid || 0}</p>
              </div>
              <div className="p-3 bg-green-500/10 rounded-full">
                <Eye className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Invoice Management */}
      <Card className="border-l-4 border-l-primary">
        <CardHeader className="bg-muted/50 pb-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <CardTitle className="flex items-center gap-2 text-xl">
              <Receipt className="h-5 w-5" />
              Invoice Management
            </CardTitle>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button className="flex items-center gap-2" disabled={connectionStatus !== 'connected'}>
                  <Plus className="h-4 w-4" />
                  Generate Invoice
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Generate New Invoice</DialogTitle>
                  <DialogDescription>
                    Create a new invoice for patient services and treatments.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-6">
                  {/* Patient Selection */}
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="patient">Patient *</Label>
                      <Select value={selectedPatient} onValueChange={setSelectedPatient}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select patient" />
                        </SelectTrigger>
                        <SelectContent>
                          {patients.map((patient) => (
                            <SelectItem key={patient.id} value={patient.id}>
                              <div className="flex items-center gap-2">
                                <User className="h-4 w-4" />
                                {patient.firstName} {patient.lastName} 
                                <span className="text-muted-foreground text-xs">
                                  ({patient.email})
                                </span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="appointment">Appointment (Optional)</Label>
                      <Select value={selectedAppointment} onValueChange={setSelectedAppointment}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select appointment" />
                        </SelectTrigger>
                        <SelectContent>
                          {appointments
                            .filter(apt => apt.patient?.id === selectedPatient)
                            .map((appointment) => (
                              <SelectItem key={appointment.id} value={appointment.id}>
                                <div className="flex items-center gap-2">
                                  <Calendar className="h-4 w-4" />
                                  {appointment.formattedDate} - {appointment.reason}
                                </div>
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  {/* Services */}
                  <div>
                    <div className="flex justify-between items-center mb-4">
                      <Label className="text-base">Services *</Label>
                      <Button type="button" variant="outline" size="sm" onClick={addService}>
                        <Plus className="h-4 w-4 mr-1" />
                        Add Service
                      </Button>
                    </div>
                    
                    <div className="space-y-3">
                      {services.map((service, index) => (
                        <div key={index} className="grid grid-cols-12 gap-3 items-end p-3 border rounded-lg bg-muted/20">
                          <div className="col-span-5 space-y-1">
                            <Label htmlFor={`service-${index}`} className="text-xs">Description</Label>
                            <Input 
                              id={`service-${index}`}
                              placeholder="Service description"
                              value={service.description}
                              onChange={(e) => updateService(index, 'description', e.target.value)}
                            />
                          </div>
                          <div className="col-span-2 space-y-1">
                            <Label htmlFor={`quantity-${index}`} className="text-xs">Qty</Label>
                            <Input 
                              id={`quantity-${index}`}
                              type="number"
                              min="1"
                              placeholder="1"
                              value={service.quantity}
                              onChange={(e) => updateService(index, 'quantity', parseInt(e.target.value) || 1)}
                            />
                          </div>
                          <div className="col-span-3 space-y-1">
                            <Label htmlFor={`price-${index}`} className="text-xs">Price (₹)</Label>
                            <Input 
                              id={`price-${index}`}
                              type="number"
                              min="0"
                              step="0.01"
                              placeholder="0.00"
                              value={service.price}
                              onChange={(e) => updateService(index, 'price', parseFloat(e.target.value) || 0)}
                            />
                          </div>
                          <div className="col-span-1 space-y-1">
                            <Label className="text-xs">Total</Label>
                            <div className="text-sm font-medium p-2 bg-background border rounded">
                              ₹{service.total.toFixed(2)}
                            </div>
                          </div>
                          <div className="col-span-1">
                            <Button 
                              type="button" 
                              variant="outline" 
                              size="sm"
                              onClick={() => removeService(index)}
                              disabled={services.length === 1}
                              className="h-9 w-9 p-0"
                            >
                              ×
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  {/* Totals */}
                  <div className="border-t pt-4 space-y-2">
                    <div className="flex justify-between">
                      <span>Subtotal:</span>
                      <span className="font-medium">{formatCurrency(getSubtotal())}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Tax (18%):</span>
                      <span className="font-medium">{formatCurrency(getTax())}</span>
                    </div>
                    <div className="flex justify-between text-lg font-semibold border-t pt-2">
                      <span>Total Amount:</span>
                      <span>{formatCurrency(getTotalAmount())}</span>
                    </div>
                  </div>
                  
                  <Button 
                    onClick={handleGenerateInvoice} 
                    className="w-full" 
                    disabled={isSubmitting || !selectedPatient}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4 mr-2" />
                        Generate Invoice
                      </>
                    )}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          
          {/* Search */}
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by patient name or invoice number..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardHeader>
        <CardContent>
          {filteredInvoices.length === 0 ? (
            <div className="text-center py-12">
              <Receipt className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No invoices found</h3>
              <p className="text-muted-foreground mb-4">
                {searchTerm ? 'Try adjusting your search terms' : 'Get started by creating your first invoice'}
              </p>
              {!searchTerm && (
                <Button onClick={() => setIsDialogOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Generate Invoice
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredInvoices.map((invoice) => (
                <div key={invoice.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                  <div className="flex items-start space-x-4 mb-4 sm:mb-0">
                    <div className="p-2 bg-primary/10 rounded-full">
                      <Receipt className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-medium flex items-center gap-2">
                        {invoice.patientName}
                        <Badge variant="outline" className="text-xs">
                          {invoice.invoiceNumber}
                        </Badge>
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {invoice.appointment?.type || 'General'} • Due: {invoice.formattedDueDate}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Created: {new Date(invoice.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 w-full sm:w-auto">
                    <div className="text-right sm:text-left">
                      <p className="text-lg font-semibold flex items-center gap-1">
                        <IndianRupee className="h-4 w-4" />
                        {invoice.totalAmount?.toFixed(2)}
                      </p>
                      <div className="flex items-center gap-2">
                        <Badge className={`${getStatusColor(invoice.status)} capitalize flex items-center gap-1`}>
                          {getStatusIcon(invoice.status)}
                          {invoice.status}
                        </Badge>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => handleStatusUpdate(invoice)}
                          className="h-6 px-2 text-xs"
                        >
                          Change
                        </Button>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => handleViewInvoice(invoice)}>
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handlePrintInvoice(invoice)}>
                        <Download className="h-4 w-4 mr-1" />
                        Print
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* View Invoice Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Invoice Details</DialogTitle>
          </DialogHeader>
          {selectedInvoice && (
            <div className="space-y-6">
              {/* Header */}
              <div className="flex justify-between items-start border-b pb-4">
                <div>
                  <h2 className="text-2xl font-bold">{selectedInvoice.invoiceNumber}</h2>
                  <Badge className={`mt-2 ${getStatusColor(selectedInvoice.status)} capitalize flex items-center gap-1 w-fit`}>
                    {getStatusIcon(selectedInvoice.status)}
                    {selectedInvoice.status}
                  </Badge>
                </div>
                <div className="text-right">
                  <p className="text-3xl font-bold text-primary">
                    <IndianRupee className="inline h-6 w-6" />
                    {selectedInvoice.totalAmount?.toFixed(2)}
                  </p>
                </div>
              </div>

              {/* Patient and Invoice Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="font-semibold mb-2">Patient Information</h3>
                  <div className="space-y-1 text-sm">
                    <p><strong>Name:</strong> {selectedInvoice.patientName}</p>
                    <p><strong>Email:</strong> {selectedInvoice.patientEmail}</p>
                    {selectedInvoice.patientPhone && (
                      <p><strong>Phone:</strong> {selectedInvoice.patientPhone}</p>
                    )}
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold mb-2">Invoice Details</h3>
                  <div className="space-y-1 text-sm">
                    <p><strong>Created:</strong> {new Date(selectedInvoice.createdAt).toLocaleDateString()}</p>
                    <p><strong>Due Date:</strong> {selectedInvoice.formattedDueDate}</p>
                    {selectedInvoice.paymentDate && (
                      <p><strong>Paid On:</strong> {selectedInvoice.formattedPaymentDate}</p>
                    )}
                    <p><strong>Payment Method:</strong> {selectedInvoice.paymentMethod || 'Not specified'}</p>
                    {selectedInvoice.paymentReference && (
                      <p><strong>Reference:</strong> {selectedInvoice.paymentReference}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Services */}
              <div>
                <h3 className="font-semibold mb-3">Services</h3>
                <div className="border rounded-lg">
                  <div className="grid grid-cols-12 gap-4 p-3 bg-muted/50 font-medium text-sm">
                    <div className="col-span-6">Description</div>
                    <div className="col-span-2 text-center">Qty</div>
                    <div className="col-span-2 text-right">Price</div>
                    <div className="col-span-2 text-right">Total</div>
                  </div>
                  {selectedInvoice.items?.map((item, index) => (
                    <div key={index} className="grid grid-cols-12 gap-4 p-3 border-t text-sm">
                      <div className="col-span-6">{item.description}</div>
                      <div className="col-span-2 text-center">{item.quantity}</div>
                      <div className="col-span-2 text-right">{formatCurrency(item.price)}</div>
                      <div className="col-span-2 text-right font-medium">{formatCurrency(item.total)}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Totals */}
              <div className="border-t pt-4 space-y-2">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span className="font-medium">{formatCurrency(selectedInvoice.amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tax (18%):</span>
                  <span className="font-medium">{formatCurrency(selectedInvoice.tax)}</span>
                </div>
                {selectedInvoice.discount > 0 && (
                  <div className="flex justify-between">
                    <span>Discount:</span>
                    <span className="font-medium text-green-600">-{formatCurrency(selectedInvoice.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-semibold border-t pt-2">
                  <span>Total Amount:</span>
                  <span>{formatCurrency(selectedInvoice.totalAmount)}</span>
                </div>
              </div>

              {/* Notes */}
              {selectedInvoice.notes && (
                <div>
                  <h3 className="font-semibold mb-2">Notes</h3>
                  <p className="text-sm text-muted-foreground">{selectedInvoice.notes}</p>
                </div>
              )}

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => handleStatusUpdate(selectedInvoice)}>
                  Update Status
                </Button>
                <Button onClick={() => handlePrintInvoice(selectedInvoice)}>
                  Print Invoice
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Update Status Dialog */}
      <Dialog open={isStatusDialogOpen} onOpenChange={setIsStatusDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Update Invoice Status</DialogTitle>
            <DialogDescription>
              Update the status and payment details for invoice {selectedInvoice?.invoiceNumber}
            </DialogDescription>
          </DialogHeader>
          {selectedInvoice && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select value={newStatus} onValueChange={setNewStatus}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-yellow-600" />
                        Pending
                      </div>
                    </SelectItem>
                    <SelectItem value="paid">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        Paid
                      </div>
                    </SelectItem>
                    <SelectItem value="overdue">
                      <div className="flex items-center gap-2">
                        <XCircle className="h-4 w-4 text-red-600" />
                        Overdue
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {newStatus === 'paid' && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="paymentMethod">Payment Method</Label>
                    <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select payment method" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cash">Cash</SelectItem>
                        <SelectItem value="credit_card">Credit Card</SelectItem>
                        <SelectItem value="debit_card">Debit Card</SelectItem>
                        <SelectItem value="insurance">Insurance</SelectItem>
                        <SelectItem value="online">Online</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="paymentReference">Payment Reference (Optional)</Label>
                    <Input
                      id="paymentReference"
                      placeholder="Transaction ID, check number, etc."
                      value={paymentReference}
                      onChange={(e) => setPaymentReference(e.target.value)}
                    />
                  </div>
                </>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsStatusDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={updateInvoiceStatus} disabled={isUpdatingStatus || !newStatus}>
              {isUpdatingStatus ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Update Status
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Billing;