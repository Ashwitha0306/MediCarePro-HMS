const Invoice = require('../models/Invoice');
const Appointment = require('../models/Appointment');
const Patient = require('../models/Patient');
const User = require('../models/User');

// Get all invoices with filtering
exports.getAllInvoices = async (req, res) => {
  try {
    const { search = '', status = '', page = 1, limit = 50 } = req.query;
    
    console.log('🧾 Fetching invoices with filters:', { search, status, page, limit });

    // Build filter object
    let filter = { isActive: true }; // ✅ ADDED: Only active invoices
    
    // Status filter
    if (status && status !== 'all') {
      filter.status = status;
    }
    
    // Search filter
    if (search) {
      const searchConditions = [];
      
      // Always search by invoice number
      searchConditions.push({ invoiceNumber: { $regex: search, $options: 'i' } });
      
      // Also search by patient fields
      const patients = await Patient.find({
        isActive: true, // ✅ ADDED: Only active patients
        $or: [
          { firstName: { $regex: search, $options: 'i' } },
          { lastName: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } },
          { phoneNumber: { $regex: search, $options: 'i' } }
        ]
      }).select('_id');
      
      const patientIds = patients.map(p => p._id);
      
      if (patientIds.length > 0) {
        searchConditions.push({ patient: { $in: patientIds } });
      }
      
      // Use $or to search across multiple fields
      filter.$or = searchConditions;
    }

    // Calculate pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    console.log('🔍 Final filter:', JSON.stringify(filter, null, 2));

    // ✅ FIXED: Better population with proper error handling
    const invoices = await Invoice.find(filter)
      .populate({
        path: 'patient',
        select: 'firstName lastName email phoneNumber age gender bloodGroup',
        match: { isActive: true } // ✅ CHANGED: Use boolean instead of $ne: false
      })
      .populate({
        path: 'appointment',
        select: 'date time type status doctor reason notes',
        match: { isActive: true },
        populate: {
          path: 'doctor',
          select: 'firstName lastName specialization department email phoneNumber',
          match: { isActive: true }
        }
      })
      .sort({ createdAt: -1 })
      .limit(limitNum)
      .skip(skip);

    console.log(`🔍 Found ${invoices.length} raw invoices from database`);

    // ✅ FIXED: Enhanced formatting with better patient data handling
    const formattedInvoices = invoices.map(invoice => {
      console.log(`🔍 Processing invoice ${invoice.invoiceNumber}:`, {
        hasPatient: !!invoice.patient,
        patientData: invoice.patient,
        storedPatientName: invoice.patientName,
        storedPatientEmail: invoice.patientEmail
      });

      const patient = invoice.patient;
      const appointment = invoice.appointment;
      const doctor = appointment?.doctor;
      
      // ✅ FIXED: Use stored patient data as primary source
      let patientName = invoice.patientName || 'Unknown Patient';
      let patientEmail = invoice.patientEmail;
      let patientPhone = null;

      // ✅ FIXED: If patient is populated, use that data (it's more current)
      if (patient && patient._id && patient.isActive !== false) {
        patientName = `${patient.firstName || ''} ${patient.lastName || ''}`.trim() || invoice.patientName || 'Unknown Patient';
        patientEmail = patient.email || invoice.patientEmail;
        patientPhone = patient.phoneNumber;
        console.log(`✅ Using populated patient data for ${invoice.invoiceNumber}: ${patientName}`);
      } else {
        console.log(`⚠️ Using stored patient data for ${invoice.invoiceNumber}: ${patientName}`);
      }

      // Format the response
      const formattedInvoice = {
        id: invoice._id.toString(),
        _id: invoice._id.toString(),
        invoiceNumber: invoice.invoiceNumber,
        patient: patient && patient._id ? {
          id: patient._id.toString(),
          _id: patient._id.toString(),
          firstName: patient.firstName || '',
          lastName: patient.lastName || '',
          fullName: `${patient.firstName || ''} ${patient.lastName || ''}`.trim(),
          email: patient.email,
          phoneNumber: patient.phoneNumber,
          age: patient.age,
          gender: patient.gender,
          bloodGroup: patient.bloodGroup
        } : null,
        patientName: patientName,
        patientEmail: patientEmail,
        patientPhone: patientPhone,
        appointment: appointment ? {
          id: appointment._id.toString(),
          date: appointment.date,
          time: appointment.time,
          type: appointment.type,
          status: appointment.status,
          reason: appointment.reason,
          notes: appointment.notes,
          doctor: doctor ? {
            id: doctor._id.toString(),
            firstName: doctor.firstName,
            lastName: doctor.lastName,
            fullName: `${doctor.firstName} ${doctor.lastName}`,
            specialization: doctor.specialization,
            department: doctor.department,
            email: doctor.email,
            phoneNumber: doctor.phoneNumber
          } : null
        } : null,
        appointmentType: appointment?.type,
        doctorName: doctor ? `${doctor.firstName} ${doctor.lastName}` : null,
        amount: invoice.amount,
        tax: invoice.tax,
        discount: invoice.discount,
        totalAmount: invoice.totalAmount,
        items: invoice.items,
        status: invoice.status,
        dueDate: invoice.dueDate,
        paymentDate: invoice.paymentDate,
        paymentMethod: invoice.paymentMethod,
        paymentReference: invoice.paymentReference,
        notes: invoice.notes,
        isActive: invoice.isActive,
        createdAt: invoice.createdAt,
        updatedAt: invoice.updatedAt,
        // Formatted dates for display
        date: invoice.createdAt.toLocaleDateString('en-IN', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        }),
        formattedDueDate: invoice.dueDate?.toLocaleDateString('en-IN', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        }),
        formattedPaymentDate: invoice.paymentDate?.toLocaleDateString('en-IN', {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        })
      };

      console.log(`✅ Final formatted invoice ${invoice.invoiceNumber}:`, {
        patientName: formattedInvoice.patientName,
        patientEmail: formattedInvoice.patientEmail,
        amount: formattedInvoice.amount,
        totalAmount: formattedInvoice.totalAmount
      });

      return formattedInvoice;
    });

    // Get total count for pagination
    const total = await Invoice.countDocuments(filter);

    console.log(`✅ Found ${formattedInvoices.length} formatted invoices out of ${total} total`);
    
    res.json({
      invoices: formattedInvoices,
      totalPages: Math.ceil(total / limitNum),
      currentPage: pageNum,
      total
    });
  } catch (error) {
    console.error('❌ Error fetching invoices:', error);
    res.status(500).json({ 
      error: 'Failed to fetch invoices',
      message: error.message,
      details: error.stack 
    });
  }
};

