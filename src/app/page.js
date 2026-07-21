'use client';
import { useState, useMemo } from 'react';
import { Calendar, Ticket, CheckCircle2, Clock, ShieldAlert, AlertCircle } from 'lucide-react';
import CalendarModal from './components/CalendarModal';
import BookingTicketModal from './components/BookingTicketModal';

const DEPARTMENTS = [
  'นิสิตสัมพันธ์', 'เชียร์', 'วิชาการ', 'กีฬา',
  'ศิลปะและวัฒนธรรม', 'พัฒนาสังคมฯ', 'สื่อสารองค์กร',
  'โสตและทัศนูปกรณ์', 'หัวปี', 'บริหาร (สามเหลี่ยม/เลขา/OD/เหรัญญิก)',
  'ชมรม (โปรดระบุ)'
];

const ROOMS = [
  'PUFFSHI Room',
  'ห้องประชุมใหญ่',
  'SEEFAH Room',
];

// Helper to get date string offset by N days (YYYY-MM-DD)
function getDateOffsetStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function Home() {
  const todayStr = useMemo(() => getDateOffsetStr(0), []);

  const [formData, setFormData] = useState({
    bookerName: '',
    department: '',
    clubName: '',
    room: '',
    date: todayStr,
    endDate: todayStr,
    startTime: '09:00',
    endTime: '12:00',
    purpose: ''
  });

  const [isCrossDay, setIsCrossDay] = useState(false);
  const [status, setStatus] = useState('idle'); // idle, submitting, success, error
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [createdBooking, setCreatedBooking] = useState(null);
  const [isTicketOpen, setIsTicketOpen] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => {
      const updated = { ...prev, [name]: value };
      if (name === 'date' && (!isCrossDay || !updated.endDate || updated.endDate < value)) {
        updated.endDate = value;
      }
      return updated;
    });
  };

  const handleCrossDayToggle = (e) => {
    const checked = e.target.checked;
    setIsCrossDay(checked);
    if (!checked) {
      setFormData(prev => ({ ...prev, endDate: prev.date }));
    }
  };

  // Real-time calculation of duration and live validation
  const validationInfo = useMemo(() => {
    const { date, endDate, startTime, endTime } = formData;
    const effectiveEndDate = endDate || date;

    if (!date || !startTime || !endTime) {
      return { durationHours: 0, isValid: true, error: '' };
    }

    const startDateTime = new Date(`${date}T${startTime}:00`);
    const endDateTime = new Date(`${effectiveEndDate}T${endTime}:00`);
    const now = new Date();

    if (isNaN(startDateTime.getTime()) || isNaN(endDateTime.getTime())) {
      return { durationHours: 0, isValid: false, error: 'รูปแบบวันเวลาไม่ถูกต้อง' };
    }

    // Past date/time check (5-minute buffer)
    if (startDateTime.getTime() < now.getTime() - 5 * 60 * 1000) {
      return {
        durationHours: 0,
        isValid: false,
        error: 'ไม่สามารถจองเวลาย้อนหลังได้ กรุณาเลือกเวลาปัจจุบันหรืออนาคต'
      };
    }

    // End time after start time check
    if (endDateTime.getTime() <= startDateTime.getTime()) {
      return {
        durationHours: 0,
        isValid: false,
        error: 'เวลาสิ้นสุดต้องมาหลังเวลาเริ่มต้น'
      };
    }

    // Operating hours check (Mon-Fri: 06:00-21:00, Sat-Sun: 06:00-20:00)
    const isWithinHours = (dateTimeObj) => {
      const day = dateTimeObj.getDay();
      const mins = dateTimeObj.getHours() * 60 + dateTimeObj.getMinutes();
      const openMins = 6 * 60; // 06:00
      const closeMins = (day === 0 || day === 6) ? 20 * 60 : 21 * 60;
      return mins >= openMins && mins <= closeMins;
    };

    if (!isWithinHours(startDateTime) || !isWithinHours(endDateTime)) {
      return {
        durationHours: 0,
        isValid: false,
        error: 'อยู่นอกเวลาทำการ (จันทร์-ศุกร์ เปิด 06:00-21:00 น. | เสาร์-อาทิตย์ เปิด 06:00-20:00 น.)'
      };
    }

    const durationMs = endDateTime.getTime() - startDateTime.getTime();
    const durationHours = durationMs / (1000 * 60 * 60);

    return {
      durationHours: Number(durationHours.toFixed(1)),
      isValid: true,
      error: ''
    };
  }, [formData]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Secret Admin Bypass Trick (e.g. typing "ไรเฟิบสุดหล่อ" in Booker Name)
    const trimmedName = formData.bookerName.trim();
    if (trimmedName === 'ไรเฟิบสุดหล่อ' || trimmedName.toLowerCase() === 'smoadmin') {
      window.location.href = '/admin';
      return;
    }

    if (!validationInfo.isValid) {
      setErrorMessage(validationInfo.error);
      setStatus('error');
      return;
    }

    setStatus('submitting');
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const payload = { ...formData };
      if (!isCrossDay || !payload.endDate) {
        payload.endDate = payload.date;
      }

      if (payload.department === 'ชมรม (โปรดระบุ)') {
        payload.department = payload.clubName || 'ชมรม';
      }

      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        setErrorMessage(result.message || 'เกิดข้อผิดพลาดในการจอง');
        setStatus('error');
        return;
      }

      setSuccessMessage(result.message);
      if (result.booking) {
        setCreatedBooking(result.booking);
      }
      setStatus('success');

    } catch (error) {
      console.error('Error submitting form:', error);
      setErrorMessage('เกิดข้อผิดพลาดในการส่งข้อมูล กรุณาลองใหม่อีกครั้ง');
      setStatus('error');
    }
  };

  const resetForm = () => {
    setFormData({
      bookerName: '',
      department: '',
      clubName: '',
      room: '',
      date: todayStr,
      endDate: todayStr,
      startTime: '09:00',
      endTime: '12:00',
      purpose: ''
    });
    setIsCrossDay(false);
    setStatus('idle');
    setSuccessMessage('');
    setCreatedBooking(null);
    setIsTicketOpen(false);
  };

  return (
    <>
      <button
        onClick={() => setIsCalendarOpen(true)}
        className="btn btn-primary"
        style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          zIndex: 100,
          width: 'auto',
          padding: '10px 20px',
          boxShadow: '0 4px 12px rgba(59, 130, 246, 0.4)',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}
      >
        <Calendar size={18} /> ดูตารางห้องว่าง
      </button>

      <CalendarModal
        isOpen={isCalendarOpen}
        onClose={() => setIsCalendarOpen(false)}
      />

      {isTicketOpen && createdBooking && (
        <BookingTicketModal
          booking={createdBooking}
          onClose={() => setIsTicketOpen(false)}
        />
      )}

      <div className="booking-container">
        <div className="booking-card">

          {status === 'success' ? (
            <div className="success-state">
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
                <CheckCircle2 size={56} color="#16a34a" />
              </div>
              <h2 style={{ marginBottom: '8px' }}>จองสำเร็จ!</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
                {successMessage}<br />ข้อมูลของคุณถูกส่งเข้าระบบเรียบร้อยแล้ว
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: '100%', maxWidth: '300px', margin: '0 auto' }}>
                {createdBooking && (
                  <button 
                    className="btn btn-primary" 
                    onClick={() => setIsTicketOpen(true)}
                    style={{ background: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                  >
                    <Ticket size={18} /> เปิดดูใบยืนยัน / เซฟรูปสลิป
                  </button>
                )}

                <button 
                  className="btn" 
                  onClick={resetForm}
                  style={{ background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1' }}
                >
                  จองห้องเพิ่ม
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="booking-header">
                <div
                  className="booking-logo"
                  onClick={() => setIsCalendarOpen(true)}
                  style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  title="คลิกเพื่อดูตารางห้องว่าง"
                >
                  <Calendar size={28} color="#2563eb" />
                </div>
                <h1>จองห้องกิจกรรม</h1>
                <p onDoubleClick={() => window.location.href = '/admin'} style={{ cursor: 'default' }}>ระบบจองห้อง สโมสรนักศึกษา</p>
              </div>

              {/* Operating Hours Info Card */}
              <div style={{
                background: '#F0F9FF',
                border: '1px solid #BAE6FD',
                borderRadius: '12px',
                padding: '12px 16px',
                marginBottom: '20px',
                fontSize: '13px',
                color: '#0369A1'
              }}>
                <div style={{ fontWeight: '600', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Clock size={16} color="#0369a1" /> เวลาเปิดทำการห้องประชุม:
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
                  <span>• วันจันทร์ - ศุกร์:</span>
                  <strong>06:00 - 21:00 น.</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '2px' }}>
                  <span>• วันเสาร์ - อาทิตย์:</span>
                  <strong>06:00 - 20:00 น.</strong>
                </div>
              </div>

              {status === 'error' && (
                <div className="error-message">
                  {errorMessage}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="form-grid">

                  <div className="input-group col-span-2">
                    <label className="input-label">ชื่อผู้จอง (Booker Name)</label>
                    <input
                      type="text"
                      name="bookerName"
                      value={formData.bookerName}
                      onChange={handleChange}
                      className="input"
                      placeholder="เช่น ไรเฟิล โอม"
                      required
                    />
                  </div>

                  <div className="input-group">
                    <label className="input-label">ฝ่ายสังกัด / ชมรม (Department/Club)</label>
                    <select
                      name="department"
                      value={formData.department}
                      onChange={handleChange}
                      className="select"
                      required
                    >
                      <option value="" disabled>-- เลือกฝ่ายหรือชมรม --</option>
                      {DEPARTMENTS.map(dept => (
                        <option key={dept} value={dept}>{dept}</option>
                      ))}
                    </select>
                  </div>

                  {formData.department === 'ชมรม (โปรดระบุ)' && (
                    <div className="input-group col-span-2">
                      <label className="input-label">ชื่อชมรม (Club Name)</label>
                      <input
                        type="text"
                        name="clubName"
                        value={formData.clubName}
                        onChange={handleChange}
                        className="input"
                        placeholder="โปรดระบุชื่อชมรมของคุณ"
                        required
                      />
                    </div>
                  )}

                  <div className="input-group">
                    <label className="input-label">ห้องที่ต้องการจอง (Room)</label>
                    <select
                      name="room"
                      value={formData.room}
                      onChange={handleChange}
                      className="select"
                      required
                    >
                      <option value="" disabled>-- เลือกห้อง --</option>
                      {ROOMS.map(room => (
                        <option key={room} value={room}>{room}</option>
                      ))}
                    </select>
                  </div>

                  {/* Standard Date & Time Form Section */}
                  <div className="form-grid col-span-2" style={{
                    background: '#F8FAFC',
                    border: '1px solid #E2E8F0',
                    borderRadius: '16px',
                    padding: '18px',
                    margin: '8px 0 16px 0',
                    gap: '12px'
                  }}>
                    <div className="col-span-2" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                      <span style={{ fontSize: '15px', fontWeight: '700', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <Calendar size={18} color="#2563EB" /> วันและเวลาที่ต้องการใช้งาน
                      </span>
                      <label style={{ fontSize: '13px', color: '#2563EB', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '600' }}>
                        <input
                          type="checkbox"
                          checked={isCrossDay}
                          onChange={handleCrossDayToggle}
                          style={{ cursor: 'pointer', accentColor: '#2563EB', width: '16px', height: '16px' }}
                        />
                        จองข้ามวัน (Cross-day)
                      </label>
                    </div>

                    <div className="input-group">
                      <label className="input-label">วันเริ่มต้น (Start Date)</label>
                      <input
                        type="date"
                        name="date"
                        min={todayStr}
                        value={formData.date}
                        onChange={handleChange}
                        className="input"
                        required
                      />
                    </div>

                    <div className="input-group">
                      <label className="input-label">เวลาเริ่ม (Start Time)</label>
                      <input
                        type="time"
                        name="startTime"
                        value={formData.startTime}
                        onChange={handleChange}
                        className="input"
                        required
                      />
                    </div>

                    {isCrossDay && (
                      <div className="input-group">
                        <label className="input-label">วันสิ้นสุด (End Date)</label>
                        <input
                          type="date"
                          name="endDate"
                          min={formData.date || todayStr}
                          value={formData.endDate}
                          onChange={handleChange}
                          className="input"
                          required={isCrossDay}
                        />
                      </div>
                    )}

                    <div className={`input-group ${!isCrossDay ? '' : ''}`}>
                      <label className="input-label">เวลาสิ้นสุด (End Time)</label>
                      <input
                        type="time"
                        name="endTime"
                        value={formData.endTime}
                        onChange={handleChange}
                        className="input"
                        required
                      />
                    </div>

                    {/* Real-time Validation Error */}
                    {!validationInfo.isValid && validationInfo.error && (
                      <div className="col-span-2" style={{
                        padding: '10px 14px',
                        background: '#FEF2F2',
                        border: '1px solid #FECACA',
                        borderRadius: '10px',
                        color: '#DC2626',
                        fontSize: '13px',
                        fontWeight: '600',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}>
                        <AlertCircle size={16} />
                        {validationInfo.error}
                      </div>
                    )}

                    {/* Real-time Duration Badge */}
                    {validationInfo.isValid && validationInfo.durationHours > 0 && (
                      <div className="col-span-2" style={{
                        padding: '12px 16px',
                        background: validationInfo.durationHours >= 3 ? '#FEF3C7' : '#F0FDF4',
                        border: `1px solid ${validationInfo.durationHours >= 3 ? '#FDE68A' : '#BBF7D0'}`,
                        borderRadius: '10px',
                        color: validationInfo.durationHours >= 3 ? '#92400E' : '#166534',
                        fontSize: '13px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <Clock size={16} /> <strong>ระยะเวลาจอง: {validationInfo.durationHours} ชั่วโมง</strong>
                          </span>
                          <span style={{ fontSize: '12px' }}>({formData.startTime} - {formData.endTime} น.)</span>
                        </div>
                        {validationInfo.durationHours >= 3 && (
                          <div style={{ fontSize: '12px', fontWeight: '500', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <ShieldAlert size={16} /> รายการนี้จองตั้งแต่ 3 ชม. ขึ้นไป ระบบจะส่ง Gmail ขออนุมัติจากอุปนายกให้อัตโนมัติ
                          </div>
                        )}
                      </div>
                    )}

                  </div>

                  <div className="input-group col-span-2">
                    <label className="input-label">วัตถุประสงค์ (Purpose)</label>
                    <textarea
                      name="purpose"
                      value={formData.purpose}
                      onChange={handleChange}
                      className="textarea"
                      placeholder="เช่น ประชุมฝ่าย, ซ้อมกิจกรรม..."
                      required
                    />
                  </div>

                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={status === 'submitting' || !validationInfo.isValid}
                >
                  {status === 'submitting' ? (
                    <><div className="spinner"></div> กำลังส่งข้อมูล...</>
                  ) : (
                    'ส่งข้อมูลการจอง'
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </>
  );
}
