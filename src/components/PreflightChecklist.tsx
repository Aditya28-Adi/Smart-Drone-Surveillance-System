/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CheckCircle, XCircle, AlertTriangle, ShieldCheck, Play } from 'lucide-react';
import { FenceViolation, PreflightChecklist as ChecklistType } from '../types';

interface PreflightChecklistProps {
  checklist: ChecklistType;
  violations: FenceViolation[];
  isArmed: boolean;
  onCalibrateImu: () => void;
  onToggleTelemLink: () => void;
  onArmToggle: () => void;
  onStartPayloadDroneSimulation: () => void;
  flightState: string;
}

export const PreflightChecklist: React.FC<PreflightChecklistProps> = ({
  checklist,
  violations,
  isArmed,
  onCalibrateImu,
  onToggleTelemLink,
  onArmToggle,
  onStartPayloadDroneSimulation,
  flightState
}) => {
  const hasGeofenceBreach = violations.length > 0;
  const isEverythingPassed = 
    checklist.batteryOk && 
    checklist.gpsOk && 
    checklist.imuCalibrated && 
    checklist.gcsHeartbeat && 
    !hasGeofenceBreach;

  return (
    <div id="preflight-checklist-panel" className="bg-[#121417] border border-white/10 p-4 rounded-xl flex flex-col h-full justify-between shadow-lg">
      <div>
        <div className="flex items-center justify-between border-b border-white/5 pb-2 mb-3">
          <span className="text-xs font-mono font-bold text-slate-300 tracking-wider uppercase">Pre-Arm Warnings & Checklist</span>
          <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded ${isEverythingPassed ? 'bg-orange-950/45 text-orange-400 border border-orange-900' : 'bg-rose-950/40 text-rose-400 border border-rose-900'}`}>
            {isEverythingPassed ? 'READY TO ARM' : 'ARM BLOCKED'}
          </span>
        </div>

        {/* Individual Check Items */}
        <div className="space-y-2 text-xs font-mono">
          
          {/* 1. GCS RF Telemetry Heartbeat */}
          <div className="flex items-center justify-between py-1 border-b border-white/5">
            <span className="text-slate-400">GCS telemetry stream node:</span>
            <button 
              onClick={onToggleTelemLink}
              className={`flex items-center gap-1.5 px-2 py-0.5 rounded transition ${checklist.gcsHeartbeat ? 'bg-[#0c0d0e] border border-white/10 text-orange-400 hover:bg-white/5' : 'bg-red-950/20 border border-red-900/50 text-red-400 hover:bg-red-900/30'}`}
            >
              {checklist.gcsHeartbeat ? (
                <>
                  <CheckCircle className="w-3.5 h-3.5 text-orange-500" />
                  <span>CONNECTED</span>
                </>
              ) : (
                <>
                  <XCircle className="w-3.5 h-3.5 text-red-500 animate-pulse" />
                  <span>DISCONNECTED</span>
                </>
              )}
            </button>
          </div>

          {/* 2. GPS Constellation Lock */}
          <div className="flex items-center justify-between py-1 border-b border-white/5">
            <span className="text-slate-400">GPS satellite HDOP lock:</span>
            <div className="flex items-center gap-1.5">
              {checklist.gpsOk ? (
                <span className="text-orange-400 flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5" /> OK (3D Fix)
                </span>
              ) : (
                <span className="text-amber-500 flex items-center gap-1 animate-pulse">
                  <AlertTriangle className="w-3.5 h-3.5" /> SAT LOCK SEARCH
                </span>
              )}
            </div>
          </div>

          {/* 3. Battery Voltage threshold */}
          <div className="flex items-center justify-between py-1 border-b border-white/5">
            <span className="text-slate-400">Cell voltage tolerance check:</span>
            <div className="flex items-center gap-1.5">
              {checklist.batteryOk ? (
                <span className="text-orange-400 flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5" /> CELL OK
                </span>
              ) : (
                <span className="text-red-500 flex items-center gap-1">
                  <XCircle className="w-3.5 h-3.5" /> VOLTAGE RETRY
                </span>
              )}
            </div>
          </div>

          {/* 4. IMU Compass alignment calibration */}
          <div className="flex items-center justify-between py-1 border-b border-white/5">
            <span className="text-slate-400">IMU gyro alignment state:</span>
            <button 
              onClick={onCalibrateImu}
              disabled={flightState !== 'DISARMED'}
              className={`flex items-center gap-1.5 px-2 py-0.5 rounded transition ${checklist.imuCalibrated ? 'bg-[#0c0d0e] border border-white/10 text-orange-400 hover:bg-white/5' : 'bg-amber-950/20 border border-amber-900/50 text-amber-500 hover:bg-amber-900/30'} disabled:opacity-50`}
            >
              {checklist.imuCalibrated ? (
                <>
                  <CheckCircle className="w-3.5 h-3.5 text-orange-500" />
                  <span>CALIBRATED</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
                  <span>CALIBRATE COMPASS</span>
                </>
              )}
            </button>
          </div>

          {/* 5. Geofence boundary violation checking */}
          <div className="flex items-center justify-between py-1">
            <span className="text-slate-400">Geofence validation shield:</span>
            <div className="flex items-center gap-1.5">
              {!hasGeofenceBreach ? (
                <span className="text-orange-400 flex items-center gap-1 font-semibold">
                  <CheckCircle className="w-3.5 h-3.5" /> CLEAR
                </span>
              ) : (
                <span className="text-rose-500 flex items-center gap-1 animate-pulse font-bold">
                  <XCircle className="w-3.5 h-3.5" /> {violations.length} VIOLATIONS
                </span>
              )}
            </div>
          </div>

        </div>

        {/* Warning Logs overlay */}
        {hasGeofenceBreach && (
          <div className="mt-3 p-2 bg-rose-950/25 border border-rose-900/50 rounded-lg text-rose-300 font-mono text-[10px] space-y-1.5 max-h-24 overflow-y-auto">
            <div className="font-bold flex items-center gap-1 text-rose-400 text-[11px]">
              <AlertTriangle className="w-3.5 h-3.5 text-rose-500 flex-shrink-0" />
              <span>GEOFENCE BREACH WARNINGS:</span>
            </div>
            {violations.map((v, i) => (
              <div key={i} className="leading-tight">
                • {v.fenceName} ({v.fenceType === 'inclusion' ? 'Keep-In' : 'Keep-Out'}):{' '}
                {v.reason === 'crossed_boundary' && 'Coordinate crosses boundary.'}
                {v.reason === 'altitude_ceiling' && 'Projected waypoint exceeds altitude ceiling.'}
                {v.reason === 'altitude_floor' && 'Altitude below inclusion floor.'}
                {v.waypointIndex !== undefined && (
                  <span className="text-yellow-400 font-bold ml-1">
                    (Fix WP #{v.waypointIndex})
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Arm Action Box */}
      <div className="mt-4 pt-3 border-t border-white/5 flex items-center gap-2">
        <button
          onClick={onArmToggle}
          disabled={!isEverythingPassed && !isArmed}
          className={`flex-1 py-1 px-3 min-h-[44px] rounded-lg font-mono text-center font-bold tracking-wider text-xs border flex items-center justify-center gap-1.5 transition cursor-pointer ${isArmed ? 'bg-red-650 hover:bg-red-750 text-white border-red-700 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.4)]' : 'bg-[#0c0d0e] hover:bg-white/5 text-orange-400 border-white/10'} disabled:opacity-40 disabled:cursor-not-allowed`}
        >
          <ShieldCheck className={`w-4 h-4 ${isArmed ? 'text-white' : 'text-orange-500'}`} />
          {isArmed ? 'GCS: DISARM AUTO LAND' : 'GCS: ARM AUTO VEHICLE'}
        </button>

        {isArmed && (
          <button
            onClick={onStartPayloadDroneSimulation}
            disabled={flightState !== 'STANDBY' && flightState !== 'DISARMED'}
            className="px-4 py-1 min-h-[44px] bg-orange-600 hover:bg-orange-500 text-white font-mono font-bold text-xs rounded-lg transition flex items-center gap-1 shadow-[0_4px_12px_rgba(234,88,12,0.3)] disabled:opacity-40 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            START
          </button>
        )}
      </div>
    </div>
  );
};
