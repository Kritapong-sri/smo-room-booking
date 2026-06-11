'use client';
import { useState, useEffect } from 'react';
import styles from './page.module.css';

export default function AdminDashboard() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Password protection (Very basic for prototype)
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState('');

  const fetchBookings = async () => {
    try {
      const res = await fetch('/api/admin/bookings');
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      setBookings(data.bookings);
    } catch (err) {
      setError('ไม่สามารถดึงข้อมูลได้');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchBookings();
    }
  }, [isAuthenticated]);

  const handleLogin = (e) => {
    e.preventDefault();
    if (password === 'vp1234') { // Simple hardcoded password for now
      setIsAuthenticated(true);
    } else {
      alert('รหัสผ่านไม่ถูกต้อง');
    }
  };

  const updateStatus = async (id, newStatus) => {
    try {
      const res = await fetch(`/api/admin/bookings/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (!res.ok) throw new Error('Failed to update');
      
      // Update local state
      setBookings(prev => 
        prev.map(b => b.id === id ? { ...b, status: newStatus } : b)
      );
    } catch (err) {
      alert('เกิดข้อผิดพลาดในการอัปเดตสถานะ');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className={styles.loginContainer}>
        <div className={styles.loginCard}>
          <h2>สำหรับอุปนายก (Admin)</h2>
          <form onSubmit={handleLogin} className={styles.loginForm}>
            <input 
              type="password" 
              placeholder="รหัสผ่าน" 
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="input"
            />
            <button type="submit" className="btn btn-primary">เข้าสู่ระบบ</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.dashboard}>
      <header className={styles.header}>
        <h1>ระบบจัดการการจองห้อง (Admin)</h1>
        <button onClick={() => setIsAuthenticated(false)} className="btn">ออกจากระบบ</button>
      </header>

      {loading ? (
        <p>กำลังโหลดข้อมูล...</p>
      ) : error ? (
        <p className={styles.error}>{error}</p>
      ) : (
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>วันที่</th>
                <th>เวลา</th>
                <th>ห้อง</th>
                <th>ผู้จอง</th>
                <th>ฝ่าย/ชมรม</th>
                <th>วัตถุประสงค์</th>
                <th>สถานะ</th>
                <th>จัดการ</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map(booking => (
                <tr key={booking.id} className={booking.status === 'PENDING' ? styles.pendingRow : ''}>
                  <td>{booking.date}</td>
                  <td>{booking.startTime} - {booking.endTime}</td>
                  <td>{booking.room}</td>
                  <td>{booking.bookerName}</td>
                  <td>{booking.department} {booking.clubName ? `(${booking.clubName})` : ''}</td>
                  <td>{booking.purpose}</td>
                  <td>
                    <span className={`${styles.badge} ${styles[booking.status.toLowerCase()]}`}>
                      {booking.status === 'PENDING' ? 'รออนุมัติ' : 
                       booking.status === 'APPROVED' ? 'อนุมัติแล้ว' : 'ปฏิเสธ'}
                    </span>
                  </td>
                  <td>
                    {booking.status === 'PENDING' && (
                      <div className={styles.actions}>
                        <button 
                          onClick={() => updateStatus(booking.id, 'APPROVED')}
                          className={`${styles.actionBtn} ${styles.approveBtn}`}
                        >
                          อนุมัติ
                        </button>
                        <button 
                          onClick={() => updateStatus(booking.id, 'REJECTED')}
                          className={`${styles.actionBtn} ${styles.rejectBtn}`}
                        >
                          ไม่อนุมัติ
                        </button>
                      </div>
                    )}
                    {booking.status === 'APPROVED' && (
                      <button 
                        onClick={() => updateStatus(booking.id, 'REJECTED')}
                        className={`${styles.actionBtn} ${styles.rejectBtn}`}
                      >
                        ยกเลิก
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {bookings.length === 0 && (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center' }}>ไม่มีข้อมูลการจอง</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
