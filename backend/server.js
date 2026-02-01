// server.js - CORRECTED VERSION WITH FIXED ROUTES
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// 🧩 Middleware
app.use(cors());
app.use(express.json());

// Debug middleware
app.use((req, res, next) => {
  console.log(`📨 ${req.method} ${req.originalUrl}`);
  if (req.method === 'POST' && req.body) {
    console.log('📦 Body:', { 
      ...req.body, 
      password: req.body.password ? '***' : undefined 
    });
  }
  next();
});

// 🛣️ Import routes
const authRoutes = require('./routes/authRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const invoiceRoutes = require('./routes/invoiceRoutes');
const reportRoutes = require('./routes/reportRoutes');
const userRoutes = require('./routes/userRoutes');
const doctorRoutes = require('./routes/doctorRoutes');
const patientRoutes = require('./routes/patientRoutes');
const caseSheetRoutes = require('./routes/caseSheetRoutes');
const auth = require('./middleware/authMiddleware');

// 🚀 Use routes
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/users', userRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/case-sheets', caseSheetRoutes);

// ==================== PASSWORD RESET ROUTES ====================

// 🔐 PASSWORD RESET ROUTES - Handle both single and double /api paths
app.post('/api/auth/reset-password', async (req, res) => {
  await handlePasswordReset(req, res);
});

app.put('/api/auth/reset-password', async (req, res) => {
  await handlePasswordReset(req, res);
});

// Also add routes without /api prefix to handle the double /api issue
app.post('/auth/reset-password', async (req, res) => {
  await handlePasswordReset(req, res);
});

app.put('/auth/reset-password', async (req, res) => {
  await handlePasswordReset(req, res);
});

// Password reset handler function
async function handlePasswordReset(req, res) {
  try {
    const { email, newPassword } = req.body;
    console.log('🔄 Password reset request for:', email);

    if (!email || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Email and new password are required"
      });
    }

    // Import models
    const User = require('./models/User');
    const Patient = require('./models/Patient');

    // Search for user in both collections
    let user = await User.findOne({ 
      email: email.toLowerCase().trim(),
      isActive: true 
    });
    let userType = 'user';

    if (!user) {
      user = await Patient.findOne({ 
        email: email.toLowerCase().trim(),
        isActive: true 
      });
      userType = 'patient';
    }

    if (!user) {
      console.log('❌ User not found for password reset:', email);
      // For security, don't reveal whether email exists
      return res.json({
        success: true,
        message: "If an account with that email exists, password has been reset successfully."
      });
    }

    console.log('✅ User found for password reset:', user.email, `(${userType})`);

    // Update password (this will trigger the pre-save hook to hash it)
    user.password = newPassword;
    await user.save();

    console.log('✅ Password reset successful for:', user.email);

    res.json({
      success: true,
      message: "Password has been reset successfully! You can now log in with your new password."
    });

  } catch (error) {
    console.error("❌ Reset password error:", error);
    res.status(500).json({
      success: false,
      message: "Server error during password reset",
      error: error.message
    });
  }
}

// ==================== ESSENTIAL DEBUG ROUTES ====================

// 🩺 Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Server is running successfully 🚀',
    database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected',
    timestamp: new Date().toISOString()
  });
});

// 🆘 EMERGENCY DEBUG ROUTES
app.get('/api/case-sheets/debug-test', (req, res) => {
  res.json({ 
    success: true, 
    message: 'Case Sheets direct route is working!',
    timestamp: new Date().toISOString()
  });
});

app.get('/api/patients/debug-test', (req, res) => {
  res.json({ 
    success: true, 
    message: 'Patient routes are working correctly',
    timestamp: new Date().toISOString()
  });
});

// ==================== DATABASE CONNECTION ====================

// 🌐 Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => {
  console.log('✅ Connected to MongoDB Atlas');
  console.log('📊 Database:', mongoose.connection.name);
})
.catch((err) => {
  console.error('❌ MongoDB connection failed:', err.message);
  process.exit(1);
});

// ==================== SERVER STARTUP ====================

// ⚙️ Server listening
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log('═'.repeat(70));
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📍 Health: http://localhost:${PORT}/api/health`);
  console.log('');
  console.log('🔐 PASSWORD RESET ROUTES:');
  console.log(`📍 POST: http://localhost:${PORT}/api/auth/reset-password`);
  console.log(`📍 PUT:  http://localhost:${PORT}/api/auth/reset-password`);
  console.log(`📍 Also available without /api prefix`);
  console.log('');
  console.log('👤 LOGIN CREDENTIALS:');
  console.log('   Email: admin@hospital.com');
  console.log('   Password: password123');
  console.log('═'.repeat(70));
});