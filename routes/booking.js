import express from 'express';
import Booking from '../models/Booking.js';
import OTP from '../models/OTP.js';
import StylistHoliday from '../models/StylistHoliday.js';
import { sendConfirmationEmail } from '../services/emailService.js';
import ServiceModel from '../models/Service.js';
import StylistModel from '../models/Stylist.js';

const router = express.Router();

/**
 * GET /api/booking/services — public list of active services
 */
router.get('/services', async (req, res) => {
  try {
    const services = await ServiceModel.find({ active: true }).sort({ createdAt: 1 });
    res.json({ success: true, data: services.map(s => ({ id: s._id.toString(), name: s.name, category: s.category, duration: s.duration, price: s.price, description: s.description, icon: s.icon })) });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

/**
 * GET /api/booking/stylists — public list of active stylists
 */
router.get('/stylists', async (req, res) => {
  try {
    const stylists = await StylistModel.find({ active: true }).sort({ createdAt: 1 });
    res.json({ success: true, data: stylists.map(s => ({ id: s._id.toString(), name: s.name, specialty: s.specialty, image: s.image, rating: s.rating, experience: s.experience })) });
  } catch (e) { res.status(500).json({ success: false, message: e.message }); }
});

/**
 * GET /api/booking/stylist-holidays/:stylistId — public holiday dates for selected stylist
 */
router.get('/stylist-holidays/:stylistId', async (req, res) => {
  try {
    const { stylistId } = req.params;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const holidays = await StylistHoliday.find({
      stylistId,
      date: { $gte: today },
    }).sort({ date: 1 });

    res.json({
      success: true,
      data: holidays.map(h => ({
        id: h._id.toString(),
        date: new Date(h.date).toISOString().split('T')[0],
        reason: h.reason || '',
        stylistId: h.stylistId,
        stylistName: h.stylistName,
      })),
    });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

/**
 * @route   POST /api/booking/create
 * @desc    Create a new booking
 * @access  Public
 */
router.post('/create', async (req, res) => {
  try {
    const { name, email, phone, services, stylist, date, time, notes } = req.body;

    // Validate required fields
    if (!name || !email || !phone || !services || !Array.isArray(services) || services.length === 0 || !stylist || !date || !time) {
      return res.status(400).json({
        success: false,
        message: 'All required fields must be provided (at least one service)',
      });
    }

    // Check if email was verified
    const verifiedOTP = await OTP.findOne({
      email: email.toLowerCase(),
      verified: true,
    }).sort({ createdAt: -1 });

    const emailVerified = !!verifiedOTP;

    // Generate unique booking ID
    const bookingId = Booking.generateBookingId();

    // Create booking
    const booking = new Booking({
      bookingId,
      customer: {
        name,
        email: email.toLowerCase(),
        phone,
      },
      services: services.map(s => ({
        id: s.id,
        name: s.name,
        category: s.category,
        duration: s.duration,
        price: s.price,
        icon: s.icon,
      })),
      stylist: {
        id: stylist.id,
        name: stylist.name,
        specialty: stylist.specialty,
      },
      appointment: {
        date: new Date(date),
        time,
      },
      notes: notes || '',
      emailVerified,
      status: 'confirmed',
    });

    await booking.save();

    // Send confirmation email
    const emailResult = await sendConfirmationEmail(booking);

    if (emailResult.success) {
      booking.confirmationEmailSent = true;
      await booking.save();
    }




    // Clean up verified OTP
    if (verifiedOTP) {
      await OTP.deleteMany({ email: email.toLowerCase() });
    }

    res.status(201).json({
      success: true,
      message: 'Booking created successfully',
      data: {
        bookingId: booking.bookingId,
        services: booking.services.map(s => s.name),
        stylist: booking.stylist.name,
        date: booking.formattedDate,
        time: booking.formattedTime,
        totalPrice: booking.totalPrice,
        totalDuration: booking.totalDuration,
        confirmationEmailSent: booking.confirmationEmailSent,
      },
    });
  } catch (error) {
    console.error('Error creating booking:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create booking. Please try again.',
    });
  }
});

/**
 * @route   GET /api/booking/:bookingId
 * @desc    Get booking details by booking ID
 * @access  Public
 */
router.get('/:bookingId', async (req, res) => {
  try {
    const { bookingId } = req.params;

    const booking = await Booking.findOne({ bookingId: bookingId.toUpperCase() });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found',
      });
    }

    res.status(200).json({
      success: true,
      data: {
        bookingId: booking.bookingId,
        customer: {
          name: booking.customer.name,
          email: booking.customer.email,
          phone: booking.customer.phone,
        },
        services: booking.services,
        stylist: booking.stylist,
        appointment: {
          date: booking.formattedDate,
          time: booking.formattedTime,
          rawDate: booking.appointment.date,
          rawTime: booking.appointment.time,
        },
        notes: booking.notes,
        status: booking.status,
        createdAt: booking.createdAt,
      },
    });
  } catch (error) {
    console.error('Error fetching booking:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch booking details.',
    });
  }
});

/**
 * @route   GET /api/booking/email/:email
 * @desc    Get all bookings for an email
 * @access  Public
 */
router.get('/email/:email', async (req, res) => {
  try {
    const { email } = req.params;

    const bookings = await Booking.find({ 'customer.email': email.toLowerCase() })
      .sort({ createdAt: -1 })
      .limit(10);

    res.status(200).json({
      success: true,
      count: bookings.length,
      data: bookings.map((b) => ({
        bookingId: b.bookingId,
        services: b.services.map(s => s.name),
        stylist: b.stylist.name,
        date: b.formattedDate,
        time: b.formattedTime,
        status: b.status,
        totalPrice: b.totalPrice,
        totalDuration: b.totalDuration,
      })),
    });
  } catch (error) {
    console.error('Error fetching bookings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch bookings.',
    });
  }
});

