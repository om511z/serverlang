import express from 'express';
import Booking from '../models/Booking.js';
import StylistHoliday from '../models/StylistHoliday.js';
import ServiceModel from '../models/Service.js';
import StylistModel from '../models/Stylist.js';
import { sendCancellationEmail } from '../services/emailService.js';

const router = express.Router();

/**
 * GET /api/admin/stats
 */
router.get('/stats', async (req, res) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(startOfToday.getTime() + 86400000);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfWeek = new Date(startOfToday);
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());

    const [
      totalBookings,
      todayBookings,
      weekBookings,
      monthBookings,
      confirmedToday,
      cancelledTotal,
      completedTotal,
    ] = await Promise.all([
      Booking.countDocuments(),
      Booking.countDocuments({ 'appointment.date': { $gte: startOfToday, $lt: endOfToday } }),
      Booking.countDocuments({ 'appointment.date': { $gte: startOfWeek } }),
      Booking.countDocuments({ 'appointment.date': { $gte: startOfMonth } }),
      Booking.countDocuments({ 'appointment.date': { $gte: startOfToday, $lt: endOfToday }, status: 'confirmed' }),
      Booking.countDocuments({ status: 'cancelled' }),
      Booking.countDocuments({ status: 'completed' }),
    ]);

    const revenueAgg = await Booking.aggregate([
      { $match: { status: { $nin: ['cancelled'] } } },
      { $unwind: '$services' },
      { $group: { _id: null, total: { $sum: '$services.price' } } },
    ]);
    const totalRevenue = revenueAgg[0]?.total || 0;

    const monthRevenueAgg = await Booking.aggregate([
      { $match: { 'appointment.date': { $gte: startOfMonth }, status: { $nin: ['cancelled'] } } },
      { $unwind: '$services' },
      { $group: { _id: null, total: { $sum: '$services.price' } } },
    ]);
    const monthRevenue = monthRevenueAgg[0]?.total || 0;

    const todayRevenueAgg = await Booking.aggregate([
      { $match: { 'appointment.date': { $gte: startOfToday, $lt: endOfToday }, status: { $nin: ['cancelled'] } } },
      { $unwind: '$services' },
      { $group: { _id: null, total: { $sum: '$services.price' } } },
    ]);
    const todayRevenue = todayRevenueAgg[0]?.total || 0;

    const popularServices = await Booking.aggregate([
      { $match: { status: { $nin: ['cancelled'] } } },
      { $unwind: '$services' },
      { $group: { _id: '$services.name', count: { $sum: 1 }, icon: { $first: '$services.icon' } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]);

    res.json({
      success: true,
      data: {
        totalBookings, todayBookings, weekBookings, monthBookings,
        confirmedToday, cancelledTotal, completedTotal,
        totalRevenue, monthRevenue, todayRevenue, popularServices,
      },
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch stats' });
  }
});

/**
 * GET /api/admin/bookings
 */
router.get('/bookings', async (req, res) => {
  try {
    const { page = 1, limit = 20, status, search, date } = req.query;
    const query = {};

    if (status && status !== 'all') query.status = status;
    if (date) {
      const d = new Date(date);
      d.setHours(0, 0, 0, 0);
      const next = new Date(d.getTime() + 86400000);
      query['appointment.date'] = { $gte: d, $lt: next };
    }
    if (search) {
      query.$or = [
        { 'customer.name': { $regex: search, $options: 'i' } },
        { 'customer.email': { $regex: search, $options: 'i' } },
        { 'customer.phone': { $regex: search, $options: 'i' } },
        { bookingId: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [bookings, total] = await Promise.all([
      Booking.find(query).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
      Booking.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: bookings,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
    });
  } catch (error) {
    console.error('Admin bookings error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch bookings' });
  }
});

/**
 * GET /api/admin/bookings/today
 */
router.get('/bookings/today', async (req, res) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(startOfToday.getTime() + 86400000);

    const bookings = await Booking.find({
      'appointment.date': { $gte: startOfToday, $lt: endOfToday },
    }).sort({ 'appointment.time': 1 });

    res.json({ success: true, data: bookings, count: bookings.length });
  } catch (error) {
    console.error('Admin today bookings error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch today bookings' });
  }
});

/**
 * PATCH /api/admin/bookings/:bookingId/status
 */
