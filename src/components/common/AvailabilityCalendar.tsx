import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { todayISO } from '../../lib/helpers';
import type { AvailabilityEntry } from '../../types/marketplace';

interface AvailabilityCalendarProps {
  vendorId: string;
  entries: AvailabilityEntry[];
  mode: 'view' | 'select' | 'manage';
  selectedDate?: string;
  onSelectDate?: (dateISO: string) => void;
  onToggleDate?: (dateISO: string, currentStatus: 'available' | 'unavailable' | 'booked') => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function AvailabilityCalendar({
  vendorId,
  entries,
  mode,
  selectedDate,
  onSelectDate,
  onToggleDate,
}: AvailabilityCalendarProps) {
  const initialDate = useMemo(() => {
    if (selectedDate) {
      const parsed = new Date(`${selectedDate}T00:00:00`);
      if (!Number.isNaN(parsed.getTime())) return new Date(parsed.getFullYear(), parsed.getMonth(), 1);
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }, [selectedDate]);

  const [cursor, setCursor] = useState<Date>(initialDate);
  const today = todayISO();

  const statusByDate = useMemo(() => {
    const map = new Map<string, 'unavailable' | 'booked'>();
    entries
      .filter((e) => e.vendorId === vendorId)
      .forEach((e) => {
        if (e.status === 'booked') map.set(e.date, 'booked');
        else if (e.status === 'unavailable' && !map.has(e.date)) {
          map.set(e.date, 'unavailable');
        }
      });
    return map;
  }, [entries, vendorId]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthLabel = new Intl.DateTimeFormat('en-IN', {
    month: 'long',
    year: 'numeric',
  }).format(cursor);

  const cells: Array<number | null> = [
    ...Array.from({ length: firstDayOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const handlePrev = () => setCursor(new Date(year, month - 1, 1));
  const handleNext = () => setCursor(new Date(year, month + 1, 1));

  return (
    <div className="bg-white dark:bg-[#161923] border border-gray-200 dark:border-white/10 rounded-xl p-4 sm:p-5">
      <div className="flex items-center justify-between gap-4 mb-4">
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Previous month"
          className="p-2 rounded-lg border border-gray-200 dark:border-white/15 text-[#1F2937] dark:text-white hover:border-[#7C3AED] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <p className="font-display text-base sm:text-lg font-semibold text-[#1F2937] dark:text-white">
          {monthLabel}
        </p>
        <button
          type="button"
          onClick={handleNext}
          aria-label="Next month"
          className="p-2 rounded-lg border border-gray-200 dark:border-white/15 text-[#1F2937] dark:text-white hover:border-[#7C3AED] transition-colors cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-[#6B7280] dark:text-gray-400 mb-2">
        {WEEKDAYS.map((day) => (
          <div key={day} className="py-1">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {cells.map((day, idx) => {
          if (day === null) {
            return <div key={`empty-${idx}`} className="aspect-square" />;
          }
          const dateISO = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const isPast = dateISO < today;
          const entryStatus = statusByDate.get(dateISO) ?? 'available';
          const isSelected = selectedDate === dateISO;

          let toneClass =
            'bg-[#F9FAFB] dark:bg-[#0E1017] text-[#1F2937] dark:text-gray-100 border-gray-200 dark:border-white/10 hover:border-[#7C3AED]';
          if (entryStatus === 'booked') {
            toneClass =
              'bg-[#EDE7FF] dark:bg-[#7C3AED]/25 text-[#5B21B6] dark:text-[#DDD6FE] border-[#C4B5FD] dark:border-[#7C3AED]/40';
          } else if (entryStatus === 'unavailable') {
            toneClass =
              'bg-rose-50 dark:bg-rose-950/40 text-[#DC2626] dark:text-rose-300 border-rose-200 dark:border-rose-800/40';
          } else if (isPast) {
            toneClass =
              'bg-gray-50 dark:bg-white/[0.02] text-gray-300 dark:text-gray-600 border-transparent';
          }

          if (isSelected) {
            toneClass = 'bg-[#7C3AED] text-white border-[#7C3AED] font-semibold';
          }

          const disabled =
            mode === 'view' ||
            (mode === 'select' && (isPast || entryStatus !== 'available')) ||
            (mode === 'manage' && (isPast || entryStatus === 'booked'));

          const handleClick = () => {
            if (disabled) return;
            if (mode === 'select' && onSelectDate) onSelectDate(dateISO);
            if (mode === 'manage' && onToggleDate) onToggleDate(dateISO, entryStatus);
          };

          return (
            <button
              key={dateISO}
              type="button"
              onClick={handleClick}
              disabled={disabled}
              title={`${dateISO} · ${entryStatus}`}
              className={`aspect-square rounded-lg border text-xs sm:text-sm tabular-nums flex flex-col items-center justify-center transition-colors ${toneClass} ${
                disabled ? 'cursor-not-allowed opacity-80' : 'cursor-pointer'
              }`}
            >
              <span>{day}</span>
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-4 pt-3 border-t border-gray-100 dark:border-white/10 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-[#6B7280] dark:text-gray-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded border border-gray-300 dark:border-white/20 bg-[#F9FAFB] dark:bg-[#0E1017]" />
          Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded border border-rose-300 bg-rose-50 dark:bg-rose-950/40" />
          Unavailable
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded border border-[#C4B5FD] bg-[#EDE7FF] dark:bg-[#7C3AED]/25" />
          Booked
        </span>
        {mode === 'select' && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-[#7C3AED]" />
            Selected
          </span>
        )}
      </div>

      <p className="text-[11px] text-[#6B7280] dark:text-gray-500 mt-2">
        Simulated calendar stored in LocalStorage (not synced with external calendars).
      </p>
    </div>
  );
}
