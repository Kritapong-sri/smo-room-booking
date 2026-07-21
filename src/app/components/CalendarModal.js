'use client';
import { useState, useEffect } from 'react';
import { Calendar, dateFnsLocalizer } from 'react-big-calendar';
import format from 'date-fns/format';
import parse from 'date-fns/parse';
import startOfWeek from 'date-fns/startOfWeek';
import getDay from 'date-fns/getDay';
import th from 'date-fns/locale/th';
import BookingTicketModal from './BookingTicketModal';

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

export default function CalendarModal({ isOpen, onClose }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState(null);

  const [currentDate, setCurrentDate] = useState(new Date());
  const [currentView, setCurrentView] = useState('month');

  useEffect(() => {
    if (!isOpen) return;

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
  }, [isOpen]);

  const eventStyleGetter = (event) => {
    const isPending = event.resource.status === 'PENDING';
    const style = {
      backgroundColor: isPending ? '#f59e0b' : '#3b82f6',
      borderRadius: '4px',
      opacity: 0.9,
      color: 'white',
      border: 'none',
      display: 'block',
      fontSize: '12px'
    };
    return { style };
  };

  if (!isOpen) return null;

  return (
    <div style={overlayStyle}>
      <div style={modalStyle}>
        <div style={headerStyle}>
          <h2 style={{ fontSize: '20px', fontFamily: 'var(--font-thai)', fontWeight: 600 }}>ตารางห้องว่าง</h2>
          <button onClick={onClose} style={closeBtnStyle}>✕</button>
        </div>
        
        <div style={{ display: 'flex', gap: '15px', marginBottom: '15px', fontSize: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <div style={{ width: 12, height: 12, backgroundColor: '#3b82f6', borderRadius: 3 }}></div> อนุมัติแล้ว
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <div style={{ width: 12, height: 12, backgroundColor: '#f59e0b', borderRadius: 3 }}></div> รออนุมัติ
          </div>
        </div>

        <div style={{ height: '500px', backgroundColor: 'white' }}>
          {loading ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#666' }}>กำลังโหลด...</div>
          ) : (
            <Calendar
              localizer={localizer}
              events={events}
              startAccessor="start"
              endAccessor="end"
              date={currentDate}
              onNavigate={(newDate) => setCurrentDate(newDate)}
              view={currentView}
              onView={(newView) => setCurrentView(newView)}
              onSelectEvent={(event) => setSelectedBooking(event.resource)}
              style={{ height: '100%', cursor: 'pointer' }}
              culture="th"
              eventPropGetter={eventStyleGetter}
              messages={{
                next: "ถัดไป",
                previous: "ก่อนหน้า",
                today: "วันนี้",
                month: "เดือน",
                week: "สัปดาห์",
                day: "วัน",
                showMore: total => `+ ดูอีก ${total} รายการ`
              }}
            />
          )}
        </div>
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

const overlayStyle = {
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: 'rgba(0, 0, 0, 0.5)',
  backdropFilter: 'blur(4px)',
  zIndex: 1000,
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  padding: '20px'
};

const modalStyle = {
  background: '#ffffff',
  borderRadius: '16px',
  width: '100%',
  maxWidth: '900px',
  padding: '24px',
  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
  position: 'relative',
  animation: 'slideUp 0.3s ease-out',
  color: '#333'
};

const headerStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: '20px',
  paddingBottom: '15px',
  borderBottom: '1px solid #e2e8f0'
};

const closeBtnStyle = {
  background: 'none',
  border: 'none',
  fontSize: '24px',
  color: '#64748b',
  cursor: 'pointer',
  padding: '4px 8px',
  borderRadius: '8px',
  transition: 'background 0.2s'
};
