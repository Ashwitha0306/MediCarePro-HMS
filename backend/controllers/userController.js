// backend/controllers/userController.js
const User = require("../models/User");

// ✅ Get all users with optional filters
exports.getAllUsers = async (req, res) => {
  try {
    const { search = "", role = "", page = 1, limit = 10 } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: "i" } },
        { lastName: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { department: { $regex: search, $options: "i" } },
      ];
    }

    if (role) query.role = role;

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Get users with pagination
    const users = await User.find(query)
      .select("-password")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    // Get total count for pagination
    const totalUsers = await User.countDocuments(query);
    
    // Get role-based counts
    const roleCounts = {
      doctor: await User.countDocuments({ ...query, role: "doctor" }),
      admin: await User.countDocuments({ ...query, role: "admin" }),
      receptionist: await User.countDocuments({ ...query, role: "receptionist" }),
      nurse: await User.countDocuments({ ...query, role: "nurse" }),
      staff: await User.countDocuments({ ...query, role: "staff" }),
    };

    const stats = {
      totalUsers: totalUsers,
      activeUsers: await User.countDocuments({ ...query, isActive: true }),
      inactiveUsers: await User.countDocuments({ ...query, isActive: false }),
      roles: roleCounts
    };

    // Transform users data for frontend
    const transformedUsers = users.map(user => ({
      _id: user._id,
      name: `${user.firstName} ${user.lastName}`,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role,
      department: user.department || "Not assigned",
      phoneNumber: user.phoneNumber || "Not provided",
      gender: user.gender || "Not specified",
      status: user.isActive ? "Active" : "Inactive",
      joinDate: user.createdAt,
      specialization: user.specialization,
      avatar: user.avatar,
      isActive: user.isActive
    }));

    res.json({
      success: true,
      data: {
        users: transformedUsers,
        stats,
        total: totalUsers,
        totalPages: Math.ceil(totalUsers / limitNum),
        currentPage: pageNum,
      },
    });
  } catch (error) {
    console.error("❌ Error in getAllUsers:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// ✅ User statistics
exports.getUserStats = async (req, res) => {
  try {
    const { search = "", role = "" } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: "i" } },
        { lastName: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    if (role) query.role = role;

    const roleCounts = {
      doctor: await User.countDocuments({ ...query, role: "doctor" }),
      admin: await User.countDocuments({ ...query, role: "admin" }),
      receptionist: await User.countDocuments({ ...query, role: "receptionist" }),
      nurse: await User.countDocuments({ ...query, role: "nurse" }),
      staff: await User.countDocuments({ ...query, role: "staff" }),
    };

    const stats = {
      totalUsers: await User.countDocuments(query),
      activeUsers: await User.countDocuments({ ...query, isActive: true }),
      inactiveUsers: await User.countDocuments({ ...query, isActive: false }),
      roles: roleCounts
    };

    res.json({ 
      success: true, 
      data: stats 
    });
  } catch (error) {
    console.error("❌ Error in getUserStats:", error);
    res.status(500).json({ success: false, message: "Failed to fetch stats" });
  }
};

// ✅ Create new user
exports.createUser = async (req, res) => {
  try {
    const { password, ...userData } = req.body;

    // Validate required fields
    if (!password || password.length < 6) {
      return res.status(400).json({ 
        success: false, 
        message: "Password is required and must be at least 6 characters long" 
      });
    }

    const user = new User({ ...userData, password });
    await user.save();
    
    // Return user without password
    const userWithoutPassword = await User.findById(user._id).select("-password");
    
    res.status(201).json({ 
      success: true, 
      data: userWithoutPassword,
      message: "User created successfully"
    });
  } catch (error) {
    console.error("❌ Error creating user:", error);
    if (error.code === 11000) {
      return res.status(400).json({ 
        success: false, 
        message: "Email already exists" 
      });
    }
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        success: false, 
        message: errors.join(', ') 
      });
    }
    res.status(500).json({ 
      success: false, 
      message: "Failed to create user" 
    });
  }
};

// ✅ Update user
exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { password, ...updateData } = req.body;

    // If password is provided but empty, remove it from update data
    if (password === '') {
      delete updateData.password;
    }

    const updated = await User.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true
    }).select("-password");

    if (!updated) {
      return res.status(404).json({ 
        success: false, 
        message: "User not found" 
      });
    }

    res.json({ 
      success: true, 
      data: updated,
      message: "User updated successfully"
    });
  } catch (error) {
    console.error("❌ Error updating user:", error);
    if (error.code === 11000) {
      return res.status(400).json({ 
        success: false, 
        message: "Email already exists" 
      });
    }
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        success: false, 
        message: errors.join(', ') 
      });
    }
    res.status(500).json({ 
      success: false, 
      message: "Failed to update user" 
    });
  }
};

// ✅ Delete user
exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await User.findByIdAndDelete(id);
    
    if (!deleted) {
      return res.status(404).json({ 
        success: false, 
        message: "User not found" 
      });
    }
    
    res.json({ 
      success: true, 
      message: "User deleted successfully" 
    });
  } catch (error) {
    console.error("❌ Error deleting user:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to delete user" 
    });
  }
};

// ✅ Toggle Active/Inactive
exports.toggleUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: "User not found" 
      });
    }

    user.isActive = !user.isActive;
    await user.save();

    const userWithoutPassword = await User.findById(id).select("-password");

    res.json({ 
      success: true, 
      data: userWithoutPassword,
      message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`
    });
  } catch (error) {
    console.error("❌ Error toggling user status:", error);
    res.status(500).json({ 
      success: false, 
      message: "Failed to toggle status" 
    });
  }
};

// ✅ Get user by ID
exports.getUserById = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id).select("-password");

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: "User not found" 
      });
    }

    // Transform user data for frontend
    const transformedUser = {
      _id: user._id,
      name: `${user.firstName} ${user.lastName}`,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role,
      department: user.department || "Not assigned",
      phoneNumber: user.phoneNumber || "Not provided",
      gender: user.gender || "Not specified",
      status: user.isActive ? "Active" : "Inactive",
      joinDate: user.createdAt,
      specialization: user.specialization,
      avatar: user.avatar,
      isActive: user.isActive
    };

    res.json({
      success: true,
      data: transformedUser
    });
  } catch (error) {
    console.error("❌ Error in getUserById:", error);
    res.status(500).json({ 
      success: false, 
      message: "Server Error" 
    });
  }
};