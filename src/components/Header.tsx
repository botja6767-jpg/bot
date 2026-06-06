/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { ShieldCheck, Cpu, Wifi, WifiOff } from 'lucide-react';
import { DriverStatus } from '../types';

interface HeaderProps {
  status: DriverStatus;
  isConnected: boolean;
  onToggleConnect: () => void;
  systemModel: string;
}

export default function Header({ status, isConnected, onToggleConnect, systemModel }: HeaderProps) {
  const getStatusColor = (s: DriverStatus) => {
    switch (s) {
      case 'NORMAL':
        return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
      case 'FATIGUE':
        return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
      case 'EMERGENCY':
        return 'text-rose-400 bg-rose-500/10 border-rose-500/20 animate-pulse';
    }
  };

  const getStatusLabel = (s: DriverStatus) => {
    switch (s) {
      case 'NORMAL':
        return 'ปลอดภัยดี (Normal)';
      case 'FATIGUE':
        return 'เริ่มล้าหรือง่วง (Fatigue)';
      case 'EMERGENCY':
        return 'วิกฤตหลับใน (Emergency)';
    }
  };

  return (
    <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-md sticky top-0 z-40 px-4 py-3 sm:px-6">
      <div className="max-w-7xl mx-auto flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Title */}
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-slate-800 border border-slate-700/80 rounded-xl text-emerald-400 shadow-lg">
            <ShieldCheck className="h-6 w-6 stroke-[2]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono tracking-widest text-emerald-450 font-bold uppercase bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                AEGIS-DRIVE v1.4
              </span>
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            </div>
            <h1 className="text-lg sm:text-xl font-sans font-bold text-slate-100 tracking-tight">
              Aegis Driver Alert <span className="text-emerald-400">Dashboard</span>
            </h1>
          </div>
        </div>

        {/* Status Indicators & Connect Control */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* Status Capsule */}
          <div className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl border font-bold text-xs sm:text-sm transition-all ${getStatusColor(status)}`}>
            <span className="relative flex h-2 w-2">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                status === 'NORMAL' ? 'bg-emerald-400' : status === 'FATIGUE' ? 'bg-amber-400' : 'bg-rose-400'
              }`}></span>
              <span className={`relative inline-flex rounded-full h-2 w-2 ${
                status === 'NORMAL' ? 'bg-emerald-500' : status === 'FATIGUE' ? 'bg-amber-500' : 'bg-rose-500'
              }`}></span>
            </span>
            <span>{getStatusLabel(status)}</span>
          </div>

          {/* Model indicator */}
          <div className="hidden md:flex items-center gap-1.5 text-slate-400 bg-slate-850 border border-slate-800 px-3 py-1.5 rounded-xl text-xs font-mono font-semibold">
            <Cpu className="h-3.5 w-3.5 text-emerald-450" />
            <span>AI Model: <span className="text-emerald-400 font-bold">{systemModel}</span></span>
          </div>

          {/* Connection Trigger */}
          <button
            id="btn-connection-toggle"
            onClick={onToggleConnect}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all duration-300 shadow-md hover:scale-[1.02] active:scale-95 ${
              isConnected
                ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-950/20'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-950/20'
            }`}
          >
            {isConnected ? (
              <>
                <Wifi className="h-4 w-4" />
                <span>เชื่อมต่อเซนเซอร์แล้ว</span>
              </>
            ) : (
              <>
                <WifiOff className="h-4 w-4" />
                <span>คลิกเชื่อมต่อเซนเซอร์</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
