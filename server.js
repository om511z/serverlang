import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import otpRoutes from './routes/otp.js';
import bookingRoutes from './routes/booking.js';
import adminRoutes from './routes/admin.js';
import { verifyEmailConfig } from './services/emailService.js';
import { seedDatabase } from './config/seed.js';

dotenv.config();

const app = express();

// ── CORS — allow multiple frontend origins ──
const allowedOrigins = [
  process.env.FRONTEND_URL,
  process.env.ADMIN_URL,
  'http://localhost:5173',
  'http://localhost:5174',
].filter(Boolean);

app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowedOrigins.some(o => origin.startsWith(o))) return cb(null, true);
    cb(null, true); // allow all in production for now; tighten later
  },
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'GlowUp Salon API is running', timestamp: new Date().toISOString() });
});

// API Routes
app.use('/api/otp', otpRoutes);
app.use('/api/booking', bookingRoutes);
app.use('/api/admin', adminRoutes);

// 404
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'API endpoint not found' });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Server Error:', err);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

// Start
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    await seedDatabase();
    await verifyEmailConfig();
    app.listen(PORT, () => {
      console.log(`\n✨ GlowUp Salon API running on port ${PORT}\n`);
      console.log('   Routes:');
      console.log('   ├── /api/otp/*');
      console.log('   ├── /api/booking/*');
      console.log('   └── /api/admin/*\n');
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
