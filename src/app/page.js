'use client';
import { useState } from 'react';

// ใส่ URL ของ Google Apps Script ที่ Deploy เป็น Web App
const WEBHOOK_URL = 'https://script.google.com/macros/s/AKfycbxhCPRCDtyQ09LYieXDvSMR_lbE0iM5lGCIvdqaP4QB4d0l8ZlF9OWKpd4V0RKw2P3Vuw/exec';

const DEPARTMENTS = [
  'นิสิตสัมพันธ์', 'เชียร์', 'วิชาการ', 'กีฬา',
  'ศิลปะและวัฒนธรรม', 'พัฒนาสังคมฯ', 'สื่อสารองค์กร',
  'โสตและทัศนูปกรณ์', 'หัวปี', 'บริหาร (สามเหลี่ยม/เลขา/OD/เหรัญญิก)',
  'ชมรม (โปรดระบุ)'
];

const ROOMS = [
  'Puffshi Room',
  'Simo Room',
  'ห้องกลาง',
  'ห้องshifah',
];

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

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Check if webhook is set
    if (!WEBHOOK_URL) {
      setErrorMessage('ระบบยังไม่ได้เชื่อมต่อกับ Google Sheets (ยังไม่ได้ใส่ Webhook URL)');
      setStatus('error');
      return;
    }

    setStatus('submitting');
    setErrorMessage('');

    try {
      const payload = { ...formData };
      if (payload.department === 'ชมรม (โปรดระบุ)') {
        payload.department = payload.clubName || 'ชมรม';
      }

      const response = await fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        mode: 'no-cors' // Use no-cors for simple Google Apps Script integration from frontend
      });

      // With no-cors, response is opaque, we just assume it succeeded if no network error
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
  };

  return (
    <div className="booking-container">
      <div className="booking-card">

        {status === 'success' ? (
          <div className="success-state">
            <div className="success-icon">✓</div>
            <h2 style={{ marginBottom: '8px' }}>จองห้องสำเร็จ!</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '32px' }}>
              ข้อมูลการจองของคุณถูกส่งเข้าสู่ระบบแล้ว<br />รอการยืนยันจากทางสโมสร
            </p>
            <button className="btn btn-primary" onClick={resetForm}>
              จองห้องเพิ่ม
            </button>
          </div>
        ) : (
          <>
            <div className="booking-header">
              <div className="booking-logo">📅</div>
              <h1>จองห้องกิจกรรม</h1>
              <p>ระบบจองห้อง</p>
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
  );
}
