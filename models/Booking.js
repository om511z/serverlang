import mongoose from 'mongoose';

const serviceItemSchema = new mongoose.Schema({
  id: String,
  name: { type: String, required: true },
  category: String,
  duration: Number,
  price: { type: Number, required: true },
  icon: String,
}, { _id: false });

const bookingSchema = new mongoose.Schema({
  bookingId: {
    type: String,
    required: true,
    unique: true,
  },
  customer: {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
  },
  services: {
    type: [serviceItemSchema],
    validate: [arr => arr.length > 0, 'At least one service is required'],
  },
  stylist: {
    id: String,
    name: { type: String, required: true },
    specialty: String,
  },
  appointment: {
    date: { type: Date, required: true },
    time: { type: String, required: true },
  },
  notes: { type: String, default: '' },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'completed', 'cancelled', 'no-show'],
    default: 'confirmed',
  },
  emailVerified: { type: Boolean, default: false },
  confirmationEmailSent: { type: Boolean, default: false },
  reminderEmailSent: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

bookingSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

bookingSchema.index({ 'customer.email': 1 });
bookingSchema.index({ 'appointment.date': 1 });
bookingSchema.index({ status: 1 });
bookingSchema.index({ bookingId: 1 });

bookingSchema.statics.generateBookingId = function() {
  const prefix = 'GU';
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${timestamp.slice(-4)}${random}`;
};

// Virtuals
bookingSchema.virtual('totalDuration').get(function() {
  return this.services.reduce((sum, s) => sum + (s.duration || 0), 0);
});

bookingSchema.virtual('totalPrice').get(function() {
  return this.services.reduce((sum, s) => sum + (s.price || 0), 0);
});

bookingSchema.virtual('formattedDate').get(function() {
  return this.appointment.date.toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });
});

bookingSchema.virtual('formattedTime').get(function() {
  const [h, m] = this.appointment.time.split(':').map(Number);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${m.toString().padStart(2, '0')} ${ampm}`;
});

bookingSchema.set('toJSON', { virtuals: true });
bookingSchema.set('toObject', { virtuals: true });

const Booking = mongoose.model('Booking', bookingSchema);
export default Booking;
