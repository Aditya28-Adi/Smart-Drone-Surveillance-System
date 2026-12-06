/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface ArtificialHorizonProps {
  pitch: number; // degrees -90 to +90
  roll: number;  // degrees -180 to +180
  yaw: number;   // heading 0-359
}

export const ArtificialHorizon: React.FC<ArtificialHorizonProps> = ({ pitch, roll, yaw }) => {
  // Constrain inputs for visual stability
  const clampedPitch = Math.max(-45, Math.min(45, pitch));
  
  // Convert pitch degree into visual offset pixel shift (approx 2px per degree)
  const pitchOffset = clampedPitch * 1.8;

  return (
    <div id="flight-hud-container" className="relative flex flex-col items-center justify-center p-4 bg-[#121417] border border-white/10 rounded-xl shadow-lg overflow-hidden select-none">
      <div className="absolute top-2 left-3 text-[10px] font-mono tracking-wider text-slate-500 uppercase">
        HUD / Attitude
      </div>
      
      {/* Flight Attitude Ball Indicator */}
      <div id="hud-ring" className="relative w-44 h-44 rounded-full border-2 border-slate-800 bg-[#0c0d0e] overflow-hidden flex items-center justify-center shadow-lg">
        {/* Dynamic Horizon Ball (moves on Pitch and Roll) */}
        <div
          id="horizon-rotating-disk"
          className="absolute w-[300px] h-[300px] transition-transform duration-100 ease-out"
          style={{
            transform: `rotate(${-roll}deg) translateY(${pitchOffset}px)`,
          }}
        >
          {/* Sky Half (emerald-teal/blue-green hybrid reflecting modern aerospace glow) */}
          <div className="w-full h-[150px] bg-gradient-to-t from-sky-950 to-indigo-950" />
          
          {/* Ground Half (deep brown-grey clay representing topographic earth) */}
          <div className="w-full h-[150px] bg-gradient-to-b from-amber-950 to-[#121417] border-t border-orange-500/80" />

          {/* pitch ladder lines */}
          <div className="absolute inset-0 flex flex-col justify-center items-center pointer-events-none text-[8px] text-orange-400 font-mono">
            {/* +20 Pitch */}
            <div className="absolute transform -translate-y-9 flex items-center gap-1">
              <span>- 20 -</span>
            </div>
            {/* +10 Pitch */}
            <div className="absolute transform -translate-y-[18px] flex items-center gap-1">
              <span>- 10 -</span>
            </div>
            {/* -10 Pitch */}
            <div className="absolute transform translate-y-[18px] flex items-center gap-1">
              <span>- 10 -</span>
            </div>
            {/* -20 Pitch */}
            <div className="absolute transform translate-y-9 flex items-center gap-1">
              <span>- 20 -</span>
            </div>
          </div>
        </div>

        {/* Static Reticle (Matches traditional aerospace layout, remains centered) */}
        <div id="static-aircraft-reticle" className="absolute z-10 w-24 h-24 pointer-events-none flex items-center justify-center">
          {/* Left Wing Bar */}
          <div className="absolute left-6 w-8 h-1.5 bg-yellow-500 rounded-sm" />
          {/* Right Wing Bar */}
          <div className="absolute right-6 w-8 h-1.5 bg-yellow-500 rounded-sm" />
          {/* Center Point Circle */}
          <div className="absolute w-2 h-2 bg-yellow-500 rounded-full border border-slate-950" />
          {/* Center Chevron */}
          <div className="absolute -translate-y-3 w-3 h-3 border-b-2 border-r-2 border-yellow-500 rotate-45" />
        </div>

        {/* Degree ticks ring */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none text-slate-500 text-[9px] font-mono z-10">
          <circle cx="88" cy="88" r="82" fill="none" stroke="rgba(255, 255, 255, 0.05)" strokeWidth="1" />
          {/* Roll Angle Markings */}
          <path d="M 88 12 L 88 18" stroke="orange" strokeWidth="2" />
          <path d="M 52 23 L 56 27" stroke="currentColor" strokeWidth="1" />
          <path d="M 23 52 L 27 56" stroke="currentColor" strokeWidth="1" />
          <path d="M 124 23 L 120 27" stroke="currentColor" strokeWidth="1" />
          <path d="M 153 52 L 149 56" stroke="currentColor" strokeWidth="1" />
        </svg>

        {/* Local Telemetry Highlights layered on HUD */}
        <div className="absolute right-2 top-10 font-mono text-[9px] text-orange-400 z-10 bg-black/60 py-0.5 px-1 rounded border border-white/10">
          PIT: {pitch.toFixed(1)}°
        </div>
        <div className="absolute left-2 top-10 font-mono text-[9px] text-orange-400 z-10 bg-black/60 py-0.5 px-1 rounded border border-white/10">
          ROL: {roll.toFixed(1)}°
        </div>
      </div>

      {/* Under HUD heading indicator */}
      <div className="mt-3 flex items-center justify-between w-full border-t border-white/5 pt-3">
        <div className="flex flex-col items-center w-1/3">
          <span className="text-[9px] font-mono text-slate-500 uppercase">Roll</span>
          <span className="text-xs font-mono font-bold text-slate-300">{roll.toFixed(0)}°</span>
        </div>
        
        {/* Compact Heading tape */}
        <div className="flex flex-col items-center w-1/3 border-x border-white/5 px-1 ">
          <span className="text-[9px] font-mono text-slate-500 uppercase">Heading</span>
          <div className="flex items-center gap-1.5 text-xs font-mono text-yellow-500 font-bold">
            <span>{yaw.toFixed(0).padStart(3, '0')}°</span>
            <span className="text-[10px] text-slate-400 font-normal">
              {yaw >= 337.5 || yaw < 22.5 ? 'N' :
               yaw >= 22.5 && yaw < 67.5 ? 'NE' :
               yaw >= 67.5 && yaw < 112.5 ? 'E' :
               yaw >= 112.5 && yaw < 157.5 ? 'SE' :
               yaw >= 157.5 && yaw < 202.5 ? 'S' :
               yaw >= 202.5 && yaw < 247.5 ? 'SW' :
               yaw >= 247.5 && yaw < 292.5 ? 'W' : 'NW'}
            </span>
          </div>
        </div>

        <div className="flex flex-col items-center w-1/3">
          <span className="text-[9px] font-mono text-slate-500 uppercase">Pitch</span>
          <span className="text-xs font-mono font-bold text-slate-300">{pitch.toFixed(0)}°</span>
        </div>
      </div>
    </div>
  );
};
