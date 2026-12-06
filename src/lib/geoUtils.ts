/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Coordinate, Geofence, Waypoint, FenceViolation } from '../types';

/**
 * Calculates Euclidean distance between two 2D points on our local grid (meters)
 */
export function getDistance(p1: Coordinate, p2: Coordinate): number {
  return Math.hypot(p2.x - p1.x, p2.y - p1.y);
}

/**
 * Custom Ray-casting Algorithm (Jordan Curve Theorem)
 * Checks if point (x, y) is inside a closed polygon
 */
export function isPointInPolygon(point: Coordinate, polygon: Coordinate[]): boolean {
  if (polygon.length < 3) return false;
  
  let inside = false;
  const { x, y } = point;
  
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;
    
    const intersect = ((yi > y) !== (yj > y))
        && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  
  return inside;
}

/**
 * Checks if point is inside a circle
 */
export function isPointInCircle(point: Coordinate, center: Coordinate, radius: number): boolean {
  return getDistance(point, center) <= radius;
}

/**
 * Checks all active geofences for violations by a given point at a specific altitude.
 * Returns an array of active violations.
 */
export function checkPointViolations(
  point: Coordinate,
  altitude: number,
  fences: Geofence[],
  isLiveDrone: boolean = false,
  waypointIndex?: number
): FenceViolation[] {
  const violations: FenceViolation[] = [];

  // Sort and evaluate active fences only
  const activeFences = fences.filter(f => f.enabled);

  // Check Inclusion Fences
  const inclusionFences = activeFences.filter(f => f.type === 'inclusion');
  if (inclusionFences.length > 0) {
    // A point must lie within AT LEAST ONE active inclusion fence (if active)
    let insideAnyInclusion = false;
    let ceilingVioconName = '';
    let floorVioconName = '';
    let boundaryVioconName = '';
    
    for (const fence of inclusionFences) {
      let inside = false;
      if (fence.shape === 'polygon') {
        inside = isPointInPolygon(point, fence.points);
      } else if (fence.shape === 'circle' && fence.center && fence.radius) {
        inside = isPointInCircle(point, fence.center, fence.radius);
      }
      
      if (inside) {
        insideAnyInclusion = true;
        
        // Check altitude inside the inclusion zone
        if (altitude > fence.maxAltitude) {
          violations.push({
            fenceName: fence.name,
            fenceType: 'inclusion',
            waypointIndex,
            isLiveDroneViolation: isLiveDrone,
            reason: 'altitude_ceiling'
          });
        }
        if (altitude < fence.minAltitude) {
          violations.push({
            fenceName: fence.name,
            fenceType: 'inclusion',
            waypointIndex,
            isLiveDroneViolation: isLiveDrone,
            reason: 'altitude_floor'
          });
        }
      } else {
        boundaryVioconName = fence.name;
      }
    }

    if (!insideAnyInclusion && inclusionFences.length > 0) {
      violations.push({
        fenceName: boundaryVioconName || 'Inclusion Zone Boundaries',
        fenceType: 'inclusion',
        waypointIndex,
        isLiveDroneViolation: isLiveDrone,
        reason: 'crossed_boundary'
      });
    }
  }

  // Check Exclusion Fences
  const exclusionFences = activeFences.filter(f => f.type === 'exclusion');
  for (const fence of exclusionFences) {
    let insideExclusion = false;
    if (fence.shape === 'polygon') {
      insideExclusion = isPointInPolygon(point, fence.points);
    } else if (fence.shape === 'circle' && fence.center && fence.radius) {
      insideExclusion = isPointInCircle(point, fence.center, fence.radius);
    }

    if (insideExclusion) {
      // It is a violation only if the flight altitude falls below the exclusion fence ceiling (ceiling represents the top of the physical obstacle)
      if (altitude <= fence.maxAltitude) {
        violations.push({
          fenceName: fence.name,
          fenceType: 'exclusion',
          waypointIndex,
          isLiveDroneViolation: isLiveDrone,
          reason: 'crossed_boundary'
        });
      }
    }
  }

  return violations;
}

/**
 * Validates whole mission waypoint sequence for preflight checks
 */
export function validateMissionPath(waypoints: Waypoint[], fences: Geofence[]): FenceViolation[] {
  const allViolations: FenceViolation[] = [];
  
  waypoints.forEach((wp, index) => {
    const point: Coordinate = { x: wp.x, y: wp.y };
    const violations = checkPointViolations(point, wp.altitude, fences, false, index);
    allViolations.push(...violations);
  });

  return allViolations;
}

/**
 * Interpolates coordinates between two waypoints along a straight segment for high resolution geofence checks
 */
export function checkPathSegmentViolations(
  wp1: Waypoint,
  wp2: Waypoint,
  fences: Geofence[],
  steps: number = 10
): FenceViolation[] {
  const segmentViolations: FenceViolation[] = [];
  
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const testPoint: Coordinate = {
      x: wp1.x + (wp2.x - wp1.x) * t,
      y: wp1.y + (wp2.y - wp1.y) * t,
    };
    const testAltitude = wp1.altitude + (wp2.altitude - wp1.altitude) * t;
    const violations = checkPointViolations(testPoint, testAltitude, fences, false);
    if (violations.length > 0) {
      // Attach reference index to segment path
      violations.forEach(v => {
        v.waypointIndex = wp2.index; // report on the heading waypoint
      });
      segmentViolations.push(...violations);
      break; // stop evaluating this segment since we have a breach
    }
  }
  
  return segmentViolations;
}
