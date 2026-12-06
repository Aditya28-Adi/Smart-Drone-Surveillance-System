/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Coordinate {
  id?: string;
  x: number; // local X coordinate in meters (0 to 1000)
  y: number; // local Y coordinate in meters (0 to 1000)
}

export type WaypointType = 'takeoff' | 'waypoint' | 'land' | 'rtl';

export interface Waypoint {
  id: string;
  index: number;
  type: WaypointType;
  x: number; // meters from origin
  y: number; // meters from origin
  altitude: number; // meters relative to ground (AGL)
  speed: number; // target speed in m/s
  hoverTime: number; // seconds to pause at waypoint
  action: 'none' | 'camera_trigger' | 'payload_release' | 'rtl_trigger' | 'panoramic_scan';
}

export type FenceType = 'inclusion' | 'exclusion';
export type FenceShape = 'polygon' | 'circle';

export interface Geofence {
  id: string;
  name: string;
  type: FenceType;
  shape: FenceShape;
  points: Coordinate[]; // Coordinates for polygons
  center?: Coordinate; // Center for circles
  radius?: number; // Radius in meters for circles
  maxAltitude: number; // Altitude ceiling in meters
  minAltitude: number; // Altitude floor in meters (usually 0)
  enabled: boolean;
}

export type FlightState =
  | 'DISARMED'
  | 'STANDBY'
  | 'TAKEOFF'
  | 'EN_ROUTE'
  | 'HOVERING'
  | 'LANDING'
  | 'RTL' // Return to Launch (Failsafe trigger)
  | 'CRASHED'
  | 'FAILSAFE_RTL';

export interface DroneTelemetry {
  isArmed: boolean;
  flightState: FlightState;
  activeWaypointIndex: number;
  x: number;
  y: number;
  altitude: number;
  yaw: number; // degrees 0-359 (compass angle)
  pitch: number; // degrees -90 to 90
  roll: number; // degrees -180 to 180
  speed: number; // general ground speed in m/s
  climbRate: number; // m/s
  battery: number; // percentage (0 - 100)
  voltage: number; // battery voltage (e.g. 21.0V to 25.2V)
  satsLocked: number; // satellite count
  signalStrength: number; // RC signal strength percentage
  vibration: number; // mechanical vibs percentage (GCS monitor)
  flightTime: number; // in seconds
  estimatedTimeRemaining: number; // in seconds
  distanceToHome: number; // in meters
  distanceToNextWP: number; // in meters
  gpsFixType: 'None' | '3D Fix' | 'RTK Float' | 'RTK Fixed';
}

export interface PreflightChecklist {
  batteryOk: boolean;
  gpsOk: boolean;
  imuCalibrated: boolean;
  gcsHeartbeat: boolean;
  fencesValid: boolean;
}

export interface SavedMission {
  id: string;
  name: string;
  waypoints: Waypoint[];
  fences: Geofence[];
  defaultAltitude: number;
  defaultSpeed: number;
  createdAt: string;
}

export interface FenceViolation {
  fenceName: string;
  fenceType: FenceType;
  waypointIndex?: number;
  isLiveDroneViolation: boolean;
  reason: 'crossed_boundary' | 'altitude_ceiling' | 'altitude_floor';
}
