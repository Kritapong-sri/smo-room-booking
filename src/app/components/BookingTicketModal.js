'use client';
import { useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { Ticket, Download, Copy, Check, CheckCircle2, Clock, XCircle, AlertCircle } from 'lucide-react';

export default function BookingTicketModal({ booking, onClose }) {
  const ticketRef = useRef(null);
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!booking) return null;

  const refCode = `SMO-${booking.id.slice(-6).toUpperCase()}`;
  const isApproved = booking.status === 'APPROVED';
  const isPending = booking.status === 'PENDING';
  const isRejected = booking.status === 'REJECTED';

  const badgeBg = isApproved ? '#16a34a' : isPending ? '#d97706' : '#dc2626';
  const badgeText = isApproved ? 'อนุมัติแล้ว (APPROVED)' : isPending ? 'รออนุมัติ (PENDING)' : 'ปฏิเสธการจอง (REJECTED)';

  const startDateStr = booking.date;
  const endDateStr = booking.endDate || booking.date;
  const isCrossDay = startDateStr !== endDateStr;

  // Calculate duration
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

  const createdDateStr = booking.createdAt 
    ? new Date(booking.createdAt).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })
    : '-';

  // Handle Download Ticket as PNG
  const handleDownloadImage = async () => {
    if (!ticketRef.current || downloading) return;
    try {
      setDownloading(true);
      const canvas = await html2canvas(ticketRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
      });
      const link = document.createElement('a');
      link.download = `Booking_Ticket_${refCode}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      console.error('Error rendering ticket image:', err);
      alert('ไม่สามารถเซฟรูปภาพได้ กรุณาใช้วิธีแคปหน้าจอแทน');
    } finally {
      setDownloading(false);
    }
  };

  // Copy Direct Link
  const handleCopyLink = () => {
    const url = `${window.location.origin}/ticket/${booking.id}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(15, 23, 42, 0.75)',
      backdropFilter: 'blur(4px)',
      zIndex: 1000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px',
      overflowY: 'auto'
    }}>
      <div style={{
        background: '#ffffff',
        borderRadius: '20px',
        maxWidth: '480px',
        width: '100%',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.3)',
        overflow: 'hidden',
        position: 'relative',
        animation: 'fadeIn 0.2s ease-out'
      }}>

        {/* Modal Header */}
        <div style={{
          padding: '16px 20px',
          background: '#0f172a',
          color: '#ffffff',
          display: 'flex',
          justify: 'space-between',
          alignItems: 'center'
        }}>
          <span style={{ fontWeight: 600, fontSize: '15px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Ticket size={18} /> ใบยืนยันการจองห้องกิจกรรม
          </span>
          <button 
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#94a3b8',
              fontSize: '20px',
              cursor: 'pointer',
              lineHeight: 1
            }}
          >
            ✕
          </button>
        </div>

        {/* Printable Ticket Area */}
        <div 
          ref={ticketRef} 
          style={{ 
            padding: '28px 24px', 
            backgroundColor: '#ffffff',
            position: 'relative'
          }}
        >
          {/* Top Brand Header */}
          <div style={{
            textAlign: 'center',
            paddingBottom: '16px',
            borderBottom: '2px dashed #e2e8f0',
            marginBottom: '20px'
          }}>
            <div style={{ fontSize: '12px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '1px' }}>
              สโมสรนักศึกษา | STUDENT UNION
            </div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>
              บัตรยืนยันการขอจองห้อง
            </div>
            <div style={{ 
              display: 'inline-block', 
              background: '#f1f5f9', 
              padding: '4px 12px', 
              borderRadius: '20px', 
              fontSize: '12px', 
              fontFamily: 'monospace', 
              fontWeight: 700, 
              color: '#334155',
              marginTop: '8px' 
            }}>
              REF: {refCode}
            </div>
          </div>

          {/* Status Badge Banner */}
          <div style={{
            background: badgeBg,
            color: '#ffffff',
            textAlign: 'center',
            padding: '10px 16px',
            borderRadius: '12px',
            fontWeight: 700,
            fontSize: '14px',
            marginBottom: '20px',
            boxShadow: '0 4px 10px rgba(0,0,0,0.1)'
          }}>
            {badgeText}
          </div>

          {/* Booking Info Grid */}
          <div style={{
            background: '#f8fafc',
            borderRadius: '14px',
            padding: '16px 18px',
            border: '1px solid #e2e8f0',
            fontSize: '14px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <span style={{ color: '#64748b', fontWeight: 500 }}>ผู้ขอจอง:</span>
              <span style={{ color: '#0f172a', fontWeight: 700 }}>{booking.bookerName}</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <span style={{ color: '#64748b', fontWeight: 500 }}>สังกัด/หน่วยงาน:</span>
              <span style={{ color: '#0f172a', fontWeight: 600 }}>
                {booking.department === 'ชมรม (โปรดระบุ)' ? (booking.clubName || 'ชมรม') : booking.department}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <span style={{ color: '#64748b', fontWeight: 500 }}>ห้องที่ขอจอง:</span>
              <span style={{ color: '#2563eb', fontWeight: 700, fontSize: '15px' }}>{booking.room}</span>
            </div>

            {isCrossDay ? (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ color: '#64748b', fontWeight: 500 }}>วันเริ่ม:</span>
                  <span style={{ color: '#0f172a', fontWeight: 600 }}>{startDateStr} ({booking.startTime} น.)</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ color: '#64748b', fontWeight: 500 }}>วันสิ้นสุด:</span>
                  <span style={{ color: '#0f172a', fontWeight: 600 }}>{endDateStr} ({booking.endTime} น.)</span>
                </div>
              </>
            ) : (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ color: '#64748b', fontWeight: 500 }}>วันที่:</span>
                  <span style={{ color: '#0f172a', fontWeight: 600 }}>{startDateStr}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ color: '#64748b', fontWeight: 500 }}>เวลา:</span>
                  <span style={{ color: '#0f172a', fontWeight: 600 }}>{booking.startTime} - {booking.endTime} น.</span>
                </div>
              </>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <span style={{ color: '#64748b', fontWeight: 500 }}>ระยะเวลา:</span>
              <span style={{ color: '#0f172a', fontWeight: 600 }}>{durationDisplayStr}</span>
            </div>

            <div style={{ 
              marginTop: '10px', 
              paddingTop: '10px', 
              borderTop: '1px dashed #cbd5e1', 
              display: 'flex', 
              flexDirection: 'column', 
              gap: '4px' 
            }}>
              <span style={{ color: '#64748b', fontWeight: 500, fontSize: '13px' }}>วัตถุประสงค์การใช้งาน:</span>
              <span style={{ color: '#334155', fontWeight: 500, fontSize: '13px', lineHeight: '1.4' }}>
                {booking.purpose || '-'}
              </span>
            </div>
          </div>

          {/* Watermark Notice Footer inside Printable area */}
          <div style={{
            marginTop: '16px',
            textAlign: 'center',
            fontSize: '11px',
            color: '#94a3b8',
            display: 'flex',
            justify: 'space-between',
            alignItems: 'center'
          }}>
            <span>ออกเมื่อ: {createdDateStr}</span>
            <span>ระบบจองห้อง สโมสรนักศึกษา</span>
          </div>
        </div>

        {/* Action Buttons Bar */}
        <div style={{
          padding: '16px 20px',
          background: '#f8fafc',
          borderTop: '1px solid #e2e8f0',
          display: 'flex',
          gap: '10px',
          flexWrap: 'wrap'
        }}>
          <button
            onClick={handleDownloadImage}
            disabled={downloading}
            style={{
              flex: 1,
              background: '#2563eb',
              color: '#ffffff',
              border: 'none',
              padding: '12px 14px',
              borderRadius: '10px',
              fontWeight: 600,
              fontSize: '14px',
              cursor: downloading ? 'wait' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px'
            }}
          >
            {downloading ? 'กำลังสร้างรูป...' : <><Download size={16} /> เซฟภาพสลิป</>}
          </button>

          <button
            onClick={handleCopyLink}
            style={{
              background: copied ? '#16a34a' : '#f1f5f9',
              color: copied ? '#ffffff' : '#334155',
              border: '1px solid #cbd5e1',
              padding: '12px 14px',
              borderRadius: '10px',
              fontWeight: 600,
              fontSize: '14px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px'
            }}
          >
            {copied ? <><Check size={16} /> คัดลอกแล้ว!</> : <><Copy size={16} /> คัดลอกลิงก์</>}
          </button>
        </div>

      </div>
    </div>
  );
}
