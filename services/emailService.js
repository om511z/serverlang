/**
 * Brevo (formerly Sendinblue) — FREE 300 emails/day
 * Sign up: https://app.brevo.com → Settings → SMTP & API → API Keys
 * Set BREVO_API_KEY in .env
 */

const sendEmail = async (to, subject, html, text) => {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) throw new Error('BREVO_API_KEY is not set');

  const senderEmail = process.env.EMAIL_FROM_ADDRESS || 'noreply@glowupsalon.com';
  const senderName = process.env.EMAIL_FROM_NAME || 'GlowUp Salon';

  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': apiKey,
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    body: JSON.stringify({
      sender: { name: senderName, email: senderEmail },
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
  });

  const data = await res.json();
  if (!res.ok) throw new Error(data.message || JSON.stringify(data));
  return { messageId: data.messageId || data.messageIds?.[0] || 'sent' };
};

// ── Mobile-responsive email wrapper ──
const emailWrap = (headerBg, headerIcon, headerTitle, headerSub, bodyContent) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    @media only screen and (max-width: 480px) {
      .email-container { padding: 16px 8px !important; }
      .email-header { padding: 24px 16px !important; border-radius: 12px 12px 0 0 !important; }
      .email-header h1 { font-size: 22px !important; }
      .email-body { padding: 20px 16px !important; }
      .email-body h2 { font-size: 20px !important; }
      .otp-box { padding: 20px 10px !important; }
      .otp-code { font-size: 28px !important; letter-spacing: 4px !important; }
      .info-box { padding: 14px !important; }
      .cta-btn { padding: 12px 24px !important; font-size: 13px !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;background-color:#f8f9fa;-webkit-text-size-adjust:100%;">
  <div class="email-container" style="max-width:600px;width:100%;margin:0 auto;padding:24px 12px;">
    <div class="email-header" style="background:${headerBg};border-radius:16px 16px 0 0;padding:32px 24px;text-align:center;">
      <div style="font-size:40px;margin:0 0 12px 0;">${headerIcon}</div>
      <h1 style="color:white;margin:0;font-size:24px;">${headerTitle}</h1>
      <p style="color:rgba(255,255,255,0.9);margin:8px 0 0 0;font-size:13px;">${headerSub}</p>
    </div>
    <div class="email-body" style="background:white;padding:28px 24px;border-radius:0 0 16px 16px;box-shadow:0 4px 20px rgba(0,0,0,0.08);">
      ${bodyContent}
    </div>
    <div style="text-align:center;padding:20px 12px;">
      <p style="color:#9ca3af;font-size:11px;margin:0;line-height:1.6;">
        © 2026 GlowUp Salon. All rights reserved.<br>
        123 Beauty Lane, Downtown • (555) 123-4567
      </p>
    </div>
  </div>
</body>
</html>`;

// ── Email templates ──
const getOTPEmailTemplate = (name, otp) => {
  const body = `
    <h2 style="color:#1f2937;margin:0 0 16px 0;font-size:22px;">Hi ${name}! 👋</h2>
    <p style="color:#4b5563;font-size:15px;line-height:1.6;margin:0 0 24px 0;">
      Please use the verification code below to complete your booking:
    </p>
    <div class="otp-box" style="background:linear-gradient(135deg,#fef3c7,#fde68a);border-radius:12px;padding:24px;text-align:center;margin:0 0 24px 0;">
      <p style="color:#92400e;font-size:12px;margin:0 0 8px 0;text-transform:uppercase;letter-spacing:2px;">Verification Code</p>
      <div class="otp-code" style="font-size:36px;font-weight:bold;letter-spacing:6px;color:#d97706;font-family:'Courier New',monospace;">
        ${otp}
      </div>
    </div>
    <p style="color:#6b7280;font-size:13px;line-height:1.6;margin:0 0 16px 0;">
      ⏰ This code will expire in <strong>10 minutes</strong>.
    </p>
    <p style="color:#9ca3af;font-size:12px;line-height:1.6;margin:0;">
      If you didn't request this code, please ignore this email.
    </p>`;

  return {
    subject: '🔐 Your GlowUp Salon Verification Code',
    html: emailWrap(
      'linear-gradient(135deg,#f59e0b,#ea580c)', '✨', 'GlowUp Salon', 'Your Beauty Destination',
      body
    ),
    text: `Hi ${name}!\n\nYour GlowUp Salon verification code is: ${otp}\n\nThis code will expire in 10 minutes.\n\nIf you didn't request this code, please ignore this email.\n\n- GlowUp Salon Team`,
  };
};

