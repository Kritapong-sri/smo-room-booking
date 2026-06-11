import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PUT(req, { params }) {
  try {
    // Await params if it's dynamic routing in Next.js 15
    const id = (await params).id;
    const body = await req.json();
    const { status } = body;

    if (!['APPROVED', 'REJECTED', 'PENDING'].includes(status)) {
      return NextResponse.json({ message: 'Invalid status' }, { status: 400 });
    }

    const updatedBooking = await prisma.booking.update({
      where: { id: id },
      data: { status }
    });

    return NextResponse.json({ message: 'Updated successfully', booking: updatedBooking });
  } catch (error) {
    console.error('Update Booking Error:', error);
    return NextResponse.json({ message: 'Error updating booking' }, { status: 500 });
  }
}
