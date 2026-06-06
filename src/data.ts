/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { RescueStation, EmergencyContact } from './types';

// Anchor rescue stations located at key sectors around central Bangkok/routes
export const BASE_RESCUE_STATIONS: Omit<RescueStation, 'distanceKm'>[] = [
  {
    name: 'สถานีตำรวจทางหลวง 1 (ป้อมดินแดง)',
    phone: '1193',
    latitude: 13.7745,
    longitude: 100.5523,
  },
  {
    name: 'หน่วยกู้ชีวิต มูลนิธิร่วมกตัญญู (พญาไท)',
    phone: '02-751-0951',
    latitude: 13.7592,
    longitude: 100.5364,
  },
  {
    name: 'ป้อมสายตรวจ แขวงทางด่วนทองหล่อ',
    phone: '191',
    latitude: 13.7432,
    longitude: 100.5841,
  },
  {
    name: 'ศูนย์วิทยุกู้ภัยป่อเต็กตึ๊ง (พลับพลาไชย)',
    phone: '1418',
    latitude: 13.7468,
    longitude: 100.5124,
  },
  {
    name: 'สถานีตำรวจภูธรปากช่อง (ทางหลวงพิเศษ 9)',
    phone: '044-311-211',
    latitude: 14.7001,
    longitude: 101.4132,
  },
];

// Calculate Distance using Haversine Formula
export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth travel radius in Km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export const INITIAL_CONTACTS: EmergencyContact[] = [
  {
    id: 'c-1',
    name: 'คุณแม่อรพรรณ',
    phone: '081-234-5678',
    relation: 'มารดา (Mother)',
    isPrimary: true,
  },
  {
    id: 'c-2',
    name: 'คุณชลทิศ (น้องชาย)',
    phone: '089-987-6543',
    relation: 'ญาติสนิท (Kin)',
    isPrimary: false,
  },
];
