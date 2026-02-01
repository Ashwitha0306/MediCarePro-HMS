// backend/models/User.js - FORGIVING VERSION
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: [true, "First name is required"],
      trim: true,
    },
    lastName: {
      type: String,
      required: [true, "Last name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: 6,
    },
    role: {
      type: String,
      enum: ["admin", "doctor", "receptionist", "nurse", "staff"],
      required: true,
    },
    specialization: {
      type: String,
      trim: true,
    },
    department: {
      type: String,
      trim: true,
    },
    phoneNumber: {
      type: String,
      trim: true,
    },
    gender: {
      type: String,
      enum: ["male", "female", "other"],
      set: function(gender) {
        // Auto-trim and lowercase gender
        return gender ? gender.trim().toLowerCase() : gender;
      }
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    avatar: {
      type: String,
      default: "",
    },
    // Add to User schema
resetToken: {
  type: String
},
resetTokenExpiry: {
  type: Date
},
  },
  { timestamps: true }
);

// Hash password before saving
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  
  if (this.password.startsWith('$2a$') || this.password.startsWith('$2b$')) {
    return next();
  }
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (err) {
    next(err);
  }
});

// Password comparison - SIMPLIFIED VERSION
userSchema.methods.comparePassword = async function (candidatePassword) {
  try {
    // If stored password is hashed, use bcrypt
    if (this.password.startsWith('$2a$') || this.password.startsWith('$2b$')) {
      return await bcrypt.compare(candidatePassword, this.password);
    } 
    // If stored password is plain text
    else {
      const result = candidatePassword === this.password;
      
      // If password matches and is plain text, upgrade it
      if (result && !this.password.startsWith('$2')) {
        try {
          const salt = await bcrypt.genSalt(10);
          this.password = await bcrypt.hash(candidatePassword, salt);
          await this.save({ validateBeforeSave: false }); // Skip validation to avoid gender error
        } catch (saveError) {
          console.log('⚠️ Could not auto-upgrade password (non-critical)');
        }
      }
      
      return result;
    }
  } catch (error) {
    console.error('Password comparison error:', error);
    return false;
  }
};

module.exports = mongoose.model("User", userSchema);