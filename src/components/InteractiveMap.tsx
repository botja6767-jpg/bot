/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Navigation, MapPin, ShieldAlert, PhoneCall } from 'lucide-react';
import { RescueStation } from '../types';

interface InteractiveMapProps {
  status: string;
  isSOSDispatched: boolean;
  latitude: number;
  longitude: number;
  closestStation: RescueStation | null;
  stations: RescueStation[];
}

export default function InteractiveMap({
  status,
  isSOSDispatched,
  latitude,
  longitude,
  closestStation,
  stations,
}: InteractiveMapProps) {
  // Let's create an animated beacon pulse effect
  const [pulseScale, setPulseScale] = useState(1);
  const [carAngle, setCarAngle] = useState(0);

  useEffect(() => {
    let interval: any;
    if (status === 'EMERGENCY') {
      interval = setInterval(() => {
        setPulseScale((prev) => (prev >= 1.8 ? 1 : prev + 0.1));
      }, 80);
    } else {
      setPulseScale(1);
    }
    return () => clearInterval(interval);
  }, [status]);

  useEffect(() => {
    const angleInterval = setInterval(() => {
      setCarAngle((prev) => (prev + 3) % 360);
    }, 120);
    return () => clearInterval(angleInterval);
  }, []);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl relative h-full flex flex-col">
      {/* Title Header */}
      <div className="bg-slate-900/90 p-4 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Navigation className="h-5 w-5 text-emerald-400 animate-spin" style={{ animationDuration: '6s' }} />
          <div>
            <h3 className="font-bold text-slate-100 text-sm">GPS & แผนที่ตอบสนองภัยพิบัติ (Live Network)</h3>
            <p className="text-xs text-slate-400 font-mono">
              พิกัดปัจจุบัน: {latitude.toFixed(5)}, {longitude.toFixed(5)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 bg-emerald-500/10 px-2.5 py-1 rounded-full text-[10px] font-mono text-emerald-400 font-bold border border-emerald-500/20">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
          <span>DGPS ACTIVE</span>
        </div>
      </div>

      {/* SVG Canvas Map Visualizer */}
      <div className="relative flex-1 bg-gradient-to-b from-slate-950 to-slate-900 min-h-[220px] flex items-center justify-center overflow-hidden">
        {/* Background Grid Accent */}
        <div className="absolute inset-0 opacity-[0.06] bg-[linear-gradient(to_right,#334155_1px,transparent_1px),linear-gradient(to_bottom,#334155_1px,transparent_1px)] bg-[size:20px_20px]"></div>

        {/* Outer Circular Radar Scanner Lines */}
        <div className="absolute w-[280px] h-[280px] border border-slate-800/40 rounded-full"></div>
        <div className="absolute w-[180px] h-[180px] border border-slate-800/20 rounded-full"></div>

        {/* Vector SVG Map Container */}
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 400 300" preserveAspectRatio="none">
          {/* Connecting Laser Beam during emergency rescue dispatch */}
          {status === 'EMERGENCY' && closestStation && (
            <>
              {/* Pulsing beacon waves */}
              <line
                x1="200"
                y1="150"
                x2="300"
                y2="80"
                stroke="#ef4444"
                strokeWidth={3 * pulseScale}
                strokeOpacity={0.3}
                strokeLinecap="round"
              />
              <line
                x1="200"
                y1="150"
                x2="300"
                y2="80"
                stroke="#dc2626"
                strokeWidth="2"
                strokeDasharray="5,5"
                className="animate-[dash_1s_linear_infinite]"
              />
            </>
          )}

          {/* Connect paths to all nearby stations */}
          {stations.map((st, idx) => {
            // Distribute stations visually surrounding the center (200, 150)
            const angle = (idx * (2 * Math.PI)) / stations.length;
            const radius = 90 + idx * 15;
            const x = 200 + radius * Math.cos(angle);
            const y = 150 + radius * Math.sin(angle);

            return (
              <g key={st.name}>
                <line
                  x1="200"
                  y1="150"
                  x2={x}
                  y2={y}
                  stroke="#334155"
                  strokeWidth="1.2"
                  strokeOpacity="0.35"
                  strokeDasharray="3,3"
                />
                
                {/* Station Node Marker */}
                <circle cx={x} cy={y} r="7" fill="#1e293b" stroke="#334155" strokeWidth="2" />
                <circle cx={x} cy={y} r="3" fill="#0ea5e9" />
                <circle
                  cx={x}
                  cy={y}
                  r="12"
                  fill="transparent"
                  stroke={closestStation?.name === st.name ? '#f43f5e' : '#38bdf8'}
                  strokeWidth="0.7"
                  strokeOpacity="0.4"
                  className={closestStation?.name === st.name && status === 'EMERGENCY' ? 'animate-ping' : ''}
                />
                
                {/* Text labels */}
                <text
                  x={x}
                  y={y - 14}
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize="8.5"
                  className="font-mono font-bold shadow-sm select-none"
                >
                  {st.name} ({st.distanceKm.toFixed(1)} km)
                </text>
              </g>
            );
          })}

          {/* Current Car Central Marker Node: Cyberpunk geometric locator triangle pointer */}
          <g transform="translate(200, 150)">
            {/* Glowing signal circles when alert or emergency */}
            {status === 'EMERGENCY' && (
              <>
                <circle r={35 * pulseScale} fill="rgba(239, 68, 68, 0.2)" stroke="rgba(239, 68, 68, 0.4)" strokeWidth="1" className="animate-ping" />
                <circle r={55 * pulseScale} fill="rgba(239, 68, 68, 0.1)" stroke="rgba(239, 68, 68, 0.2)" strokeWidth="1" />
              </>
            )}
            {status === 'FATIGUE' && (
              <circle r={25 * pulseScale} fill="rgba(245, 158, 11, 0.15)" stroke="rgba(245, 158, 11, 0.3)" strokeWidth="1" />
            )}

            {/* Panoramic Cyber beacon pointer */}
            <g transform="scale(0.9)">
              <ellipse cx="0" cy="5" rx="14" ry="4" fill="rgba(16, 185, 129, 0.2)" />
              <circle r="12" fill="none" stroke="#10b981" strokeWidth="1.5" className="animate-pulse" />
              <polygon points="0,-16 -8,6 0,1 8,6" fill={status === 'EMERGENCY' ? '#ef4444' : status === 'FATIGUE' ? '#f59e0b' : '#10b981'} stroke="#ffffff" strokeWidth="1" />
              <circle cx="0" cy="-2" r="3" fill="#ffffff" />
            </g>
          </g>
        </svg>

        {/* SOS Sent HUD Notification overlay */}
        {isSOSDispatched && (
          <div className="absolute top-3 left-3 bg-red-650 border border-red-500 text-white rounded-xl px-4 py-2 text-xs font-mono shadow-lg animate-bounce flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping"></span>
            <span className="font-bold">ส่งพิกัดฉุกเฉินออกแล้ว (SOS SENT!) 🚨</span>
          </div>
        )}

        {/* Watermark overlay */}
        <div className="absolute bottom-2 right-2 text-[10px] font-mono text-slate-500 font-bold uppercase tracking-widest bg-slate-950/80 px-2 py-0.5 rounded border border-slate-850">
          VEHICLE METRICS MATRIX
        </div>
      </div>

      {/* Rescue Station List HUD */}
      <div className="bg-slate-900 border-t border-slate-800 p-4">
        <h4 className="text-xs font-mono font-bold tracking-wider text-slate-400 uppercase mb-2">
          📞 ป้อมตำรวจและกู้ชีพใกล้เคียง (RESCUE HOTLINES)
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[140px] overflow-y-auto pr-1">
          {stations.map((st) => {
            const isClosest = closestStation?.name === st.name;
            return (
              <div
                key={st.name}
                className={`p-2.5 rounded-xl border text-left transition-all flex items-center justify-between ${
                  isClosest
                    ? 'bg-slate-950/80 border-rose-500/30 shadow-md'
                    : 'bg-slate-950/40 border-slate-850 hover:border-slate-750'
                }`}
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-slate-200 text-xs sm:text-sm">{st.name}</span>
                    {isClosest && (
                      <span className="text-[9px] bg-rose-500/10 text-rose-400 border border-rose-500/15 font-bold px-1.5 py-0.5 rounded uppercase">
                        CLOSEST
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    ระยะทาง: <span className="font-mono text-emerald-400 font-bold">{st.distanceKm.toFixed(2)} กม.</span>
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <a
                    href={`tel:${st.phone}`}
                    className="flex items-center gap-1 text-[11px] font-mono font-bold text-slate-200 bg-slate-800 hover:bg-slate-750 px-3 py-1.5 rounded-lg border border-slate-700 transition-colors"
                  >
                    <PhoneCall className="h-3 w-3 text-emerald-400" />
                    <span>{st.phone}</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