const getConfirmationEmailTemplate = (booking) => {
  const formattedDate = new Date(booking.appointment.date).toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });
  const [h, m] = booking.appointment.time.split(':').map(Number);
  const formattedTime = `${h % 12 || 12}:${m.toString().padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
  const totalDuration = booking.services.reduce((sum, s) => sum + (s.duration || 0), 0);
  const totalPrice = booking.services.reduce((sum, s) => sum + (s.price || 0), 0);
  const serviceNames = booking.services.map(s => s.name).join(', ');

  const body = `
    <div class="info-box" style="background:#f0fdf4;border:2px solid #bbf7d0;border-radius:12px;padding:16px;margin:0 0 20px 0;text-align:center;">
      <p style="color:#166534;font-size:11px;margin:0 0 4px 0;text-transform:uppercase;letter-spacing:1px;">Booking ID</p>
      <p style="color:#15803d;font-size:20px;font-weight:bold;margin:0;font-family:'Courier New',monospace;">${booking.bookingId}</p>
    </div>
    <h2 style="color:#1f2937;margin:0 0 16px 0;font-size:20px;">Hi ${booking.customer.name}! 👋</h2>
    <p style="color:#4b5563;font-size:14px;line-height:1.6;margin:0 0 20px 0;">Your appointment is confirmed! Here are the details:</p>
    <div class="info-box" style="background:#fffbeb;border-radius:12px;padding:16px;margin:0 0 20px 0;">
      <p style="color:#92400e;font-size:11px;margin:0 0 8px 0;text-transform:uppercase;">Services (${booking.services.length})</p>
      ${booking.services.map(s => `<div style="color:#1f2937;font-size:13px;font-weight:600;padding:3px 0;">${s.icon || '✨'} ${s.name} — <span style="color:#d97706;">₹${s.price.toLocaleString('en-IN')}</span> (${s.duration}m)</div>`).join('')}
      <div style="border-top:1px solid #fde68a;margin-top:10px;padding-top:10px;">
        <div style="font-size:13px;padding:3px 0;"><span style="color:#6b7280;">Stylist:</span> <strong>${booking.stylist.name}</strong></div>
        <div style="font-size:13px;padding:3px 0;"><span style="color:#6b7280;">Date:</span> <strong>📅 ${formattedDate}</strong></div>
        <div style="font-size:13px;padding:3px 0;"><span style="color:#6b7280;">Time:</span> <strong>🕐 ${formattedTime}</strong></div>
        <div style="font-size:13px;padding:3px 0;"><span style="color:#6b7280;">Duration:</span> <strong>${totalDuration} min</strong></div>
      </div>
      <div style="border-top:1px solid #fde68a;margin-top:10px;padding-top:10px;text-align:center;">
        <span style="color:#d97706;font-size:22px;font-weight:bold;">₹${totalPrice.toLocaleString('en-IN')}</span>
      </div>
    </div>
    ${booking.notes ? `<div class="info-box" style="background:#f3f4f6;border-radius:12px;padding:14px;margin:0 0 20px 0;"><p style="color:#6b7280;font-size:11px;margin:0 0 4px 0;text-transform:uppercase;">Notes</p><p style="color:#1f2937;font-size:13px;margin:0;">${booking.notes}</p></div>` : ''}
    <div class="info-box" style="background:#eff6ff;border-radius:12px;padding:14px;margin:0 0 20px 0;">
      <p style="color:#1e40af;font-size:13px;margin:0;line-height:1.6;"><strong>📍 GlowUp Salon</strong><br>123 Beauty Lane, Downtown<br>📞 (555) 123-4567</p>
    </div>
    <div class="info-box" style="background:#fef2f2;border-radius:12px;padding:14px;margin:0 0 16px 0;">
      <p style="color:#dc2626;font-size:12px;font-weight:600;margin:0 0 6px 0;">⚠️ Important</p>
      <p style="color:#7f1d1d;font-size:12px;margin:0;line-height:1.7;">• Arrive 10 min early<br>• Cancel 24 hrs in advance<br>• Bring this email</p>
    </div>`;

  return {
    subject: `✅ Booking Confirmed - ${serviceNames} | GlowUp Salon`,
    html: emailWrap(
      'linear-gradient(135deg,#10b981,#059669)', '✓', 'Booking Confirmed!', 'Your appointment is all set 🎉',
      body
    ),
    text: `
Booking Confirmed! 🎉

Hi ${booking.customer.name}!

Your appointment at GlowUp Salon has been confirmed.

BOOKING DETAILS
---------------
Booking ID: ${booking.bookingId}
Services: ${booking.services.map(s => `${s.name} (Rs.${s.price.toLocaleString('en-IN')}, ${s.duration} min)`).join(' | ')}
Stylist: ${booking.stylist.name}
Date: ${formattedDate}
Time: ${formattedTime}
Total Duration: ${totalDuration} minutes
Total Price: Rs.${totalPrice.toLocaleString('en-IN')}
${booking.notes ? `\nSpecial Notes: ${booking.notes}` : ''}

SALON LOCATION
--------------
GlowUp Salon
123 Beauty Lane, Downtown
City, State 12345
Phone: (555) 123-4567

IMPORTANT
---------
• Please arrive 10 minutes before your appointment
• Cancel or reschedule at least 24 hours in advance
• Bring this confirmation email for reference

