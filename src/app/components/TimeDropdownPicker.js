'use client';
import { useMemo } from 'react';

// Helper: Convert 24-hr string 'HH:mm' to { hour12, minute, period }
function parse24To12(timeStr) {
  if (!timeStr) return { hour12: '09', minute: '00', period: 'AM' };
  const [hStr, mStr] = timeStr.split(':');
  let h = parseInt(hStr, 10);
  if (isNaN(h)) h = 9;
  let m = parseInt(mStr, 10);
  if (isNaN(m)) m = 0;

  const period = h >= 12 ? 'PM' : 'AM';
  let h12 = h % 12;
  if (h12 === 0) h12 = 12;

  const hour12 = String(h12).padStart(2, '0');
  const minute = String(m).padStart(2, '0');

  return { hour12, minute, period };
}

// Helper: Convert { hour12, minute, period } to 24-hr string 'HH:mm'
function format12To24(hour12, minute, period) {
  let h = parseInt(hour12, 10);
  if (period === 'PM' && h < 12) {
    h += 12;
  } else if (period === 'AM' && h === 12) {
    h = 0;
  }
  const hStr = String(h).padStart(2, '0');
  const mStr = String(minute).padStart(2, '0');
  return `${hStr}:${mStr}`;
}

export default function TimeDropdownPicker({ value, onChange, name, label, required }) {
  const { hour12, minute, period } = useMemo(() => parse24To12(value), [value]);

  const handleHourChange = (e) => {
    const newHour = e.target.value;
    const new24 = format12To24(newHour, minute, period);
    onChange({ target: { name, value: new24 } });
  };

  const handleMinuteChange = (e) => {
    const newMin = e.target.value;
    const new24 = format12To24(hour12, newMin, period);
    onChange({ target: { name, value: new24 } });
  };

  const handlePeriodChange = (e) => {
    const newPeriod = e.target.value;
    const new24 = format12To24(hour12, minute, newPeriod);
    onChange({ target: { name, value: new24 } });
  };

  // Hours: 01 .. 12
  const hourOptions = useMemo(() => {
    return Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
  }, []);

  // Minutes: 5-minute increments (00, 05, 10, ... 55) + custom current minute if any
  const minuteOptions = useMemo(() => {
    const opts = [];
    for (let i = 0; i < 60; i += 5) {
      opts.push(String(i).padStart(2, '0'));
    }
    if (!opts.includes(minute)) {
      opts.push(minute);
      opts.sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
    }
    return opts;
  }, [minute]);

  return (
    <div className="input-group">
      {label && <label className="input-label">{label}</label>}
      <div 
        className="time-dropdown-container"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '16px'
        }}
      >
        {/* Hour Select */}
        <select
          value={hour12}
          onChange={handleHourChange}
          className="select time-select"
          required={required}
        >
          {hourOptions.map(h => (
            <option key={h} value={h}>{h}</option>
          ))}
        </select>

        <span className="time-separator">:</span>

        {/* Minute Select */}
        <select
          value={minute}
          onChange={handleMinuteChange}
          className="select time-select"
          required={required}
        >
          {minuteOptions.map(m => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>

        <span className="time-separator">:</span>

        {/* Period Select (AM/PM) */}
        <select
          value={period}
          onChange={handlePeriodChange}
          className="select time-select"
          required={required}
        >
          <option value="AM">AM</option>
          <option value="PM">PM</option>
        </select>
      </div>
    </div>
  );
}
