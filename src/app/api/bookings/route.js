import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendVPApprovalEmail } from '@/lib/email';
import crypto from 'crypto';

// Helper function to calculate duration in hours between two HH:MM strings
function getDurationInHours(start, end) {
  const [startHour, startMin] = start.split(':').map(Number);
  const [endHour, endMin] = end.split(':').map(Number);
  
  const startTotalMins = startHour * 60 + startMin;
  const endTotalMins = endHour * 60 + endMin;
  
  return (endTotalMins - startTotalMins) / 60;
}

export async function POST(req) {
  try {
    const data = await req.json();
    const { room, date, startTime, endTime } = data;

    // ห้อง SIMO จองได้เฉพาะผ่าน SMO Club ERP เท่านั้น
    if (room === 'SIMO Room') {
      return NextResponse.json(
        { message: 'ห้อง SIMO สำหรับสมาชิกสโมเท่านั้น กรุณาจองผ่านระบบ SMO Club ERP' },
        { status: 403 }
      );
    }

    // Check for overlapping bookings
    // We check bookings that are APPROVED or PENDING
    const overlappingBookings = await prisma.booking.findMany({
      where: {
        room: room,
        date: date,
        status: {
          in: ['APPROVED', 'PENDING']
        },
        AND: [
          { startTime: { lt: endTime } },
          { endTime: { gt: startTime } }
        ]
      }
    });

    if (overlappingBookings.length > 0) {
      return NextResponse.json(
        { message: 'ไม่สามารถจองได้ เนื่องจากมีการจองห้องในเวลาดังกล่าวไปแล้ว' },
        { status: 409 } // Conflict
      );
    }

    // Check duration for VP approval condition
    const duration = getDurationInHours(startTime, endTime);
    let status = 'APPROVED';
    let requiresVPApproval = false;
    let approvalToken = null;

    if (duration >= 3) {
      status = 'PENDING';
      requiresVPApproval = true;
      approvalToken = crypto.randomUUID();
    }

    // Save to database
    const newBooking = await prisma.booking.create({
      data: {
        bookerName: data.bookerName,
        department: data.department,
        clubName: data.clubName || null,
        room: data.room,
        date: data.date,
        startTime: data.startTime,
        endTime: data.endTime,
        purpose: data.purpose,
        status: status,
        approvalToken: approvalToken,
      }
    });

    // Send VP email notification if duration >= 3 hours
    if (requiresVPApproval && approvalToken) {
      try {
        await sendVPApprovalEmail(newBooking, approvalToken);
      } catch (emailErr) {
        console.error('Failed to trigger VP email:', emailErr);
      }
    }

    // Also send data to Google Sheets
    try {
      const WEBHOOK_URL = 'https://script.google.com/macros/s/AKfycbxhCPRCDtyQ09LYieXDvSMR_lbE0iM5lGCIvdqaP4QB4d0l8ZlF9OWKpd4V0RKw2P3Vuw/exec';
      const sheetData = new URLSearchParams();
      sheetData.append('bookerName', data.bookerName);
      sheetData.append('department', data.department === 'ชมรม (โปรดระบุ)' ? (data.clubName || 'ชมรม') : data.department);
      sheetData.append('room', data.room);
      sheetData.append('date', data.date);
      sheetData.append('startTime', data.startTime);
      sheetData.append('endTime', data.endTime);
      sheetData.append('purpose', data.purpose);
      sheetData.append('status', status);

      await fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: sheetData.toString(),
      });
    } catch (sheetError) {
      console.error('Error syncing to Google Sheets:', sheetError);
      // We don't block the actual booking response if Google Sheets fails
    }

    return NextResponse.json({
      message: requiresVPApproval 
        ? 'บันทึกการจองสำเร็จ (รอการอนุมัติจากอุปนายกเนื่องจากจองตั้งแต่ 3 ชม. ขึ้นไป)'
        : 'จองห้องสำเร็จ!',
      booking: newBooking,
      requiresVPApproval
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
    const room = searchParams.get('room'); // Optional filter

    const whereClause = {
      status: {
        in: ['APPROVED', 'PENDING']
      }
    };

    if (room) {
      whereClause.room = room;
    }

    const bookings = await prisma.booking.findMany({
      where: whereClause,
      select: {
        id: true,
        room: true,
        date: true,
        startTime: true,
        endTime: true,
        status: true,
      }
    });

    return NextResponse.json({ bookings });
  } catch (error) {
    console.error('Error fetching bookings:', error);
    return NextResponse.json({ message: 'Error fetching bookings' }, { status: 500 });
  }
}
