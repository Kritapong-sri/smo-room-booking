import nodemailer from 'nodemailer';

/**
 * Helper to send Vice President notification email for bookings >= 3 hours
 */
export async function sendVPApprovalEmail(booking, approvalToken) {
  const vpEmail = process.env.VP_EMAIL || 'vp.smo@gmail.com';
  const rawBaseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
  const baseUrl = rawBaseUrl.replace(/\/+$/, '');

  const approveUrl = `${baseUrl}/api/bookings/approve?token=${approvalToken}&action=APPROVED`;
  const rejectUrl = `${baseUrl}/api/bookings/approve?token=${approvalToken}&action=REJECTED`;

  // Calculate actual duration across start and end dates
  const startDateStr = booking.date;
  const endDateStr = booking.endDate || booking.date;
  const startDateTime = new Date(`${startDateStr}T${booking.startTime}:00`);
  const endDateTime = new Date(`${endDateStr}T${booking.endTime}:00`);

  const durationMs = endDateTime.getTime() - startDateTime.getTime();
  const totalHours = durationMs / (1000 * 60 * 60);

  let durationDisplayStr = '';
  if (totalHours >= 24) {
    const days = Math.floor(totalHours / 24);
    const remHours = Math.round(totalHours % 24);
    durationDisplayStr = remHours > 0 ? `${days} วัน ${remHours} ชม.` : `${days} วัน`;
  } else {
    durationDisplayStr = `${Number(totalHours.toFixed(1))} ชม.`;
  }

  const isCrossDay = startDateStr !== endDateStr;

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="th">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>คำขออนุมัติการจองห้อง (เกิน 3 ชั่วโมง)</title>
      <style>
        body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #f4f6f9; margin: 0; padding: 20px; color: #333; }
        .container { max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.08); }
        .header { background: linear-gradient(135deg, #1e3a8a, #3b82f6); color: #ffffff; padding: 25px 30px; text-align: center; }
        .header h2 { margin: 0; font-size: 22px; font-weight: 700; }
        .header p { margin: 5px 0 0 0; opacity: 0.9; font-size: 14px; }
        .content { padding: 30px; }
        .alert-badge { background-color: #fef3c7; border-left: 4px solid #f59e0b; color: #92400e; padding: 12px 16px; border-radius: 6px; font-size: 14px; font-weight: 600; margin-bottom: 24px; }
        .details-table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
        .details-table td { padding: 10px 12px; border-bottom: 1px solid #f1f5f9; font-size: 15px; }
        .details-table td.label { font-weight: 600; color: #64748b; width: 35%; }
        .details-table td.value { color: #0f172a; font-weight: 500; }
        .actions { text-align: center; margin-top: 30px; margin-bottom: 10px; }
        .btn { display: inline-block; padding: 14px 28px; font-size: 16px; font-weight: 700; text-decoration: none; border-radius: 8px; margin: 0 8px 10px 8px; transition: all 0.2s ease; }
        .btn-approve { background-color: #16a34a; color: #ffffff !important; box-shadow: 0 4px 10px rgba(22, 163, 74, 0.3); }
        .btn-reject { background-color: #dc2626; color: #ffffff !important; box-shadow: 0 4px 10px rgba(220, 38, 38, 0.3); }
        .footer { background: #f8fafc; padding: 16px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h2>🏛️ ระบบอนุมัติการจองห้อง สโมสรนักศึกษา</h2>
          <p>เรียน อุปนายกสโมสรนักศึกษา</p>
        </div>
        <div class="content">
          <div class="alert-badge">
            ⚠️ มีรายการจองห้องระยะยาว (${durationDisplayStr}) ซึ่งต้องการการยืนยันจากอุปนายก
          </div>

          <table class="details-table">
            <tr>
              <td class="label">ผู้ขอจอง:</td>
              <td class="value">${booking.bookerName}</td>
            </tr>
            <tr>
              <td class="label">สังกัด/หน่วยงาน:</td>
              <td class="value">${booking.department} ${booking.clubName ? `(${booking.clubName})` : ''}</td>
            </tr>
            <tr>
              <td class="label">ห้องที่ขอจอง:</td>
              <td class="value"><strong>${booking.room}</strong></td>
            </tr>
            ${isCrossDay ? `
              <tr>
                <td class="label">วันและเวลาเริ่ม:</td>
                <td class="value"><strong>${startDateStr}</strong> (เวลา ${booking.startTime} น.)</td>
              </tr>
              <tr>
                <td class="label">วันและเวลาสิ้นสุด:</td>
                <td class="value"><strong>${endDateStr}</strong> (เวลา ${booking.endTime} น.)</td>
              </tr>
              <tr>
                <td class="label">ระยะเวลารวม:</td>
                <td class="value"><strong style="color: #2563eb;">${durationDisplayStr}</strong></td>
              </tr>
            ` : `
              <tr>
                <td class="label">วันที่:</td>
                <td class="value">${booking.date}</td>
              </tr>
              <tr>
                <td class="label">เวลา:</td>
                <td class="value">${booking.startTime} - ${booking.endTime} น. (${durationDisplayStr})</td>
              </tr>
            `}
            <tr>
              <td class="label">วัตถุประสงค์:</td>
              <td class="value">${booking.purpose}</td>
            </tr>
          </table>

          <p style="text-align: center; color: #475569; font-weight: 500; font-size: 15px;">
            กรุณาคลิกเลือกการดำเนินการด้านล่างนี้:
          </p>

          <div class="actions">
            <a href="${approveUrl}" class="btn btn-approve" target="_blank">🟢 อนุมัติการจอง</a>
            <a href="${rejectUrl}" class="btn btn-reject" target="_blank">🔴 ปฏิเสธการจอง</a>
          </div>
        </div>
        <div class="footer">
          อีเมลนี้ถูกส่งโดยอัตโนมัติจากระบบจองห้อง สโมสรนักศึกษา • กรุณาอย่าตอบกลับอีเมลนี้โดยตรง
        </div>
      </div>
    </body>
    </html>
  `;

  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  // Fallback: If SMTP credentials are not configured, log to console for development ease
  if (!smtpUser || !smtpPass || smtpUser === 'your-email@gmail.com') {
    console.warn('----------------------------------------------------');
    console.warn('[EMAIL SIMULATION] SMTP Credentials not configured.');
    console.warn(`To: ${vpEmail}`);
    console.warn(`Subject: 📌 คำขออนุมัติการจองห้อง ${booking.room} (${booking.date}) - อุปนายก`);
    console.warn(`Approve Link: ${approveUrl}`);
    console.warn(`Reject Link: ${rejectUrl}`);
    console.warn('----------------------------------------------------');
    return { success: true, simulated: true };
  }

  const cleanPass = smtpPass.replace(/\s+/g, '');

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: smtpUser,
      pass: cleanPass,
    },
  });

  // Support multiple recipient emails (e.g. "email1@gmail.com, email2@gmail.com")
  const recipientList = vpEmail.split(',').map(e => e.trim()).filter(Boolean);

  try {
    const info = await transporter.sendMail({
      from: `"ระบบจองห้อง SMO" <${smtpUser}>`,
      to: recipientList.length > 1 ? recipientList : vpEmail,
      subject: `📌 คำขออนุมัติการจองห้อง ${booking.room} (${booking.date}) - จากคุณ ${booking.bookerName}`,
      html: htmlContent,
    });
    console.log('[EMAIL SUCCESS] Sent to:', recipientList, 'Message ID:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('[EMAIL ERROR] Failed to send email via Gmail SMTP:', error);
    return { success: false, error: error?.message || String(error) };
  }
}
