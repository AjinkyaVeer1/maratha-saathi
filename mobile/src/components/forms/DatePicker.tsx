import { useEffect, useMemo, useState } from "react";
import { WheelColumn, WheelSheetContainer } from "./WheelPicker";

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1));
const MINUTES = Array.from({ length: 60 }, (_, i) =>
  String(i).padStart(2, "0")
);
const PERIODS = ["AM", "PM"] as const;

function getDaysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

function parseDateString(value: string): {
  day: number;
  monthIndex: number;
  year: number;
} | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!match) return null;
  const day = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const year = Number(match[3]);
  if (monthIndex < 0 || monthIndex > 11) return null;
  const maxDay = getDaysInMonth(year, monthIndex);
  if (day < 1 || day > maxDay) return null;
  return { day, monthIndex, year };
}

interface DatePickerModalProps {
  visible: boolean;
  value: string;
  onClose: () => void;
  onConfirm: (formattedDate: string) => void;
  title?: string;
  minYear?: number;
  maxYear?: number;
  defaultYear?: number;
}

export function DatePickerModal({
  visible,
  value,
  onClose,
  onConfirm,
  title = "Select Date of Birth",
  minYear = 1950,
  maxYear = new Date().getFullYear(),
  defaultYear = 1998,
}: DatePickerModalProps) {
  const years = useMemo(() => {
    const list: string[] = [];
    for (let y = minYear; y <= maxYear; y += 1) {
      list.push(String(y));
    }
    return list;
  }, [minYear, maxYear]);

  const [dayIndex, setDayIndex] = useState(0);
  const [monthIndex, setMonthIndex] = useState(0);
  const [yearIndex, setYearIndex] = useState(0);

  useEffect(() => {
    if (!visible) return;
    const parsed = parseDateString(value);
    if (parsed) {
      const clampedYear = Math.min(Math.max(parsed.year, minYear), maxYear);
      setYearIndex(clampedYear - minYear);
      setMonthIndex(parsed.monthIndex);
      setDayIndex(parsed.day - 1);
    } else {
      const fallbackYear = Math.min(Math.max(defaultYear, minYear), maxYear);
      setYearIndex(fallbackYear - minYear);
      setMonthIndex(0);
      setDayIndex(0);
    }
  }, [visible, value, minYear, maxYear, defaultYear]);

  const activeYear = minYear + yearIndex;
  const daysInMonth = getDaysInMonth(activeYear, monthIndex);

  const days = useMemo(
    () => Array.from({ length: daysInMonth }, (_, i) => String(i + 1)),
    [daysInMonth]
  );

  // Clamp day if switching to a shorter month (e.g., Jan 31 -> Feb 28)
  useEffect(() => {
    if (dayIndex >= daysInMonth) {
      setDayIndex(daysInMonth - 1);
    }
  }, [daysInMonth, dayIndex]);

  const handleSave = () => {
    const safeDay = Math.min(dayIndex + 1, daysInMonth);
    const dd = String(safeDay).padStart(2, "0");
    const mm = String(monthIndex + 1).padStart(2, "0");
    onConfirm(`${dd}/${mm}/${activeYear}`);
    onClose();
  };

  return (
    <WheelSheetContainer
      visible={visible}
      title={title}
      visibleRows={5}
      onClose={onClose}
      onSave={handleSave}
    >
      <WheelColumn
        items={days}
        selectedIndex={Math.min(dayIndex, days.length - 1)}
        onSelectIndex={setDayIndex}
        visibleRows={5}
      />
      <WheelColumn
        items={SHORT_MONTHS}
        selectedIndex={monthIndex}
        onSelectIndex={setMonthIndex}
        visibleRows={5}
      />
      <WheelColumn
        items={years}
        selectedIndex={yearIndex}
        onSelectIndex={setYearIndex}
        visibleRows={5}
      />
    </WheelSheetContainer>
  );
}

function parseTimeString(value: string): {
  hourIndex: number;
  minuteIndex: number;
  periodIndex: number;
} {
  const match12 = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(value.trim());
  if (match12) {
    const h = Math.min(Math.max(Number(match12[1]), 1), 12);
    const m = Math.min(Math.max(Number(match12[2]), 0), 59);
    const p = match12[3].toUpperCase() === "PM" ? 1 : 0;
    return { hourIndex: h - 1, minuteIndex: m, periodIndex: p };
  }

  const match24 = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (match24) {
    const rawH = Number(match24[1]);
    const h12 = rawH % 12 === 0 ? 12 : rawH % 12;
    const m = Math.min(Math.max(Number(match24[2]), 0), 59);
    const p = rawH >= 12 ? 1 : 0;
    return { hourIndex: h12 - 1, minuteIndex: m, periodIndex: p };
  }

  return { hourIndex: 1, minuteIndex: 15, periodIndex: 0 };
}

interface TimePickerModalProps {
  visible: boolean;
  value: string;
  onClose: () => void;
  onConfirm: (formattedTime: string) => void;
  title?: string;
}

export function TimePickerModal({
  visible,
  value,
  onClose,
  onConfirm,
  title = "Select Time of Birth",
}: TimePickerModalProps) {
  const [hourIndex, setHourIndex] = useState(1);
  const [minuteIndex, setMinuteIndex] = useState(15);
  const [periodIndex, setPeriodIndex] = useState(0);

  useEffect(() => {
    if (!visible) return;
    const parsed = parseTimeString(value);
    setHourIndex(parsed.hourIndex);
    setMinuteIndex(parsed.minuteIndex);
    setPeriodIndex(parsed.periodIndex);
  }, [visible, value]);

  const handleSave = () => {
    const hh = String(hourIndex + 1).padStart(2, "0");
    const mm = MINUTES[minuteIndex];
    const period = PERIODS[periodIndex];
    onConfirm(`${hh}:${mm} ${period}`);
    onClose();
  };

  return (
    <WheelSheetContainer
      visible={visible}
      title={title}
      visibleRows={3}
      onClose={onClose}
      onSave={handleSave}
    >
      <WheelColumn
        items={HOURS}
        selectedIndex={hourIndex}
        onSelectIndex={setHourIndex}
        visibleRows={3}
      />
      <WheelColumn
        items={MINUTES}
        selectedIndex={minuteIndex}
        onSelectIndex={setMinuteIndex}
        visibleRows={3}
      />
      <WheelColumn
        items={PERIODS}
        selectedIndex={periodIndex}
        onSelectIndex={setPeriodIndex}
        visibleRows={3}
      />
    </WheelSheetContainer>
  );
}