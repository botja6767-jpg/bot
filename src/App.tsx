/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, ShieldAlert, Heart, Clock, AlertCircle, Sparkles, Navigation2, LogIn 
} from 'lucide-react';

import { DriverStatus, DriverMetrics, DetectionLog, EmergencyContact, RescueStation } from './types';
import { BASE_RESCUE_STATIONS, calculateDistance, INITIAL_CONTACTS } from './data';
import { 
  startPreWarningBeeps, startEmergencySiren, stopAllTones, speakThaiAlert 
} from './utils/audio';

import Header from './components/Header';
import MetricCard from './components/MetricCard';
import DriverCamera from './components/DriverCamera';
import DashboardCards from './components/DashboardCards';
import EmergencyAlertOverlay from './components/EmergencyAlertOverlay';
import InteractiveMap from './components/InteractiveMap';

export default function App() {
  // 1. Connection & Core States
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [driverState, setDriverState] = useState<DriverStatus>('NORMAL');
  const [isSOSDispatched, setIsSOSDispatched] = useState<boolean>(false);
  
  // 2. Geolocation Positioning States
  const [latitude, setLatitude] = useState<number>(13.7563); // Default Sukhumvit Bangkok
  const [longitude, setLongitude] = useState<number>(100.5018);

  // 3. Driver Analytics Metrics
  const [metrics, setMetrics] = useState<DriverMetrics>({
    eyeClosedRatio: 12, // Starting metrics is healthy/awake
    yawnProgress: 5,
    neckTiltAngle: 2,
    heartRate: 74,
    blinkRate: 18,
  });

  // 4. Personalized Alarms Configurations
  const [alarmVolume, setAlarmVolume] = useState<number>(80);
  const [selectedAlertTone, setSelectedAlertTone] = useState<'beep' | 'siren' | 'speech'>('speech');
  const [thaiWarningText, setThaiWarningText] = useState<string>('ตรวจพบอาการง่วงนอน กรุณาจอดพักสถานีถัดไปด้วยความปลอดภัยค่ะ');

  // 5. Contacts List & Historic Logs
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [logs, setLogs] = useState<DetectionLog[]>([]);

  // 6. Closest Stations computing
  const [stations, setStations] = useState<RescueStation[]>([]);
  const [closestStation, setClosestStation] = useState<RescueStation | null>(null);

  // Keep track of the last logged state transition to prevent continuous spam logs
  const lastStateRef = useRef<DriverStatus>('NORMAL');

  // Load registered emergency contacts on startup
  useEffect(() => {
    const cached = localStorage.getItem('AEGIS_DRIVE_CONTACTS');
    if (cached) {
      try {
        setContacts(JSON.parse(cached));
      } catch (e) {
        setContacts(INITIAL_CONTACTS);
      }
    } else {
      setContacts(INITIAL_CONTACTS);
      localStorage.setItem('AEGIS_DRIVE_CONTACTS', JSON.stringify(INITIAL_CONTACTS));
    }

    // Try to retrieve real geolocation
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLatitude(pos.coords.latitude);
          setLongitude(pos.coords.longitude);
          addLog('GPS', 'ซิงค์พิกัดรถยนต์กับวิทยุดาวเทียมของเครื่องสำเร็จ', 'INFO');
        },
        (err) => {
          console.warn('Geolocation read failed; fallback central Bangkok coordinates used.', err);
        }
      );
    }
  }, []);

  // Compute nearest rescue stations relative to current latitude & longitude
  useEffect(() => {
    const computed = BASE_RESCUE_STATIONS.map((base) => {
      const distance = calculateDistance(latitude, longitude, base.latitude, base.longitude);
      return {
        ...base,
        distanceKm: distance,
      };
    }).sort((a, b) => a.distanceKm - b.distanceKm);

    setStations(computed);
    if (computed.length > 0) {
      setClosestStation(computed[0]);
    }
  }, [latitude, longitude]);

  // Synchronize contact changes to local storage
  const handleAddContact = (contact: Omit<EmergencyContact, 'id'>) => {
    const created: EmergencyContact = {
      ...contact,
      id: `c-${Date.now()}`,
    };
    const updated = [...contacts, created];
    setContacts(updated);
    localStorage.setItem('AEGIS_DRIVE_CONTACTS', JSON.stringify(updated));
    addLog('CONTACT_ADD', `เพิ่มผู้ติดต่อฉุกเฉิน: ${contact.name} (${contact.relation})`, 'INFO');
  };

  const handleDeleteContact = (id: string) => {
    const target = contacts.find(c => c.id === id);
    const updated = contacts.filter((c) => c.id !== id);
    setContacts(updated);
    localStorage.setItem('AEGIS_DRIVE_CONTACTS', JSON.stringify(updated));
    if (target) {
      addLog('CONTACT_REMOVE', `ลบผู้ติดต่อฉุกเฉิน: ${target.name}`, 'INFO');
    }
  };

  // Helper function to append alerts to history logs
  const addLog = (
    type: DetectionLog['type'],
    message: string,
    severity: DetectionLog['severity']
  ) => {
    const nextLog: DetectionLog = {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date(),
      type,
      message,
      severity,
    };
    setLogs((prev) => [nextLog, ...prev]);
  };

  // Core Decision Loop evaluating current driver states based on real metric values when system is CONNECTED
  useEffect(() => {
    if (!isConnected) {
      setDriverState('NORMAL');
      setIsSOSDispatched(false);
      stopAllTones();
      return;
    }

    // State calculation
    let targetState: DriverStatus = 'NORMAL';

    if (metrics.eyeClosedRatio > 75) {
      targetState = 'EMERGENCY';
    } else if (metrics.yawnProgress > 60 || Math.abs(metrics.neckTiltAngle) > 20) {
      targetState = 'FATIGUE';
    }

    setDriverState(targetState);

    // If state changed, append to history log and manage alerts
    if (targetState !== lastStateRef.current) {
      lastStateRef.current = targetState;

      if (targetState === 'NORMAL') {
        stopAllTones();
        addLog('STATUS_CHANGE', 'สถานะคนขับคืนสภาพปกติ ปิดระบบช่วยเตือนภัย', 'INFO');
      } else if (targetState === 'FATIGUE') {
        addLog(
          metrics.yawnProgress > 60 ? 'YAWN' : 'NECK_TILT',
          `ตรวจพบอาการอ่อนล้า: ${
            metrics.yawnProgress > 60 
              ? `หาวง่วงบ่อย (${metrics.yawnProgress.toFixed(0)}%)` 
              : `คอตกเอียงเอิบเตือนภัย (${metrics.neckTiltAngle}°)`
          }`,
          'WARNING'
        );

        // Play fatigue warnings sounds based on driver preferences
        if (alarmVolume > 0) {
          if (selectedAlertTone === 'speech') {
            speakThaiAlert(thaiWarningText);
          } else {
            startPreWarningBeeps();
          }
        }
      } else if (targetState === 'EMERGENCY') {
        addLog(
          'EYE_CLOSED',
          `วิกฤต! ตรวจพบอาการผู้ขับขี่หลับตาค้างนาน (${metrics.eyeClosedRatio.toFixed(0)}%) เสี่ยงเกิดอุบัติเหตุหลับใน`,
          'CRITICAL'
        );

        // Transition to high siren alerts
        if (alarmVolume > 0) {
          startEmergencySiren();
          if (selectedAlertTone === 'speech') {
            // Speak urgent verbal warning on background as well
            setTimeout(() => {
              speakThaiAlert('ประกาศด่วน สัญญาณเตือนระดับวิกฤต คาดว่าคนขับกำลังหลับใน!');
            }, 800);
          }
        }
      }
    }
  }, [isConnected, metrics.eyeClosedRatio, metrics.yawnProgress, metrics.neckTiltAngle, selectedAlertTone, alarmVolume, thaiWarningText]);

  // When volume changes, handle mute status
  useEffect(() => {
    if (alarmVolume === 0) {
      stopAllTones();
    }
  }, [alarmVolume]);

  const handleConfirmAwake = () => {
    // Reset metrics to healthy states
    setMetrics((prev) => ({
      ...prev,
      eyeClosedRatio: 10,
      yawnProgress: 0,
      neckTiltAngle: 0,
      heartRate: 75,
    }));
    setDriverState('NORMAL');
    setIsSOSDispatched(false);
    stopAllTones();
    addLog('STATUS_CHANGE', 'ผู้ขับขี่กดยืนยันปุ่มมีสติคืนตัว ยกเลิกสถานะฉุกเฉินแล้ว', 'INFO');
  };

  const handleTimeoutDispatch = () => {
    setIsSOSDispatched(true);
    addLog('SOS_SENT', `ระบบทำการจัดส่งข้อความ SMS และตำแหน่ง GPS ไปยัง ${closestStation?.name || 'ป้อมตำรวจใกล้ที่สุด'} และญาติทั้งหมดเรียบร้อย`, 'CRITICAL');
    
    // Attempt physical phone call or alerts if kins present
    contacts.forEach((member) => {
      console.log(`Simulated text dispatch to kins member: [${member.relation}] ${member.name} - Phone: ${member.phone}`);
    });
  };

  const handleToggleConnection = () => {
    if (!isConnected) {
      setIsConnected(true);
      addLog('STATUS_CHANGE', 'เครื่องสแกนใบหน้าจับสัญญาณใบหน้าเชื่อมต่อเครือข่าย Web App สำเร็จ', 'INFO');
    } else {
      setIsConnected(false);
      addLog('STATUS_CHANGE', 'ยุติการป้อนข้อมูลเชื่อมต่อ ปกป้องความเป็นส่วนตัว', 'INFO');
    }
  };

  // Helper Quick Preset simulation applying
  const applyPreset = (preset: 'normal' | 'drowsy' | 'tilt' | 'microsleep') => {
    if (!isConnected) {
      setIsConnected(true);
      addLog('STATUS_CHANGE', 'สลับเพื่อซิงค์เชื่อมต่อตัวแบบเซนเซอร์ด่วน', 'INFO');
    }

    switch (preset) {
      case 'normal':
        setMetrics({
          eyeClosedRatio: 12,
          yawnProgress: 5,
          neckTiltAngle: 1,
          heartRate: 76,
          blinkRate: 15,
        });
        break;
      case 'drowsy':
        setMetrics({
          eyeClosedRatio: 25,
          yawnProgress: 88, // yawns active
          neckTiltAngle: -4,
          heartRate: 68,
          blinkRate: 8,
        });
        break;
      case 'tilt':
        setMetrics({
          eyeClosedRatio: 40,
          yawnProgress: 15,
          neckTiltAngle: 32, // neck tilt
          heartRate: 64,
          blinkRate: 6,
        });
        break;
      case 'microsleep':
        setMetrics({
          eyeClosedRatio: 95, // high eye lid closure - deep microsleep
          yawnProgress: 10,
          neckTiltAngle: -15,
          heartRate: 58,
          blinkRate: 2,
        });
        break;
    }
  };

  return (
    <div id="layout-root" className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col justify-between">
      
      {/* 1. HEADER SECTION */}
      <Header 
        status={driverState} 
        isConnected={isConnected} 
        onToggleConnect={handleToggleConnection}
        systemModel="Gemini 2.5 Flash API Proxied"
      />

      {/* 2. BODY / LANDING / CONNECT VIEW */}
      <main className="max-w-7xl mx-auto px-4 py-6 sm:px-6 flex-1 w-full space-y-6">
        
        {/* CONNECTION & EDUCATION BANNER */}
        {!isConnected && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4 animate-pulse" style={{ animationDuration: '3s' }}>
            <div className="space-y-1 text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/15 text-amber-400 font-bold font-mono text-[10px] px-2 py-0.5 rounded-full uppercase">
                ⚙️ ระบบพร้อมทำงาน (System Ready)
              </div>
              <h2 className="text-base sm:text-lg font-bold text-slate-100">
                ยินดีต้อนรับสู่อุปกรณ์แจ้งเตือนความเหนื่อยล้าในรถ (Aegis-Drive)
              </h2>
              <p className="text-xs text-slate-400 max-w-2xl">
                ระบบความปลอดภัยป้องกันการหลับในแบบแยกขั้น (Pre-Warning & Emergency) ช่วยจับการพฤติกรรมสายตาสั้น, หาวบ่อย หรือคอตกดึงลง 
                กรุณา <strong className="text-emerald-400">คลิกปุ่มเชื่อมต่อเซนเซอร์</strong> ที่สวิตช์ขวาบนเพื่อเริ่มต้นทำงานสแตนบายระมัดระวัง
              </p>
            </div>
            <button
              id="btn-banner-connect"
              onClick={handleToggleConnection}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-xl border border-emerald-500/30 transition-all shadow-inner shrink-0"
            >
              🚀 ยืนยันเชื่อมต่อทันที
            </button>
          </div>
        )}

        {/* HUD LIVE INSTRUMENTS AREA */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* LEFT 5 COLS: Web Cam / Face Tracker Simulator */}
          <div className="lg:col-span-5 flex flex-col h-full min-h-[460px]">
            <DriverCamera 
              metrics={metrics} 
              onUpdateMetrics={(newMetrics) => setMetrics((prev) => ({ ...prev, ...newMetrics }))}
              isConnected={isConnected}
            />
          </div>

          {/* CENTRE 4 COLS: Radar Map Visualizer */}
          <div className="lg:col-span-4 flex flex-col h-full min-h-[460px]">
            <InteractiveMap
              status={driverState}
              isSOSDispatched={isSOSDispatched}
              latitude={latitude}
              longitude={longitude}
              closestStation={closestStation}
              stations={stations}
            />
          </div>

          {/* RIGHT 3 COLS: Simulator Test Rig Presets */}
          <div className="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between shadow-xl min-h-[460px]">
            <div className="space-y-4">
              <div className="flex items-center gap-1.5 border-b border-slate-800 pb-2.5">
                <Sparkles className="h-4.5 w-4.5 text-cyan-400" />
                <h3 className="font-bold text-slate-200 text-xs sm:text-sm">จำลองความปลอดภัยด้วยปุ่มทดสอบด่วน</h3>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                เนื่องจากอาการง่วงนอนอาจยากสำหรับทดลองทันที คุณสามารถสลับกดปุ่มจำลองอาการเหล่านี้ด้านล่างเพื่อประเมินสถานภาพและฟังเสียงเตือนจริง:
              </p>

              {/* Preset buttons */}
              <div className="space-y-2">
                <button
                  id="preset-clear"
                  onClick={() => applyPreset('normal')}
                  className="w-full text-left p-3 rounded-xl bg-slate-950 border border-slate-850 hover:bg-slate-800 transition-all flex items-center justify-between group"
                >
                  <div>
                    <h4 className="text-xs font-bold text-emerald-400 group-hover:text-emerald-300">🟢 ขับขี่ปลอดภัยปกติ</h4>
                    <p className="text-[10px] text-slate-500 mt-0.5">พิกัดสายตาปกติ, ศีรษะตรงมุมถนน</p>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 font-mono">100% Awake</span>
                </button>

                <button
                  id="preset-yawn"
                  onClick={() => applyPreset('drowsy')}
                  className="w-full text-left p-3 rounded-xl bg-slate-950 border border-slate-850 hover:bg-slate-800 transition-all flex items-center justify-between group"
                >
                  <div>
                    <h4 className="text-xs font-bold text-amber-400 group-hover:text-amber-300">😮 สัญญาณง่วง: มีอาการหาวถี่</h4>
                    <p className="text-[10px] text-slate-500 mt-0.5">เปิดปากหาว 88% เข้าสู่ Pre-Warning</p>
                  </div>
                  <span className="text-[10px] items-center text-slate-400 font-bold font-mono">Alert 1</span>
                </button>

                <button
                  id="preset-tilt"
                  onClick={() => applyPreset('tilt')}
                  className="w-full text-left p-3 rounded-xl bg-slate-950 border border-slate-850 hover:bg-slate-800 transition-all flex items-center justify-between group"
                >
                  <div>
                    <h4 className="text-xs font-bold text-amber-500 group-hover:text-amber-400">😴 สัญญาณล้า: คอตกสัปหงก</h4>
                    <p className="text-[10px] text-slate-500 mt-0.5">เอียงคอตก 32 องศา ระบบเปิดสัญญาณ</p>
                  </div>
                  <span className="text-[10px] items-center text-slate-400 font-bold font-mono">Alert 1</span>
                </button>

                <button
                  id="preset-microsleep"
                  onClick={() => applyPreset('microsleep')}
                  className="w-full text-left p-3 rounded-xl bg-slate-950 border border-rose-500/20 hover:bg-slate-800 transition-all flex items-center justify-between group animate-pulse"
                >
                  <div>
                    <h4 className="text-xs font-bold text-rose-500 group-hover:text-rose-400">🚨 วิกฤต: หลับตาค้าง (หลับใน)</h4>
                    <p className="text-[10px] text-slate-500 mt-0.5">ปิดตานาน 95% + เข้าสู่ Emergency!</p>
                  </div>
                  <span className="text-[10px] font-bold text-rose-450 font-mono">SOS Call</span>
                </button>
              </div>
            </div>

            {/* Micro warning indicator */}
            <div className="bg-slate-950 border border-slate-850 p-2.5 rounded-xl text-[10px] text-slate-500 flex items-start gap-1.5 mt-3">
              <AlertCircle className="w-3.5 h-3.5 text-cyan-500 shrink-0 mt-0.5" />
              <span>การกดปุ่มเหล่านี้จะเปลี่ยนแปลงแถบจำลองทันที และทดสอบความประสานงานของสัญญาณกู้ชีพในหน้าต่างถัดไป</span>
            </div>
          </div>

        </div>

        {/* THREE METRICS GAUGE COMPASS STRIP */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <MetricCard
            label="อัตราการปิดตาค้าง (Eye Closure Duration)"
            value={(metrics.eyeClosedRatio).toFixed(1)}
            unit="%"
            max={100}
            iconType="eye"
            status={metrics.eyeClosedRatio > 75 ? 'CRITICAL' : metrics.eyeClosedRatio > 30 ? 'WARNING' : 'SAFE'}
            description="ค่าเฉลี่ยสแกนดวงตาต่อสหัสวินาที"
          />
          <MetricCard
            label="ระดับความคืบหน้าการหาว (Yawn Level)"
            value={(metrics.yawnProgress).toFixed(0)}
            unit="%"
            max={100}
            iconType="yawn"
            status={metrics.yawnProgress > 60 ? 'CRITICAL' : metrics.yawnProgress > 25 ? 'WARNING' : 'SAFE'}
            description="ความกลมกว้างในลักษณะการอ้าปากตรวจจับโดย AI"
          />
          <MetricCard
            label="พิกัดจุดสัปหงกคอตก (Neck Tilt Deflection)"
            value={`${metrics.neckTiltAngle}°`}
            unit=""
            max={40}
            iconType="tilt"
            status={Math.abs(metrics.neckTiltAngle) > 20 ? 'CRITICAL' : Math.abs(metrics.neckTiltAngle) > 8 ? 'WARNING' : 'SAFE'}
            description="องศามุมดิ่งประเมินผลแนวระนาบพวงมาลัยรถยนต์"
          />
        </div>

        {/* THREE FLIP-CARDS INTERACTION INTERACTIVE WIDGETS */}
        <div className="border-t border-slate-850 pt-3">
          <DashboardCards
            status={driverState}
            logs={logs}
            contacts={contacts}
            onAddContact={handleAddContact}
            onDeleteContact={handleDeleteContact}
            alarmVolume={alarmVolume}
            onSetAlarmVolume={setAlarmVolume}
            selectedAlertTone={selectedAlertTone}
            onSetAlertTone={setSelectedAlertTone}
            thaiWarningText={thaiWarningText}
            onSetThaiWarningText={setThaiWarningText}
            nearestStationPhone={closestStation?.phone || '191'}
          />
        </div>

      </main>

      {/* 3. SOS ALERT OVERLAY COUNTDOWN SHIELD */}
      <EmergencyAlertOverlay
        isOpen={isConnected && driverState === 'EMERGENCY'}
        onConfirmAwake={handleConfirmAwake}
        closestStation={closestStation}
        countdownStart={10}
        onTimeoutDispatch={handleTimeoutDispatch}
      />

      {/* 4. FOOTER FOOTNOTE */}
      <footer className="border-t border-slate-900 bg-slate-950 p-6 text-center text-xs text-slate-500 font-sans tracking-wide">
        <p>© 2026 Aegis-Drive AI Drowsiness Prevention Dash. นวัตกรรมความปลอดภัยบนรถยนต์ร่วมพยาบาลตำรวจกู้ชีพระดับเสาคีย์แมน</p>
      </footer>

    </div>
  );
}
