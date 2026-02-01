import { useState } from 'react';
import { DollarSign, Download, Calendar, CreditCard, Receipt, Eye } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useAuth } from '@/contexts/AuthContext';
import { mockInvoices } from '@/data/mockData';

const PatientBilling = () => {
  const { user } = useAuth();
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  // Filter invoices for the current patient
  const patientInvoices = mockInvoices.filter(invoice => 
    invoice.patientName.includes(user?.name?.split(' ')[0] || 'John')
  );

  const totalAmount = patientInvoices.reduce((sum, invoice) => sum + invoice.amount, 0);
  const paidAmount = patientInvoices
    .filter(invoice => invoice.status === 'Paid')
    .reduce((sum, invoice) => sum + invoice.amount, 0);
  const pendingAmount = patientInvoices
    .filter(invoice => invoice.status === 'Pending')
    .reduce((sum, invoice) => sum + invoice.amount, 0);

  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case 'paid': return 'bg-green-100 text-green-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'overdue': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const handlePayment = (invoiceId) => {
    // In a real app, this would integrate with a payment gateway
    console.log('Processing payment for invoice:', invoiceId);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Billing & Invoices</h1>
        <p className="text-muted-foreground">View and manage your medical bills</p>
      </div>

      {/* Financial Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Billed</p>
                <p className="text-2xl font-bold">${totalAmount.toFixed(2)}</p>
              </div>
              <Receipt className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Paid</p>
                <p className="text-2xl font-bold text-green-600">${paidAmount.toFixed(2)}</p>
              </div>
              <CreditCard className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Outstanding</p>
                <p className="text-2xl font-bold text-yellow-600">${pendingAmount.toFixed(2)}</p>
              </div>
              <DollarSign className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Invoice List */}
      <Card>
        <CardHeader>
          <CardTitle>Invoice History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {patientInvoices.length > 0 ? (
              patientInvoices.map((invoice) => (
                <div key={invoice.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 transition-colors">
                  <div className="flex items-center space-x-4">
                    <div className="p-2 bg-primary/10 rounded-full">
                      <Receipt className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-medium">Invoice #{invoice.id}</h3>
                      <p className="text-sm text-muted-foreground flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {invoice.date}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Due: {invoice.dueDate}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-4">
                    <div className="text-right">
                      <p className="text-lg font-semibold">${invoice.amount.toFixed(2)}</p>
                      {invoice.paymentDate && (
                        <p className="text-xs text-muted-foreground">
                          Paid: {invoice.paymentDate}
                        </p>
                      )}
                    </div>
                    <Badge className={getStatusColor(invoice.status)}>
                      {invoice.status}
                    </Badge>
                    <div className="flex gap-2">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => setSelectedInvoice(invoice)}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            View
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl">
                          <DialogHeader>
                            <DialogTitle>Invoice Details - #{invoice.id}</DialogTitle>
                          </DialogHeader>
                          {selectedInvoice && (
                            <div className="space-y-6">
                              {/* Invoice Header */}
                              <div className="flex justify-between items-start">
                                <div>
                                  <h3 className="text-lg font-semibold">Hospital Management System</h3>
                                  <p className="text-sm text-muted-foreground">Invoice #{selectedInvoice.id}</p>
                                  <p className="text-sm text-muted-foreground">Date: {selectedInvoice.date}</p>
                                </div>
                                <Badge className={getStatusColor(selectedInvoice.status)}>
                                  {selectedInvoice.status}
                                </Badge>
                              </div>

                              {/* Patient Info */}
                              <div className="p-4 bg-accent/20 rounded-lg">
                                <h4 className="font-medium mb-2">Patient Information</h4>
                                <p className="text-sm">{selectedInvoice.patientName}</p>
                              </div>

                              {/* Services */}
                              <div>
                                <h4 className="font-medium mb-3">Services</h4>
                                <div className="space-y-2">
                                  {selectedInvoice.services.map((service, index) => (
                                    <div key={index} className="flex justify-between items-center p-3 border rounded">
                                      <span className="text-sm">{service.description}</span>
                                      <span className="font-medium">${service.amount.toFixed(2)}</span>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              {/* Total */}
                              <div className="border-t pt-4">
                                <div className="flex justify-between items-center text-lg font-semibold">
                                  <span>Total Amount:</span>
                                  <span>${selectedInvoice.amount.toFixed(2)}</span>
                                </div>
                                {selectedInvoice.paymentMethod && (
                                  <p className="text-sm text-muted-foreground mt-1">
                                    Payment Method: {selectedInvoice.paymentMethod}
                                  </p>
                                )}
                              </div>

                              <div className="flex gap-2">
                                <Button variant="outline" className="flex-1">
                                  <Download className="h-4 w-4 mr-1" />
                                  Download PDF
                                </Button>
                                {selectedInvoice.status === 'Pending' && (
                                  <Button 
                                    className="flex-1"
                                    onClick={() => handlePayment(selectedInvoice.id)}
                                  >
                                    <CreditCard className="h-4 w-4 mr-1" />
                                    Pay Now
                                  </Button>
                                )}
                              </div>
                            </div>
                          )}
                        </DialogContent>
                      </Dialog>
                      
                      <Button variant="outline" size="sm">
                        <Download className="h-4 w-4 mr-1" />
                        PDF
                      </Button>
                      
                      {invoice.status === 'Pending' && (
                        <Button size="sm" onClick={() => handlePayment(invoice.id)}>
                          <CreditCard className="h-4 w-4 mr-1" />
                          Pay
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <Receipt className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="text-lg">No invoices found</p>
                <p className="text-sm">Your billing history will appear here</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PatientBilling;