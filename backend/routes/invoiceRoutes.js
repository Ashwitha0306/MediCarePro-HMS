const express = require('express');
const router = express.Router();
const invoiceController = require('../controllers/invoiceController');

// Invoices routes
router.get('/', invoiceController.getAllInvoices);
router.get('/stats', invoiceController.getInvoiceStats);
router.get('/:id', invoiceController.getInvoiceById);
router.post('/', invoiceController.createInvoice);
router.post('/generate-from-appointment', invoiceController.generateInvoiceFromAppointment);
router.put('/:id', invoiceController.updateInvoice);
router.patch('/:id/status', invoiceController.updateInvoiceStatus);
router.delete('/:id', invoiceController.deleteInvoice);
router.get('/export/csv', invoiceController.exportInvoices);

// Test route
router.get('/test/connection', (req, res) => {
  res.json({ 
    success: true, 
    message: 'Invoices API is working!',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;