// Get invoice statistics
exports.getInvoiceStats = async (req, res) => {
  try {
    console.log('📊 Fetching invoice statistics...');
    
    const total = await Invoice.countDocuments({ isActive: true });
    const paid = await Invoice.countDocuments({ status: 'paid', isActive: true });
    const pending = await Invoice.countDocuments({ status: 'pending', isActive: true });
    const overdue = await Invoice.countDocuments({ status: 'overdue', isActive: true });

    // Calculate total revenue with proper aggregation
    const revenueData = await Invoice.aggregate([
      {
        $match: { isActive: true }
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$totalAmount' },
          paidRevenue: { 
            $sum: {
              $cond: [{ $eq: ['$status', 'paid'] }, '$totalAmount', 0]
            }
          },
          pendingRevenue: {
            $sum: {
              $cond: [{ $eq: ['$status', 'pending'] }, '$totalAmount', 0]
            }
          },
          overdueRevenue: {
            $sum: {
              $cond: [{ $eq: ['$status', 'overdue'] }, '$totalAmount', 0]
            }
          }
        }
      }
    ]);

    // Get monthly revenue data for charts
    const monthlyRevenue = await Invoice.aggregate([
      {
        $match: { isActive: true }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          revenue: { $sum: '$totalAmount' },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 }
    ]);

    const stats = {
      total,
      paid,
      pending,
      overdue,
      totalRevenue: revenueData[0]?.totalRevenue || 0,
      paidRevenue: revenueData[0]?.paidRevenue || 0,
      pendingRevenue: revenueData[0]?.pendingRevenue || 0,
      overdueRevenue: revenueData[0]?.overdueRevenue || 0,
      monthlyRevenue
    };

    console.log('✅ Invoice stats:', {
      ...stats,
      totalRevenue: `₹${stats.totalRevenue}`,
      paidRevenue: `₹${stats.paidRevenue}`,
      pendingRevenue: `₹${stats.pendingRevenue}`,
      overdueRevenue: `₹${stats.overdueRevenue}`
    });
    res.json(stats);
  } catch (error) {
    console.error('❌ Error fetching invoice stats:', error);
    res.status(500).json({ 
      error: 'Failed to fetch invoice statistics',
      message: error.message 
    });
  }
};