/**
 * @route   PATCH /api/booking/:bookingId/cancel
 * @desc    Cancel a booking
 * @access  Public
 */
router.patch('/:bookingId/cancel', async (req, res) => {
  try {
    const { bookingId } = req.params;

    const booking = await Booking.findOne({ bookingId: bookingId.toUpperCase() });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found',
      });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Booking is already cancelled',
      });
    }

    if (booking.status === 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel a completed booking',
      });
    }

    booking.status = 'cancelled';
    await booking.save();

    res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully',
      data: {
        bookingId: booking.bookingId,
        status: booking.status,
      },
    });
  } catch (error) {
    console.error('Error cancelling booking:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to cancel booking.',
    });
  }
});

/**
 * @route   GET /api/booking/availability/:date
 * @desc    Get available time slots for a date (considers service duration and past times)
 * @access  Public
 */
router.get('/availability/:date', async (req, res) => {
  try {
    const { date } = req.params;
    const { stylistId, duration, clientDate, clientTime } = req.query;
    const serviceDuration = parseInt(duration) || 30;

    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);

    // ── Check if stylist is on holiday ──
    if (stylistId) {
      const holiday = await StylistHoliday.findOne({
        stylistId,
        date: { $gte: startOfDay, $lt: new Date(startOfDay.getTime() + 86400000) },
      });
      if (holiday) {
        return res.json({
          success: true,
          date,
          stylistOnHoliday: true,
          holidayReason: holiday.reason || '',
          slots: [],
          bookedCount: 0,
        });
      }
    }

    // Get all bookings for this date

    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const query = {
      'appointment.date': { $gte: startOfDay, $lte: endOfDay },
      status: { $nin: ['cancelled'] },
    };

    if (stylistId) {
      query['stylist.id'] = stylistId;
    }

    const bookings = await Booking.find(query);

    // Create a set of occupied 15-minute slots considering service duration
    const occupiedSlots = new Set();
    
    bookings.forEach((booking) => {
      const [bookHour, bookMin] = booking.appointment.time.split(':').map(Number);
      // Sum duration of all services in this booking
      const bookingDuration = booking.services.reduce((sum, s) => sum + (s.duration || 0), 0);
      
      // Mark all 15-min slots occupied by this booking
      let currentHour = bookHour;
      let currentMin = bookMin;
      let minutesLeft = bookingDuration;
      
      while (minutesLeft > 0) {
        const timeStr = `${currentHour.toString().padStart(2, '0')}:${currentMin.toString().padStart(2, '0')}`;
        occupiedSlots.add(timeStr);
        
        currentMin += 15;
        if (currentMin >= 60) {
          currentHour += 1;
          currentMin -= 60;
        }
        minutesLeft -= 15;
      }
    });

    // Use client's local date/time to determine past slots (server may be in UTC)
    const isToday = clientDate ? (clientDate === date) : false;
    let clientHour = 0, clientMin = 0;
    if (isToday && clientTime) {
      [clientHour, clientMin] = clientTime.split(':').map(Number);
    }

    // Generate all time slots (9 AM to 7 PM, every 15 min)
    const allSlots = [];
    
    for (let hour = 9; hour <= 19; hour++) {
      for (let min = 0; min < 60; min += 15) {
        if (hour === 19 && min > 0) break;
        const timeStr = `${hour.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`;
        
        // Check if slot is in past for today (using client's local time)
        let isPast = false;
        if (isToday) {
          isPast = hour < clientHour || (hour === clientHour && min <= clientMin);
        }

        // Check if this slot and full service duration fit without conflicts
        let canFit = true;
        if (!isPast) {
          let checkHour = hour;
          let checkMin = min;
          let durationLeft = serviceDuration;
          
          while (durationLeft > 0) {
            const checkTimeStr = `${checkHour.toString().padStart(2, '0')}:${checkMin.toString().padStart(2, '0')}`;
            
            if (occupiedSlots.has(checkTimeStr)) {
              canFit = false;
              break;
            }
            
            checkMin += 15;
            if (checkMin >= 60) {
              checkHour += 1;
              checkMin -= 60;
            }
            durationLeft -= 15;
          }
        }

        allSlots.push({
          time: timeStr,
          available: !isPast && canFit,
        });
      }
    }

    res.status(200).json({
      success: true,
      date,
      slots: allSlots,
      bookedCount: bookings.length,
    });
  } catch (error) {
    console.error('Error fetching availability:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch availability.',
    });
  }
});

export default router;
