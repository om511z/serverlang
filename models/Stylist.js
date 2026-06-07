import mongoose from 'mongoose';

const stylistSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  specialty: { type: String, default: '' },
  image: { type: String, default: '' },
  rating: { type: Number, default: 5.0 },
  experience: { type: String, default: '' },
  active: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
});

const Stylist = mongoose.model('Stylist', stylistSchema);
export default Stylist;