// Get single invoice by ID
exports.getInvoiceById = async (req, res) => {
  try {
    const invoice = await Invoice.findOne({ 
      _id: req.params.id, 
      isActive: true 
    })
      .populate({
        path: 'patient',
        select: 'firstName lastName email phoneNumber age gender bloodGroup address emergencyContact',
        match: { isActive: true }
      })
      .populate({
        path: 'appointment',
        select: 'date time type status reason notes doctor',
        match: { isActive: true },
        populate: {
          path: 'doctor',
          select: 'firstName lastName specialization department email phoneNumber',
          match: { isActive: true }
        }
      });

    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    // Use stored patient data as primary source
    const patientName = invoice.patientName;
    const patientEmail = invoice.patientEmail;

    // If patient is populated, use that data (it's more current)
    const finalPatientName = invoice.patient && invoice.patient._id ? 
      `${invoice.patient.firstName} ${invoice.patient.lastName}` : patientName;
    
    const finalPatientEmail = invoice.patient && invoice.patient._id ? 
      invoice.patient.email : patientEmail;

    const formattedInvoice = {
      id: invoice._id.toString(),
      invoiceNumber: invoice.invoiceNumber,
      patient: invoice.patient && invoice.patient._id ? {
        id: invoice.patient._id.toString(),
        firstName: invoice.patient.firstName,
        lastName: invoice.patient.lastName,
        fullName: `${invoice.patient.firstName} ${invoice.patient.lastName}`,
        email: invoice.patient.email,
        phoneNumber: invoice.patient.phoneNumber,
        age: invoice.patient.age,
        gender: invoice.patient.gender,
        bloodGroup: invoice.patient.bloodGroup,
        address: invoice.patient.address,
        emergencyContact: invoice.patient.emergencyContact
      } : null,
      patientName: finalPatientName,
      patientEmail: finalPatientEmail,
      patientPhone: invoice.patient?.phoneNumber,
      appointment: invoice.appointment,
      amount: invoice.amount,
      tax: invoice.tax,
      discount: invoice.discount,
      totalAmount: invoice.totalAmount,
      items: invoice.items,
      status: invoice.status,
      dueDate: invoice.dueDate,
      paymentDate: invoice.paymentDate,
      paymentMethod: invoice.paymentMethod,
      paymentReference: invoice.paymentReference,
      notes: invoice.notes,
      createdAt: invoice.createdAt,
      updatedAt: invoice.updatedAt
    };

    res.json(formattedInvoice);
  } catch (error) {
    console.error('❌ Error fetching invoice:', error);
    res.status(500).json({ 
      error: 'Failed to fetch invoice',
      message: error.message 
    });
  }
};

