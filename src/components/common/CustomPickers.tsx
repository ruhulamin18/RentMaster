import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  User,
} from 'lucide-react';
import { Tenant } from '../../types';

const useClickOutside = (
  ref: React.RefObject<HTMLDivElement | null>,
  onClose: () => void
) => {
  useEffect(() => {
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [ref, onClose]);
};

const triggerClass = (isOpen: boolean, hasValue: boolean) =>
  `w-full min-h-[46px] sm:min-h-[48px] px-2.5 sm:px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-all outline-none cursor-pointer ${
    isOpen
      ? 'border-[#059669] bg-white ring-4 ring-[#059669]/10 shadow-sm'
      : hasValue
      ? 'border-emerald-300/80 bg-white hover:border-[#059669]/60 shadow-sm'
      : 'border-[#E2E8F0] bg-[#F8FAFC] hover:bg-white hover:border-slate-300'
  }`;

const iconBoxClass = (hasValue: boolean) =>
  `w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border transition-colors ${
    hasValue
      ? 'bg-emerald-50 text-[#059669] border-emerald-200/70'
      : 'bg-slate-100 text-slate-400 border-slate-200/70'
  }`;

/* ---------------- 1. Tenant Select ---------------- */
interface TenantSelectProps {
  tenants: Tenant[];
  value: string | number;
  onChange: (tenantId: string) => void;
}

export const TenantSelect: React.FC<TenantSelectProps> = ({
  tenants,
  value,
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  useClickOutside(containerRef, () => setIsOpen(false));

  const selected = tenants.find((t) => t.id === Number(value));

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={triggerClass(isOpen, Boolean(selected))}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <span className={iconBoxClass(Boolean(selected))}>
            <User className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
          </span>
          {selected ? (
            <span className="text-sm font-semibold text-[#0F172A] truncate">
              {selected.name}
            </span>
          ) : (
            <span className="text-sm font-medium text-slate-400 truncate">
              ভাড়াটিয়া বেছে নিন...
            </span>
          )}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-[#059669]' : ''
          }`}
          strokeWidth={2}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          className="absolute left-0 right-0 mt-2 z-50 bg-white border border-[#E2E8F0] rounded-2xl shadow-xl p-1.5 max-h-72 overflow-y-auto space-y-1"
        >
          {tenants.length === 0 ? (
            <div className="px-3 py-4 text-center text-xs text-[#475569]">
              কোনো ভাড়াটিয়া পাওয়া যায়নি
            </div>
          ) : (
            tenants.map((t) => {
              const isSelected = Number(value) === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(String(t.id));
                    setIsOpen(false);
                  }}
                  className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 text-left transition-colors ${
                    isSelected
                      ? 'bg-emerald-50 text-[#047857]'
                      : 'hover:bg-slate-50 text-[#0F172A]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`px-2 py-0.5 rounded-md text-xs font-bold tabular-nums shrink-0 border ${
                        isSelected
                          ? 'bg-[#059669] text-white border-[#059669]'
                          : 'bg-slate-100 text-[#0F172A] border-slate-200'
                      }`}
                    >
                      {t.flatNo}
                    </span>
                    <span className="text-sm font-semibold truncate">{t.name}</span>
                  </span>

                  {isSelected && (
                    <Check className="w-4 h-4 text-[#059669] shrink-0" strokeWidth={2.5} aria-hidden="true" />
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

/* ---------------- 2. 12-Month Select ---------------- */
interface MonthSelectProps {
  options: string[];
  value: string;
  onChange: (monthYear: string) => void;
}

export const MonthSelect: React.FC<MonthSelectProps> = ({
  options,
  value,
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  useClickOutside(containerRef, () => setIsOpen(false));

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={triggerClass(isOpen, Boolean(value))}
      >
        <span className="flex items-center gap-2 min-w-0">
          <span className={iconBoxClass(Boolean(value))}>
            <Calendar className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
          </span>
          <span className="text-xs sm:text-sm font-semibold text-[#0F172A] truncate">
            {value || 'মাস বেছে নিন'}
          </span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-[#059669]' : ''
          }`}
          strokeWidth={2}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          className="absolute left-0 right-0 sm:right-auto sm:w-[300px] mt-2 z-50 bg-white border border-[#E2E8F0] rounded-2xl shadow-xl p-2.5"
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {options.map((opt) => {
              const isSelected = value === opt;
              const shortLabel = opt.split(' ')[0];
              return (
                <button
                  key={opt}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt);
                    setIsOpen(false);
                  }}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center ${
                    isSelected
                      ? 'bg-[#059669] text-white shadow-sm'
                      : 'bg-slate-50/70 hover:bg-emerald-50 hover:text-[#047857] text-[#0F172A]'
                  }`}
                >
                  {shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------- 3. Date Select ---------------- */
interface DateSelectProps {
  value: string; // YYYY-MM-DD
  onChange: (dateStr: string) => void;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const parseISODate = (iso: string): Date => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return new Date();
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const toISODate = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const formatReadableDate = (iso: string): string => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return 'তারিখ নির্বাচন';
  const [y, m, d] = iso.split('-');
  const monthShort = MONTH_NAMES[Number(m) - 1]?.slice(0, 3) || m;
  return `${d} ${monthShort} ${y}`;
};

export const DateSelect: React.FC<DateSelectProps> = ({ value, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  useClickOutside(containerRef, () => setIsOpen(false));

  const selectedDate = useMemo(() => parseISODate(value), [value]);
  const [viewYear, setViewYear] = useState(() => selectedDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => selectedDate.getMonth());

  useEffect(() => {
    if (isOpen) {
      setViewYear(selectedDate.getFullYear());
      setViewMonth(selectedDate.getMonth());
    }
  }, [isOpen, selectedDate]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [viewYear, viewMonth]);

  const todayISO = toISODate(new Date());

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className={triggerClass(isOpen, Boolean(value))}
      >
        <span className="flex items-center gap-2 min-w-0">
          <span className={iconBoxClass(Boolean(value))}>
            <Calendar className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
          </span>
          <span className="text-xs sm:text-sm font-semibold text-[#0F172A] tabular-nums truncate">
            {formatReadableDate(value)}
          </span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-[#059669]' : ''
          }`}
          strokeWidth={2}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="তারিখ নির্বাচন"
          className="absolute right-0 mt-2 z-50 w-[280px] bg-white border border-[#E2E8F0] rounded-2xl shadow-xl p-3.5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="Previous month"
              className="w-8 h-8 rounded-lg border border-[#E2E8F0] hover:bg-slate-50 flex items-center justify-center text-[#0F172A]"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={2} />
            </button>
            <span className="text-xs sm:text-sm font-bold text-[#0F172A] tabular-nums">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="Next month"
              className="w-8 h-8 rounded-lg border border-[#E2E8F0] hover:bg-slate-50 flex items-center justify-center text-[#0F172A]"
            >
              <ChevronRight className="w-4 h-4" strokeWidth={2} />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((wd) => (
              <span key={wd} className="text-[10px] font-bold text-slate-400 py-1">
                {wd}
              </span>
            ))}
            {calendarDays.map((day, idx) => {
              if (!day) return <span key={`empty-${idx}`} />;
              const cellISO = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(
                day
              ).padStart(2, '0')}`;
              const isSelected = cellISO === value;
              const isToday = cellISO === todayISO;

              return (
                <button
                  key={cellISO}
                  type="button"
                  onClick={() => {
                    onChange(cellISO);
                    setIsOpen(false);
                  }}
                  className={`h-8 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
                    isSelected
                      ? 'bg-[#059669] text-white shadow-sm'
                      : isToday
                      ? 'bg-emerald-50 text-[#047857] border border-emerald-200'
                      : 'hover:bg-slate-100 text-[#0F172A]'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-100 flex justify-end">
            <button
              type="button"
              onClick={() => {
                onChange(todayISO);
                setIsOpen(false);
              }}
              className="px-3 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#047857] text-xs font-semibold transition-colors"
            >
              আজ (Today)
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
