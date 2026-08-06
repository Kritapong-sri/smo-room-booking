'use client';
import { useState, useMemo, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';

function toYYYYMMDD(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseYYYYMMDD(str) {
  if (!str) return new Date();
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function formatDateDisplay(str) {
  if (!str) return '';
  const [y, m, d] = str.split('-');
  return `${m}/${d}/${y}`;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const DAY_NAMES = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export default function CustomDatePicker({
  date,
  endDate,
  isCrossDay,
  onChangeDate,
  minDate,
  label
}) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  // Initial view month based on selected date
  const selectedDateObj = useMemo(() => parseYYYYMMDD(date), [date]);
  const [viewYear, setViewYear] = useState(selectedDateObj.getFullYear());
  const [viewMonth, setViewMonth] = useState(selectedDateObj.getMonth());

  // Range selection mode state when cross-day is enabled: 'start' or 'end'
  const [selectingStep, setSelectingStep] = useState('start');

  // Keep view month synced when date prop changes while closed
  useEffect(() => {
    if (!isOpen && date) {
      const dObj = parseYYYYMMDD(date);
      setViewYear(dObj.getFullYear());
      setViewMonth(dObj.getMonth());
    }
  }, [date, isOpen]);

  // Close popover when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(prev => prev - 1);
    } else {
      setViewMonth(prev => prev - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(prev => prev + 1);
    } else {
      setViewMonth(prev => prev + 1);
    }
  };

  // Generate 42 calendar grid cells (6 rows x 7 days)
  const calendarCells = useMemo(() => {
    const cells = [];
    const firstDayIndex = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    // Previous month padding
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const d = new Date(viewYear, viewMonth - 1, daysInPrevMonth - i);
      cells.push({
        dateStr: toYYYYMMDD(d),
        dayNum: daysInPrevMonth - i,
        isCurrentMonth: false
      });
    }

    // Current month days
    for (let i = 1; i <= daysInMonth; i++) {
      const d = new Date(viewYear, viewMonth, i);
      cells.push({
        dateStr: toYYYYMMDD(d),
        dayNum: i,
        isCurrentMonth: true
      });
    }

    // Next month padding to reach 42 cells
    const remainingSlots = 42 - cells.length;
    for (let i = 1; i <= remainingSlots; i++) {
      const d = new Date(viewYear, viewMonth + 1, i);
      cells.push({
        dateStr: toYYYYMMDD(d),
        dayNum: i,
        isCurrentMonth: false
      });
    }

    return cells;
  }, [viewYear, viewMonth]);

  const handleDayClick = (cell) => {
    if (minDate && cell.dateStr < minDate) return;

    if (!isCrossDay) {
      onChangeDate(cell.dateStr, cell.dateStr);
      setIsOpen(false);
    } else {
      if (selectingStep === 'start') {
        onChangeDate(cell.dateStr, cell.dateStr);
        setSelectingStep('end');
      } else {
        if (cell.dateStr >= date) {
          onChangeDate(date, cell.dateStr);
          setSelectingStep('start');
          setIsOpen(false);
        } else {
          // If clicked date is before start date, reset start date
          onChangeDate(cell.dateStr, cell.dateStr);
          setSelectingStep('end');
        }
      }
    }
  };

  const todayStr = useMemo(() => toYYYYMMDD(new Date()), []);

  // Display text in input box
  const displayText = useMemo(() => {
    if (!date) return '';
    const startFormatted = formatDateDisplay(date);
    if (isCrossDay) {
      const endFormatted = formatDateDisplay(endDate || date);
      return `${startFormatted} - ${endFormatted}`;
    }
    return startFormatted;
  }, [date, endDate, isCrossDay]);

  return (
    <div className="custom-datepicker-wrapper" ref={containerRef} style={{ position: 'relative', width: '100%' }}>
      {label && <label className="input-label">{label}</label>}

      {/* Main Input Box displaying date/range with icon */}
      <div
        className={`custom-datepicker-input ${isOpen ? 'focused' : ''}`}
        onClick={() => setIsOpen(prev => !prev)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '10px 14px',
          background: '#ffffff',
          border: isOpen ? '1px solid #0284c7' : '1px solid #cbd5e1',
          boxShadow: isOpen ? '0 0 0 3px rgba(2, 132, 199, 0.15)' : '0 1px 2px rgba(0,0,0,0.03)',
          borderRadius: '10px',
          cursor: 'pointer',
          userSelect: 'none',
          transition: 'all 0.2s ease',
          fontSize: '14px',
          fontWeight: '500',
          color: '#0f172a'
        }}
      >
        <span style={{ color: displayText ? '#0f172a' : '#94a3b8', letterSpacing: '0.3px' }}>
          {displayText || 'MM/DD/YYYY'}
        </span>
        <CalendarIcon size={18} color="#64748b" />
      </div>

      {/* Popover Calendar Modal Card */}
      {isOpen && (
        <div
          className="custom-datepicker-popover"
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            left: 0,
            zIndex: 1000,
            width: '320px',
            background: '#ffffff',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 12px 36px rgba(0, 0, 0, 0.12), 0 4px 12px rgba(0, 0, 0, 0.06)',
            padding: '16px',
            animation: 'fadeInScale 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
          }}
        >
          {/* Header Controls: < Month Year > */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '16px',
              padding: '0 4px'
            }}
          >
            <button
              type="button"
              onClick={handlePrevMonth}
              style={{
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                padding: '6px',
                borderRadius: '8px',
                color: '#334155',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <ChevronLeft size={18} />
            </button>

            <span style={{ fontSize: '15px', fontWeight: '700', color: '#1e293b' }}>
              {MONTH_NAMES[viewMonth]} {viewYear}
            </span>

            <button
              type="button"
              onClick={handleNextMonth}
              style={{
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                padding: '6px',
                borderRadius: '8px',
                color: '#334155',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <ChevronRight size={18} />
            </button>
          </div>

          {/* Days of Week Row Header */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              background: '#f8fafc',
              borderRadius: '8px',
              padding: '6px 0',
              marginBottom: '8px',
              textAlign: 'center'
            }}
          >
            {DAY_NAMES.map((day, idx) => (
              <span key={idx} style={{ fontSize: '12px', fontWeight: '600', color: '#64748b' }}>
                {day}
              </span>
            ))}
          </div>

          {/* Days 7-column Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px' }}>
            {calendarCells.map((cell, idx) => {
              const isDisabled = minDate && cell.dateStr < minDate;
              const isStart = cell.dateStr === date;
              const isEnd = isCrossDay && cell.dateStr === endDate;
              const isSelected = isStart || isEnd;
              const isInRange = isCrossDay && date && endDate && cell.dateStr > date && cell.dateStr < endDate;
              const isToday = cell.dateStr === todayStr;

              let cellStyle = {
                height: '38px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '13px',
                fontWeight: isSelected ? '700' : '500',
                borderRadius: '8px',
                cursor: isDisabled ? 'not-allowed' : 'pointer',
                position: 'relative',
                transition: 'all 0.15s ease',
                color: '#1e293b',
                background: 'transparent'
              };

              if (!cell.isCurrentMonth) {
                cellStyle.color = '#94a3b8';
              }

              if (isDisabled) {
                cellStyle.color = '#cbd5e1';
                cellStyle.opacity = 0.5;
              }

              if (isInRange) {
                cellStyle.background = '#e0f2fe';
                cellStyle.color = '#0369a1';
                cellStyle.borderRadius = '0';
              }

              if (isSelected && !isDisabled) {
                cellStyle.background = '#0284c7';
                cellStyle.color = '#ffffff';
                cellStyle.borderRadius = '8px';
                cellStyle.boxShadow = '0 2px 8px rgba(2, 132, 199, 0.4)';
              }

              return (
                <div
                  key={idx}
                  onClick={() => handleDayClick(cell)}
                  style={cellStyle}
                  className={!isDisabled && !isSelected ? 'day-cell-hover' : ''}
                >
                  {cell.dayNum}
                  {isToday && !isSelected && (
                    <span
                      style={{
                        position: 'absolute',
                        bottom: '4px',
                        width: '4px',
                        height: '4px',
                        borderRadius: '50%',
                        background: '#0284c7'
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
