const User = require("../models/User");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

// Generate JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "30d" });
};

// Register user
const register = async (req, res) => {
  try {
    const { firstName, lastName, email, password, role, specialization, department, phoneNumber, gender } = req.body;

    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ 
        success: false,
        message: "User already exists" 
      });
    }

    // Create user
    const user = await User.create({
      firstName,
      lastName,
      email,
      password,
      role,
      specialization,
      department,
      phoneNumber,
      gender,
    });

    res.status(201).json({
      success: true,
      token: generateToken(user._id),
      user: {
        _id: user._id,
        name: `${user.firstName} ${user.lastName}`,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        specialization: user.specialization,
        department: user.department,
        phoneNumber: user.phoneNumber,
        gender: user.gender,
        isActive: user.isActive,
        avatar: user.avatar,
      },
      message: "User registered successfully"
    });
  } catch (error) {
    console.error("❌ Registration error:", error);
    res.status(500).json({ 
      success: false,
      message: error.message 
    });
  }
};

// Login user
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    console.log('🔐 Login attempt for:', email);

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide email and password"
      });
    }

    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    
    if (!user) {
      console.log('❌ User not found:', email);
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Account is deactivated. Please contact administrator."
      });
    }

    console.log('👤 User found:', user.email);
    console.log('🔑 Password comparison for user:', user._id);

    // Compare passwords
    const isPasswordMatch = await user.comparePassword(password);
    
    console.log('✅ Password match result:', isPasswordMatch);

    if (!isPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    // Generate token
    const token = generateToken(user._id);

    console.log('🎉 Login successful for:', user.email);

    // Return user data with token
    res.json({
      success: true,
      token: token,
      user: {
        _id: user._id,
        name: `${user.firstName} ${user.lastName}`,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        specialization: user.specialization,
        department: user.department,
        phoneNumber: user.phoneNumber,
        gender: user.gender,
        isActive: user.isActive,
        avatar: user.avatar,
      },
      message: "Login successful"
    });
  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({ 
      success: false,
      message: "Server error during login" 
    });
  }
};

// Get user profile
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    res.json({
      success: true,
      user: {
        _id: user._id,
        name: `${user.firstName} ${user.lastName}`,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        specialization: user.specialization,
        department: user.department,
        phoneNumber: user.phoneNumber,
        gender: user.gender,
        isActive: user.isActive,
        avatar: user.avatar,
      }
    });
  } catch (error) {
    console.error("❌ Profile error:", error);
    res.status(500).json({
      success: false,
      message: "Server error"
    });
  }
};

// Forgot password (sends reset email - simplified version)
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required"
      });
    }

    // Check if user exists
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    
    if (!user) {
      // For security, don't reveal if email exists or not
      return res.json({
        success: true,
        message: "If the email exists, a password reset link has been sent"
      });
    }

    // In a real application, you would:
    // 1. Generate a reset token
    // 2. Save it to the user document with expiration
    // 3. Send an email with reset link
    
    // For now, we'll just return success
    res.json({
      success: true,
      message: "If the email exists, a password reset link has been sent"
    });

  } catch (error) {
    console.error("❌ Forgot password error:", error);
    res.status(500).json({
      success: false,
      message: "Server error during password reset request"
    });
  }
};

// Update the resetPassword function in authController.js
const resetPassword = async (req, res) => {
  try {
    const { email, currentPassword, newPassword } = req.body;

    console.log('🔄 Password reset request for:', email);

    // Validate input
    if (!email || !currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Email, current password and new password are required"
      });
    }

    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    
    if (!user) {
      console.log('❌ User not found for password reset:', email);
      // For security, don't reveal if email exists
      return res.status(404).json({
        success: false,
        message: "Password reset failed. Please check your credentials."
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Account is deactivated. Please contact administrator."
      });
    }

    // Verify current password
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      console.log('❌ Current password incorrect for:', email);
      return res.status(400).json({
        success: false,
        message: "Current password is incorrect"
      });
    }

    // Validate new password strength
    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 8 characters long"
      });
    }

    // Check if new password is same as current password
    const isSamePassword = await user.comparePassword(newPassword);
    if (isSamePassword) {
      return res.status(400).json({
        success: false,
        message: "New password cannot be the same as current password"
      });
    }

    // Update password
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
};
module.exports = { register, login, getProfile, forgotPassword, resetPassword };