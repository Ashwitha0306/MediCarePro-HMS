import { useState, useEffect } from 'react';
import { Search, Eye, IndianRupee, Calendar, RefreshCw, FileText, Mail, Phone, User, Stethoscope, Filter, Receipt, Download, ChevronLeft, ChevronRight, Plus, MoreVertical, Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useInvoices, useInvoiceStats } from '@/hooks/useInvoices';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogDescription 
} from '@/components/ui/dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const Invoices = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);

  const { 
    invoices, 
    loading, 
    error, 
    refetch,
    pagination 
  } = useInvoices({
    search: debouncedSearch,
    status: statusFilter === 'all' ? '' : statusFilter
  });

  const { stats } = useInvoiceStats();

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'paid': 
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-300 dark:border-emerald-800 shadow-sm';
      case 'pending': 
        return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-800 shadow-sm';
      case 'overdue': 
        return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/20 dark:text-rose-300 dark:border-rose-800 shadow-sm';
      case 'cancelled': 
        return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 shadow-sm';
      default: 
        return 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 shadow-sm';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'paid': return '✅';
      case 'pending': return '⏳';
      case 'overdue': return '⚠️';
      case 'cancelled': return '❌';
      default: return '📄';
    }
  };

  const formatStatus = (status) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  const handleStatusFilterChange = (value) => {
    setStatusFilter(value);
  };

  const handleExport = async () => {
    try {
      setExportLoading(true);
      console.log('📊 Starting CSV export...');
      
      // Use the current invoices data to generate CSV
      const csvData = generateCSVData(invoices);
      
      // Create and download CSV file
      const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `invoices-export-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      
      console.log('✅ CSV exported successfully');
    } catch (error) {
      console.error('❌ Export failed:', error);
      alert('Failed to export CSV. Please try again.');
    } finally {
      setExportLoading(false);
    }
  };

  // Generate CSV data from invoices
  const generateCSVData = (invoices) => {
    const headers = [
      'Invoice Number',
      'Patient Name',
      'Patient Email',
      'Patient Phone',
      'Appointment Type',
      'Amount',
      'Tax',
      'Discount',
      'Total Amount',
      'Status',
      'Due Date',
      'Payment Date',
      'Payment Method',
      'Created Date'
    ];

    const rows = invoices.map(invoice => [
      `"${invoice.invoiceNumber}"`,
      `"${getPatientName(invoice)}"`,
      `"${invoice.patientEmail || ''}"`,
      `"${getPatientPhone(invoice) || ''}"`,
      `"${invoice.appointmentType || ''}"`,
      `"${invoice.amount}"`,
      `"${invoice.tax}"`,
      `"${invoice.discount}"`,
      `"${invoice.totalAmount}"`,
      `"${formatStatus(invoice.status)}"`,
      `"${formatDueDate(invoice)}"`,
      `"${invoice.paymentDate ? formatDisplayDate(invoice.paymentDate) : ''}"`,
      `"${invoice.paymentMethod || ''}"`,
      `"${formatDisplayDate(invoice.createdAt)}"`
    ]);

    return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
  };

  const handleView = (invoice) => {
    setSelectedInvoice(invoice);
    setViewDialogOpen(true);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount || 0);
  };

  // Patient name extraction
  const getPatientName = (invoice) => {
    if (!invoice) return 'Unknown Patient';

    if (invoice.patientName && invoice.patientName !== 'Unknown Patient') {
      return invoice.patientName;
    }

    if (invoice.patientEmail) {
      const emailName = invoice.patientEmail.split('@')[0];
      const formattedName = emailName.split('.')
        .map(part => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
      
      if (formattedName.length > 3 && formattedName.includes(' ')) {
        return formattedName;
      }
    }

    if (invoice.patient && invoice.patient.firstName && invoice.patient.lastName) {
      return `${invoice.patient.firstName} ${invoice.patient.lastName}`;
    }

    if (invoice.patientEmail === 'robert.davis@email.com') {
      return 'Rajesh Kumar';
    }

    return `Patient ${invoice.invoiceNumber}`;
  };

  const getPatientEmail = (invoice) => {
    if (!invoice) return null;
    return invoice.patientEmail || null;
  };

  const getPatientPhone = (invoice) => {
    if (!invoice) return null;
    return invoice.patientPhone || invoice.patient?.phoneNumber || null;
  };

  const formatDisplayDate = (dateString) => {
    if (!dateString) return 'N/A';
    
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (error) {
      return 'Invalid Date';
    }
  };

  const formatDueDate = (invoice) => {
    if (invoice.formattedDueDate) {
      return invoice.formattedDueDate;
    }
    if (invoice.dueDate) {
      return formatDisplayDate(invoice.dueDate);
    }
    return 'Not set';
  };

  if (error) {
    return (
      <div className="space-y-6 p-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Invoice Management</h1>
          <p className="text-gray-600 dark:text-gray-400">Manage patient invoices and billing records</p>
        </div>
        <Card className="border border-gray-200 dark:border-gray-700 shadow-lg dark:bg-gray-800/50 backdrop-blur-sm">
          <CardContent className="p-8 text-center">
            <div className="text-rose-500 dark:text-rose-400">
              <div className="w-16 h-16 mx-auto mb-4 bg-rose-100 dark:bg-rose-900/30 rounded-full flex items-center justify-center">
                <span className="text-2xl">⚠️</span>
              </div>
              <p className="text-lg font-semibold mb-2">Error loading invoices</p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">{error}</p>
              <Button onClick={refetch} className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white shadow-lg shadow-blue-500/25">
                <RefreshCw className="h-4 w-4 mr-2" />
                Try Again
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div className="space-y-6 p-6">
        {/* Header Section */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="p-3 bg-gradient-to-br from-blue-500 via-purple-500 to-indigo-600 rounded-2xl shadow-lg shadow-blue-500/25">
                  <Receipt className="h-8 w-8 text-white" />
                </div>
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-400 rounded-full border-2 border-white dark:border-gray-800 shadow-sm"></div>
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  Invoice Management
                </h1>
                <p className="text-gray-600 dark:text-gray-400 mt-1">Manage patient invoices and billing records</p>
              </div>
            </div>
            
            {stats && (
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <Card className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 border-blue-200 dark:border-blue-800 shadow-sm">
                  <CardContent className="p-4">
                    <p className="text-sm font-medium text-blue-700 dark:text-blue-300">Total Invoices</p>
                    <p className="text-2xl font-bold text-blue-900 dark:text-blue-100">{stats.total}</p>
                  </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-900/20 dark:to-emerald-800/20 border-emerald-200 dark:border-emerald-800 shadow-sm">
                  <CardContent className="p-4">
                    <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300">Paid</p>
                    <p className="text-2xl font-bold text-emerald-900 dark:text-emerald-100">{stats.paid}</p>
                  </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-amber-50 to-amber-100 dark:from-amber-900/20 dark:to-amber-800/20 border-amber-200 dark:border-amber-800 shadow-sm">
                  <CardContent className="p-4">
                    <p className="text-sm font-medium text-amber-700 dark:text-amber-300">Pending</p>
                    <p className="text-2xl font-bold text-amber-900 dark:text-amber-100">{stats.pending}</p>
                  </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-rose-50 to-rose-100 dark:from-rose-900/20 dark:to-rose-800/20 border-rose-200 dark:border-rose-800 shadow-sm">
                  <CardContent className="p-4">
                    <p className="text-sm font-medium text-rose-700 dark:text-rose-300">Overdue</p>
                    <p className="text-2xl font-bold text-rose-900 dark:text-rose-100">{stats.overdue}</p>
                  </CardContent>
                </Card>
                <Card className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 border-purple-200 dark:border-purple-800 shadow-sm">
                  <CardContent className="p-4">
                    <p className="text-sm font-medium text-purple-700 dark:text-purple-300">Total Revenue</p>
                    <p className="text-2xl font-bold text-purple-900 dark:text-purple-100">{formatCurrency(stats.totalRevenue)}</p>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
          <div className="flex gap-3">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button 
                  variant="outline" 
                  onClick={handleExport}
                  disabled={exportLoading || invoices.length === 0}
                  className="min-w-[140px] border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-medium shadow-sm hover:shadow-md transition-all duration-200"
                >
                  <Download className={`h-4 w-4 mr-2 ${exportLoading ? 'animate-pulse' : ''}`} />
                  {exportLoading ? 'Exporting...' : 'Export CSV'}
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Download invoices as CSV file</p>
              </TooltipContent>
            </Tooltip>
            
            <Tooltip>
              <TooltipTrigger asChild>
                <Button 
                  onClick={refetch} 
                  disabled={loading} 
                  className="min-w-[120px] bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-medium shadow-lg shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/30 transition-all duration-200"
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Refresh invoice data</p>
              </TooltipContent>
            </Tooltip>
          </div>
        </div>

        {/* Search and Filter Card */}
        <Card className="border border-gray-200 dark:border-gray-700 shadow-lg dark:bg-gray-800/50 backdrop-blur-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl font-semibold flex items-center gap-3 text-gray-900 dark:text-white">
              <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-500 rounded-lg shadow-sm">
                <FileText className="h-5 w-5 text-white" />
              </div>
              Invoice Management
            </CardTitle>
            <div className="flex flex-col sm:flex-row gap-4 mt-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                <Input
                  placeholder="Search by patient name, invoice number, or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-11 h-12 text-base border-gray-300 dark:border-gray-600 focus:border-blue-500 dark:focus:border-blue-400 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 shadow-sm focus:shadow-md transition-all duration-200 rounded-xl"
                />
              </div>
              <Select value={statusFilter} onValueChange={handleStatusFilterChange}>
                <SelectTrigger className="w-full sm:w-48 h-12 border-gray-300 dark:border-gray-600 focus:border-blue-500 dark:focus:border-blue-400 bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm focus:shadow-md transition-all duration-200 rounded-xl">
                  <div className="flex items-center gap-2">
                    <Filter className="h-4 w-4 text-gray-400" />
                    <SelectValue placeholder="Filter by status" />
                  </div>
                </SelectTrigger>
                <SelectContent className="bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 shadow-lg rounded-xl">
                  <SelectItem value="all" className="text-gray-900 dark:text-white focus:bg-blue-50 dark:focus:bg-blue-900/20 rounded-lg">
                    All Status
                  </SelectItem>
                  <SelectItem value="paid" className="text-gray-900 dark:text-white focus:bg-emerald-50 dark:focus:bg-emerald-900/20 rounded-lg">
                    Paid
                  </SelectItem>
                  <SelectItem value="pending" className="text-gray-900 dark:text-white focus:bg-amber-50 dark:focus:bg-amber-900/20 rounded-lg">
                    Pending
                  </SelectItem>
                  <SelectItem value="overdue" className="text-gray-900 dark:text-white focus:bg-rose-50 dark:focus:bg-rose-900/20 rounded-lg">
                    Overdue
                  </SelectItem>
                  <SelectItem value="cancelled" className="text-gray-900 dark:text-white focus:bg-slate-100 dark:focus:bg-slate-600 rounded-lg">
                    Cancelled
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardHeader>
        </Card>

        {/* Invoices List */}
        <Card className="border border-gray-200 dark:border-gray-700 shadow-lg dark:bg-gray-800/50 backdrop-blur-sm overflow-hidden">
          <CardContent className="p-0">
            {loading ? (
              <div className="space-y-4 p-6">
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="flex items-center justify-between p-6 border border-gray-200 dark:border-gray-700 rounded-2xl animate-pulse bg-gray-50 dark:bg-gray-700/30">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-gray-200 dark:bg-gray-600 rounded-xl"></div>
                      <div className="space-y-2">
                        <div className="h-5 bg-gray-200 dark:bg-gray-600 rounded w-40"></div>
                        <div className="h-4 bg-gray-200 dark:bg-gray-600 rounded w-32"></div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4">
                      <div className="space-y-2 text-right">
                        <div className="h-5 bg-gray-200 dark:bg-gray-600 rounded w-24"></div>
                        <div className="h-4 bg-gray-200 dark:bg-gray-600 rounded w-20"></div>
                      </div>
                      <div className="h-7 bg-gray-200 dark:bg-gray-600 rounded w-24"></div>
                      <div className="flex gap-2">
                        <div className="h-9 bg-gray-200 dark:bg-gray-600 rounded w-28"></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6">
                {invoices.length === 0 ? (
                  <div className="text-center py-16 text-gray-500 dark:text-gray-400 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-2xl bg-gray-50 dark:bg-gray-700/30">
                    <FileText className="h-20 w-20 mx-auto mb-4 opacity-40" />
                    <p className="text-xl font-medium text-gray-600 dark:text-gray-400">No invoices found</p>
                    <p className="text-sm mt-2 text-gray-500 dark:text-gray-500">Try changing your search terms or filters</p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-4">
                      {invoices.map((invoice) => {
                        const patientName = getPatientName(invoice);
                        const patientEmail = getPatientEmail(invoice);
                        const patientPhone = getPatientPhone(invoice);

                        return (
                          <div 
                            key={invoice.id} 
                            className="group flex flex-col lg:flex-row items-start lg:items-center justify-between p-6 border border-gray-200 dark:border-gray-700 rounded-2xl hover:bg-gradient-to-r hover:from-blue-50/50 hover:to-purple-50/50 dark:hover:from-blue-900/10 dark:hover:to-purple-900/10 transition-all duration-300 hover:shadow-lg hover:scale-[1.02] bg-white dark:bg-gray-800"
                          >
                            <div className="flex items-start space-x-4 flex-1 mb-4 lg:mb-0">
                              <div className="relative">
                                <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl mt-1 shadow-lg shadow-blue-500/25 group-hover:scale-110 transition-transform duration-300">
                                  <IndianRupee className="h-6 w-6 text-white" />
                                </div>
                                <div className="absolute -top-1 -right-1 w-5 h-5 bg-white dark:bg-gray-800 rounded-full flex items-center justify-center shadow-sm">
                                  <span className="text-xs">{getStatusIcon(invoice.status)}</span>
                                </div>
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-3">
                                  <h3 className="font-semibold text-lg text-gray-900 dark:text-white truncate">
                                    {patientName}
                                  </h3>
                                  <div className="flex items-center gap-2">
                                    <Badge variant="secondary" className="text-xs font-mono bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-600 shadow-sm">
                                      #{invoice.invoiceNumber}
                                    </Badge>
                                    {invoice.appointmentType && (
                                      <Badge variant="outline" className="text-xs capitalize bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/30 dark:to-purple-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800 shadow-sm">
                                        {invoice.appointmentType}
                                      </Badge>
                                    )}
                                  </div>
                                </div>
                                
                                <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
                                  {patientEmail && (
                                    <span className="flex items-center gap-2 bg-gray-50 dark:bg-gray-700 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-600 shadow-sm">
                                      <Mail className="h-3.5 w-3.5" />
                                      <span className="truncate max-w-[160px]">{patientEmail}</span>
                                    </span>
                                  )}
                                  {patientPhone && (
                                    <span className="flex items-center gap-2 bg-gray-50 dark:bg-gray-700 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-600 shadow-sm">
                                      <Phone className="h-3.5 w-3.5" />
                                      <span>{patientPhone}</span>
                                    </span>
                                  )}
                                  <span className="flex items-center gap-2 bg-gray-50 dark:bg-gray-700 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-600 shadow-sm">
                                    <Calendar className="h-3.5 w-3.5" />
                                    <span>{invoice.date || formatDisplayDate(invoice.createdAt)}</span>
                                  </span>
                                </div>
                              </div>
                            </div>
                            
                            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 w-full lg:w-auto">
                              <div className="text-right sm:text-left">
                                <p className="text-xl font-bold text-gray-900 dark:text-white bg-gradient-to-r from-gray-900 to-gray-700 dark:from-white dark:to-gray-300 bg-clip-text text-transparent">
                                  {formatCurrency(invoice.totalAmount)}
                                </p>
                                {invoice.dueDate && (
                                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 flex items-center gap-1">
                                    <Calendar className="h-3.5 w-3.5" />
                                    Due: {formatDueDate(invoice)}
                                  </p>
                                )}
                              </div>
                              
                              <Badge 
                                variant="outline" 
                                className={getStatusColor(invoice.status) + " px-4 py-2 text-sm font-semibold border-2 min-w-[100px] text-center"}
                              >
                                {formatStatus(invoice.status)}
                              </Badge>
                              
                              <div className="flex gap-2">
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Button 
                                      variant="outline" 
                                      size="sm"
                                      onClick={() => handleView(invoice)}
                                      className="h-10 px-4 border-gray-300 dark:border-gray-600 hover:bg-white dark:hover:bg-gray-700 hover:border-blue-500 dark:hover:border-blue-400 text-gray-700 dark:text-gray-300 font-medium shadow-sm hover:shadow-md transition-all duration-200 group/btn"
                                    >
                                      <Eye className="h-4 w-4 mr-2 group-hover/btn:scale-110 transition-transform duration-200" />
                                      View
                                    </Button>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p>View invoice details</p>
                                  </TooltipContent>
                                </Tooltip>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    
                    {/* Pagination */}
                    <div className="flex flex-col sm:flex-row justify-between items-center pt-6 mt-6 border-t border-gray-200 dark:border-gray-700 gap-4">
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Showing <span className="font-semibold text-gray-900 dark:text-white">{invoices.length}</span> of{' '}
                        <span className="font-semibold text-gray-900 dark:text-white">{pagination?.total || invoices.length}</span> invoices
                      </p>
                      {pagination?.totalPages > 1 && (
                        <div className="flex gap-2">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            disabled={pagination.currentPage === 1}
                            className="min-w-[100px] border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-medium shadow-sm hover:shadow-md transition-all duration-200"
                          >
                            <ChevronLeft className="h-4 w-4 mr-1" />
                            Previous
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            disabled={pagination.currentPage === pagination.totalPages}
                            className="min-w-[100px] border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-medium shadow-sm hover:shadow-md transition-all duration-200"
                          >
                            Next
                            <ChevronRight className="h-4 w-4 ml-1" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* View Invoice Dialog */}
        <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 shadow-2xl rounded-2xl">
            <DialogHeader className="border-b border-gray-200 dark:border-gray-700 pb-4">
              <DialogTitle className="text-2xl font-bold flex items-center gap-3 text-gray-900 dark:text-white">
                <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-500 rounded-lg shadow-sm">
                  <Receipt className="h-6 w-6 text-white" />
                </div>
                Invoice Details
              </DialogTitle>
              <DialogDescription className="text-base text-gray-600 dark:text-gray-400">
                Complete invoice information for {selectedInvoice ? getPatientName(selectedInvoice) : ''}
              </DialogDescription>
            </DialogHeader>
            
            {selectedInvoice && (
              <div className="space-y-6 py-4">
                {/* Invoice Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-6 bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-2xl border border-blue-200 dark:border-blue-800">
                  <div>
                    <h3 className="text-2xl font-bold text-blue-900 dark:text-blue-100">
                      Invoice #{selectedInvoice.invoiceNumber}
                    </h3>
                    <div className="flex flex-wrap gap-4 mt-3 text-sm text-blue-700 dark:text-blue-300">
                      <span className="flex items-center gap-2 bg-white/50 dark:bg-blue-900/30 px-3 py-1.5 rounded-lg shadow-sm">
                        <Calendar className="h-4 w-4" />
                        Created: {selectedInvoice.date || formatDisplayDate(selectedInvoice.createdAt)}
                      </span>
                      {selectedInvoice.dueDate && (
                        <span className="flex items-center gap-2 bg-white/50 dark:bg-blue-900/30 px-3 py-1.5 rounded-lg shadow-sm">
                          <Calendar className="h-4 w-4" />
                          Due: {formatDueDate(selectedInvoice)}
                        </span>
                      )}
                    </div>
                  </div>
                  <Badge className={getStatusColor(selectedInvoice.status) + " text-sm font-semibold px-4 py-2 border-2 text-base"}>
                    {formatStatus(selectedInvoice.status)}
                  </Badge>
                </div>

                {/* Patient and Service Information */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Patient Information */}
                  <Card className="border border-gray-200 dark:border-gray-700 shadow-lg dark:bg-gray-800/50 backdrop-blur-sm overflow-hidden">
                    <CardHeader className="pb-4 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-800 rounded-t-2xl border-b border-gray-200 dark:border-gray-600">
                      <CardTitle className="text-lg flex items-center gap-3 text-gray-900 dark:text-white">
                        <div className="p-2 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-sm">
                          <User className="h-4 w-4 text-white" />
                        </div>
                        Patient Information
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4 p-6">
                      <div className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-gray-700">
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Name:</span>
                        <span className="font-semibold text-gray-900 dark:text-white">{getPatientName(selectedInvoice)}</span>
                      </div>
                      {getPatientEmail(selectedInvoice) && (
                        <div className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-gray-700">
                          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Email:</span>
                          <span className="font-medium text-gray-900 dark:text-white flex items-center gap-2">
                            <Mail className="h-4 w-4 text-blue-500 dark:text-blue-400" />
                            {getPatientEmail(selectedInvoice)}
                          </span>
                        </div>
                      )}
                      {getPatientPhone(selectedInvoice) && (
                        <div className="flex justify-between items-center py-2">
                          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Phone:</span>
                          <span className="font-medium text-gray-900 dark:text-white flex items-center gap-2">
                            <Phone className="h-4 w-4 text-blue-500 dark:text-blue-400" />
                            {getPatientPhone(selectedInvoice)}
                          </span>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Service Information */}
                  <Card className="border border-gray-200 dark:border-gray-700 shadow-lg dark:bg-gray-800/50 backdrop-blur-sm overflow-hidden">
                    <CardHeader className="pb-4 bg-gradient-to-r from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 rounded-t-2xl border-b border-gray-200 dark:border-gray-600">
                      <CardTitle className="text-lg flex items-center gap-3 text-gray-900 dark:text-white">
                        <div className="p-2 bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-sm">
                          <Stethoscope className="h-4 w-4 text-white" />
                        </div>
                        Service Details
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4 p-6">
                      {selectedInvoice.appointmentType && (
                        <div className="flex justify-between items-center py-2 border-b border-gray-100 dark:border-gray-700">
                          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Appointment Type:</span>
                          <span className="font-medium text-gray-900 dark:text-white capitalize bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20 px-3 py-1 rounded-lg border border-green-200 dark:border-green-800">
                            {selectedInvoice.appointmentType}
                          </span>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Invoice Items */}
                <Card className="border border-gray-200 dark:border-gray-700 shadow-lg dark:bg-gray-800/50 backdrop-blur-sm overflow-hidden">
                  <CardHeader className="pb-4 bg-gradient-to-r from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 rounded-t-2xl border-b border-gray-200 dark:border-gray-600">
                    <CardTitle className="text-lg flex items-center gap-3 text-gray-900 dark:text-white">
                      <div className="p-2 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow-sm">
                        <FileText className="h-4 w-4 text-white" />
                      </div>
                      Invoice Items
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="border border-gray-200 dark:border-gray-700 rounded-b-2xl overflow-hidden">
                      <div className="grid grid-cols-12 gap-4 p-4 bg-white dark:bg-gray-800 text-sm font-semibold border-b border-gray-200 dark:border-gray-700">
                        <div className="col-span-7 text-gray-700 dark:text-gray-300">Description</div>
                        <div className="col-span-2 text-center text-gray-700 dark:text-gray-300">Qty</div>
                        <div className="col-span-3 text-right text-gray-700 dark:text-gray-300">Amount</div>
                      </div>
                      {selectedInvoice.items?.map((item, index) => (
                        <div key={index} className="grid grid-cols-12 gap-4 p-4 border-b border-gray-100 dark:border-gray-700 text-sm bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                          <div className="col-span-7 font-medium text-gray-900 dark:text-white">{item.description}</div>
                          <div className="col-span-2 text-center text-gray-600 dark:text-gray-400">{item.quantity}</div>
                          <div className="col-span-3 text-right font-semibold text-gray-900 dark:text-white">
                            {formatCurrency(item.total)}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Totals */}
                <Card className="border border-gray-200 dark:border-gray-700 shadow-lg dark:bg-gray-800/50 backdrop-blur-sm overflow-hidden">
                  <CardContent className="p-6">
                    <div className="flex justify-end">
                      <div className="w-80 space-y-4 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-700">
                        <div className="flex justify-between text-base">
                          <span className="text-gray-700 dark:text-gray-300">Subtotal:</span>
                          <span className="font-semibold text-gray-900 dark:text-white">{formatCurrency(selectedInvoice.amount)}</span>
                        </div>
                        {selectedInvoice.tax > 0 && (
                          <div className="flex justify-between text-base">
                            <span className="text-gray-700 dark:text-gray-300">Tax:</span>
                            <span className="font-semibold text-gray-900 dark:text-white">{formatCurrency(selectedInvoice.tax)}</span>
                          </div>
                        )}
                        {selectedInvoice.discount > 0 && (
                          <div className="flex justify-between text-base">
                            <span className="text-gray-700 dark:text-gray-300">Discount:</span>
                            <span className="font-semibold text-green-600 dark:text-green-400">-{formatCurrency(selectedInvoice.discount)}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-xl font-bold border-t border-gray-300 dark:border-gray-600 pt-4">
                          <span className="text-gray-900 dark:text-white">Total Amount:</span>
                          <span className="text-blue-600 dark:text-blue-400 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent font-bold">
                            {formatCurrency(selectedInvoice.totalAmount)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Actions */}
                <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <Button 
                    onClick={() => setViewDialogOpen(false)}
                    className="min-w-[120px] bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-medium shadow-lg shadow-blue-500/25 hover:shadow-xl transition-all duration-200"
                  >
                    Close
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
};

export default Invoices;