// Create new invoice
exports.createInvoice = async (req, res) => {
  try {
    // Generate invoice number
    const invoiceCount = await Invoice.countDocuments();
    const invoiceNumber = `INV-${String(invoiceCount + 1).padStart(4, '0')}`;
    
    const invoiceData = {
      ...req.body,
      invoiceNumber,
      isActive: true
    };

    // Validate patient exists and is active
    const patient = await Patient.findOne({ 
      _id: invoiceData.patient, 
      isActive: true 
    });
    if (!patient) {
      return res.status(400).json({ error: 'Patient not found or inactive' });
    }

    // Store patient name and email directly in invoice
    invoiceData.patientName = `${patient.firstName} ${patient.lastName}`;
    invoiceData.patientEmail = patient.email;

    // Validate appointment exists if provided
    if (invoiceData.appointment) {
      const appointment = await Appointment.findOne({ 
        _id: invoiceData.appointment, 
        isActive: true 
      });
      if (!appointment) {
        return res.status(400).json({ error: 'Appointment not found or inactive' });
      }
    }

    const invoice = new Invoice(invoiceData);
    await invoice.save();
    
    // Return the created invoice with populated data
    const populatedInvoice = await Invoice.findById(invoice._id)
      .populate({
        path: 'patient',
        select: 'firstName lastName email phoneNumber',
        match: { isActive: true }
      })
      .populate({
        path: 'appointment',
        match: { isActive: true }
      });

    res.status(201).json(populatedInvoice);
  } catch (error) {
    console.error('❌ Error creating invoice:', error);
    res.status(400).json({ error: error.message });
  }
};

// Update invoice
exports.updateInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findOneAndUpdate(
      { _id: req.params.id, isActive: true },
      req.body,
      { new: true, runValidators: true }
    )
    .populate({
      path: 'patient',
      select: 'firstName lastName email phoneNumber',
      match: { isActive: true }
    })
    .populate({
      path: 'appointment',
      match: { isActive: true }
    });

    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    res.json(invoice);
  } catch (error) {
    console.error('❌ Error updating invoice:', error);
    res.status(400).json({ error: error.message });
  }
};

// Delete invoice (soft delete)
exports.deleteInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findOneAndUpdate(
      { _id: req.params.id, isActive: true },
      { isActive: false },
      { new: true }
    );
    
    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    res.json({ message: 'Invoice deleted successfully' });
  } catch (error) {
    console.error('❌ Error deleting invoice:', error);
    res.status(400).json({ error: error.message });
  }
};

// Generate invoice from appointment
exports.generateInvoiceFromAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.body;
    
    const appointment = await Appointment.findOne({
      _id: appointmentId,
      isActive: true
    })
      .populate({
        path: 'patient',
        match: { isActive: true }
      })
      .populate({
        path: 'doctor',
        match: { isActive: true }
      });
    
    if (!appointment) {
      return res.status(404).json({ error: 'Appointment not found or inactive' });
    }

    if (!appointment.patient) {
      return res.status(400).json({ error: 'Patient not found or inactive for this appointment' });
    }

    // Check if invoice already exists for this appointment
    const existingInvoice = await Invoice.findOne({ 
      appointment: appointmentId, 
      isActive: true 
    });
    if (existingInvoice) {
      return res.status(400).json({ error: 'Invoice already exists for this appointment' });
    }

    // Calculate amount based on appointment type (IN RUPEES)
    const amount = calculateAppointmentFee(appointment.type);
    const tax = amount * 0.18; // 18% GST (common in India)
    const totalAmount = amount + tax;

    const invoiceCount = await Invoice.countDocuments();
    const invoiceNumber = `INV-${String(invoiceCount + 1).padStart(4, '0')}`;

    const invoice = new Invoice({
      invoiceNumber,
      patient: appointment.patient._id,
      patientName: `${appointment.patient.firstName} ${appointment.patient.lastName}`,
      patientEmail: appointment.patient.email,
      appointment: appointmentId,
      amount,
      tax,
      totalAmount,
      items: [
        {
          description: `${appointment.type} Consultation - Dr. ${appointment.doctor?.lastName || 'Unknown'}`,
          quantity: 1,
          price: amount,
          total: amount
        }
      ],
      status: 'pending',
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
      isActive: true
    });

    await invoice.save();
    
    const populatedInvoice = await Invoice.findById(invoice._id)
      .populate({
        path: 'patient',
        select: 'firstName lastName email phoneNumber',
        match: { isActive: true }
      })
      .populate({
        path: 'appointment',
        match: { isActive: true }
      });

    console.log(`✅ Generated invoice ${invoiceNumber} for appointment ${appointmentId}: ₹${totalAmount}`);
    res.status(201).json(populatedInvoice);
  } catch (error) {
    console.error('❌ Error generating invoice:', error);
    res.status(400).json({ error: error.message });
  }
};

