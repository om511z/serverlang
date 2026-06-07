import mongoose from 'mongoose';

const otpSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
  },
  otp: {
    type: String,
    required: true,
  },
  verified: {
    type: Boolean,
    default: false,
  },
  attempts: {
    type: Number,
    default: 0,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    expires: 600, // Auto-delete after 10 minutes (TTL index)
  },
});

// Index for faster queries
otpSchema.index({ email: 1, createdAt: -1 });

// Static method to generate OTP
otpSchema.statics.generateOTP = function() {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Method to check if OTP is expired
otpSchema.methods.isExpired = function() {
  const expiryMinutes = parseInt(process.env.OTP_EXPIRY_MINUTES) || 10;
  const expiryTime = new Date(this.createdAt.getTime() + expiryMinutes * 60000);
  return new Date() > expiryTime;
};

// Method to verify OTP
otpSchema.methods.verifyOTP = async function(inputOTP) {
  if (this.isExpired()) {
    return { success: false, message: 'OTP has expired. Please request a new one.' };
  }
  
  if (this.attempts >= 5) {
    return { success: false, message: 'Too many attempts. Please request a new OTP.' };
  }
  
  this.attempts += 1;
  
  if (this.otp !== inputOTP) {
    await this.save();
    return { success: false, message: 'Invalid OTP. Please try again.' };
  }
  
  this.verified = true;
  await this.save();
  return { success: true, message: 'Email verified successfully!' };
};

const OTP = mongoose.model('OTP', otpSchema);

export default OTP;
