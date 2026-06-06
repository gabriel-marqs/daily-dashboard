import React, { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface CalendarGridProps {
  startDate: string;
  endDate: string;
  onChange: (start: string, end: string) => void;
}

const months = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
];
const daysOfWeek = ["D", "S", "T", "Q", "Q", "S", "S"];

const formatDate = (d: Date) => {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function CalendarGrid({ startDate, endDate, onChange }: CalendarGridProps) {
  const initialDate = startDate ? new Date(startDate + "T12:00:00") : new Date();
  const [viewDate, setViewDate] = useState(new Date(initialDate.getFullYear(), initialDate.getMonth(), 1));
  const [hoverDate, setHoverDate] = useState<string | null>(null);
  const [tempStart, setTempStart] = useState<string | null>(startDate || null);
  const [tempEnd, setTempEnd] = useState<string | null>(endDate || null);

  const prevMonth = () => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));
  };

  const handleDayClick = (dateStr: string) => {
    if (!tempStart || (tempStart && tempEnd)) {
      setTempStart(dateStr);
      setTempEnd(null);
    } else {
      const start = new Date(tempStart + "T12:00:00");
      const clicked = new Date(dateStr + "T12:00:00");
      if (clicked < start) {
        setTempStart(dateStr);
      } else {
        setTempEnd(dateStr);
      }
    }
  };

  const renderDays = () => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days = [];

    for (let i = 0; i < firstDayOfMonth; i++) {
      days.push(<div key={`empty-${i}`} />);
    }

    const tStart = tempStart;
    const tEnd = tempEnd || (tempStart ? hoverDate : null);

    for (let i = 1; i <= daysInMonth; i++) {
      const currentDate = new Date(year, month, i);
      const dateStr = formatDate(currentDate);
      const isSelectedStart = dateStr === tStart;
      const isSelectedEnd = dateStr === tEnd;
      let isInRange = false;

      if (tStart && tEnd) {
        const d = new Date(dateStr + "T12:00:00");
        const s = new Date(tStart + "T12:00:00");
        const e = new Date(tEnd + "T12:00:00");
        if (d > s && d < e) isInRange = true;
      }

      if (isSelectedStart && isSelectedEnd) isInRange = false;

      days.push(
        <button
          key={dateStr}
          onClick={() => handleDayClick(dateStr)}
          onMouseEnter={() => setHoverDate(dateStr)}
          onMouseLeave={() => setHoverDate(null)}
          style={{
            height: "40px",
            width: "40px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "14px",
            cursor: "pointer",
            border: "none",
            background: isSelectedStart || isSelectedEnd ? "var(--color-purple)" : isInRange ? "rgba(155, 81, 224, 0.2)" : "transparent",
            color: isSelectedStart || isSelectedEnd ? "white" : "var(--text-primary)",
            borderRadius: isSelectedStart && !isSelectedEnd ? "50% 0 0 50%" : isSelectedEnd && !isSelectedStart ? "0 50% 50% 0" : isSelectedStart && isSelectedEnd ? "50%" : isInRange ? "0" : "50%",
            fontWeight: isSelectedStart || isSelectedEnd ? "bold" : "normal",
            transition: "all 0.1s",
          }}
        >
          {i}
        </button>
      );
    }

    return days;
  };

  return (
    <div style={{ width: "100%" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
        <button onClick={prevMonth} style={{ background: "transparent", border: "none", color: "var(--text-secondary)", cursor: "pointer", padding: "8px" }}>
          <ChevronLeft size={20} />
        </button>
        <div style={{ fontWeight: "600", fontSize: "15px", color: "white" }}>
          {months[viewDate.getMonth()]} {viewDate.getFullYear()}
        </div>
        <button onClick={nextMonth} style={{ background: "transparent", border: "none", color: "var(--text-secondary)", cursor: "pointer", padding: "8px" }}>
          <ChevronRight size={20} />
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", textAlign: "center", marginBottom: "8px", color: "var(--text-secondary)", fontSize: "12px", fontWeight: "600" }}>
        {daysOfWeek.map((day, idx) => (
          <div key={idx}>{day}</div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "4px 0", justifyItems: "center" }}>
        {renderDays()}
      </div>

      <button
        disabled={!tempStart || !tempEnd}
        onClick={() => {
          if (tempStart && tempEnd) {
            onChange(tempStart, tempEnd);
          }
        }}
        style={{
          width: "100%",
          marginTop: "16px",
          padding: "12px",
          background: "var(--color-purple)",
          color: "white",
          border: "none",
          borderRadius: "10px",
          fontWeight: "600",
          fontSize: "15px",
          cursor: (!tempStart || !tempEnd) ? "not-allowed" : "pointer",
          opacity: (!tempStart || !tempEnd) ? 0.5 : 1,
          transition: "opacity 0.2s",
        }}
      >
        Aplicar
      </button>
    </div>
  );
}
