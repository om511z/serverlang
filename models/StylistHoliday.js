import mongoose from 'mongoose';

const stylistHolidaySchema = new mongoose.Schema({
  stylistId: { type: String, required: true },
  stylistName: { type: String, required: true },
  date: { type: Date, required: true },
  reason: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

// Prevent duplicate holidays
stylistHolidaySchema.index({ stylistId: 1, date: 1 }, { unique: true });

const StylistHoliday = mongoose.model('StylistHoliday', stylistHolidaySchema);
export default StylistHoliday;
