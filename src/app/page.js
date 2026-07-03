'use client';
import { useState } from 'react';

// Use /api/bookings instead of Google Sheets

const DEPARTMENTS = [
  'นิสิตสัมพันธ์', 'เชียร์', 'วิชาการ', 'กีฬา',
  'ศิลปะและวัฒนธรรม', 'พัฒนาสังคมฯ', 'สื่อสารองค์กร',
  'โสตและทัศนูปกรณ์', 'หัวปี', 'บริหาร (สามเหลี่ยม/เลขา/OD/เหรัญญิก)',
  'ชมรม (โปรดระบุ)'
];

const ROOMS = [
  'PUFFSHI Room',
  'ห้องกลาง',
  'SEEFAH Room',
];

import Link from 'next/link';
import CalendarModal from './components/CalendarModal';

export default function Home() {
  const [formData, setFormData] = useState({
    bookerName: '',
    department: '',
    clubName: '',
    room: '',
    date: '',
    startTime: '',
    endTime: '',
    purpose: ''
  });

  const [status, setStatus] = useState('idle'); // idle, submitting, success, error
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setStatus('submitting');
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const payload = { ...formData };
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
      date: '',
      startTime: '',
      endTime: '',
      purpose: ''
    });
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
        🗓️ ดูตารางห้อง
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
                <p>ระบบจองห้อง</p>
              </div>

              <div style={{
                background: 'linear-gradient(135deg, #EFF6FF, #DBEAFE)',
                border: '1px solid #93C5FD',
                borderRadius: '12px',
                padding: '12px 16px',
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                fontSize: '13px',
                color: '#1E40AF',
              }}>
                <span style={{ fontSize: '18px' }}>🔒</span>
                <span>
                  <strong>ห้อง SIMO</strong> สำหรับสมาชิกสโมเท่านั้น — จองผ่านระบบ SMO Club ERP
                </span>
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

                  <div className="input-group col-span-2">
                    <label className="input-label">วันที่ใช้งาน (Date)</label>
                    <input
                      type="date"
                      name="date"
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

                  <div className="input-group">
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

                  <div className="input-group col-span-2">
                    <label className="input-label">วัตถุประสงค์ (Purpose)</label>
                    <textarea
                      name="purpose"
                      value={formData.purpose}
                      onChange={handleChange}
                      className="textarea"
                      placeholder="เช่น ประชุมฝ่าย, ซ้อมเต้น..."
                      required
                    />
                  </div>

                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={status === 'submitting'}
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
