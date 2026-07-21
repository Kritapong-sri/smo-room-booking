import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const token = searchParams.get('token');
    const action = searchParams.get('action');

    // Basic validation
    if (!token || !action || !['APPROVED', 'REJECTED'].includes(action)) {
      return renderResponsePage({
        success: false,
        title: 'คำขอไม่ถูกต้อง (Invalid Request)',
        message: 'ลิงก์การยืนยันไม่ถูกต้อง หรือพารามิเตอร์ไม่ครบถ้วน',
      });
    }

    // Find booking with matching approvalToken
    const booking = await prisma.booking.findUnique({
      where: { approvalToken: token },
    });

    if (!booking) {
      return renderResponsePage({
        success: false,
        title: 'ไม่พบรายการจอง',
        message: 'ไม่พบข้อมูลการจองนี้ในระบบ หรือรายการนี้ถูกจัดการไปแล้ว',
      });
    }

    // Check if status is already updated
    if (booking.status === action) {
      return renderResponsePage({
        success: true,
        alreadyProcessed: true,
        title: action === 'APPROVED' ? 'อนุมัติเรียบร้อยแล้ว' : 'ปฏิเสธเรียบร้อยแล้ว',
        message: `รายการจองห้อง ${booking.room} วันที่ ${booking.date} (${booking.startTime}-${booking.endTime}) อยู่ในสถานะ ${action === 'APPROVED' ? 'อนุมัติ' : 'ปฏิเสธ'} แล้ว`,
        booking,
        action,
      });
    }

    // Update status in Database
    const updatedBooking = await prisma.booking.update({
      where: { id: booking.id },
      data: {
        status: action,
      },
    });

    // Also sync updated status to Google Sheets if possible
    try {
      const WEBHOOK_URL = 'https://script.google.com/macros/s/AKfycbxhCPRCDtyQ09LYieXDvSMR_lbE0iM5lGCIvdqaP4QB4d0l8ZlF9OWKpd4V0RKw2P3Vuw/exec';
      const sheetData = new URLSearchParams();
      sheetData.append('bookerName', updatedBooking.bookerName);
      sheetData.append('department', updatedBooking.department === 'ชมรม (โปรดระบุ)' ? (updatedBooking.clubName || 'ชมรม') : updatedBooking.department);
      sheetData.append('room', updatedBooking.room);
      sheetData.append('date', updatedBooking.date);
      sheetData.append('startTime', updatedBooking.startTime);
      sheetData.append('endTime', updatedBooking.endTime);
      sheetData.append('purpose', updatedBooking.purpose);
      sheetData.append('status', action);

      await fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: sheetData.toString(),
      });
    } catch (sheetErr) {
      console.error('Error syncing status update to Google Sheets:', sheetErr);
    }

    const isApproved = action === 'APPROVED';

    return renderResponsePage({
      success: true,
      alreadyProcessed: false,
      title: isApproved ? 'อนุมัติการจองเรียบร้อยแล้ว!' : 'ปฏิเสธการจองเรียบร้อยแล้ว',
      message: isApproved 
        ? `ระบบได้บันทึกการอนุมัติการจองห้อง ${updatedBooking.room} เรียบร้อยแล้ว`
        : `ระบบได้บันทึกการปฏิเสธการจองห้อง ${updatedBooking.room} เรียบร้อยแล้ว`,
      booking: updatedBooking,
      action,
    });

  } catch (error) {
    console.error('Approval API Error:', error);
    return renderResponsePage({
      success: false,
      title: 'เกิดข้อผิดพลาดในการทำรายการ',
      message: `ไม่สามารถอนุมัติได้: ${error?.message || String(error)}`,
    });
  }
}

/**
 * Render custom HTML response page directly in browser
 */
