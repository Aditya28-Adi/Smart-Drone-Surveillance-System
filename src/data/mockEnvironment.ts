/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Geofence, Waypoint, SavedMission } from '../types';

export interface TerrainFeature {
  id: string;
  name: string;
  type: 'lake' | 'forest' | 'runway' | 'structure' | 'crop_field';
  points?: { x: number; y: number }[];
  center?: { x: number; y: number };
  radius?: number;
  color: string;
}

// 1. Visually realistic ambient terrain vectors
export const defaultTerrainFeatures: TerrainFeature[] = [
  {
    id: 't_lake_1',
    name: 'Reservoir Lake',
    type: 'lake',
    points: [
      { x: 120, y: 150 },
      { x: 260, y: 120 },
      { x: 380, y: 180 },
      { x: 350, y: 280 },
      { x: 210, y: 310 },
      { x: 100, y: 240 }
    ],
    color: 'rgba(56, 189, 248, 0.12)' // Sky blue transparent
  },
  {
    id: 't_forest_1',
    name: 'Pine Canopy Reserve',
    type: 'forest',
    points: [
      { x: 780, y: 650 },
      { x: 960, y: 620 },
      { x: 980, y: 880 },
      { x: 800, y: 920 },
      { x: 730, y: 780 }
    ],
    color: 'rgba(34, 197, 94, 0.08)' // Green transparent
  },
  {
    id: 't_runway_1',
    name: 'Auxiliary Landing Strip',
    type: 'runway',
    points: [
      { x: 400, y: 880 },
      { x: 620, y: 880 },
      { x: 620, y: 905 },
      { x: 400, y: 905 }
    ],
    color: 'rgba(148, 163, 184, 0.15)' // Slate asphalt
  },
  {
    id: 't_crop_1',
    name: 'Precision Crop Rows (Orchard)',
    type: 'crop_field',
    points: [
      { x: 100, y: 700 },
      { x: 300, y: 700 },
      { x: 300, y: 850 },
      { x: 100, y: 850 }
    ],
    color: 'rgba(234, 179, 8, 0.06)' // Yellow-gold rows
  },
  {
    id: 't_tower',
    name: 'Telecom Transmission Tower Base',
    type: 'structure',
    center: { x: 750, y: 300 },
    radius: 35,
    color: 'rgba(239, 68, 68, 0.08)'
  }
];

// 2. Default inclusion and exclusion geofences
export const defaultGeofences: Geofence[] = [
  {
    id: 'f_inclusion_primary',
    name: 'Sector-4 Operational Boundary (FAA)',
    type: 'inclusion',
    shape: 'polygon',
    points: [
      { id: 'v1', x: 40, y: 40 },
      { id: 'v2', x: 960, y: 40 },
      { id: 'v3', x: 960, y: 960 },
      { id: 'v4', x: 40, y: 960 }
    ],
    maxAltitude: 120, // max allowed altitude (m) inside boundary
    minAltitude: 0, // floor
    enabled: true
  },
  {
    id: 'f_exclusion_tower',
    name: 'No-Fly Zone: Airport Beacon Space',
    type: 'exclusion',
    shape: 'circle',
    points: [], // unused for circle
    center: { x: 750, y: 300 },
    radius: 90, // exclusion circle radius
    maxAltitude: 100, // no drone flights allowed below 100m in this circle
    minAltitude: 0,
    enabled: true
  },
  {
    id: 'f_exclusion_substation',
    name: 'No-Fly Zone: High-Voltage Grid Alpha',
    type: 'exclusion',
    shape: 'polygon',
    points: [
      { id: 'sv1', x: 500, y: 450 },
      { id: 'sv2', x: 720, y: 450 },
      { id: 'sv3', x: 720, y: 600 },
      { id: 'sv4', x: 500, y: 600 }
    ],
    maxAltitude: 75, // physical structure is height 75m, flight path forbidden below 75m
    minAltitude: 0,
    enabled: true
  },
  {
    id: 'f_exclusion_nature_reserve',
    name: 'Environmental Reserve Exclusion Zone',
    type: 'exclusion',
    shape: 'polygon',
    points: [
      { id: 'nv1', x: 120, y: 400 },
      { id: 'nv2', x: 350, y: 350 },
      { id: 'nv3', x: 400, y: 520 },
      { id: 'nv4', x: 150, y: 550 }
    ],
    maxAltitude: 90,
    minAltitude: 0,
    enabled: false // can be toggled on-off in UI
  }
];

