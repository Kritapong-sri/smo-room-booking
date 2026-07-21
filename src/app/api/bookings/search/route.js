import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get('q')?.trim() || '';
    const id = searchParams.get('id')?.trim() || '';

    if (id) {
      const booking = await prisma.booking.findUnique({
        where: { id },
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
      return NextResponse.json({ bookings: booking ? [booking] : [] });
    }

    if (!q) {
      return NextResponse.json({ bookings: [] });
    }

    const bookings = await prisma.booking.findMany({
      where: {
        OR: [
          { bookerName: { contains: q, mode: 'insensitive' } },
          { department: { contains: q, mode: 'insensitive' } },
          { id: { contains: q, mode: 'insensitive' } }
        ]
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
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
    console.error('Search bookings error:', error);
    return NextResponse.json({ message: 'Error searching bookings' }, { status: 500 });
  }
}
