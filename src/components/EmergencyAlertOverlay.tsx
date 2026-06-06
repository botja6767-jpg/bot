/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { AlertCircle, ShieldAlert, PhoneCall, Check } from 'lucide-react';
import { RescueStation } from '../types';

interface EmergencyAlertOverlayProps {
  isOpen: boolean;
  onConfirmAwake: () => void;
  closestStation: RescueStation | null;
  countdownStart?: number;
  onTimeoutDispatch: () => void;
}

export default function EmergencyAlertOverlay({
  isOpen,
  onConfirmAwake,
  closestStation,
  countdownStart = 10,
  onTimeoutDispatch,
}: EmergencyAlertOverlayProps) {
  const [timeLeft, setTimeLeft] = useState(countdownStart);
  const [isDispatched, setIsDispatched] = useState(false);

  // Restart timer when opened
  useEffect(() => {
    if (isOpen) {
      setTimeLeft(countdownStart);
      setIsDispatched(false);
    }
  }, [isOpen, countdownStart]);

  // Countdown handler
  useEffect(() => {
    if (!isOpen || isDispatched) return;

    if (timeLeft <= 0) {
      setIsDispatched(true);
      onTimeoutDispatch();
      return;
    }

    const timer = setTimeout(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [isOpen, timeLeft, isDispatched, onTimeoutDispatch]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/80 z-50 flex items-center justify-center p-4 backdrop-blur-md animate-[fade-in_0.3s_ease-out]">
      {/* Background Strobe Alert Flash Light */}
      <div className="absolute inset-0 bg-rose-500/5 pointer-events-none animate-[strobe_1s_infinite]"></div>

      {/* Main Alert Card Chassis */}
      <div className="bg-slate-900 border border-red-500/30 rounded-2xl p-6 sm:p-8 max-w-xl w-full text-center shadow-2xl relative z-10 space-y-6">
        <div className="flex flex-col items-center">
          {/* Glowing Alarm Core */}
          <div className="w-16 h-16 bg-rose-500/10 border border-rose-500/25 rounded-full flex items-center justify-center text-rose-500 mb-4 animate-pulse">
            <ShieldAlert className="h-9 w-9" />
          </div>

          <h2 className="text-xl sm:text-2xl font-extrabold text-rose-500 tracking-tight font-mono uppercase">
            🚨 ดับเบิ้ลแจ้งเตือน: ตรวจพบภาวะหลับใน! (Drowsiness Detected)
          </h2>
          <p className="text-slate-300 text-sm mt-3 max-w-md font-medium leading-relaxed">
            ระบบตรวจพบพฤติกรรมดวงตาปิดเป็นเวลานานเกินกำหนดอย่างมีนัยสำคัญ กรุณากดยืนยันปุ่มด้านล่างเพื่อแสดงเจตจำนงควบคุมรถอย่างปลอดภัย
          </p>
        </div>

        {/* Countdown / Dispatch state details */}
        <div className="p-5 bg-slate-950 border border-slate-800 rounded-xl">
          {!isDispatched ? (
            <div className="space-y-2">
              <span className="text-[10px] font-mono tracking-wider text-slate-400 font-extrabold uppercase block">
                ส่งสัญญานระบุตำแหน่ง GPS ฉุกเฉินออกโดยอัตโนมัติ
              </span>
              <div className="text-5xl sm:text-6xl font-mono font-extrabold text-rose-500 tracking-tighter">
                {timeLeft}s
              </div>
              <p className="text-xs text-rose-400 max-w-sm mx-auto font-medium leading-relaxed">
                หากหมดเวลา พิกัดแผนที่และการประเมินสิทธิช่วยเหลือจะแจ้งเตือนไปยัง {closestStation?.name || 'ทีมกู้ภัยฉุกเฉิน'} แก่ตำรวจและคู่กรณีทันที
              </p>
            </div>
          ) : (
            <div className="space-y-3 py-1.5">
              <div className="inline-flex items-center gap-1.5 bg-rose-500/10 border border-rose-500/20 px-3 py-1 text-xs text-rose-400 font-mono font-bold rounded">
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping"></span>
                <span>SOS ALARM SENT CURRENT LOCATION</span>
              </div>
              <p className="text-sm font-bold text-slate-300">
                ส่งรายละเอียดผู้ขับขี่และหมุดตอบรับรถไปยัง:
              </p>
              <h3 className="text-lg font-bold text-rose-400 font-mono">
                {closestStation?.name} ({closestStation?.distanceKm.toFixed(2)} กม.)
              </h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                สายรับโทรศัพท์ประสานงาน: <span className="font-mono font-bold text-slate-200">{closestStation?.phone}</span>
              </p>
            </div>
          )}
        </div>

        {/* Action Controls Section */}
        <div className="flex flex-col gap-3">
          {/* Main Confirmation awake button */}
          <button
            id="btn-confirm-awake"
            onClick={onConfirmAwake}
            className="w-full flex items-center justify-center gap-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-sm sm:text-base py-3.5 sm:py-4 rounded-xl shadow-md cursor-pointer transition-transform duration-150 active:scale-95"
          >
            <Check className="h-5.5 w-5.5 stroke-[3]" />
            <span>ยืนยันการมีสติและขับขี่ปลอดภัย (Reset Alert Matrix)</span>
          </button>

          {isDispatched && (
            <a
              href={`tel:${closestStation?.phone}`}
              className="w-full flex items-center justify-center gap-2 bg-slate-955 hover:bg-slate-900 text-rose-400 border border-rose-500/20 font-bold text-xs sm:text-sm py-2.5 rounded-xl transition-all"
            >
              <PhoneCall className="h-4 w-4 text-rose-500" />
              <span>ติดต่อด่วนกู้ชีพท้องถิ่น: {closestStation?.phone}</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
