/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { DroneTelemetry } from '../types';
import { 
  ShieldCheck, 
  ShieldAlert, 
  Battery, 
  Target, 
  Satellite, 
  Radio, 
  Compass, 
  ArrowUp, 
  ArrowDown, 
  Home, 
  Activity, 
  Clock,
  Zap
} from 'lucide-react';

interface TelemetryPanelProps {
  telemetry: DroneTelemetry;
}

export const TelemetryPanel: React.FC<TelemetryPanelProps> = ({ telemetry }) => {
  const {
    isArmed,
    flightState,
    altitude,
    speed,
    climbRate,
    battery,
    voltage,
    satsLocked,
    signalStrength,
    vibration,
    flightTime,
    estimatedTimeRemaining,
    distanceToHome,
    distanceToNextWP,
    gpsFixType,
    activeWaypointIndex
  } = telemetry;

  // Battery bar color mapping
  const getBatteryColorClass = (pct: number) => {
    if (pct > 50) return 'bg-emerald-500';
    if (pct > 20) return 'bg-amber-500 text-amber-500';
    return 'bg-red-500 animate-pulse';
  };

  const getBatteryTextClass = (pct: number) => {
    if (pct > 50) return 'text-emerald-400';
    if (pct > 20) return 'text-amber-400';
    return 'text-red-500 font-bold';
  };

  // State badge style definition
  const getStateBadgeStyle = () => {
    switch (flightState) {
      case 'DISARMED':
        return 'border-red-500 text-red-500 bg-red-950/20';
      case 'FAILSAFE_RTL':
      case 'RTL':
        return 'border-orange-500 text-orange-400 bg-orange-950/40 animate-pulse';
      case 'CRASHED':
        return 'border-red-600 text-red-600 bg-red-950/60 font-bold uppercase';
      case 'TAKEOFF':
      case 'LANDING':
        return 'border-cyan-500 text-cyan-400 bg-cyan-950/30';
      case 'EN_ROUTE':
        return 'border-emerald-500 text-emerald-400 bg-emerald-950/20';
      case 'HOVERING':
        return 'border-blue-500 text-blue-400 bg-blue-950/20';
      default:
        return 'border-slate-500 text-slate-400 bg-slate-950/20';
    }
  };

  // Format time (seconds to MM:SS)
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = Math.floor(secs % 60);
    return `${mins.toString().padStart(2, '0')}:${remainingSecs.toString().padStart(2, '0')}`;
  };

  return (
    <div id="telemetry-panel-grid" className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-[#121417] border border-white/10 p-4 rounded-xl text-slate-200 shadow-lg">
      
      {/* 1. Main Flight State & Armed status */}
      <div className="col-span-2 flex items-center justify-between bg-black/30 p-3 rounded-lg border border-white/5">
        <div className="flex flex-col">
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">System Armed Status</span>
          <div className="flex items-center gap-1.5 mt-1">
            {isArmed ? (
              <span className="text-orange-500 flex items-center gap-1 text-sm font-mono font-semibold">
                <ShieldCheck className="w-4 h-4 text-orange-500" /> ARMED
              </span>
            ) : (
              <span className="text-red-500 flex items-center gap-1 text-sm font-mono font-semibold">
                <ShieldAlert className="w-4 h-4 text-red-500" /> DISARMED
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col items-end">
          <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest">Active State</span>
          <span className={`mt-1 border px-2 py-0.5 rounded text-xs font-mono font-semibold tracking-wider ${getStateBadgeStyle()}`}>
            {flightState.replace('_', ' ')}
          </span>
        </div>
      </div>

      {/* 2. Battery & Voltage */}
      <div className="col-span-2 md:col-span-2 flex items-center justify-between bg-black/30 p-3 rounded-lg border border-white/5">
        <div className="flex items-center gap-3 w-full">
          <Battery className={`w-8 h-8 text-slate-400 ${battery < 20 ? 'text-red-500 animate-bounce' : ''}`} />
          <div className="flex-1">
            <div className="flex justify-between items-center text-[10px] font-mono text-slate-500 uppercase">
              <span>Smart Battery Pack</span>
              <span className="flex items-center gap-0.5 text-xs">
                <Zap className="w-3 h-3 text-orange-500" />
                {voltage.toFixed(1)}V
              </span>
            </div>
            
            {/* Custom high contrast energy bar */}
            <div className="w-full bg-black/40 rounded-full h-2.5 mt-1.5 overflow-hidden">
              <div 
                className={`h-full transition-all duration-300 ${getBatteryColorClass(battery)}`}
                style={{ width: `${battery}%` }}
              />
            </div>
          </div>
          <div className="text-right">
            <span className={`text-[10px] font-mono block text-slate-500`}>CAPACITY</span>
            <span className={`text-sm font-mono font-bold ${getBatteryTextClass(battery)}`}>{battery}%</span>
          </div>
        </div>
      </div>

      {/* 3. Altitude relative to ground (AGL) */}
      <div className="bg-black/20 p-3 rounded-lg border border-white/5 flex items-center gap-3">
        <div className="p-2 rounded bg-black/40 border border-white/5 select-none">
          {climbRate > 0.1 ? (
            <ArrowUp className="w-4 h-4 text-orange-400 animate-bounce" />
          ) : climbRate < -0.1 ? (
            <ArrowDown className="w-4 h-4 text-orange-400 animate-bounce" />
          ) : (
            <div className="w-4 h-4 flex items-center justify-center font-mono text-[9px] text-slate-500">─</div>
          )}
        </div>
        <div>
          <span className="text-[10px] font-mono text-slate-500 block">ALTITUDE (AGL)</span>
          <div className="flex items-baseline gap-1">
            <span className="text-lg font-mono font-semibold text-orange-400">{altitude.toFixed(1)}</span>
            <span className="text-[10px] text-slate-500">meters</span>
          </div>
        </div>
      </div>

      {/* 4. Speed */}
      <div className="bg-black/20 p-3 rounded-lg border border-white/5 flex items-center gap-3">
        <div className="p-2 rounded bg-black/40 border border-white/5">
          <Compass className="w-4 h-4 text-orange-400" />
        </div>
        <div>
          <span className="text-[10px] font-mono text-slate-500 block">GROUND SPEED</span>
          <div className="flex items-baseline gap-1">
            <span className="text-lg font-mono font-semibold text-orange-400">{speed.toFixed(1)}</span>
            <span className="text-[10px] text-slate-500">m/s</span>
          </div>
        </div>
      </div>

      {/* 5. Satellites / GPS status */}
      <div className="bg-black/20 p-3 rounded-lg border border-white/5 flex items-center gap-3">
        <div className="p-2 rounded bg-black/40 border border-white/5">
          <Satellite className={`w-4 h-4 ${satsLocked > 10 ? 'text-green-400' : 'text-amber-400'}`} />
        </div>
        <div>
          <span className="text-[10px] font-mono text-slate-500 block">GPS RECEIVER</span>
          <div className="flex flex-col">
            <span className="text-sm font-mono font-bold text-slate-200">
              {satsLocked} <span className="text-[10px] text-slate-500 font-normal">Sats</span>
            </span>
            <span className="text-[9px] font-mono text-green-400">{gpsFixType}</span>
          </div>
        </div>
      </div>

      {/* 6. RC signal and connection */}
      <div className="bg-black/20 p-3 rounded-lg border border-white/5 flex items-center gap-3">
        <div className="p-2 rounded bg-black/40 border border-white/5">
          <Radio className={`w-4 h-4 ${signalStrength > 60 ? 'text-green-400' : 'text-red-500 animate-pulse'}`} />
        </div>
        <div>
          <span className="text-[10px] font-mono text-slate-500 block">RF TELEM SIGNALS</span>
          <div className="flex items-baseline gap-1">
            <span className="text-lg font-mono font-semibold text-slate-200">{signalStrength}</span>
            <span className="text-[10px] text-slate-500">% RSSI</span>
          </div>
        </div>
      </div>

      {/* 7. Distances (Home & Next Waypoint) */}
      <div className="col-span-1 bg-black/20 p-3 rounded-lg border border-white/5 flex items-center gap-3">
        <div className="p-2 rounded bg-black/40 border border-white/5">
          <Home className="w-4 h-4 text-orange-400" />
        </div>
        <div className="w-full">
          <span className="text-[10px] font-mono text-slate-500 block">DIST TO HOME</span>
          <div className="flex items-baseline justify-between">
            <span className="text-sm font-mono font-semibold text-slate-200">{distanceToHome.toFixed(0)}m</span>
          </div>
        </div>
      </div>

      {/* 8. Distance to next WP */}
      <div className="col-span-1 bg-black/20 p-3 rounded-lg border border-white/5 flex items-center gap-3">
        <div className="p-2 rounded bg-black/40 border border-white/5">
          <Target className="w-4 h-4 text-orange-400" />
        </div>
        <div className="w-full">
          <span className="text-[10px] font-mono text-slate-500 block">WP #{activeWaypointIndex} GAP</span>
          <div className="flex items-baseline justify-between2">
            {activeWaypointIndex === -1 ? (
              <span className="text-xs font-mono text-slate-500 italic">None Active</span>
            ) : (
              <span className="text-sm font-mono font-semibold text-slate-200">{distanceToNextWP.toFixed(0)}m</span>
            )}
          </div>
        </div>
      </div>

      {/* 9. Chrono flight counters */}
      <div className="bg-black/20 p-3 rounded-lg border border-white/5 flex items-center gap-3">
        <div className="p-2 rounded bg-black/40 border border-white/5">
          <Clock className="w-4 h-4 text-orange-500" />
        </div>
        <div>
          <span className="text-[10px] font-mono text-slate-500 block">FLIGHT TIME</span>
          <span className="text-md font-mono font-semibold text-slate-200">{formatTime(flightTime)}</span>
        </div>
      </div>

      {/* 10. Vibration diagnostics */}
      <div className="bg-black/20 p-3 rounded-lg border border-white/5 flex items-center gap-3">
        <div className="p-2 rounded bg-black/40 border border-white/5">
          <Activity className={`w-4 h-4 ${vibration > 40 ? 'text-red-500 animate-bounce' : 'text-slate-400'}`} />
        </div>
        <div>
          <span className="text-[10px] font-mono text-slate-500 block">IMU VIBRATION</span>
          <div className="flex items-baseline gap-1">
            <span className="text-sm font-mono font-semibold text-slate-200">{vibration.toFixed(1)}</span>
            <span className="text-[10px] text-slate-500">Hz/G</span>
          </div>
        </div>
      </div>

    </div>
  );
};
