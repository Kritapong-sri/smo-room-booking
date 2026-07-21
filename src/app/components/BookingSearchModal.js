'use client';
import { useState } from 'react';
import BookingTicketModal from './BookingTicketModal';

export default function BookingSearchModal({ isOpen, onClose }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);

  if (!isOpen) return null;

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setSearched(true);
    try {
      const res = await fetch(`/api/bookings/search?q=${encodeURIComponent(query.trim())}`);
      const data = await res.json();
      setResults(data.bookings || []);
    } catch (err) {
      console.error('Search error:', err);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div style={{
        position: 'fixed',
        top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.75)',
        backdropFilter: 'blur(4px)',
        zIndex: 990,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}>
        <div style={{
          background: '#ffffff',
          borderRadius: '20px',
          maxWidth: '520px',
          width: '100%',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.3)',
          overflow: 'hidden',
          animation: 'fadeIn 0.2s ease-out'
        }}>
          {/* Header */}
          <div style={{
            padding: '16px 20px',
            background: '#0f172a',
            color: '#ffffff',
            display: 'flex',
            justify: 'space-between',
            alignItems: 'center'
          }}>
            <span style={{ fontWeight: 600, fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              🔍 ค้นหาใบยืนยันการจองห้อง
            </span>
            <button 
              onClick={onClose}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#94a3b8',
                fontSize: '20px',
                cursor: 'pointer'
              }}
            >
              ✕
            </button>
          </div>

          {/* Search Form */}
          <div style={{ padding: '20px' }}>
            <form onSubmit={handleSearch} style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              <input
                type="text"
                placeholder="พิมพ์ชื่อผู้ขอจอง หรือ สังกัด..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                style={{
                  flex: 1,
                  padding: '12px 14px',
                  borderRadius: '10px',
                  border: '1px solid #cbd5e1',
                  fontSize: '14px',
                  outline: 'none'
                }}
              />
              <button
                type="submit"
                disabled={loading}
                style={{
                  background: '#2563eb',
                  color: '#ffffff',
                  border: 'none',
                  padding: '12px 18px',
                  borderRadius: '10px',
                  fontWeight: 600,
                  fontSize: '14px',
                  cursor: loading ? 'wait' : 'pointer'
                }}
              >
                {loading ? 'กำลังค้นหา...' : 'ค้นหา'}
              </button>
            </form>

            {/* Results List */}
            <div style={{ maxHeight: '350px', overflowY: 'auto' }}>
              {loading && (
                <div style={{ textAlign: 'center', padding: '30px', color: '#64748b' }}>
                  ⏳ กำลังค้นหาข้อมูลการจอง...
                </div>
              )}

              {!loading && searched && results.length === 0 && (
                <div style={{ textAlign: 'center', padding: '30px', color: '#64748b' }}>
                  ❌ ไม่พบรายการจองที่ตรงกับ "{query}"
                </div>
              )}

              {!loading && results.map((item) => {
                const isApproved = item.status === 'APPROVED';
                const isPending = item.status === 'PENDING';
                const badgeBg = isApproved ? '#16a34a' : isPending ? '#d97706' : '#dc2626';
                const statusLabel = isApproved ? 'อนุมัติแล้ว' : isPending ? 'รออนุมัติ' : 'ปฏิเสธ';

                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedBooking(item)}
                    style={{
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      borderRadius: '12px',
                      padding: '14px 16px',
                      marginBottom: '10px',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      display: 'flex',
                      justify: 'space-between',
                      alignItems: 'center'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.borderColor = '#2563eb'}
                    onMouseLeave={(e) => e.currentTarget.style.borderColor = '#e2e8f0'}
                  >
                    <div>
                      <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '15px' }}>
                        {item.bookerName} <span style={{ fontSize: '13px', color: '#64748b', fontWeight: 400 }}>({item.department})</span>
                      </div>
                      <div style={{ fontSize: '13px', color: '#3b82f6', fontWeight: 600, marginTop: '2px' }}>
                        {item.room} | 📅 {item.date} ({item.startTime}-{item.endTime} น.)
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                      <span style={{
                        background: badgeBg,
                        color: '#ffffff',
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '4px 8px',
                        borderRadius: '6px'
                      }}>
                        {statusLabel}
                      </span>
                      <span style={{ fontSize: '12px', color: '#2563eb', fontWeight: 600 }}>
                        ดูใบยืนยัน 🎟️
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Ticket Modal view when selected */}
      {selectedBooking && (
        <BookingTicketModal
          booking={selectedBooking}
          onClose={() => setSelectedBooking(null)}
        />
      )}
    </>
  );
}
