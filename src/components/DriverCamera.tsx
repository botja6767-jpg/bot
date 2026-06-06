/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useEffect, useState } from 'react';
import { Camera, CameraOff, Video, Sliders, Play, AlertTriangle, RefreshCw } from 'lucide-react';
import { DriverMetrics } from '../types';

interface DriverCameraProps {
  metrics: DriverMetrics;
  onUpdateMetrics: (newMetrics: Partial<DriverMetrics>) => void;
  isConnected: boolean;
}

export default function DriverCamera({ metrics, onUpdateMetrics, isConnected }: DriverCameraProps) {
  const [activeTab, setActiveTab] = useState<'camera' | 'avatar'>('avatar');
  const [hasCameraAccess, setHasCameraAccess] = useState<boolean | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Initialize and clean up real webcam
  useEffect(() => {
    if (activeTab === 'camera' && isConnected) {
      navigator.mediaDevices
        .getUserMedia({ video: true })
        .then((mediaStream) => {
          setStream(mediaStream);
          setHasCameraAccess(true);
          if (videoRef.current) {
            videoRef.current.srcObject = mediaStream;
          }
        })
        .catch((err) => {
          console.error('Webcam access error:', err);
          setHasCameraAccess(false);
          setActiveTab('avatar'); // auto-fallback
        });
    } else {
      stopWebcam();
    }

    return () => stopWebcam();
  }, [activeTab, isConnected]);

  const stopWebcam = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  // Draw simulated tracking grid on canvas layered over webcam
  useEffect(() => {
    let animId: number;

    const renderOverlay = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (activeTab === 'camera' && stream) {
        // Draw tracking box
        const width = canvas.width;
        const height = canvas.height;

        // Neck tilt angle tilt offset
        const tiltRad = (metrics.neckTiltAngle * Math.PI) / 180;
        const faceX = width / 2;
        const faceY = height / 2 - 10;
        const faceRadius = 45;

        ctx.save();
        ctx.translate(faceX, faceY);
        ctx.rotate(tiltRad);

        // Face mesh crosshair
        ctx.strokeStyle = '#10b981'; // neon emerald green
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(-faceRadius - 10, -faceRadius - 15, faceRadius * 2 + 20, faceRadius * 2 + 35);
        ctx.setLineDash([]);

        // Face outline
        ctx.strokeStyle = metrics.eyeClosedRatio > 70 ? '#f43f5e' : '#10b981';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, faceRadius, 0, Math.PI * 2);
        ctx.stroke();

        // Right Eye Bounding Box
        ctx.strokeStyle = metrics.eyeClosedRatio > 70 ? '#f43f5e' : '#10b981';
        ctx.strokeRect(-22, -15, 12, 8);
        ctx.fillStyle = '#10b981';
        ctx.font = '7px monospace';
        ctx.fillText(`RE: ${(100 - metrics.eyeClosedRatio).toFixed(0)}%`, -22, -19);

        // Left Eye Bounding Box
        ctx.strokeRect(10, -15, 12, 8);
        ctx.fillText(`LE: ${(100 - metrics.eyeClosedRatio).toFixed(0)}%`, 10, -19);

        // Mouth detection oval
        ctx.beginPath();
        const mouthOpenHeight = Math.max(2, (metrics.yawnProgress / 100) * 16);
        ctx.ellipse(0, 15, 12, mouthOpenHeight / 2, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillText(`M: ${metrics.yawnProgress.toFixed(0)}%`, -12, 27);

        // Bounding targets
        ctx.restore();

        // Overlay static vehicle parameters
        ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
        ctx.fillRect(8, 8, 140, 50);
        ctx.strokeStyle = '#334155';
        ctx.strokeRect(8, 8, 140, 50);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = 'bold 8px monospace';
        ctx.fillText(`AI FACE TRACKING: ACTIVE`, 12, 20);
        ctx.fillStyle = '#64748b';
        ctx.fillText(`TILT: ${metrics.neckTiltAngle}°`, 12, 32);
        ctx.fillText(`YAWN SCALE: ${metrics.yawnProgress}%`, 12, 42);
        ctx.fillText(`EYE OPEN: ${(100 - metrics.eyeClosedRatio).toFixed(1)}%`, 12, 52);
      }

      animId = requestAnimationFrame(renderOverlay);
    };

    renderOverlay();
    return () => cancelAnimationFrame(animId);
  }, [activeTab, stream, metrics]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl flex flex-col h-full">
      {/* Title */}
      <div className="bg-slate-900/90 p-4 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Camera className="h-5 w-5 text-emerald-400" />
          <div>
            <h3 className="font-bold text-slate-100 text-sm">เครื่องตรวจจับใบหน้าผู้ขับขี่ (Driver Monitor Eye-Tracker)</h3>
            <p className="text-xs text-slate-400">เทคโนโลยีการสแกนความเหนื่อยล้าแบบ Real-time</p>
          </div>
        </div>

        {/* Tab Selector */}
        <div className="flex bg-slate-950 p-0.5 rounded-lg border border-slate-800 shadow-sm">
          <button
            onClick={() => setActiveTab('avatar')}
            className={`px-3 py-1.5 text-xs font-bold rounded transition-all ${
              activeTab === 'avatar'
                ? 'bg-slate-800 text-emerald-400 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            จำลองใบหน้า (Sim)
          </button>
          <button
            onClick={() => {
              if (!isConnected) {
                alert('กรุณากดเปิดใช้งานเชื่อมต่อเซนเซอร์ในหัวเว็บก่อนสลับภาพวิดีโอค่ะ');
                return;
              }
              setActiveTab('camera');
            }}
            className={`px-3 py-1.5 text-xs font-bold rounded transition-all flex items-center gap-1 ${
              activeTab === 'camera'
                ? 'bg-slate-800 text-emerald-400 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Video className="w-3 h-3" />
            กล้องจริง (Live Cam)
          </button>
        </div>
      </div>

      {/* Main Feed Container */}
      <div className="relative flex-1 min-h-[260px] bg-slate-950 flex items-center justify-center overflow-hidden">
        {/* Background Mesh Accent */}
        <div className="absolute inset-0 opacity-[0.06] bg-[radial-gradient(#10b981_1.2px,transparent_1.2px)] [background-size:18px_18px]"></div>

        {activeTab === 'camera' ? (
          /* REAL CAMERA FEED WITH OVERLAY ON TOP */
          <div className="relative w-full h-full min-h-[260px] flex items-center justify-center">
            {hasCameraAccess === false && (
              <div className="absolute inset-0 bg-slate-950 z-20 flex flex-col items-center justify-center p-6 text-center">
                <CameraOff className="h-10 w-10 text-rose-500 mb-3" />
                <h4 className="text-sm font-bold text-slate-200">ไม่สามารถเชื่อมต่อกล้องจริงได้</h4>
                <p className="text-xs text-slate-400 max-w-xs mt-1">
                  กรุณาอนุญาตสิทธิ์เข้าถึงกล้องถ่ายภาพบนเบราว์เซอร์ของคุณ หรือใช้งาน "โหมดจำลองใบหน้า (Sim)" ด้านบนเพื่อทดสอบแทนได้ค่ะ
                </p>
                <button
                  onClick={() => setActiveTab('avatar')}
                  className="mt-4 px-3.5 py-1.5 bg-slate-800 text-emerald-400 border border-slate-755 rounded-xl text-xs hover:bg-slate-750 transition-colors font-bold"
                >
                  สลับไปที่โหมดจำลองใบหน้า
                </button>
              </div>
            )}
            
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="absolute inset-0 w-full h-full object-cover opacity-80"
            />
            <canvas
              ref={canvasRef}
              width={400}
              height={300}
              className="absolute inset-0 w-full h-full pointer-events-none z-10"
            />
          </div>
        ) : (
          /* HIGH-FIDELITY VECTOR AVATAR TRACKING SIMULATOR */
          <div className="flex flex-col items-center justify-center p-4 w-full h-full">
            {/* Animated SVG Face that responds dynamically to metrics */}
            <div className="relative w-44 h-44 bg-slate-900 rounded-full border border-dashed border-slate-800 shadow-2xl flex items-center justify-center transition-all">
              {/* Head wrapper incorporating the neck tilt angle */}
              <div
                className="w-full h-full flex flex-col items-center justify-center transition-transform duration-200"
                style={{ transform: `rotate(${metrics.neckTiltAngle}deg)` }}
              >
                {/* SVG Character facial landmarks */}
                <svg className="w-36 h-36" viewBox="0 0 100 100">
                  {/* Face base background */}
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="#1e293b"
                    stroke={metrics.eyeClosedRatio > 70 ? '#f43f5e' : metrics.yawnProgress > 60 ? '#f59e0b' : '#10b981'}
                    strokeWidth="3.5"
                  />

                  {/* Face mesh grid accents */}
                  <line x1="50" y1="12" x2="50" y2="88" stroke="#334155" strokeWidth="0.5" strokeDasharray="2,2" strokeOpacity="0.5" />
                  <line x1="12" y1="50" x2="88" y2="50" stroke="#334155" strokeWidth="0.5" strokeDasharray="2,2" strokeOpacity="0.5" />

                  {/* Left Eye HUD Target */}
                  <g transform="translate(32, 44)">
                    {/* Blink state handler visual */}
                    {metrics.eyeClosedRatio > 75 ? (
                      // Sleeping Eye (Fully closed horizontal line / curved arc)
                      <path d="M-8 0 Q0 4 8 0" stroke="#f43f5e" strokeWidth="3" fill="none" className="animate-pulse" />
                    ) : (
                      // Awake Eye
                      <>
                        <circle cx="0" cy="0" r="7.5" fill="#0f172a" stroke="#10b981" strokeWidth="1.2" />
                        <circle cx="0" cy="0" r="3.8" fill="#10b981" />
                        {/* Eye reflections */}
                        <circle cx="-1.5" cy="-1.5" r="1.3" fill="#fff" />
                        {/* Eyebrows */}
                        <path d="M-9 -10 Q0 -13 9 -10" stroke="#475569" strokeWidth="2.5" fill="none" />
                      </>
                    )}
                  </g>

                  {/* Right Eye HUD Target */}
                  <g transform="translate(68, 44)">
                    {metrics.eyeClosedRatio > 75 ? (
                      <path d="M-8 0 Q0 4 8 0" stroke="#f43f5e" strokeWidth="3" fill="none" className="animate-pulse" />
                    ) : (
                      <>
                        <circle cx="0" cy="0" r="7.5" fill="#0f172a" stroke="#10b981" strokeWidth="1.2" />
                        <circle cx="0" cy="0" r="3.8" fill="#10b981" />
                        <circle cx="-1.5" cy="-1.5" r="1.3" fill="#fff" />
                        {/* Eyebrows */}
                        <path d="M-9 -10 Q0 -13 9 -10" stroke="#475569" strokeWidth="2.5" fill="none" />
                      </>
                    )}
                  </g>

                  {/* Nose */}
                  <path d="M50 48 L47 58 L53 58 Z" fill="#64748b" opacity="0.6" />

                  {/* Mouth Yawning state handler visual */}
                  <g transform="translate(50, 68)">
                    {metrics.yawnProgress > 20 ? (
                      // Yawning Big Open Mouth
                      <ellipse
                        cx="0"
                        cy="0"
                        rx="12"
                        ry={Math.min(18, 4 + (metrics.yawnProgress / 100) * 14)}
                        fill="#ef4444"
                        stroke="#f59e0b"
                        strokeWidth="2"
                        className="animate-pulse"
                      />
                    ) : (
                      // Normal Smile or Line Mouth
                      <path d="M-10 -2 Q0 5 10 -2" stroke="#64748b" strokeWidth="2.5" fill="none" />
                    )}
                  </g>

                  {/* Micro-sweat particles / drowsiness alerts indicators */}
                  {metrics.eyeClosedRatio > 50 && (
                    <g transform="translate(85, 25)">
                      <text fill="#f43f5e" fontSize="16" className="animate-bounce">💤</text>
                    </g>
                  )}
                </svg>
              </div>

              {/* Angle scale pointer badge indicator overlay */}
              <div className="absolute bottom-2 bg-slate-950 px-2.5 py-0.5 rounded border border-slate-800 text-[10px] font-mono text-emerald-400 font-bold shadow-md">
                คอเอียง: {metrics.neckTiltAngle}°
              </div>
            </div>

            <div className="mt-4 text-center max-w-xs">
              <span className="text-xs text-slate-350 bg-slate-950 shadow-inner px-3 py-1.5 rounded-full border border-slate-800 font-bold">
                สถานะใบหน้า: {
                  metrics.eyeClosedRatio > 70 
                    ? '⚠️ ตรวจพบการหลับตา (Eyes Closed) 💤' 
                    : metrics.yawnProgress > 50 
                    ? '😮 ตรวจพบการหาวบ่อย (Yawning) ⏰' 
                    : '🟢 แสตนบายด์ติดตามดวงตาปกติ'
                }
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Manual Simulation Controls Panel for easy interactive adjustments */}
      <div className="bg-slate-900 border-t border-slate-800 p-4">
        <div className="flex items-center gap-1.5 text-xs/none font-sans font-bold text-emerald-400 uppercase tracking-wider mb-3">
          <Sliders className="w-3.5 h-3.5" />
          <span>แผงจำลองการแสกนใบหน้า (Face Tracker Parameters) ⚙️</span>
        </div>

        <div className="space-y-4">
          {/* Eyes Closed controller slider */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5 border-none">
              <span className="text-slate-300 flex items-center gap-1">
                <span className="font-bold">อัตราการหลับตา (Eye Closed Ratio):</span>
                <span className={`font-extrabold font-mono ${metrics.eyeClosedRatio > 75 ? 'text-rose-550' : 'text-emerald-400'}`}>
                  {metrics.eyeClosedRatio.toFixed(0)}%
                </span>
              </span>
              <span className="text-[9px] bg-slate-950 px-2 py-0.5 text-slate-400 font-mono font-bold border border-slate-850 rounded">
                75%+ = คับคั่งหลับตานาน (หลับใน) 🚨
              </span>
            </div>
            <input
              id="slider-eye-closed"
              type="range"
              min="0"
              max="100"
              value={metrics.eyeClosedRatio}
              onChange={(e) => onUpdateMetrics({ eyeClosedRatio: parseFloat(e.target.value) })}
              className="w-full accent-emerald-500 h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer border border-slate-850"
            />
          </div>

          {/* Yawn indicator controller slider */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-300 flex items-center gap-1">
                <span className="font-bold">ความกว้างปากในการหาว (Yawn Open):</span>
                <span className={`font-extrabold font-mono ${metrics.yawnProgress > 60 ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {metrics.yawnProgress.toFixed(0)}%
                </span>
              </span>
              <span className="text-[9px] bg-slate-950 px-2 py-0.5 text-slate-400 font-mono font-bold border border-slate-850 rounded">
                60%+ = ง่วงหาวบ่อย (Pre-Warning) 😮
              </span>
            </div>
            <input
              id="slider-yawn"
              type="range"
              min="0"
              max="100"
              value={metrics.yawnProgress}
              onChange={(e) => onUpdateMetrics({ yawnProgress: parseFloat(e.target.value) })}
              className="w-full accent-emerald-500 h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer border border-slate-850"
            />
          </div>

          {/* Neck Tilt Angle controller slider */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-300 flex items-center gap-1">
                <span className="font-bold">อาการสัปหงก / คอตก (Neck Tilt Angle):</span>
                <span className={`font-extrabold font-mono ${Math.abs(metrics.neckTiltAngle) > 20 ? 'text-rose-500' : 'text-emerald-400'}`}>
                  {metrics.neckTiltAngle}°
                </span>
              </span>
              <span className="text-[9px] bg-slate-950 px-2 py-0.5 text-slate-400 font-mono font-bold border border-slate-850 rounded">
                ±20°+ = คอตกเหนื่อยล้า 💤
              </span>
            </div>
            <input
              id="slider-neck-tilt"
              type="range"
              min="-40"
              max="40"
              value={metrics.neckTiltAngle}
              onChange={(e) => onUpdateMetrics({ neckTiltAngle: parseInt(e.target.value) })}
              className="w-full accent-emerald-500 h-1.5 bg-slate-950 rounded-lg appearance-none cursor-pointer border border-slate-850"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
