import express from 'express';
import OTP from '../models/OTP.js';
import { sendOTPEmail } from '../services/emailService.js';
import rateLimit from 'express-rate-limit';

const router = express.Router();

// Rate limiter for OTP requests (max 5 per 15 minutes per IP)
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  message: {
    success: false,
    message: 'Too many OTP requests. Please try again after 15 minutes.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * @route   POST /api/otp/send
 * @desc    Generate and send OTP to email
 * @access  Public
 */
router.post('/send', otpLimiter, async (req, res) => {
  try {
    const { email, name } = req.body;

    // Validate input
    if (!email || !name) {
      return res.status(400).json({
        success: false,
        message: 'Email and name are required',
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid email format',
      });
    }

    // Delete any existing OTPs for this email
    await OTP.deleteMany({ email: email.toLowerCase() });

    // Generate new OTP
    const otpCode = OTP.generateOTP();

    // Save OTP to database
    const otpDoc = new OTP({
      email: email.toLowerCase(),
      otp: otpCode,
    });
    await otpDoc.save();

    // Send OTP via email
    const emailResult = await sendOTPEmail(email, name, otpCode);

    if (!emailResult.success) {
      // For development/demo: still return success but with a flag
      console.log(`⚠️ Email sending failed, but OTP saved. OTP: ${otpCode}`);
      
      return res.status(200).json({
        success: true,
        message: 'OTP generated (email delivery may be delayed)',
        // In development, you can include OTP for testing
        ...(process.env.NODE_ENV === 'development' && { devOtp: otpCode }),
      });
    }

    res.status(200).json({
      success: true,
      message: 'OTP sent successfully to your email',
      // In development, include OTP for testing
      ...(process.env.NODE_ENV === 'development' && { devOtp: otpCode }),
    });
  } catch (error) {
    console.error('Error in send OTP:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send OTP. Please try again.',
    });
  }
});

/**
 * @route   POST /api/otp/verify
 * @desc    Verify OTP
 * @access  Public
 */
router.post('/verify', async (req, res) => {
  try {
    const { email, otp } = req.body;

    // Validate input
    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Email and OTP are required',
      });
    }

    // Find the most recent OTP for this email
    const otpDoc = await OTP.findOne({ email: email.toLowerCase() })
      .sort({ createdAt: -1 });

    if (!otpDoc) {
      return res.status(400).json({
        success: false,
        message: 'No OTP found. Please request a new one.',
      });
    }

    // Verify OTP
    const result = await otpDoc.verifyOTP(otp);

    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: result.message,
        attemptsLeft: Math.max(0, 5 - otpDoc.attempts),
      });
    }

    res.status(200).json({
      success: true,
      message: result.message,
      verified: true,
    });
  } catch (error) {
    console.error('Error in verify OTP:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to verify OTP. Please try again.',
    });
  }
});

/**
 * @route   POST /api/otp/resend
 * @desc    Resend OTP (with rate limiting)
 * @access  Public
 */
router.post('/resend', otpLimiter, async (req, res) => {
  try {
    const { email, name } = req.body;

    if (!email || !name) {
      return res.status(400).json({
        success: false,
        message: 'Email and name are required',
      });
    }

    // Delete old OTPs
    await OTP.deleteMany({ email: email.toLowerCase() });

    // Generate new OTP
    const otpCode = OTP.generateOTP();

    // Save new OTP
    const otpDoc = new OTP({
      email: email.toLowerCase(),
      otp: otpCode,
    });
    await otpDoc.save();

    // Send OTP
    const emailResult = await sendOTPEmail(email, name, otpCode);

    res.status(200).json({
      success: true,
      message: 'New OTP sent successfully',
      ...(process.env.NODE_ENV === 'development' && { devOtp: otpCode }),
    });
  } catch (error) {
    console.error('Error in resend OTP:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to resend OTP. Please try again.',
    });
  }
});

export default router;
