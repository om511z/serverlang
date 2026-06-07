# GlowUp Salon - Backend API

Node.js/Express backend with MongoDB for the GlowUp Salon booking system.

## Features

- ✅ Email OTP verification with Nodemailer
- ✅ MongoDB database for bookings and OTP storage
- ✅ Beautiful HTML email templates
- ✅ Booking confirmation emails
- ✅ Rate limiting for OTP requests
- ✅ RESTful API endpoints

## Prerequisites

- Node.js 18+ installed
- MongoDB installed locally or MongoDB Atlas account
- Gmail account (or other SMTP provider) for sending emails

## Quick Setup

### 1. Install Dependencies

```bash
cd server
npm install
```

### 2. Configure Environment Variables

Copy the example environment file:

```bash
cp .env.example .env
```

Edit `.env` with your settings:

```env
# Server
PORT=5000
NODE_ENV=development

# MongoDB (local)
MONGODB_URI=mongodb://localhost:27017/glowup_salon

# OR MongoDB Atlas
# MONGODB_URI=mongodb+srv://<username>:<password>@cluster.xxxxx.mongodb.net/glowup_salon

# Email (Gmail example)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_FROM="GlowUp Salon" <your-email@gmail.com>

# Frontend URL
FRONTEND_URL=http://localhost:5173
```

### 3. Gmail App Password Setup

For Gmail, you need to create an App Password:

1. Go to [Google Account Settings](https://myaccount.google.com/)
2. Navigate to **Security** → **2-Step Verification** (enable if not already)
3. Go to **App passwords**
4. Select **Mail** and **Other (Custom name)**
5. Name it "GlowUp Salon" and click **Generate**
6. Copy the 16-character password to `EMAIL_PASS` in `.env`

### 4. Start MongoDB

**Local MongoDB:**
```bash
mongod
```

**MongoDB Atlas:** Just ensure your connection string in `.env` is correct.

### 5. Start the Server

```bash
npm start
# or for development with auto-reload:
npm run dev
```

The server will start on `http://localhost:5000`

## API Endpoints

### Health Check
```
GET /api/health
```

### OTP Endpoints

**Send OTP:**
```
POST /api/otp/send
Body: { "email": "user@example.com", "name": "John Doe" }
```

**Verify OTP:**
```
POST /api/otp/verify
Body: { "email": "user@example.com", "otp": "123456" }
```

**Resend OTP:**
```
POST /api/otp/resend
Body: { "email": "user@example.com", "name": "John Doe" }
```

### Booking Endpoints

**Create Booking:**
```
POST /api/booking/create
Body: {
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "+1234567890",
  "service": { "id": "s1", "name": "Haircut", ... },
  "stylist": { "id": "st1", "name": "Emma", ... },
  "date": "2024-12-20",
  "time": "14:00",
  "notes": "Optional notes"
}
```

**Get Booking:**
```
GET /api/booking/:bookingId
```

**Get User Bookings:**
```
GET /api/booking/email/:email
```

**Cancel Booking:**
```
PATCH /api/booking/:bookingId/cancel
```

**Check Availability:**
```
GET /api/booking/availability/:date?stylistId=st1
```

## Database Schema

### OTP Collection
- `email`: User's email address
- `otp`: 6-digit OTP code
- `verified`: Boolean flag
- `attempts`: Number of verification attempts
- `createdAt`: Timestamp (auto-expires after 10 minutes)

### Booking Collection
- `bookingId`: Unique booking ID (e.g., "GU-A1B2C3")
- `customer`: { name, email, phone }
- `service`: { id, name, category, duration, price, icon }
- `stylist`: { id, name, specialty }
- `appointment`: { date, time }
- `notes`: Special requests
- `status`: pending/confirmed/completed/cancelled/no-show
- `emailVerified`: Boolean
- `confirmationEmailSent`: Boolean

## Testing

Use the development mode OTP feature:
- In development mode, the API returns `devOtp` in the response
- This allows testing without actual email delivery

## Troubleshooting

### Email not sending?
1. Check your Gmail App Password is correct
2. Ensure 2FA is enabled on your Google account
3. Check spam/junk folder
4. Try using port 465 with `secure: true`

### MongoDB connection failed?
1. Ensure MongoDB is running: `mongod`
2. Check connection string format
3. Whitelist your IP in MongoDB Atlas

### CORS errors?
Ensure `FRONTEND_URL` in `.env` matches your frontend URL exactly.

## Production Deployment

1. Set `NODE_ENV=production`
2. Use a production MongoDB database
3. Use environment variables for all secrets
4. Consider using services like:
   - SendGrid or Mailgun for email
   - MongoDB Atlas for database
   - Heroku, Railway, or Render for hosting
