'use client';
import { useState, useEffect, use } from 'react';
import BookingTicketModal from '@/app/components/BookingTicketModal';

export default function TicketPage({ params: paramsPromise }) {
  const params = use(paramsPromise);
  const { id } = params;

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    async function fetchTicket() {
      try {
        const res = await fetch(`/api/bookings/search?id=${id}`);
        const data = await res.json();
        if (data.bookings && data.bookings.length > 0) {
          setBooking(data.bookings[0]);
        } else {
          setError(true);
        }
      } catch (err) {
        console.error('Error fetching ticket:', err);
        setError(true);
      } finally {
        setLoading(false);
      }
    }
    fetchTicket();
  }, [id]);

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#0f172a',
        color: '#ffffff',
        fontFamily: 'sans-serif'
      }}>
        ⏳ กำลังโหลดข้อมูลใบยืนยันการจอง...
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#f8fafc',
        padding: '20px',
        textAlign: 'center',
        fontFamily: 'sans-serif'
      }}>
        <h2 style={{ color: '#dc2626' }}>❌ ไม่พบใบยืนยันการจอง</h2>
        <p style={{ color: '#64748b', marginBottom: '20px' }}>
          ไม่พบข้อมูลการจองรหัสนี้ในระบบ หรืออาจถูกยกเลิกไปแล้ว
        </p>
        <a href="/" style={{
          background: '#2563eb',
          color: '#fff',
          padding: '10px 20px',
          borderRadius: '8px',
          textDecoration: 'none',
          fontWeight: 600
        }}>
          กลับสู่หน้าหลัก
        </a>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#0f172a' }}>
      <BookingTicketModal 
        booking={booking} 
        onClose={() => window.location.href = '/'}
      />
    </div>
  );
}