// Update invoice status
exports.updateInvoiceStatus = async (req, res) => {
  try {
    const { status, paymentDate } = req.body;
    
    const updateData = { status };
    if (status === 'paid' && paymentDate) {
      updateData.paymentDate = paymentDate;
    }

    const invoice = await Invoice.findOneAndUpdate(
      { _id: req.params.id, isActive: true },
      updateData,
      { new: true }
    )
    .populate({
      path: 'patient',
      select: 'firstName lastName email phoneNumber',
      match: { isActive: true }
    })
    .populate({
      path: 'appointment',
      match: { isActive: true }
    });

    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    res.json({
      message: 'Invoice status updated successfully',
      invoice
    });
  } catch (error) {
    console.error('❌ Error updating invoice status:', error);
    res.status(400).json({ error: error.message });
  }
};

// Export invoices (CSV)
exports.exportInvoices = async (req, res) => {
  try {
    const { startDate, endDate, status } = req.query;
    
    let filter = { isActive: true };
    
    if (startDate && endDate) {
      filter.createdAt = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }
    
    if (status && status !== 'all') {
      filter.status = status;
    }

    const invoices = await Invoice.find(filter)
      .populate({
        path: 'patient',
        select: 'firstName lastName email phoneNumber',
        match: { isActive: true }
      })
      .populate({
        path: 'appointment',
        match: { isActive: true }
      })
      .sort({ createdAt: -1 });

    // Convert to CSV format with Indian Rupees
    const csvData = invoices.map(invoice => {
      const patientName = invoice.patientName;
      const patientEmail = invoice.patientEmail;

      return {
        'Invoice Number': invoice.invoiceNumber,
        'Patient Name': patientName,
        'Patient Email': patientEmail,
        'Appointment Type': invoice.appointment?.type || 'N/A',
        'Amount': `₹${invoice.amount}`,
        'Tax': `₹${invoice.tax}`,
        'Discount': `₹${invoice.discount}`,
        'Total Amount': `₹${invoice.totalAmount}`,
        'Status': invoice.status,
        'Due Date': invoice.dueDate?.toLocaleDateString() || 'N/A',
        'Payment Date': invoice.paymentDate?.toLocaleDateString() || 'N/A',
        'Payment Method': invoice.paymentMethod || 'N/A',
        'Created Date': invoice.createdAt.toLocaleDateString('en-IN')
      };
    });

    res.json(csvData);
  } catch (error) {
    console.error('❌ Error exporting invoices:', error);
    res.status(500).json({ 
      error: 'Failed to export invoices',
      message: error.message 
    });
  }
};

// Helper function to calculate appointment fees IN RUPEES
function calculateAppointmentFee(type) {
  const fees = {
    'consultation': 150,
    'checkup': 100,
    'follow-up': 800,
    'emergency': 300,
    'routine': 120
  };
  return fees[type] || 150; // Default to 1500 rupees
}