See you soon!
- The GlowUp Salon Team
    `,
  };
};

// ── Cancellation email template ──
const getCancellationEmailTemplate = (booking) => {
  const formattedDate = new Date(booking.appointment.date).toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });
  const [h, m] = booking.appointment.time.split(':').map(Number);
  const formattedTime = `${h % 12 || 12}:${m.toString().padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
  const servicesList = booking.services.map(s => s.name).join(', ');

  const body = `
    <div class="info-box" style="background:#fef2f2;border:2px solid #fecaca;border-radius:12px;padding:16px;margin:0 0 20px 0;text-align:center;">
      <p style="color:#991b1b;font-size:11px;margin:0 0 4px 0;text-transform:uppercase;letter-spacing:1px;">Booking ID</p>
      <p style="color:#dc2626;font-size:20px;font-weight:bold;margin:0;font-family:'Courier New',monospace;">${booking.bookingId}</p>
    </div>
    <h2 style="color:#1f2937;margin:0 0 16px 0;font-size:20px;">Hi ${booking.customer.name},</h2>
    <p style="color:#4b5563;font-size:14px;line-height:1.6;margin:0 0 20px 0;">
      Your appointment at <strong>GlowUp Salon</strong> has been <strong style="color:#dc2626;">cancelled</strong>.
    </p>
    <div class="info-box" style="background:#f9fafb;border-radius:12px;padding:16px;margin:0 0 20px 0;border-left:4px solid #ef4444;">
      <div style="font-size:13px;padding:3px 0;"><span style="color:#6b7280;">Services:</span> <strong>${servicesList}</strong></div>
      <div style="font-size:13px;padding:3px 0;"><span style="color:#6b7280;">Stylist:</span> <strong>${booking.stylist.name}</strong></div>
      <div style="font-size:13px;padding:3px 0;"><span style="color:#6b7280;">Date:</span> <strong>📅 ${formattedDate}</strong></div>
      <div style="font-size:13px;padding:3px 0;"><span style="color:#6b7280;">Time:</span> <strong>🕐 ${formattedTime}</strong></div>
      <div style="font-size:13px;padding:6px 0 0 0;color:#dc2626;font-weight:700;">❌ CANCELLED</div>
    </div>
    <div class="info-box" style="background:#fffbeb;border-radius:12px;padding:14px;margin:0 0 20px 0;border:1px solid #fde68a;">
      <p style="color:#92400e;font-size:12px;font-weight:600;margin:0 0 6px 0;">💡 What's next?</p>
      <p style="color:#78350f;font-size:12px;margin:0;line-height:1.6;">Rebook anytime via our website. We'd love to see you again!</p>
    </div>
    <div class="info-box" style="background:#eff6ff;border-radius:12px;padding:14px;margin:0 0 16px 0;">
      <p style="color:#1e40af;font-size:13px;margin:0;line-height:1.6;"><strong>📍 GlowUp Salon</strong><br>123 Beauty Lane, Downtown<br>📞 (555) 123-4567</p>
    </div>`;

  return {
    subject: `❌ Appointment Cancelled - ${booking.bookingId} | GlowUp Salon`,
    html: emailWrap(
      'linear-gradient(135deg,#ef4444,#dc2626)', '✕', 'Appointment Cancelled', "We're sorry to inform you",
      body
    ),
    text: `Appointment Cancelled\n\nHi ${booking.customer.name},\n\nYour appointment at GlowUp Salon has been cancelled.\n\nBooking ID: ${booking.bookingId}\nServices: ${servicesList}\nStylist: ${booking.stylist.name}\nDate: ${formattedDate}\nTime: ${formattedTime}\nStatus: CANCELLED\n\nRebook anytime via our website.\n\n- GlowUp Salon Team`,
  };
};

// Send OTP email
export const sendOTPEmail = async (email, name, otp) => {
  try {
    const template = getOTPEmailTemplate(name, otp);
    const info = await sendEmail(email, template.subject, template.html, template.text);
    console.log(`📧 OTP email sent to ${email}: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Error sending OTP email:', error);
    return { success: false, error: error.message };
  }
};

// Send booking confirmation email
export const sendConfirmationEmail = async (booking) => {
  try {
    const template = getConfirmationEmailTemplate(booking);
    const info = await sendEmail(booking.customer.email, template.subject, template.html, template.text);
    console.log(`📧 Confirmation email sent to ${booking.customer.email}: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Error sending confirmation email:', error);
    return { success: false, error: error.message };
  }
};

// Send cancellation email
export const sendCancellationEmail = async (booking) => {
  try {
    const template = getCancellationEmailTemplate(booking);
    const info = await sendEmail(booking.customer.email, template.subject, template.html, template.text);
    console.log(`📧 Cancellation email sent to ${booking.customer.email}: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Error sending cancellation email:', error);
    return { success: false, error: error.message };
  }
};

// Verify email configuration
export const verifyEmailConfig = async () => {
  if (!process.env.BREVO_API_KEY) {
    console.error('❌ BREVO_API_KEY is not set — emails will fail');
    return false;
  }
  console.log('✅ Email service configured (Brevo API)');
  return true;
};

export default { sendOTPEmail, sendConfirmationEmail, sendCancellationEmail, verifyEmailConfig };
