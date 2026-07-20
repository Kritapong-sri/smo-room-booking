'use client';
import { useState, useMemo } from 'react';
import CalendarModal from './components/CalendarModal';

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

// Generate time slots every 30 mins from 06:00 to 21:00
const TIME_SLOTS = [];
for (let h = 6; h <= 21; h++) {
  const hourStr = String(h).padStart(2, '0');
  TIME_SLOTS.push(`${hourStr}:00`);
  if (h < 21) {
    TIME_SLOTS.push(`${hourStr}:30`);
  }
}

// Thai date formatter helper
function formatThaiDateStr(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const d = new Date(year, month - 1, day);
  if (isNaN(d.getTime())) return dateStr;

  const thaiMonths = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ];
  const thaiDays = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'];

  const dayOfWeek = thaiDays[d.getDay()];
  const thaiYear = year + 543;

  return `วัน${dayOfWeek}ที่ ${day} ${thaiMonths[month - 1]} ${thaiYear}`;
}

// Helper to get date string offset by N days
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
  const tomorrowStr = useMemo(() => getDateOffsetStr(1), []);
  const in2DaysStr = useMemo(() => getDateOffsetStr(2), []);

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

  const handleQuickDateSelect = (selectedDateStr) => {
    setFormData(prev => ({
      ...prev,
      date: selectedDateStr,
      endDate: isCrossDay ? (prev.endDate < selectedDateStr ? selectedDateStr : prev.endDate) : selectedDateStr
    }));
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
        error: '⚠️ ไม่สามารถจองเวลาย้อนหลังได้ กรุณาเลือกเวลาปัจจุบันหรืออนาคต'
      };
    }

    // End time after start time check
    if (endDateTime.getTime() <= startDateTime.getTime()) {
      return {
        durationHours: 0,
        isValid: false,
        error: '⚠️ เวลาสิ้นสุดต้องมาหลังเวลาเริ่มต้น'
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
        error: '⚠️ อยู่นอกเวลาทำการ (จันทร์-ศุกร์ เปิด 06:00-21:00 น. | เสาร์-อาทิตย์ เปิด 06:00-20:00 น.)'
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
          boxShadow: '0 4px 12px rgba(59, 130, 246, 0.4)'
        }}
      >
        🗓️ ดูตารางห้องว่าง
      </button>

      <CalendarModal
        isOpen={isCalendarOpen}
        onClose={() => setIsCalendarOpen(false)}
      />

      <div className="booking-container">
        <div className="booking-card">

          {status === 'success' ? (
            <div className="success-state">
              <div className="success-icon">✓</div>
              <h2 style={{ marginBottom: '8px' }}>จองสำเร็จ!</h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>
                {successMessage}<br />ข้อมูลของคุณถูกส่งเข้าระบบเรียบร้อยแล้ว
              </p>
              <button className="btn btn-primary" onClick={resetForm}>
                จองห้องเพิ่ม
              </button>
            </div>
          ) : (
            <>
              <div className="booking-header">
                <div
                  className="booking-logo"
                  onClick={() => setIsCalendarOpen(true)}
                  style={{ cursor: 'pointer' }}
                  title="คลิกเพื่อดูตารางห้องว่าง"
                >
                  📅
                </div>
                <h1>จองห้องกิจกรรม</h1>
                <p>ระบบจองห้อง สโมสรนักศึกษา</p>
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
                  🕒 เวลาเปิดทำการห้องประชุม:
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

                  {/* Modern Date & Time Picker UI Section */}
                  <div className="col-span-2" style={{
                    background: '#F8FAFC',
                    border: '1px solid #E2E8F0',
                    borderRadius: '16px',
                    padding: '18px',
                    margin: '8px 0 16px 0'
                  }}>
                    {/* Section Title & Cross-day Toggle */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                      <span style={{ fontSize: '15px', fontWeight: '700', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        📅 วันและเวลาที่ต้องการใช้งาน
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

                    {/* Quick Date Presets */}
                    <div className="input-group" style={{ marginBottom: '16px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <label className="input-label">วันเริ่มต้น (Start Date)</label>
                        <span style={{ fontSize: '13px', fontWeight: '600', color: '#2563EB' }}>
                          {formatThaiDateStr(formData.date)}
                        </span>
                      </div>

                      {/* Quick Date Pills */}
                      <div className="quick-date-container">
                        <button
                          type="button"
                          className={`quick-date-chip ${formData.date === todayStr ? 'active' : ''}`}
                          onClick={() => handleQuickDateSelect(todayStr)}
                        >
                          📌 วันนี้
                        </button>
                        <button
                          type="button"
                          className={`quick-date-chip ${formData.date === tomorrowStr ? 'active' : ''}`}
                          onClick={() => handleQuickDateSelect(tomorrowStr)}
                        >
                          ☀️ พรุ่งนี้
                        </button>
                        <button
                          type="button"
                          className={`quick-date-chip ${formData.date === in2DaysStr ? 'active' : ''}`}
                          onClick={() => handleQuickDateSelect(in2DaysStr)}
                        >
                          📅 +2 วัน
                        </button>
                      </div>

                      {/* Custom Date Input Trigger */}
                      <input
                        type="date"
                        name="date"
                        min={todayStr}
                        value={formData.date}
                        onChange={handleChange}
                        className="input"
                        style={{ marginTop: '8px' }}
                        required
                      />
                    </div>

                    {isCrossDay && (
                      <div className="input-group" style={{ marginBottom: '16px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <label className="input-label">วันสิ้นสุด (End Date)</label>
                          <span style={{ fontSize: '13px', fontWeight: '600', color: '#2563EB' }}>
                            {formatThaiDateStr(formData.endDate)}
                          </span>
                        </div>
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

                    {/* Start Time Slot Chips */}
                    <div className="time-chips-container" style={{ marginBottom: '16px' }}>
                      <div className="time-chips-label">
                        <span>⏰ เลือกเวลาเริ่มต้น (Start Time)</span>
                        <strong style={{ color: '#2563EB' }}>{formData.startTime} น.</strong>
                      </div>
                      <div className="time-chips-grid">
                        {TIME_SLOTS.map(timeStr => (
                          <div
                            key={`start-${timeStr}`}
                            className={`time-chip ${formData.startTime === timeStr ? 'active' : ''}`}
                            onClick={() => setFormData(prev => ({ ...prev, startTime: timeStr }))}
                          >
                            {timeStr}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* End Time Slot Chips */}
                    <div className="time-chips-container">
                      <div className="time-chips-label">
                        <span>🏁 เลือกเวลาสิ้นสุด (End Time)</span>
                        <strong style={{ color: '#2563EB' }}>{formData.endTime} น.</strong>
                      </div>
                      <div className="time-chips-grid">
                        {TIME_SLOTS.map(timeStr => {
                          const isSameDay = !isCrossDay || formData.date === formData.endDate;
                          const isDisabled = isSameDay && timeStr <= formData.startTime;
                          return (
                            <div
                              key={`end-${timeStr}`}
                              className={`time-chip ${formData.endTime === timeStr ? 'active' : ''} ${isDisabled ? 'disabled' : ''}`}
                              onClick={() => {
                                if (!isDisabled) {
                                  setFormData(prev => ({ ...prev, endTime: timeStr }));
                                }
                              }}
                            >
                              {timeStr}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Validation Error Hint */}
                    {!validationInfo.isValid && validationInfo.error && (
                      <div style={{
                        marginTop: '14px',
                        padding: '10px 14px',
                        background: '#FEF2F2',
                        border: '1px solid #FECACA',
                        borderRadius: '10px',
                        color: '#DC2626',
                        fontSize: '13px',
                        fontWeight: '600'
                      }}>
                        {validationInfo.error}
                      </div>
                    )}

                    {/* Visual Timeline & Duration Card */}
                    {validationInfo.isValid && validationInfo.durationHours > 0 && (
                      <div className="timeline-card">
                        <div className="timeline-flow">
                          <div className="timeline-node">
                            <span className="node-time">{formData.startTime} น.</span>
                            <span className="node-date">{formData.date}</span>
                          </div>
                          <div className="timeline-line">
                            <span className="duration-pill">⏱️ {validationInfo.durationHours} ชม.</span>
                            <div className="line-bar"></div>
                          </div>
                          <div className="timeline-node" style={{ textAlign: 'right' }}>
                            <span className="node-time">{formData.endTime} น.</span>
                            <span className="node-date">{formData.endDate || formData.date}</span>
                          </div>
                        </div>

                        {validationInfo.durationHours >= 3 && (
                          <div style={{
                            marginTop: '10px',
                            paddingTop: '8px',
                            borderTop: '1px rgba(255,255,255,0.2) dashed',
                            fontSize: '12px',
                            textAlign: 'center',
                            opacity: 0.95,
                            fontWeight: 500
                          }}>
                            🛡️ รายการนี้จองตั้งแต่ 3 ชม. ขึ้นไป ระบบจะส่ง Gmail ขออนุมัติจากอุปนายกให้อัตโนมัติ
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
