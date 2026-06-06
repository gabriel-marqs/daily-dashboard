"use client";

import React from "react";
import { X } from "lucide-react";
import { CalendarGrid } from "@/components/CalendarGrid";

interface FilterSheetProps {
  isOpen: boolean;
  onClose: () => void;
  periodType: string;
  onPeriodChange: (period: string) => void;
  periodLabels: Record<string, string>;
  customStartDate: string;
  customEndDate: string;
  onCustomDateChange: (start: string, end: string) => void;
  accentColor?: string;
}

export default function FilterSheet({
  isOpen,
  onClose,
  periodType,
  onPeriodChange,
  periodLabels,
  customStartDate,
  customEndDate,
  onCustomDateChange,
  accentColor = "var(--color-purple)",
}: FilterSheetProps) {
  if (!isOpen) return null;

  return (
    <>
      <div className="filter-overlay" onClick={onClose} />
      <div className="filter-sheet">
        <div className="filter-sheet-handle" />

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
          <h3 style={{ fontSize: "18px", fontWeight: "700" }}>Filtrar Período</h3>
          <button
            onClick={onClose}
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "none",
              color: "var(--text-secondary)",
              padding: "8px",
              borderRadius: "10px",
              cursor: "pointer",
              display: "flex",
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Quick Period Pills */}
        <div style={{ marginBottom: "24px" }}>
          <p style={{ fontSize: "12px", color: "var(--text-secondary)", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "12px" }}>
            Períodos Rápidos
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {Object.entries(periodLabels).map(([key, label]) => (
              <button
                key={key}
                onClick={() => {
                  onPeriodChange(key);
                  onClose();
                }}
                style={{
                  padding: "10px 16px",
                  border: "1px solid",
                  borderColor: periodType === key ? accentColor : "var(--border-color)",
                  background: periodType === key ? `${accentColor}33` : "transparent",
                  color: periodType === key ? "white" : "var(--text-secondary)",
                  borderRadius: "20px",
                  fontSize: "14px",
                  fontWeight: periodType === key ? "600" : "500",
                  cursor: "pointer",
                  transition: "all 0.2s",
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Calendar */}
        <div>
          <p style={{ fontSize: "12px", color: "var(--text-secondary)", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "12px" }}>
            Personalizado
          </p>
          <CalendarGrid
            startDate={customStartDate}
            endDate={customEndDate}
            onChange={(start, end) => {
              onCustomDateChange(start, end);
              onClose();
            }}
          />
        </div>
      </div>
    </>
  );
}
