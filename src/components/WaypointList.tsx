/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Trash2, Plus, ArrowUpRight, Camera, RefreshCw, Award, PlaneLanding } from 'lucide-react';
import { Waypoint, FenceViolation } from '../types';

interface WaypointListProps {
  waypoints: Waypoint[];
  activeWpIndex: number;
  violations: FenceViolation[];
  onUpdateWaypoint: (index: number, updatedFields: Partial<Waypoint>) => void;
  onRemoveWaypoint: (index: number) => void;
  onAddDefaultWaypoint: () => void;
  flightState: string;
}

export const WaypointList: React.FC<WaypointListProps> = ({
  waypoints,
  activeWpIndex,
  violations,
  onUpdateWaypoint,
  onRemoveWaypoint,
  onAddDefaultWaypoint,
  flightState
}) => {
  
  // Checking if a specific waypoint is in breach
  const getWaypointViolationReason = (wpIndex: number) => {
    const found = violations.find(v => v.waypointIndex === wpIndex);
    if (!found) return null;
    if (found.reason === 'crossed_boundary') {
      return `${found.fenceType === 'inclusion' ? 'Outside' : 'Entered'} ${found.fenceName}`;
    }
    if (found.reason === 'altitude_ceiling') {
      return `Exceeds ${found.fenceName} Max Ceiling`;
    }
    if (found.reason === 'altitude_floor') {
      return `Below ${found.fenceName} Min Floor`;
    }
    return 'Breach detected';
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'camera_trigger':
        return <Camera className="w-3.5 h-3.5 text-cyan-400" />;
      case 'panoramic_scan':
        return <RefreshCw className="w-3.5 h-3.5 text-amber-400" />;
      case 'payload_release':
        return <Award className="w-3.5 h-3.5 text-rose-400" />;
      default:
        return null;
    }
  };

  return (
    <div id="waypoint-list-manager" className="bg-[#121417] border border-white/10 p-4 rounded-xl flex flex-col h-full justify-between shadow-lg">
      <div>
        <div className="flex items-center justify-between border-b border-white/5 pb-2 mb-3">
          <div className="flex flex-col">
            <span className="text-xs font-mono font-bold text-slate-300 tracking-wider uppercase">Waypoint sequencers</span>
            <span className="text-[10px] font-mono text-slate-500">Edit flight heights & action commands</span>
          </div>
          <button
            onClick={onAddDefaultWaypoint}
            disabled={flightState !== 'DISARMED' && flightState !== 'STANDBY'}
            className="flex items-center gap-1 text-[11px] font-mono font-bold text-orange-400 hover:text-orange-300 bg-orange-950/20 border border-orange-900 hover:bg-orange-950/45 py-1 px-2.5 rounded transition disabled:opacity-40 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            ADD WP
          </button>
        </div>

        {waypoints.length === 0 ? (
          <div className="text-xs font-mono text-slate-500 italic text-center py-10 border border-dashed border-white/10 rounded-lg">
            Double-click on tactical map grid to quickly spawn waypoints.
          </div>
        ) : (
          <div className="max-h-60 overflow-y-auto space-y-2 pr-1 scrollbar-thin">
            {waypoints.map((wp, i) => {
              const failureReason = getWaypointViolationReason(i);
              const isActive = i === activeWpIndex;
              
              return (
                <div 
                  key={wp.id} 
                  className={`flex flex-col p-2.5 rounded-lg border transition ${
                    failureReason 
                      ? 'bg-rose-950/15 border-rose-900/40' 
                      : (isActive ? 'bg-orange-950/20 border-orange-500/50 shadow-sm shadow-orange-500/10' : 'bg-[#0c0d0e] border-white/10 hover:border-white/20')
                  }`}
                >
                  {/* Top row: Tags and delete */}
                  <div className="flex items-center justify-between font-mono text-xs mb-2">
                    <div className="flex items-center gap-2">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        wp.type === 'takeoff' ? 'bg-emerald-950/70 border border-emerald-900 text-emerald-400' :
                        wp.type === 'land' ? 'bg-red-950/70 border border-red-900 text-red-400' :
                        wp.type === 'rtl' ? 'bg-orange-950/70 border border-orange-900 text-orange-400' :
                        'bg-slate-850 border border-white/5 text-slate-350'
                      }`}>
                        {wp.type === 'takeoff' ? 'TAKEOFF' : wp.type === 'land' ? 'LAND' : wp.type === 'rtl' ? 'RTL' : `WP #${i}`}
                      </span>
                      
                      <select
                        value={wp.type}
                        onChange={(e) => onUpdateWaypoint(i, { type: e.target.value as any })}
                        disabled={flightState !== 'DISARMED' && flightState !== 'STANDBY'}
                        className="bg-black/60 border border-white/10 rounded px-1.5 py-0.5 text-[10px] text-slate-300 font-mono focus:outline-none focus:border-orange-500"
                      >
                        <option value="takeoff">Takeoff</option>
                        <option value="waypoint">Waypoint</option>
                        <option value="rtl">RTL (ReturnToLaunch)</option>
                        <option value="land">Land</option>
                      </select>

                      {getActionIcon(wp.action)}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-500">Meters: ({Math.round(wp.x)}x, {Math.round(wp.y)}y)</span>
                      <button
                        onClick={() => onRemoveWaypoint(i)}
                        disabled={flightState !== 'DISARMED' && flightState !== 'STANDBY'}
                        className="text-slate-500 hover:text-red-400 p-0.5 rounded transition disabled:opacity-30 cursor-pointer"
                        title="Delete Waypoint"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Editors: Alt, Speed, Hover, Hook Action */}
                  <div className="grid grid-cols-4 gap-2 text-[10px] font-mono">
                    
                    {/* Altitude Target */}
                    <div className="flex flex-col">
                      <span className="text-slate-500 block mb-0.5">Alt (m)</span>
                      <input 
                        type="number" 
                        min="0"
                        max="120"
                        value={wp.altitude}
                        onChange={(e) => onUpdateWaypoint(i, { altitude: Math.max(0, parseInt(e.target.value) || 0) })}
                        disabled={flightState !== 'DISARMED' && flightState !== 'STANDBY'}
                        className="bg-black/60 border border-white/10 rounded p-1 text-slate-200 focus:border-orange-500 focus:outline-none text-[11px] px-1 text-center font-bold"
                      />
                    </div>

                    {/* Speed Target */}
                    <div className="flex flex-col">
                      <span className="text-slate-500 block mb-0.5">Speed (m/s)</span>
                      <input 
                        type="number" 
                        min="1"
                        max="15"
                        value={wp.speed}
                        onChange={(e) => onUpdateWaypoint(i, { speed: Math.max(1, parseFloat(e.target.value) || 1) })}
                        disabled={flightState !== 'DISARMED' && flightState !== 'STANDBY'}
                        className="bg-black/60 border border-white/10 rounded p-1 text-slate-200 focus:border-orange-500 focus:outline-none text-[11px] px-1 text-center"
                      />
                    </div>

                    {/* Hover delay */}
                    <div className="flex flex-col">
                      <span className="text-slate-500 block mb-0.5">Hover (s)</span>
                      <input 
                        type="number" 
                        min="0"
                        max="60"
                        value={wp.hoverTime}
                        disabled={wp.type === 'rtl' || wp.type === 'land' || (flightState !== 'DISARMED' && flightState !== 'STANDBY')}
                        onChange={(e) => onUpdateWaypoint(i, { hoverTime: Math.max(0, parseInt(e.target.value) || 0) })}
                        className="bg-black/60 border border-white/10 rounded p-1 text-slate-200 focus:border-orange-500 focus:outline-none text-[11px] px-1 text-center disabled:opacity-40"
                      />
                    </div>

                    {/* Target Hook Action */}
                    <div className="flex flex-col">
                      <span className="text-slate-500 block mb-0.5">Payload Hook</span>
                      <select
                        value={wp.action}
                        disabled={flightState !== 'DISARMED' && flightState !== 'STANDBY'}
                        onChange={(e) => onUpdateWaypoint(i, { action: e.target.value as any })}
                        className="bg-black/60 border border-white/10 rounded p-1 text-slate-200 text-[9px] h-[24px] focus:outline-none focus:border-orange-500"
                      >
                        <option value="none">None</option>
                        <option value="camera_trigger">Photo</option>
                        <option value="panoramic_scan">Scan</option>
                        <option value="payload_release">Release</option>
                      </select>
                    </div>

                  </div>

                  {/* Geofence Breach Feedback label */}
                  {failureReason && (
                    <div className="mt-1.5 text-[9px] font-mono text-rose-400 font-semibold flex items-center gap-1 uppercase bg-rose-950/20 py-0.5 px-1.5 rounded border border-rose-900/30">
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                      <span>Warning: {failureReason}</span>
                    </div>
                  )}

                  {/* Active node layout indicator */}
                  {isActive && (
                    <div className="mt-1.5 text-[9px] font-mono text-orange-400 font-semibold flex items-center gap-1 uppercase bg-orange-950/30 py-0.5 px-1.5 rounded border border-orange-900/30">
                      <span className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-ping" />
                      <span>Vehicle currently en route to target</span>
                    </div>
                  )}

                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-3 pt-2.5 border-t border-white/5 flex justify-between text-[10px] text-slate-500 font-mono">
        <span>Total Distance: {Math.round(waypoints.reduce((acc, wp, idx) => {
          if (idx === 0) return acc;
          const prev = waypoints[idx - 1];
          return acc + Math.hypot(wp.x - prev.x, wp.y - prev.y);
        }, 0))} meters</span>
        <span>Count: {waypoints.length}</span>
      </div>
    </div>
  );
};
