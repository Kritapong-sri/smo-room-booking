import './globals.css';

export const metadata = {
  title: 'SMO Room Booking | ระบบจองห้องสโมสร',
  description: 'ระบบจองห้องสำหรับฝ่ายต่างๆ ในสโมสร',
};

export default function RootLayout({ children }) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
