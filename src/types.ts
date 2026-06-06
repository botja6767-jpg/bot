/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type DriverStatus = 'NORMAL' | 'FATIGUE' | 'EMERGENCY';

export interface DriverMetrics {
  eyeClosedRatio: number; // 0 to 100%
  yawnProgress: number; // 0 to 100%
  neckTiltAngle: number; // degrees (-45 to 45)
  heartRate?: number; // mock bpm
  blinkRate: number; // blinks per minute
}

export interface DetectionLog {
  id: string;
  timestamp: Date;
  type: 'YAWN' | 'EYE_CLOSED' | 'NECK_TILT' | 'STATUS_CHANGE' | 'SOS_SENT' | 'GPS' | 'CONTACT_ADD' | 'CONTACT_REMOVE' | 'SYSTEM';
  message: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
}

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relation: string;
  isPrimary: boolean;
}

export interface RescueStation {
  name: string;
  phone: string;
  distanceKm: number;
  latitude: number;
  longitude: number;
}
