// models/CaseSheet.js
const mongoose = require('mongoose');

const vitalSignsSchema = new mongoose.Schema({
  bloodPressure: {
    systolic: { type: Number },
    diastolic: { type: Number }
  },
  pulseRate: { type: Number },
  temperature: { type: Number },
  weight: { type: Number },
  height: { type: Number },
  oxygenSaturation: { type: Number },
  respiratoryRate: { type: Number }
}, { _id: false });

const medicationSchema = new mongoose.Schema({
  medicineName: {
    type: String,
    // removed required: true temporarily
  },
  dosage: {
    type: String,
    // removed required: true temporarily
  },
  frequency: {
    type: String,
    // removed required: true temporarily
  },
  duration: {
    type: String,
    // removed required: true temporarily
  },
  instructions: {
    type: String
  },
  route: {
    type: String,
    enum: ['oral', 'topical', 'injection', 'inhalation', 'other'],
    default: 'oral'
  }
}, { _id: false });

const caseSheetSchema = new mongoose.Schema({
  appointment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Appointment',
    required: true
  },
  patient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Patient',
    required: true
  },
  doctor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // Vitals and Examination
  vitalSigns: {
    type: vitalSignsSchema
  },
  symptoms: [{
    type: String
  }],
  examinationFindings: {
    type: String
  },
  
  // Diagnosis
  primaryDiagnosis: {
    type: String
  },
  secondaryDiagnosis: [{
    type: String
  }],
  clinicalNotes: {
    type: String
  },
  
  // Treatment
  medications: [medicationSchema],
  procedures: [{
    name: String,
    description: String,
    date: Date
  }],
  recommendations: {
    type: String
  },
  
  // Follow-up
  followUpDate: {
    type: Date
  },
  followUpInstructions: {
    type: String
  },
  
  // Status
  status: {
    type: String,
    enum: ['draft', 'completed', 'archived'],
    default: 'draft'
  },
  
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes for better performance
caseSheetSchema.index({ patient: 1 });
caseSheetSchema.index({ doctor: 1 });
caseSheetSchema.index({ appointment: 1 });
caseSheetSchema.index({ createdAt: -1 });

module.exports = mongoose.model('CaseSheet', caseSheetSchema);