/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Eye, EyeOff, Trash2, Shield, AlertOctagon, Plus, MapPin } from 'lucide-react';
import { Geofence, FenceType, FenceShape } from '../types';

interface FenceEditorProps {
  fences: Geofence[];
  onToggleFence: (id: string) => void;
  onUpdateFence: (id: string, updatedFields: Partial<Geofence>) => void;
  onRemoveFence: (id: string) => void;
  onStartDrawing: (type: FenceType, shape: FenceShape) => void;
  drawingMode: { active: boolean; type?: FenceType; shape?: FenceShape } | null;
  flightState: string;
}

export const FenceEditor: React.FC<FenceEditorProps> = ({
  fences,
  onToggleFence,
  onUpdateFence,
  onRemoveFence,
  onStartDrawing,
  drawingMode,
  flightState
}) => {
  return (
    <div id="fence-editor-manager" className="bg-[#121417] border border-white/10 p-4 rounded-xl flex flex-col h-full justify-between shadow-lg">
      <div>
        <div className="flex flex-col border-b border-white/5 pb-2 mb-3">
          <span className="text-xs font-mono font-bold text-slate-300 tracking-wider uppercase">Geofencing Safeguards</span>
          <span className="text-[10px] font-mono text-slate-500">Configure airspace boundaries & obstacle keep-out volumes</span>
        </div>

        {/* Dynamic Map Drawing Mode Panel */}
        {drawingMode?.active ? (
          <div className="mb-3 p-3 bg-orange-950/10 border border-orange-500/30 rounded-lg text-xs font-mono">
            <div className="flex items-center gap-1.5 text-orange-400 font-bold mb-1 animate-pulse">
              <MapPin className="w-3.5 h-3.5" />
              <span>ACTIVE DRAWING MODE</span>
            </div>
            <p className="text-slate-300 leading-normal text-[10px] mb-2">
              Click elements on the grid map to set vertices. Double-click to close and finalize the {drawingMode.type?.toUpperCase()} {drawingMode.shape?.toUpperCase()} shape.
            </p>
            <div className="text-[10px] text-slate-500 italic">
              Status: Waiting for clicks on tactical matrix...
            </div>
          </div>
        ) : (
          /* Set of triggers to ADD new fences by drawing */
          <div className="grid grid-cols-2 gap-2 mb-4">
            <button
              onClick={() => onStartDrawing('inclusion', 'polygon')}
              disabled={flightState !== 'DISARMED' && flightState !== 'STANDBY'}
              className="flex items-center justify-center gap-1 py-1.5 px-1 bg-[#1a2e26]/30 hover:bg-[#1a2e26]/60 text-emerald-400 border border-emerald-900 hover:border-emerald-800 font-mono text-[10px] rounded transition disabled:opacity-40 cursor-pointer"
            >
              <Plus className="w-3 h-3" /> Draw Keep-In (Inclusion)
            </button>
            <button
              onClick={() => onStartDrawing('exclusion', 'circle')}
              disabled={flightState !== 'DISARMED' && flightState !== 'STANDBY'}
              className="flex items-center justify-center gap-1 py-1.5 px-1 bg-[#3b1c1c]/35 hover:bg-[#3b1c1c]/60 text-rose-400 border border-rose-900/55 hover:border-rose-800 font-mono text-[10px] rounded transition disabled:opacity-40 cursor-pointer"
            >
              <Plus className="w-3 h-3" /> Draw Keep-Out (Exclusion)
            </button>
          </div>
        )}

        {/* List of active fences */}
        <div id="geofence-list-box" className="space-y-3 max-h-56 overflow-y-auto pr-1 scrollbar-thin">
          {fences.map((fence) => {
            const isInc = fence.type === 'inclusion';
            return (
              <div 
                key={fence.id}
                className={`p-3 rounded-lg border text-xs font-mono transition ${
                  fence.enabled 
                    ? (isInc ? 'bg-[#153a25]/5 border-emerald-900/60' : 'bg-[#3b1313]/5 border-rose-900/50')
                    : 'bg-[#0c0d0e]/40 border-white/5 opacity-60'
                }`}
              >
                {/* Fence Header: Enabled, Title, Trash */}
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => onToggleFence(fence.id)}
                      className={`p-1 rounded transition bg-black/60 border hover:bg-white/5 cursor-pointer ${fence.enabled ? 'border-orange-500 text-orange-400' : 'border-white/10 text-slate-500'}`}
                      title={fence.enabled ? 'Disable Fence' : 'Enable Fence'}
                    >
                      {fence.enabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                    
                    <span className="font-bold text-slate-300 truncate max-w-32">{fence.name}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                      isInc ? 'bg-emerald-950 border border-emerald-900/50 text-emerald-400' : 'bg-rose-950 border border-rose-900/50 text-rose-400'
                    }`}>
                      {isInc ? 'KEEP-IN' : 'KEEP-OUT'}
                    </span>
                    <button
                      onClick={() => onRemoveFence(fence.id)}
                      disabled={flightState !== 'DISARMED' && flightState !== 'STANDBY'}
                      className="text-slate-500 hover:text-red-400 p-0.5 rounded transition disabled:opacity-30 cursor-pointer"
                      title="Remove Fence Instance"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Sub-inputs: Max alt constraint + Circle Radius */}
                <div className="grid grid-cols-2 gap-2 text-[10px] mt-2 border-t border-white/5 pt-2 text-slate-400">
                  
                  {/* Maximum Altitude boundary constraint */}
                  <div className="flex flex-col">
                    <span className="text-[9px] text-slate-500 mb-0.5 uppercase">Height Limit (m)</span>
                    <div className="flex items-center gap-1">
                      <input 
                        type="number"
                        min="1"
                        max="200"
                        value={fence.maxAltitude}
                        disabled={flightState !== 'DISARMED' && flightState !== 'STANDBY'}
                        onChange={(e) => onUpdateFence(fence.id, { maxAltitude: Math.max(1, parseInt(e.target.value) || 1) })}
                        className="bg-black/60 border border-white/10 rounded px-1.5 py-0.5 text-slate-200 w-full font-bold focus:outline-none focus:border-orange-500"
                      />
                    </div>
                  </div>

                  {/* Circle radius slider if shape is circle */}
                  {fence.shape === 'circle' && fence.radius && (
                    <div className="flex flex-col">
                      <span className="text-[9px] text-slate-500 mb-0.5 uppercase">Radius (meters)</span>
                      <div className="flex items-center gap-1.5">
                        <input 
                          type="range"
                          min="20"
                          max="250"
                          step="5"
                          value={fence.radius}
                          disabled={flightState !== 'DISARMED' && flightState !== 'STANDBY'}
                          onChange={(e) => onUpdateFence(fence.id, { radius: Math.max(20, parseInt(e.target.value) || 20) })}
                          className="w-full accent-orange-500 h-1 cursor-ew-resize"
                        />
                        <span className="text-slate-300 font-bold">{fence.radius}m</span>
                      </div>
                    </div>
                  )}

                  {/* Polygon vertex count indicators */}
                  {fence.shape === 'polygon' && (
                    <div className="flex flex-col justify-end text-[9px] text-slate-500 italic">
                      <span>Shape: Polygon ({fence.points.length} nodes)</span>
                    </div>
                  )}

                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-4 border-t border-white/5 pt-3 text-[10px] text-slate-500 font-mono leading-relaxed">
        <div className="flex items-center gap-1 text-[11px] font-bold text-slate-400 mb-1">
          <Shield className="w-3.5 h-3.5 text-orange-400" />
          <span>Failsafe Trigger Protocol:</span>
        </div>
        Should the flying UAV leave Keep-In regions OR breach a Keep-Out obstacle, an instant <span className="text-orange-500 font-semibold uppercase">Failsafe Return To Launch (RTL)</span> is triggered automatically.
      </div>
    </div>
  );
};
