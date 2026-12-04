import React from 'react';
import { fmtNum } from '../math/linalg';

export interface ColorSliderProps {
  label: React.ReactNode;
  value: number;
  min: number;
  max: number;
  step: number;
  accentColor: string;
  displayValue?: string;
  onChange: (nextVal: number) => void;
  className?: string;
}

export const ColorSlider: React.FC<ColorSliderProps> = ({
  label,
  value,
  min,
  max,
  step,
  accentColor,
  displayValue,
  onChange,
  className = '',
}) => {
  const pct =
    max > min ? Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100)) : 0;

  return (
    <div className={`space-y-1 ${className}`}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
          <span
            className="inline-block h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-white/20"
            style={{ backgroundColor: accentColor }}
          />
          <span>{label}</span>
        </div>
        <span
          className="font-mono font-bold tabular-nums"
          style={{ color: accentColor }}
        >
          {displayValue ?? fmtNum(value, 2)}
        </span>
      </div>

      <div className="relative flex items-center h-4">
        <div className="pointer-events-none absolute inset-x-0 h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full transition-[width] duration-75"
            style={{
              width: `${pct}%`,
              backgroundColor: accentColor,
            }}
          />
        </div>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          style={{ accentColor }}
          className="relative z-10 w-full h-4 cursor-pointer appearance-none bg-transparent [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-slate-900 dark:[&::-webkit-slider-thumb]:border-slate-950 [&::-webkit-slider-thumb]:shadow-sm"
        />
      </div>
    </div>
  );
};

export default ColorSlider;
