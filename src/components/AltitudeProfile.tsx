/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Waypoint, Geofence } from '../types';
import { checkPointViolations } from '../lib/geoUtils';

interface AltitudeProfileProps {
  waypoints: Waypoint[];
  fences: Geofence[];
  activeWpIndex: number;
  droneAltitude?: number;
}

export const AltitudeProfile: React.FC<AltitudeProfileProps> = ({
  waypoints,
  fences,
  activeWpIndex,
  droneAltitude
}) => {
  const width = 500;
  const height = 140;
  const paddingLeft = 40;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 25;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;
  
  // Maximum altitude bound for scaling (max of FAA ceiling 120 or highest waypoint)
  const maxAltScale = 120;

  // Map altitude to SVG coordinate
  const getSvgY = (alt: number) => {
    const ratio = Math.min(1, alt / maxAltScale);
    return height - paddingBottom - ratio * chartHeight;
  };

  // Map waypoint index to SVG coordinate
  const getSvgX = (index: number) => {
    if (waypoints.length <= 1) return paddingLeft + chartWidth / 2;
    return paddingLeft + (index / (waypoints.length - 1)) * chartWidth;
  };

  // Generate path coordinates
  const pathD = waypoints.map((wp, i) => {
    const x = getSvgX(i);
    const y = getSvgY(wp.altitude);
    return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
  }).join(' ');

  // Compute points with violations to colorize warning columns
  const segmentsWithWarnings = waypoints.map((wp, index) => {
    const violations = checkPointViolations({ x: wp.x, y: wp.y }, wp.altitude, fences);
    const hasBreach = violations.some(v => v.reason === 'crossed_boundary');
    const hasCeilingBreach = violations.some(v => v.reason === 'altitude_ceiling');
    return {
      index,
      hasBreach,
      hasCeilingBreach,
      altitude: wp.altitude,
      x: getSvgX(index)
    };
  });

  return (
    <div id="altitude-profile-container" className="bg-[#121417] border border-white/10 p-4 rounded-xl flex flex-col h-full justify-between shadow-lg">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] font-mono tracking-widest text-slate-400 uppercase">Mission Vertical Profile</span>
        <div className="flex items-center gap-3 text-[9px] font-mono">
          <span className="flex items-center gap-1 text-orange-400">
            <span className="w-2.5 h-0.5 bg-orange-500 block" /> Route Path
          </span>
          <span className="flex items-center gap-1 text-rose-500">
            <span className="w-2.5 h-2 bg-rose-500/20 border-x border-rose-500 block" /> Breach Hazard
          </span>
          <span className="text-slate-500">Max AGL: 120m</span>
        </div>
      </div>

      <div className="relative w-full overflow-hidden flex-1 flex justify-center items-center">
        {waypoints.length === 0 ? (
          <div className="text-xs font-mono text-slate-500 italic py-8">
            Create waypoints to display altitude profile.
          </div>
        ) : (
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto text-slate-600">
            {/* Grid helper horizontal ticks (30m, 60m, 90m, 120m) */}
            {[0, 30, 60, 90, 120].map((alt) => {
              const y = getSvgY(alt);
              return (
                <g key={`y-${alt}`} className="opacity-40">
                  <line 
                    x1={paddingLeft} 
                    y1={y} 
                    x2={width - paddingRight} 
                    y2={y} 
                    stroke="rgba(255, 255, 255, 0.05)" 
                    strokeDasharray="2,3" 
                  />
                  <text 
                    x={paddingLeft - 8} 
                    y={y + 3} 
                    fontSize="8" 
                    fontFamily="monospace" 
                    fill="#94a3b8" 
                    textAnchor="end"
                  >
                    {alt}m
                  </text>
                </g>
              );
            })}

            {/* FAA Ceiling Line warning region */}
            <g className="opacity-80">
              <line 
                x1={paddingLeft} 
                y1={getSvgY(120)} 
                x2={width - paddingRight} 
                y2={getSvgY(120)} 
                stroke="rgba(239, 68, 68, 0.4)" 
                strokeWidth="1.5"
                strokeDasharray="4,4"
              />
              <text 
                x={width - paddingRight - 10} 
                y={getSvgY(120) - 4} 
                fontSize="7" 
                fontFamily="monospace" 
                fill="#f87171" 
                textAnchor="end"
              >
                120m FAA Ceiling Limit
              </text>
            </g>

            {/* Danger Geofence Overlay column regions */}
            {segmentsWithWarnings.map((item, i) => {
              if (!item.hasBreach && !item.hasCeilingBreach) return null;
              const colWidth = chartWidth / (waypoints.length - 1 || 1);
              return (
                <rect 
                  key={`warn-col-${i}`}
                  x={item.x - colWidth / 2}
                  y={paddingTop}
                  width={colWidth}
                  height={chartHeight}
                  fill="rgba(239, 68, 68, 0.12)"
                  stroke="rgba(239, 68, 68, 0.2)"
                  strokeWidth="0.5"
                  strokeDasharray="2,2"
                />
              );
            })}

            {/* Shaded area underneath route path */}
            <path 
              d={`${pathD} L ${getSvgX(waypoints.length - 1)} ${height - paddingBottom} L ${getSvgX(0)} ${height - paddingBottom} Z`}
              fill="rgba(249, 115, 22, 0.03)"
            />

            {/* Route path line vector */}
            <path 
              d={pathD}
              fill="none"
              stroke="#f97316"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Waypoints node indicators */}
            {waypoints.map((wp, i) => {
              const x = getSvgX(i);
              const y = getSvgY(wp.altitude);
              const isActive = i === activeWpIndex;
              const isViolating = segmentsWithWarnings[i].hasBreach || segmentsWithWarnings[i].hasCeilingBreach;

              return (
                <g key={`node-${wp.id}`} className="cursor-pointer group">
                  <circle 
                    cx={x} 
                    cy={y} 
                    r={isActive ? "6" : "4"} 
                    fill={isViolating ? '#ee4444' : (isActive ? '#f59e0b' : '#121417')} 
                    stroke={isViolating ? '#fca5a5' : (isActive ? '#fbbf24' : '#f97316')}
                    strokeWidth="1.5"
                  />
                  {/* Waypoint Index Tag */}
                  <text 
                    x={x} 
                    y={y - 8} 
                    fontSize="7" 
                    fontFamily="monospace" 
                    fill={isActive ? '#fbbf24' : '#94a3b8'} 
                    textAnchor="middle"
                    className="font-semibold"
                  >
                    WP{i}
                  </text>
                  
                  {/* Small tooltip representation */}
                  <title>{`WP ${i}: ${wp.type.toUpperCase()}\nAltitude: ${wp.altitude}m`}</title>
                </g>
              );
            })}

            {/* Real-time flying drone vertical projection node */}
            {activeWpIndex >= 0 && activeWpIndex < waypoints.length && droneAltitude !== undefined && (
              <g>
                {/* Horizontal reference line for active drone height */}
                <line 
                  x1={paddingLeft} 
                  y1={getSvgY(droneAltitude)} 
                  x2={width - paddingRight} 
                  y2={getSvgY(droneAltitude)} 
                  stroke="rgba(251, 191, 36, 0.3)" 
                  strokeDasharray="2,2" 
                />
                
                {/* Drone pulsing node projected on current active WP segment */}
                <circle 
                  cx={getSvgX(activeWpIndex)} 
                  cy={getSvgY(droneAltitude)} 
                  r="5" 
                  fill="#fbbf24" 
                  className="animate-ping"
                  opacity="0.6"
                />
                <circle 
                  cx={getSvgX(activeWpIndex)} 
                  cy={getSvgY(droneAltitude)} 
                  r="3.5" 
                  fill="#f59e0b" 
                />
              </g>
            )}

            {/* Axis X line (ground level label) */}
            <line 
              x1={paddingLeft} 
              y1={height - paddingBottom} 
              x2={width - paddingRight} 
              y2={height - paddingBottom} 
              stroke="#475569" 
              strokeWidth="1" 
            />
            {/* Index label tape */}
            {waypoints.map((wp, i) => (
              <text 
                key={`idx-lbl-${i}`}
                x={getSvgX(i)} 
                y={height - paddingBottom + 12} 
                fontSize="7" 
                fontFamily="monospace" 
                fill="#64748b" 
                textAnchor="middle"
              >
                {wp.type === 'takeoff' ? 'TAKEOFF' : wp.type === 'land' ? 'LAND' : `WP${i}`}
              </text>
            ))}
          </svg>
        )}
      </div>
    </div>
  );
};