function renderResponsePage({ success, alreadyProcessed, title, message, booking, action }) {
  const isApproved = action === 'APPROVED';
  const badgeColor = success ? (isApproved ? '#16a34a' : '#dc2626') : '#ef4444';
  const icon = success ? (isApproved ? '✅' : '❌') : '⚠️';

  const html = `
    <!DOCTYPE html>
    <html lang="th">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title} - ระบบจองห้อง สโมสรนักศึกษา</title>
      <style>
        * { box-sizing: border-box; }
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background: #f8fafc; color: #1e293b; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; }
        .card { background: #ffffff; width: 100%; max-width: 500px; border-radius: 16px; box-shadow: 0 10px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.05); padding: 36px 28px; text-align: center; border: 1px solid #e2e8f0; }
        .icon { font-size: 56px; margin-bottom: 16px; line-height: 1; }
        .title { font-size: 24px; font-weight: 700; margin: 0 0 10px 0; color: #0f172a; }
        .message { font-size: 15px; color: #64748b; margin-bottom: 24px; line-height: 1.6; }
        .details-box { background: #f1f5f9; border-radius: 12px; padding: 16px 20px; margin-bottom: 28px; text-align: left; font-size: 14px; }
        .details-row { display: flex; justify-content: space-between; margin-bottom: 8px; }
        .details-row:last-child { margin-bottom: 0; }
        .label { color: #64748b; font-weight: 500; }
        .value { color: #0f172a; font-weight: 600; }
        .badge { display: inline-block; padding: 6px 14px; border-radius: 9999px; color: #fff; font-size: 13px; font-weight: 700; background-color: ${badgeColor}; }
        .btn-home { display: inline-block; width: 100%; background: #2563eb; color: #ffffff; font-size: 16px; font-weight: 600; text-decoration: none; padding: 12px 0; border-radius: 10px; transition: background 0.2s ease; text-align: center; }
        .btn-home:hover { background: #1d4ed8; }
        .btn-admin { display: inline-block; width: 100%; background: #0f172a; color: #ffffff; font-size: 16px; font-weight: 600; text-decoration: none; padding: 12px 0; border-radius: 10px; transition: background 0.2s ease; text-align: center; margin-bottom: 10px; }
        .btn-admin:hover { background: #1e293b; }
      </style>
    </head>
    <body>
      <div class="card">
        <div class="icon">${icon}</div>
        <h1 class="title">${title}</h1>
        <p class="message">${message}</p>

        ${booking ? (() => {
          const startDateStr = booking.date;
          const endDateStr = booking.endDate || booking.date;
          const isCrossDay = startDateStr !== endDateStr;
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

          return `
            <div class="details-box">
              <div class="details-row">
                <span class="label">ผู้ขอจอง:</span>
                <span class="value">${booking.bookerName}</span>
              </div>
              <div class="details-row">
                <span class="label">สังกัด:</span>
                <span class="value">${booking.department}</span>
              </div>
              <div class="details-row">
                <span class="label">ห้อง:</span>
                <span class="value">${booking.room}</span>
              </div>
              ${isCrossDay ? `
                <div class="details-row">
                  <span class="label">วันและเวลาเริ่ม:</span>
                  <span class="value">${startDateStr} (${booking.startTime} น.)</span>
                </div>
                <div class="details-row">
                  <span class="label">วันและเวลาสิ้นสุด:</span>
                  <span class="value">${endDateStr} (${booking.endTime} น.)</span>
                </div>
                <div class="details-row">
                  <span class="label">ระยะเวลารวม:</span>
                  <span class="value" style="color: #2563eb;">${durationDisplayStr}</span>
                </div>
              ` : `
                <div class="details-row">
                  <span class="label">วันที่:</span>
                  <span class="value">${booking.date}</span>
                </div>
                <div class="details-row">
                  <span class="label">เวลา:</span>
                  <span class="value">${booking.startTime} - ${booking.endTime} น. (${durationDisplayStr})</span>
                </div>
              `}
              <div class="details-row" style="margin-top: 10px; padding-top: 10px; border-top: 1px dashed #cbd5e1;">
                <span class="label">สถานะปัจจุบัน:</span>
                <span class="badge">${action === 'APPROVED' ? 'APPROVED (อนุมัติ)' : 'REJECTED (ปฏิเสธ)'}</span>
              </div>
            </div>
          `;
        })() : ''}

        <a href="/admin" class="btn-admin">ไปยังหน้าผู้ดูแลระบบ (Admin Dashboard)</a>
        <a href="/" class="btn-home">กลับสู่หน้าหลักระบบจองห้อง</a>
      </div>
    </body>
    </html>
  `;

  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
    status: success ? 200 : 400,
  });
}
