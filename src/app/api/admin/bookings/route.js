import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const bookings = await prisma.booking.findMany({
      orderBy: {
        createdAt: 'desc'
      }
    });
    
    return NextResponse.json({ bookings });
  } catch (error) {
    console.error('Fetch Bookings Error:', error);
    return NextResponse.json({ message: 'Error fetching bookings' }, { status: 500 });
  }
}
