
const express = require("express");

const authController = require("../controllers/authController");
const authMiddleware = require("../middleware/authMiddleware");
const { multerMiddleware } = require("../config/cloudinaryConfig");

const router = express.Router();

// Send OTP
router.post("/send-otp", authController.sendOpt);

// Verify OTP
router.post("/verify-otp", authController.verifyOtp);

// Update user profile
router.put(
    "/update-profile",
    authMiddleware,
    multerMiddleware,
    authController.updateProfile
);

// Logout
router.get("/logout", authMiddleware, authController.logout);

// Check authentication
router.get(
    "/check-auth",
    authMiddleware,
    authController.checkAuthenticated
);

// Get all users
router.get(
    "/users",
    authMiddleware,
    authController.getAllUsers
);

module.exports = router;
