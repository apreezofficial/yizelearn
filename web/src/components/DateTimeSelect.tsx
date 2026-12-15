'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDaysIcon, ChevronLeftIcon, ChevronRightIcon, ChevronDownIcon } from '@heroicons/react/20/solid';
import { CustomSelect } from './CustomSelect';
import s from './DateTimeSelect.module.css';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const TIME_OPTIONS: { value: string; label: string }[] = Array.from({ length: 96 }, (_, i) => {
  const h = Math.floor(i / 4);
  const m = (i % 4) * 15;
  const value = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const label = `${h12}:${String(m).padStart(2, '0')} ${period}`;
  return { value, label };
});

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

function toYmd(y: number, m: number, d: number) {
  return `${y}-${pad2(m + 1)}-${pad2(d)}`;
}

function parseYmd(raw: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  if (month < 0 || month > 11 || day < 1 || day > 31) return null;
  return { year, month, day };
}

function formatDisplayDate(raw: string): string {
  const parsed = parseYmd(raw);
  if (!parsed) return '';
  const dt = new Date(parsed.year, parsed.month, parsed.day);
  return dt.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function CustomDateSelect({
  name,
  value,
  defaultValue = '',
  onValueChange,
  required,
  disabled,
  placeholder = 'Choose a date',
  id,
  'aria-label': ariaLabel,
}: {
  name?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (val: string) => void;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
  id?: string;
  'aria-label'?: string;
}) {
  const [internal, setInternal] = useState(defaultValue);
  const current = value !== undefined ? value : internal;
  const [open, setOpen] = useState(false);

  const initialParsed = parseYmd(current);
  const now = new Date();
  const [viewYear, setViewYear] = useState(initialParsed?.year ?? now.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialParsed?.month ?? now.getMonth());

  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const form = rootRef.current?.closest('form');
    if (!form || value !== undefined) return;
    const onReset = () => setInternal(defaultValue);
    form.addEventListener('reset', onReset);
    return () => form.removeEventListener('reset', onReset);
  }, [defaultValue, value]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  function commit(next: string) {
    if (value === undefined) setInternal(next);
    onValueChange?.(next);
  }

  function prevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(y => y - 1);
    } else {
      setViewMonth(m => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(y => y + 1);
    } else {
      setViewMonth(m => m + 1);
    }
  }

  const days = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) cells.push(d);
    return cells;
  }, [viewYear, viewMonth]);

  const todayYmd = toYmd(now.getFullYear(), now.getMonth(), now.getDate());
  const display = formatDisplayDate(current);

  return (
    <div ref={rootRef} className={s.dateRoot}>
      {name && (
        <input
          type="text"
          name={name}
          value={current}
          required={required}
          tabIndex={-1}
          aria-hidden="true"
          onChange={() => {}}
          className={s.hiddenInput}
        />
      )}
      <button
        type="button"
        id={id}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`${s.trigger} ${!display ? s.placeholder : ''}`}
        onClick={() => {
          const parsed = parseYmd(current);
          if (parsed) {
            setViewYear(parsed.year);
            setViewMonth(parsed.month);
          }
          setOpen(o => !o);
        }}
      >
        <span className={s.triggerText}>
          <CalendarDaysIcon className={s.calIcon} />
          <span>{display || placeholder}</span>
        </span>
        <ChevronDownIcon className={s.chevron} />
      </button>

      {open && (
        <div className={s.popover} role="dialog" aria-label="Choose date">
          <div className={s.calHeader}>
            <button
              type="button"
              className={s.navBtn}
              onClick={prevMonth}
              aria-label="Previous month"
            >
              <ChevronLeftIcon />
            </button>
            <strong className={s.monthLabel}>
              {MONTHS[viewMonth]} {viewYear}
            </strong>
            <button
              type="button"
              className={s.navBtn}
              onClick={nextMonth}
              aria-label="Next month"
            >
              <ChevronRightIcon />
            </button>
          </div>
          <div className={s.weekdays}>
            {WEEKDAYS.map(w => (
              <span key={w}>{w}</span>
            ))}
          </div>
          <div className={s.grid}>
            {days.map((day, idx) => {
              if (!day) return <span key={`e-${idx}`} />;
              const ymd = toYmd(viewYear, viewMonth, day);
              const isSelected = ymd === current;
              const isToday = ymd === todayYmd;
              return (
                <button
                  key={ymd}
                  type="button"
                  className={`${s.day} ${isToday ? s.today : ''} ${isSelected ? s.selected : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => {
                    commit(ymd);
                    setOpen(false);
                  }}
                >
                  {day}
                </button>
              );
            })}
          </div>
          <div className={s.calFooter}>
            <button
              type="button"
              className={s.footerBtn}
              onClick={() => {
                setViewYear(now.getFullYear());
                setViewMonth(now.getMonth());
                commit(todayYmd);
                setOpen(false);
              }}
            >
              Today
            </button>
            {!required && current && (
              <button
                type="button"
                className={s.footerBtn}
                onClick={() => {
                  commit('');
                  setOpen(false);
                }}
              >
                Clear
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function splitDateTime(raw: string): { date: string; time: string } {
  if (!raw) return { date: '', time: '' };
  const [datePart, timePart] = raw.split('T');
  return {
    date: datePart ?? '',
    time: timePart ? timePart.slice(0, 5) : '',
  };
}

export function CustomDateTimeSelect({
  name,
  value,
  defaultValue = '',
  onValueChange,
  required,
  disabled,
  id,
  'aria-label': ariaLabel,
}: {
  name?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (val: string) => void;
  required?: boolean;
  disabled?: boolean;
  id?: string;
  'aria-label'?: string;
}) {
  const [internal, setInternal] = useState(defaultValue);
  const current = value !== undefined ? value : internal;
  const { date, time } = splitDateTime(current);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const form = rootRef.current?.closest('form');
    if (!form || value !== undefined) return;
    const onReset = () => setInternal(defaultValue);
    form.addEventListener('reset', onReset);
    return () => form.removeEventListener('reset', onReset);
  }, [defaultValue, value]);

  function commit(nextDate: string, nextTime: string) {
    const combined = nextDate ? `${nextDate}T${nextTime || '09:00'}` : '';
    if (value === undefined) setInternal(combined);
    onValueChange?.(combined);
  }

  // Ensure an existing custom minute value (e.g. 14:20) still appears in the time list
  const timeOptions = useMemo(() => {
    if (!time || TIME_OPTIONS.some(o => o.value === time)) return TIME_OPTIONS;
    const [hh, mm] = time.split(':').map(Number);
    const period = hh >= 12 ? 'PM' : 'AM';
    const h12 = hh % 12 === 0 ? 12 : hh % 12;
    return [
      ...TIME_OPTIONS,
      { value: time, label: `${h12}:${pad2(mm)} ${period}` },
    ].sort((a, b) => a.value.localeCompare(b.value));
  }, [time]);

  return (
    <div ref={rootRef} className={s.dateTimeRow}>
      {name && (
        <input
          type="text"
          name={name}
          value={current}
          required={required}
          tabIndex={-1}
          aria-hidden="true"
          onChange={() => {}}
          className={s.hiddenInput}
        />
      )}
      <CustomDateSelect
        id={id}
        value={date}
        disabled={disabled}
        required={required}
        placeholder="Choose a date"
        aria-label={ariaLabel ? `${ariaLabel} date` : 'Choose date'}
        onValueChange={nextDate => commit(nextDate, time || '09:00')}
      />
      <CustomSelect
        value={time}
        disabled={disabled || !date}
        aria-label={ariaLabel ? `${ariaLabel} time` : 'Choose time'}
        onValueChange={nextTime => commit(date, nextTime)}
      >
        <option value="">Choose a time</option>
        {timeOptions.map(opt => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </CustomSelect>
    </div>
  );
}