router.patch('/bookings/:bookingId/status', async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { status } = req.body;

    if (!['confirmed', 'completed', 'cancelled', 'no-show'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const booking = await Booking.findOneAndUpdate(
      { bookingId: bookingId.toUpperCase() },
      { status },
      { new: true }
    );

    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });

    // Send cancellation notifications immediately when admin cancels
    if (status === 'cancelled') {
      const emailResult = await sendCancellationEmail(booking);
      console.log(`📧 Cancellation email for ${booking.bookingId}: ${emailResult.success ? 'sent' : 'failed'}`);
    }

    res.json({ success: true, data: booking });
  } catch (error) {
    console.error('Admin status update error:', error);
    res.status(500).json({ success: false, message: 'Failed to update status' });
  }
});

/**
 * DELETE /api/admin/bookings/:bookingId
 */
router.delete('/bookings/:bookingId', async (req, res) => {
  try {
    const { bookingId } = req.params;
    const booking = await Booking.findOneAndDelete({ bookingId: bookingId.toUpperCase() });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    res.json({ success: true, message: 'Booking deleted' });
  } catch (error) {
    console.error('Admin delete error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete booking' });
  }
});

// ═══════════════════════════════════════
//  STYLIST HOLIDAYS
// ═══════════════════════════════════════

/**
 * POST /api/admin/holidays
 * Body: { stylistId, stylistName, dates: ["2025-06-10","2025-06-11"], reason }
 */
router.post('/holidays', async (req, res) => {
  try {
    const { stylistId, stylistName, dates, reason } = req.body;
    if (!stylistId || !stylistName || !dates || !Array.isArray(dates) || dates.length === 0) {
      return res.status(400).json({ success: false, message: 'stylistId, stylistName and dates[] are required' });
    }

    const docs = dates.map(d => ({
      stylistId,
      stylistName,
      date: new Date(d),
      reason: reason || '',
    }));

    // insertMany with ordered:false to skip duplicates
    await StylistHoliday.insertMany(docs, { ordered: false }).catch(() => {});

    res.json({ success: true, message: `${dates.length} holiday(s) added for ${stylistName}` });
  } catch (error) {
    console.error('Add holiday error:', error);
    res.status(500).json({ success: false, message: 'Failed to add holidays' });
  }
});

/**
 * GET /api/admin/holidays?stylistId=st1
 */
router.get('/holidays', async (req, res) => {
  try {
    const query = {};
    if (req.query.stylistId) query.stylistId = req.query.stylistId;

    // Only return future + today holidays
    query.date = { $gte: new Date(new Date().toISOString().split('T')[0]) };

    const holidays = await StylistHoliday.find(query).sort({ date: 1 });
    res.json({ success: true, data: holidays });
  } catch (error) {
    console.error('Get holidays error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch holidays' });
  }
});

/**
 * DELETE /api/admin/holidays/:id
 */
router.delete('/holidays/:id', async (req, res) => {
  try {
    await StylistHoliday.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Holiday removed' });
  } catch (error) {
    console.error('Delete holiday error:', error);
    res.status(500).json({ success: false, message: 'Failed to remove holiday' });
  }
});

// ═══════════════════════════════════════
//  SERVICES CRUD
// ═══════════════════════════════════════

router.get('/services', async (req, res) => {
  try {
    const services = await ServiceModel.find().sort({ createdAt: 1 });
    res.json({ success: true, data: services });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

router.post('/services', async (req, res) => {
  try {
    const svc = new ServiceModel(req.body);
    await svc.save();
    res.status(201).json({ success: true, data: svc });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

router.put('/services/:id', async (req, res) => {
  try {
    const svc = await ServiceModel.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!svc) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, data: svc });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

router.delete('/services/:id', async (req, res) => {
  try {
    await ServiceModel.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Service deleted' });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

// ═══════════════════════════════════════
//  STYLISTS CRUD
// ═══════════════════════════════════════

router.get('/stylists', async (req, res) => {
  try {
    const stylists = await StylistModel.find().sort({ createdAt: 1 });
    res.json({ success: true, data: stylists });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

router.post('/stylists', async (req, res) => {
  try {
    const sty = new StylistModel(req.body);
    await sty.save();
    res.status(201).json({ success: true, data: sty });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

router.put('/stylists/:id', async (req, res) => {
  try {
    const sty = await StylistModel.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!sty) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, data: sty });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

router.delete('/stylists/:id', async (req, res) => {
  try {
    await StylistModel.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Stylist deleted' });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

export default router;
