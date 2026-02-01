const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const medicalHistorySchema = new mongoose.Schema({
  condition: {
    type: String,
    required: true
  },
  diagnosedDate: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'chronic', 'resolved', 'inactive'],
    required: true
  },
  notes: {
    type: String
  }
}, { _id: true });

const addressSchema = new mongoose.Schema({
  street: {
    type: String,
    required: true
  },
  city: {
    type: String,
    required: true
  },
  state: {
    type: String,
    required: true
  },
  zipCode: {
    type: String,
    required: true
  },
  country: {
    type: String,
    default: 'USA'
  }
}, { _id: false });

const emergencyContactSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  relationship: {
    type: String,
    required: true
  },
  phoneNumber: {
    type: String,
    required: true
  },
  email: {
    type: String
  },
  address: {
    type: String
  }
}, { _id: false });

const insuranceInfoSchema = new mongoose.Schema({
  provider: {
    type: String,
    required: true
  },
  policyNumber: {
    type: String,
    required: true
  },
  groupNumber: {
    type: String
  },
  effectiveDate: {
    type: Date
  },
  expirationDate: {
    type: Date
  },
  planType: {
    type: String
  }
}, { _id: false });

const medicationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  dosage: {
    type: String
  },
  frequency: {
    type: String
  },
  startDate: {
    type: Date
  },
  prescribedBy: {
    type: String
  }
}, { _id: true });

const patientSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required: [true, "First name is required"],
    trim: true
  },
  lastName: {
    type: String,
    required: [true, "Last name is required"],
    trim: true
  },
  email: {
    type: String,
    required: [true, "Email is required"],
    unique: true,
    lowercase: true,
    trim: true,
    validate: {
      validator: function(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      },
      message: 'Please provide a valid email address'
    }
  },
  password: {
    type: String,
    required: [true, "Password is required"],
    minlength: [6, "Password must be at least 6 characters long"]
  },
  phoneNumber: {
    type: String,
    required: [true, "Phone number is required"],
    trim: true
  },
  dateOfBirth: {
    type: Date
  },
  age: {
    type: Number,
    required: [true, "Age is required"],
    min: 0,
    max: 120
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other'],
    required: [true, "Gender is required"]
  },
  bloodGroup: {
    type: String,
    enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'],
    required: true
  },
  address: {
    type: addressSchema,
    required: true
  },
  emergencyContact: {
    type: emergencyContactSchema,
    required: true
  },
  medicalHistory: [medicalHistorySchema],
  allergies: [{
    type: String,
    trim: true
  }],
  currentMedications: [medicationSchema],
  insuranceInfo: {
    type: insuranceInfoSchema,
    required: true
  },
  // Additional fields
  maritalStatus: {
    type: String,
    enum: ['single', 'married', 'divorced', 'widowed', 'separated', ''],
    default: 'single'
  },
  occupation: {
    type: String,
    trim: true,
    default: ''
  },
  primaryCarePhysician: {
    type: String,
    trim: true
  },
  preferredPharmacy: {
    name: String,
    address: String,
    phone: String
  },
  // System fields
  isActive: {
    type: Boolean,
    default: true
  },
  registeredBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  lastVisit: {
    type: Date
  },
  nextScheduledAppointment: {
    type: Date
  },
  lastPasswordChange: {
    type: Date,
    default: Date.now
  },
  // Add to Patient schema
resetToken: {
  type: String
},
resetTokenExpiry: {
  type: Date
}
}, {
  timestamps: true
});

// Indexes for better performance
patientSchema.index({ email: 1 });
patientSchema.index({ lastName: 1, firstName: 1 });
patientSchema.index({ phoneNumber: 1 });
patientSchema.index({ 'address.city': 1 });
patientSchema.index({ isActive: 1 });
patientSchema.index({ lastVisit: -1 });

// Virtual for full name
patientSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// Virtual for age calculation from dateOfBirth (if available)
patientSchema.virtual('calculatedAge').get(function() {
  if (this.dateOfBirth) {
    const today = new Date();
    const birthDate = new Date(this.dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  }
  return this.age;
});

// Method to get patient summary
patientSchema.methods.getSummary = function() {
  return {
    id: this._id,
    fullName: this.fullName,
    age: this.calculatedAge || this.age,
    gender: this.gender,
    bloodGroup: this.bloodGroup,
    lastVisit: this.lastVisit,
    activeMedications: this.currentMedications?.length || 0,
    knownAllergies: this.allergies?.length || 0
  };
};

// Password hashing middleware
patientSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    this.lastPasswordChange = new Date();
    next();
  } catch (error) {
    next(error);
  }
});

// Method to compare password
patientSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Method to check if password needs to be changed
patientSchema.methods.passwordNeedsChange = function(days = 90) {
  const changeDate = new Date(this.lastPasswordChange);
  changeDate.setDate(changeDate.getDate() + days);
  return new Date() > changeDate;
};

// Static method to find patients by city
patientSchema.statics.findByCity = function(city) {
  return this.find({ 'address.city': new RegExp(city, 'i'), isActive: true });
};

// Static method to find patients with specific conditions
patientSchema.statics.findByCondition = function(condition) {
  return this.find({ 
    'medicalHistory.condition': new RegExp(condition, 'i'), 
    isActive: true 
  });
};

// Transform output to remove password
patientSchema.methods.toJSON = function() {
  const patient = this.toObject();
  delete patient.password;
  return patient;
};

module.exports = mongoose.model('Patient', patientSchema);