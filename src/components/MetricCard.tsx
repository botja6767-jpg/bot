/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Eye, Coffee, Wind, Compass } from 'lucide-react';

interface MetricCardProps {
  label: string;
  value: number | string;
  unit?: string;
  max?: number;
  iconType: 'eye' | 'yawn' | 'tilt' | 'heart';
  status: 'SAFE' | 'WARNING' | 'CRITICAL';
  description?: string;
}

export default function MetricCard({
  label,
  value,
  unit = '',
  max = 100,
  iconType,
  status,
  description,
}: MetricCardProps) {
  // Determine color theme based on severity status
  const getColorClasses = () => {
    switch (status) {
      case 'SAFE':
        return {
          text: 'text-emerald-400',
          bg: 'bg-emerald-500/10',
          border: 'border-slate-800/80',
          bar: 'bg-emerald-500',
          badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
        };
      case 'WARNING':
        return {
          text: 'text-amber-400',
          bg: 'bg-amber-500/10',
          border: 'border-slate-800/80',
          bar: 'bg-amber-500',
          badge: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
        };
      case 'CRITICAL':
        return {
          text: 'text-rose-450',
          bg: 'bg-rose-500/10',
          border: 'border-rose-500/25',
          bar: 'bg-gradient-to-r from-rose-500 to-red-600 animate-pulse',
          badge: 'bg-rose-500/15 text-rose-400 border-rose-550/20',
        };
    }
  };

  const colors = getColorClasses();

  const getMetricIcon = () => {
    switch (iconType) {
      case 'eye':
        return <Eye className="h-5 w-5" />;
      case 'yawn':
        return <Wind className="h-5 w-5" />;
      case 'tilt':
        return <Compass className="h-5 w-5" />;
      case 'heart':
        return <Coffee className="h-5 w-5" />;
    }
  };

  // Convert string metric to numeric representation for gauge percentage filled
  const numericValue = typeof value === 'number' ? value : parseFloat(value) || 0;
  const percentage = Math.min(100, Math.max(0, (numericValue / max) * 100));

  return (
    <div className={`p-5 rounded-2xl bg-slate-900 border ${colors.border} shadow-xl transition-all hover:scale-[1.01] duration-300 flex flex-col justify-between`}>
      {/* Label and Badge */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <div className={`p-2 rounded-xl ${colors.bg} ${colors.text} border border-slate-800`}>
            {getMetricIcon()}
          </div>
          <span className="font-bold text-slate-300 text-xs sm:text-sm tracking-tight">{label}</span>
        </div>
        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded border ${colors.badge}`}>
          {status}
        </span>
      </div>

      {/* Main Big Numeric Display */}
      <div className="mb-3.5">
        <div className="flex items-baseline gap-1">
          <span className="text-3xl font-mono font-extrabold text-slate-100 tracking-tight">
            {value}
          </span>
          {unit && (
            <span className="text-xs font-extrabold text-slate-400 uppercase tracking-widest font-mono">
              {unit}
            </span>
          )}
        </div>
        {description && <p className="text-[11px] text-slate-400 mt-1 line-clamp-1">{description}</p>}
      </div>

      {/* Graphical Progress Bar */}
      <div className="w-full">
        <div className="h-2 w-full bg-slate-950 rounded-full overflow-hidden relative border border-slate-850">
          <div
            className={`h-full rounded-full transition-all duration-350 ease-out ${colors.bar}`}
            style={{ width: `${percentage}%` }}
          ></div>
        </div>
        <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono font-bold mt-1">
          <span>MIN</span>
          <span>{max}{unit} MAX</span>
        </div>
      </div>
    </div>
  );
}
