import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendVPApprovalEmail } from '@/lib/email';
import crypto from 'crypto';

/**
 * Check opening hours based on day of week:
 * - Mon - Fri (1-5): 06:00 - 21:00
 * - Sat - Sun (0, 6): 06:00 - 20:00
 */
function isWithinOpeningHours(dateTimeObj, isEndTime = false) {
  const day = dateTimeObj.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const hours = dateTimeObj.getHours();
  const minutes = dateTimeObj.getMinutes();
  const totalMins = hours * 60 + minutes;

  const openingMins = 6 * 60; // 06:00 = 360 mins
  const closingMins = (day === 0 || day === 6) ? 20 * 60 : 21 * 60; // 20:00 for Weekend, 21:00 for Weekday

  if (totalMins < openingMins) return false;
  if (totalMins > closingMins) return false;

  return true;
}

export async function POST(req) {
  try {
    const data = await req.json();
    const { room, date, endDate, startTime, endTime } = data;

    const finalEndDate = endDate || date;

    // Room name guard
    if (room === 'SIMO Room') {
      return NextResponse.json(
        { message: 'ห้อง SIMO สำหรับสมาชิกสโมเท่านั้น กรุณาจองผ่านระบบ SMO Club ERP' },
        { status: 403 }
      );
    }

    // Construct Date objects for validation
    const startDateTime = new Date(`${date}T${startTime}:00`);
    const endDateTime = new Date(`${finalEndDate}T${endTime}:00`);
    const now = new Date();

    // 1. Validation: Invalid Date/Time construction
    if (isNaN(startDateTime.getTime()) || isNaN(endDateTime.getTime())) {
      return NextResponse.json(
        { message: 'รูปแบบวันหรือเวลาไม่ถูกต้อง' },
        { status: 400 }
      );
    }

    // 2. Validation: Past Date/Time check
    // Allow 5 minutes buffer for clock skew
    if (startDateTime.getTime() < now.getTime() - 5 * 60 * 1000) {
      return NextResponse.json(
        { message: 'ไม่สามารถจองเวลาย้อนหลังได้ กรุณาเลือกวันและเวลาที่เป็นปัจจุบันหรืออนาคต' },
        { status: 400 }
      );
    }

    // 3. Validation: End time must be strictly after start time
    if (endDateTime.getTime() <= startDateTime.getTime()) {
      return NextResponse.json(
        { message: 'เวลาสิ้นสุดต้องมาหลังเวลาเริ่มต้น' },
        { status: 400 }
      );
    }

    // 4. Validation: Opening hours constraint
    // Mon-Fri: 06:00 - 21:00 | Sat-Sun: 06:00 - 20:00
    if (!isWithinOpeningHours(startDateTime, false) || !isWithinOpeningHours(endDateTime, true)) {
      return NextResponse.json(
        { message: 'เวลาที่ขอจองอยู่นอกเวลาทำการ (วันจันทร์-ศุกร์ เปิด 06:00 - 21:00 น. และวันเสาร์-อาทิตย์ เปิด 06:00 - 20:00 น.)' },
        { status: 400 }
      );
    }

    // 5. Check overlapping bookings in Database across date ranges
    // Normalize room search to include both "ห้องประชุมใหญ่" and legacy "ห้องกลาง"
    const searchRooms = (room === 'ห้องประชุมใหญ่' || room === 'ห้องกลาง')
      ? ['ห้องประชุมใหญ่', 'ห้องกลาง']
      : [room];

    const existingBookings = await prisma.booking.findMany({
      where: {
        room: { in: searchRooms },
        status: { in: ['APPROVED', 'PENDING'] }
      }
    });

    const isOverlapping = existingBookings.some(b => {
      const exStart = new Date(`${b.date}T${b.startTime}:00`);
      const exEnd = new Date(`${b.endDate || b.date}T${b.endTime}:00`);
      return exStart < endDateTime && exEnd > startDateTime;
    });

    if (isOverlapping) {
      return NextResponse.json(
        { message: 'ไม่สามารถจองได้ เนื่องจากมีการจองห้องในช่วงเวลาดังกล่าวไปแล้ว' },
        { status: 409 }
      );
    }

    // 6. Calculate duration in hours
    const durationInHours = (endDateTime.getTime() - startDateTime.getTime()) / (1000 * 60 * 60);
    let status = 'APPROVED';
    let requiresVPApproval = false;
    let approvalToken = null;

    if (durationInHours >= 3) {
      status = 'PENDING';
      requiresVPApproval = true;
      approvalToken = crypto.randomUUID();
    }

    // 7. Save booking to DB
    const newBooking = await prisma.booking.create({
      data: {
        bookerName: data.bookerName,
        department: data.department,
        clubName: data.clubName || null,
        room: data.room,
        date: date,
        endDate: finalEndDate,
        startTime: startTime,
        endTime: endTime,
        purpose: data.purpose,
        status: status,
        approvalToken: approvalToken,
      }
    });

    // 8. Trigger VP approval email if >= 3 hours
    let emailResult = null;
    if (requiresVPApproval && approvalToken) {
      try {
        emailResult = await sendVPApprovalEmail(newBooking, approvalToken);
        console.log('[BOOKING ROUTE] Email send result:', emailResult);
      } catch (emailErr) {
        console.error('[BOOKING ROUTE] Failed to send VP email:', emailErr);
      }
    }

    // 9. Sync data to Google Sheets Webhook
    try {
      const WEBHOOK_URL = 'https://script.google.com/macros/s/AKfycbxhCPRCDtyQ09LYieXDvSMR_lbE0iM5lGCIvdqaP4QB4d0l8ZlF9OWKpd4V0RKw2P3Vuw/exec';
      const sheetData = new URLSearchParams();
      sheetData.append('bookerName', data.bookerName);
      sheetData.append('department', data.department === 'ชมรม (โปรดระบุ)' ? (data.clubName || 'ชมรม') : data.department);
      sheetData.append('room', data.room);
      sheetData.append('date', date);
      sheetData.append('endDate', finalEndDate);
      sheetData.append('startTime', startTime);
      sheetData.append('endTime', endTime);
      sheetData.append('purpose', data.purpose);
      sheetData.append('status', status);

      await fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: sheetData.toString(),
      });
    } catch (sheetError) {
      console.error('Error syncing to Google Sheets:', sheetError);
    }

    return NextResponse.json({
      message: requiresVPApproval 
        ? `บันทึกการจองสำเร็จ (ระยะเวลา ${durationInHours.toFixed(1)} ชม. รอการอนุมัติจากอุปนายก)`
        : 'จองห้องสำเร็จ!',
      booking: newBooking,
      requiresVPApproval,
      durationInHours,
    }, { status: 201 });

  } catch (error) {
    console.error('Booking Error:', error);
    return NextResponse.json(
      { message: 'เกิดข้อผิดพลาดภายในระบบ' },
      { status: 500 }
    );
  }
}

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const room = searchParams.get('room');

    const whereClause = {
      status: { in: ['APPROVED', 'PENDING'] }
    };

    if (room) {
      whereClause.room = (room === 'ห้องกลาง') ? 'ห้องประชุมใหญ่' : room;
    }

    const bookings = await prisma.booking.findMany({
      where: whereClause,
      select: {
        id: true,
        bookerName: true,
        department: true,
        clubName: true,
        room: true,
        date: true,
        endDate: true,
        startTime: true,
        endTime: true,
        purpose: true,
        status: true,
        createdAt: true,
      }
    });

    return NextResponse.json({ bookings });
  } catch (error) {
    console.error('Error fetching bookings:', error);
    return NextResponse.json({ message: 'Error fetching bookings' }, { status: 500 });
  }
}
