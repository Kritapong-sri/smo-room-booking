'use client';
import { useState, useEffect } from 'react';
import { Calendar, dateFnsLocalizer } from 'react-big-calendar';
import format from 'date-fns/format';
import parse from 'date-fns/parse';
import startOfWeek from 'date-fns/startOfWeek';
import getDay from 'date-fns/getDay';
import th from 'date-fns/locale/th';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import styles from './page.module.css';

import BookingTicketModal from '@/app/components/BookingTicketModal';

const locales = {
  'th': th,
};

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek,
  getDay,
  locales,
});

export default function CalendarPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState(null);

  useEffect(() => {
    async function fetchBookings() {
      try {
        const res = await fetch('/api/bookings');
        const data = await res.json();
        
        if (data.bookings) {
          const formattedEvents = data.bookings.map(b => {
            const startStr = `${b.date}T${b.startTime}`;
            const endStr = `${b.endDate || b.date}T${b.endTime}`;
            const roomName = b.room === 'ห้องกลาง' ? 'ห้องประชุมใหญ่' : b.room;
            const booker = b.bookerName ? ` - ${b.bookerName}` : '';
            
            return {
              id: b.id,
              title: `${roomName}${booker} (${b.status === 'PENDING' ? 'รออนุมัติ' : 'อนุมัติแล้ว'})`,
              start: new Date(startStr),
              end: new Date(endStr),
              resource: b,
            };
          });
          setEvents(formattedEvents);
        }
      } catch (error) {
        console.error('Error fetching calendar data', error);
      } finally {
        setLoading(false);
      }
    }
    fetchBookings();
  }, []);

  const eventStyleGetter = (event) => {
    const isPending = event.resource.status === 'PENDING';
    const style = {
      backgroundColor: isPending ? '#f59e0b' : '#3b82f6',
      borderRadius: '4px',
      opacity: 0.9,
      color: 'white',
      border: 'none',
      display: 'block'
    };
    return { style };
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1>ปฏิทินห้องว่าง</h1>
        <div className={styles.actions}>
          <a href="/" className="btn btn-primary">กลับหน้าจองห้อง</a>
        </div>
      </header>

      <div className={styles.legend}>
        <div className={styles.legendItem}>
          <div className={styles.colorBox} style={{backgroundColor: '#3b82f6'}}></div>
          <span>อนุมัติแล้ว</span>
        </div>
        <div className={styles.legendItem}>
          <div className={styles.colorBox} style={{backgroundColor: '#f59e0b'}}></div>
          <span>รออนุมัติ</span>
        </div>
      </div>

      <div className={styles.calendarWrapper}>
        {loading ? (
          <div className={styles.loading}>กำลังโหลดตาราง...</div>
        ) : (
          <Calendar
            localizer={localizer}
            events={events}
            startAccessor="start"
            endAccessor="end"
            onSelectEvent={(event) => setSelectedBooking(event.resource)}
            style={{ height: '70vh', cursor: 'pointer' }}
            culture="th"
            eventPropGetter={eventStyleGetter}
            messages={{
              next: "ถัดไป",
              previous: "ก่อนหน้า",
              today: "วันนี้",
              month: "เดือน",
              week: "สัปดาห์",
              day: "วัน"
            }}
          />
        )}
      </div>

      {selectedBooking && (
        <BookingTicketModal
          booking={selectedBooking}
          onClose={() => setSelectedBooking(null)}
        />
      )}
    </div>
  );
}
