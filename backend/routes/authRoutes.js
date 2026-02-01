const express = require("express");
const { register, login, getProfile, resetPassword, forgotPassword } = require("../controllers/authController");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Register user
router.post("/register", register);

// Login user
router.post("/login", login);

// Get user profile
router.get("/profile", authMiddleware, getProfile);

// Password reset routes - ADD THESE
router.post("/forgot-password", forgotPassword);
router.put("/reset-password", resetPassword);
router.post("/reset-password", resetPassword); // Support both PUT and POST

// Token verification
router.get('/verify', authMiddleware, (req, res) => {
  res.json({
    success: true,
    user: req.user,
    message: 'Token is valid'
  });
});

module.exports = router;