// 3. Pre-flight planned missions so user doesn't start from scratch
export const defaultWaypoints: Waypoint[] = [
  {
    id: 'wp_takeoff',
    index: 0,
    type: 'takeoff',
    x: 500,
    y: 890,
    altitude: 15,
    speed: 3,
    hoverTime: 3,
    action: 'none'
  },
  {
    id: 'wp_1',
    index: 1,
    type: 'waypoint',
    x: 250,
    y: 620,
    altitude: 45,
    speed: 6,
    hoverTime: 0,
    action: 'camera_trigger'
  },
  {
    id: 'wp_2',
    index: 2,
    type: 'waypoint',
    x: 250,
    y: 220,
    altitude: 50,
    speed: 8,
    hoverTime: 5,
    action: 'panoramic_scan'
  },
  {
    id: 'wp_3',
    index: 3,
    type: 'waypoint',
    x: 560,
    y: 250,
    altitude: 60,
    speed: 6,
    hoverTime: 0,
    action: 'camera_trigger'
  },
  {
    id: 'wp_4',
    index: 4,
    type: 'waypoint',
    x: 820,
    y: 480,
    altitude: 55,
    speed: 7,
    hoverTime: 2,
    action: 'none'
  },
  {
    id: 'wp_5',
    index: 5,
    type: 'waypoint',
    x: 480,
    y: 720,
    altitude: 40,
    speed: 5,
    hoverTime: 0,
    action: 'payload_release'
  },
  {
    id: 'wp_land',
    index: 6,
    type: 'land',
    x: 500,
    y: 890,
    altitude: 0,
    speed: 3,
    hoverTime: 0,
    action: 'none'
  }
];

// Mock saved mission presets
export const presetMissions: SavedMission[] = [
  {
    id: 'm_survey_alpha',
    name: 'Sector-4 Visual Survey Grid',
    waypoints: defaultWaypoints,
    fences: defaultGeofences,
    defaultAltitude: 50,
    defaultSpeed: 6,
    createdAt: '2026-06-21T07:40:00-07:00'
  },
  {
    id: 'm_perimeter_patrol',
    name: 'Inclusion Boundary Security Run',
    waypoints: [
      {
        id: 'p_tp',
        index: 0,
        type: 'takeoff',
        x: 500,
        y: 890,
        altitude: 20,
        speed: 4,
        hoverTime: 5,
        action: 'none'
      },
      {
        id: 'p_1',
        index: 1,
        type: 'waypoint',
        x: 80,
        y: 80,
        altitude: 40,
        speed: 7,
        hoverTime: 0,
        action: 'camera_trigger'
      },
      {
        id: 'p_2',
        index: 2,
        type: 'waypoint',
        x: 920,
        y: 80,
        altitude: 55,
        speed: 9,
        hoverTime: 0,
        action: 'camera_trigger'
      },
      {
        id: 'p_3',
        index: 3,
        type: 'waypoint',
        x: 920,
        y: 920,
        altitude: 40,
        speed: 7,
        hoverTime: 0,
        action: 'camera_trigger'
      },
      {
        id: 'p_4',
        index: 4,
        type: 'waypoint',
        x: 80,
        y: 920,
        altitude: 50,
        speed: 8,
        hoverTime: 0,
        action: 'camera_trigger'
      },
      {
        id: 'p_rtl',
        index: 5,
        type: 'rtl',
        x: 500,
        y: 890,
        altitude: 0,
        speed: 5,
        hoverTime: 0,
        action: 'none'
      }
    ],
    fences: defaultGeofences,
    defaultAltitude: 45,
    defaultSpeed: 7,
    createdAt: '2026-06-20T12:30:00-07:00'
  }
];
