/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Waypoint, Geofence, Coordinate, FenceType, FenceShape } from '../types';
import { defaultTerrainFeatures } from '../data/mockEnvironment';
import { Navigation2, Anchor, Locate, HelpCircle, MapPin, CheckCircle } from 'lucide-react';

interface TacticalMapProps {
  waypoints: Waypoint[];
  fences: Geofence[];
  dronePos: Coordinate;
  droneYaw: number;
  flightState: string;
  activeWpIndex: number;
  onUpdateWaypointPos: (index: number, x: number, y: number) => void;
  onUpdateFenceVertexPos: (fenceId: string, vertexIndex: number, x: number, y: number) => void;
  onUpdateFenceCenterPos: (fenceId: string, x: number, y: number) => void;
  onAddWaypointAt: (x: number, y: number) => void;
  drawingMode: { active: boolean; type?: FenceType; shape?: FenceShape } | null;
  onFinishedDrawing: (points: Coordinate[], center?: Coordinate, radius?: number) => void;
  onCancelDrawing: () => void;
}

export const TacticalMap: React.FC<TacticalMapProps> = ({
  waypoints,
  fences,
  dronePos,
  droneYaw,
  flightState,
  activeWpIndex,
  onUpdateWaypointPos,
  onUpdateFenceVertexPos,
  onUpdateFenceCenterPos,
  onAddWaypointAt,
  drawingMode,
  onFinishedDrawing,
  onCancelDrawing
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  
  // Dragging states
  const [dragItem, setDragItem] = useState<{
    type: 'waypoint' | 'fence_vertex' | 'fence_center';
    id?: string; // used for fenceId
    index?: number; // used for waypoint index or vertexIndex
  } | null>(null);

  // Hover position tracking of mouse on grid in meters
  const [hoverPos, setHoverPos] = useState<Coordinate>({ x: 500, y: 500 });
  const [isInsideMap, setIsInsideMap] = useState<boolean>(false);

  // Temporary points for drawing new fences
  const [tempDrawingPoints, setTempDrawingPoints] = useState<Coordinate[]>([]);
  const [tempCircleRadius, setTempCircleRadius] = useState<number>(60);

  // Extract mouse coordinates mapped to 1000m x 1000m local grid
  const getLocalCoordinatesFromEvent = (e: React.MouseEvent<SVGSVGElement>): Coordinate | null => {
    if (!svgRef.current) return null;
    const rect = svgRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 1000;
    const y = ((e.clientY - rect.top) / rect.height) * 1000;
    // Keep bounded within grid range (0-1000)
    return {
      x: Math.max(0, Math.min(1000, x)),
      y: Math.max(0, Math.min(1000, y))
    };
  };

  // Draggable Mouse events
  const handleMouseDown = (
    type: 'waypoint' | 'fence_vertex' | 'fence_center',
    id?: string,
    index?: number
  ) => {
    // Only allow coordinate editing if drone is disarmed/standby
    if (flightState !== 'DISARMED' && flightState !== 'STANDBY') return;
    setDragItem({ type, id, index });
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const coords = getLocalCoordinatesFromEvent(e);
    if (!coords) return;
    
    // Update local mouse tracking states
    setHoverPos(coords);
    setIsInsideMap(true);

    if (!dragItem) return;

    // Process Drag Moves
    if (dragItem.type === 'waypoint' && dragItem.index !== undefined) {
      onUpdateWaypointPos(dragItem.index, coords.x, coords.y);
    } else if (dragItem.type === 'fence_vertex' && dragItem.id && dragItem.index !== undefined) {
      onUpdateFenceVertexPos(dragItem.id, dragItem.index, coords.x, coords.y);
    } else if (dragItem.type === 'fence_center' && dragItem.id) {
      onUpdateFenceCenterPos(dragItem.id, coords.x, coords.y);
    }
  };

  const handleMouseUp = () => {
    setDragItem(null);
  };

  // Grid interaction clicks
  const handleMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    // If drawing mode is active, handle point addition
    if (drawingMode?.active) {
      const coords = getLocalCoordinatesFromEvent(e);
      if (!coords) return;

      if (drawingMode.shape === 'polygon') {
        const newPts = [...tempDrawingPoints, coords];
        setTempDrawingPoints(newPts);
      } else if (drawingMode.shape === 'circle') {
        // First click sets center, second click sets radius
        if (tempDrawingPoints.length === 0) {
          setTempDrawingPoints([coords]); // Save center coordinates
        } else {
          // Finalize circle
          const center = tempDrawingPoints[0];
          const distRadius = Math.hypot(coords.x - center.x, coords.y - center.y);
          onFinishedDrawing([], center, Math.max(20, Math.round(distRadius)));
          setTempDrawingPoints([]);
        }
      }
    }
  };

  // Double-click to instantly insert a point or seal a drawing
  const handleMapDoubleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    e.preventDefault();
    const coords = getLocalCoordinatesFromEvent(e);
    if (!coords) return;

    if (drawingMode?.active) {
      if (drawingMode.shape === 'polygon') {
        if (tempDrawingPoints.length >= 3) {
          // Close the polygon and finish
          onFinishedDrawing(tempDrawingPoints);
          setTempDrawingPoints([]);
        }
      }
    } else {
      // Normal map double click: Add new flight waypoint
      if (flightState === 'DISARMED' || flightState === 'STANDBY') {
        onAddWaypointAt(coords.x, coords.y);
      }
    }
  };

  // Convert localized coordinate meters (0-1000) to standard looking high contrast coordinates
  const toLatLongString = (pt: Coordinate) => {
    // Arbitrary Seattle base lat/long offset by meters to look authentic
    const baseLat = 47.6062;
    const baseLng = -122.3321;
    const METER_TO_DEGREE = 1 / 111000; // rough scale
    const lat = baseLat + (500 - pt.y) * METER_TO_DEGREE;
    const lng = baseLng + (pt.x - 500) * METER_TO_DEGREE * 1.5;
    return `LAT: ${lat.toFixed(6)}°N  |  LNG: ${Math.abs(lng).toFixed(6)}°W`;
  };

  // Safe reset if drawing mode closes/changes
  useEffect(() => {
    if (!drawingMode?.active) {
      setTempDrawingPoints([]);
    }
  }, [drawingMode]);

  const GCS_HOME: Coordinate = { x: 500, y: 890 };  return (
    <div id="tactical-navigation-matrix" className="relative flex-1 flex flex-col min-h-[450px] bg-[#121417] border border-white/10 rounded-xl overflow-hidden shadow-2xl">
      {/* Top Map Action Overlay Bar */}
      <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between pointer-events-none select-none">
        
        {/* Floating coordinate box */}
        <div className="bg-black/85 border border-white/10 backdrop-blur-md px-3 py-1.5 rounded-lg text-[10px] font-mono text-orange-400 font-semibold shadow-md pointer-events-auto flex items-center gap-1.5">
          <Locate className="w-3.5 h-3.5 text-orange-500" />
          <span>{isInsideMap ? toLatLongString(hoverPos) : 'RADAR SYNCED: GCS ACTIVE'}</span>
          <span className="text-[9px] text-slate-500 ml-2">({Math.round(hoverPos.x)}m E, {Math.round(1000 - hoverPos.y)}m N)</span>
        </div>

        {/* Map Tooltips/Guides */}
        <div className="bg-black/85 border border-white/10 backdrop-blur-md px-3 py-1.5 rounded-lg text-[10px] font-mono text-slate-400 shadow-md flex items-center gap-2 pointer-events-auto font-medium">
          {drawingMode?.active ? (
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-orange-500 animate-ping" />
              <span className="text-orange-400 font-bold">
                {drawingMode.shape === 'polygon' 
                  ? `Click nodes. DB-click to close polygon (${tempDrawingPoints.length} points)` 
                  : tempDrawingPoints.length === 0 ? 'Click map to set Circle CENTER' : 'Move mouse & click to set circle RADIUS'}
              </span>
              <button 
                onClick={(e) => { e.stopPropagation(); onCancelDrawing(); }}
                className="bg-red-950 hover:bg-red-900 border border-red-900/50 text-red-400 font-bold px-1.5 py-0.5 rounded text-[9px] cursor-pointer"
              >
                CANCEL
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 text-slate-505" />
              <span>Double-click to drop waypoints  |  Drag elements to edit</span>
            </div>
          )}
        </div>

      </div>

      {/* SVG Interactive Canvas */}
      <svg
        ref={svgRef}
        id="radar-grid-svg"
        viewBox="0 0 1000 1000"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setIsInsideMap(false)}
        onMouseDown={handleMouseUp}
        onClick={handleMapClick}
        onDoubleClick={handleMapDoubleClick}
        className="w-full h-full aspect-square cursor-crosshair select-none"
      >
        
        {/* SECTION 1: BACKGROUND GRID & RADAR RINGS */}
        <defs>
          {/* Subtle tactical grid pattern */}
          <pattern id="tactical-grid" width="50" height="50" patternUnits="userSpaceOnUse">
            <path d="M 50 0 L 0 0 0 50" fill="none" stroke="rgba(255, 255, 255, 0.03)" strokeWidth="1" />
            <path d="M 250 0 L 0 0 0 250" fill="none" stroke="rgba(255, 255, 255, 0.06)" strokeWidth="1.5" />
          </pattern>
        </defs>

        {/* Primary map backing texture */}
        <rect width="1000" height="1000" fill="#0c0d0e" />
        <rect width="1000" height="1000" fill="url(#tactical-grid)" />

        {/* Concentric telemetry range-rings from Home GCS */}
        {[150, 300, 450, 600, 800].map((radius) => (
          <g key={`ring-${radius}`} className="opacity-30">
            <circle 
              cx={GCS_HOME.x} 
              cy={GCS_HOME.y} 
              r={radius} 
              fill="none" 
              stroke="rgba(255, 255, 255, 0.05)" 
              strokeWidth="1" 
              strokeDasharray="4,6" 
            />
            {/* Meter Tag text */}
            <text 
              x={GCS_HOME.x} 
              y={GCS_HOME.y - radius + 4} 
              fill="#64748b" 
              fontSize="11" 
              fontFamily="monospace" 
              textAnchor="middle" 
            >
              {radius}m
            </text>
          </g>
        ))}

        {/* SECTION 2: MAP TERRAINS & NATURAL TOPOGRAPHY (Pre-drawn visuals) */}
        {defaultTerrainFeatures.map((feat) => {
          if (feat.type === 'structure' && feat.center && feat.radius) {
            return (
              <circle 
                key={feat.id}
                cx={feat.center.x}
                cy={feat.center.y}
                r={feat.radius}
                fill={feat.color}
                stroke="rgba(239, 68, 68, 0.15)"
                strokeWidth="1"
              />
            );
          }
          if (feat.points) {
            const polygonPointsString = feat.points.map(p => `${p.x},${p.y}`).join(' ');
            return (
              <polygon 
                key={feat.id}
                points={polygonPointsString}
                fill={feat.color}
                stroke="none"
              />
            );
          }
          return null;
        })}

        {/* SECTION 3: INCLUSION AND EXCLUSION GEOFENCE POLYS/CIRCLES */}
        {fences.filter(f => f.enabled).map((fence) => {
          const isInc = fence.type === 'inclusion';
          const strokeColor = isInc ? 'rgba(16, 185, 129, 0.75)' : 'rgba(239, 68, 68, 0.75)';
          const fillColor = isInc ? 'rgba(16, 185, 129, 0.02)' : 'rgba(239, 68, 68, 0.05)';
          const dashStyle = isInc ? '4,4' : '6,3';
          
          if (fence.shape === 'polygon') {
            const pointsString = fence.points.map(p => `${p.x},${p.y}`).join(' ');
            return (
              <g key={`fence-${fence.id}`}>
                {/* Visual polygon boundaries */}
                <polygon 
                  points={pointsString}
                  fill={fillColor}
                  className="transition duration-300"
                />
                <polygon 
                  points={pointsString}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth="2"
                  strokeDasharray={dashStyle}
                />

                {/* Draggable Polygon vertices nodes */}
                {fence.points.map((pt, vIdx) => {
                  if (flightState !== 'DISARMED' && flightState !== 'STANDBY') return null;
                  return (
                    <g key={`vertex-${fence.id}-${vIdx}`} className="cursor-move group/vertex">
                      <circle 
                        cx={pt.x} 
                        cy={pt.y} 
                        r="8" 
                        fill="rgba(30, 41, 59, 0.6)" 
                        stroke={strokeColor}
                        strokeWidth="1.5"
                        onMouseDown={() => handleMouseDown('fence_vertex', fence.id, vIdx)}
                      />
                      {/* Vertex small inner dot */}
                      <circle cx={pt.x} cy={pt.y} r="2.5" fill={strokeColor} />
                    </g>
                  );
                })}
              </g>
            );
          } else if (fence.shape === 'circle' && fence.center && fence.radius) {
            return (
              <g key={`fence-${fence.id}`}>
                {/* Visual circle boundaries */}
                <circle 
                  cx={fence.center.x} 
                  cy={fence.center.y} 
                  r={fence.radius} 
                  fill={fillColor}
                />
                <circle 
                  cx={fence.center.x} 
                  cy={fence.center.y} 
                  r={fence.radius} 
                  fill="none" 
                  stroke={strokeColor} 
                  strokeWidth="2" 
                  strokeDasharray={dashStyle} 
                />

                {/* Draggable center and node vertices for radii adjustments */}
                { (flightState === 'DISARMED' || flightState === 'STANDBY') && (
                  <>
                    {/* Draggable center handle */}
                    <g className="cursor-move">
                      <circle 
                        cx={fence.center.x} 
                        cy={fence.center.y} 
                        r="6" 
                        fill="#0c0d0e" 
                        stroke={strokeColor} 
                        strokeWidth="1.5" 
                        onMouseDown={() => handleMouseDown('fence_center', fence.id)}
                      />
                      <line 
                        x1={fence.center.x - 3} 
                        y1={fence.center.y} 
                        x2={fence.center.x + 3} 
                        y2={fence.center.y} 
                        stroke={strokeColor} 
                        strokeWidth="1" 
                      />
                      <line 
                        x1={fence.center.x} 
                        y1={fence.center.y - 3} 
                        x2={fence.center.x} 
                        y2={fence.center.y + 3} 
                        stroke={strokeColor} 
                        strokeWidth="1" 
                      />
                    </g>
                    
                    {/* Visual dashed helper radius chord line */}
                    <line 
                      x1={fence.center.x} 
                      y1={fence.center.y} 
                      x2={fence.center.x + fence.radius} 
                      y2={fence.center.y} 
                      stroke="rgba(255, 255, 255, 0.1)" 
                      strokeDasharray="2,2" 
                      strokeWidth="1" 
                    />
                  </>
                )}
              </g>
            );
          }
          return null;
        })}

        {/* SECTION 4: TEMPORARY GEOMETRY FOR PENDING NEW DRAWINGS */}
        {drawingMode?.active && tempDrawingPoints.length > 0 && (
          <g>
            {drawingMode.shape === 'polygon' ? (
              <>
                {/* Temporary closing outline */}
                {tempDrawingPoints.length >= 2 && (
                  <polygon 
                    points={tempDrawingPoints.map(p => `${p.x},${p.y}`).join(' ')}
                    fill="rgba(249, 115, 22, 0.05)"
                    stroke="#f97316"
                    strokeWidth="1.5"
                    strokeDasharray="3,3"
                  />
                )}
                
                {/* Visual points drawn */}
                {tempDrawingPoints.map((p, i) => (
                  <g key={`t-pt-${i}`}>
                    <circle cx={p.x} cy={p.y} r="5" fill="#f97316" stroke="#ffffff" strokeWidth="1" />
                    <text x={p.x} y={p.y - 8} fill="#f97316" fontSize="10" fontFamily="monospace" textAnchor="middle">
                      N{i}
                    </text>
                  </g>
                ))}
                
                {/* Dashed vector trailing to mouse pointer cursor */}
                {isInsideMap && (
                  <line 
                    x1={tempDrawingPoints[tempDrawingPoints.length - 1].x}
                    y1={tempDrawingPoints[tempDrawingPoints.length - 1].y}
                    x2={hoverPos.x}
                    y2={hoverPos.y}
                    stroke="#f97316"
                    strokeWidth="1"
                    strokeDasharray="2,2"
                  />
                )}
              </>
            ) : (
              /* Temporary Circle */
              drawingMode.shape === 'circle' && (
                <g>
                  <circle 
                    cx={tempDrawingPoints[0].x} 
                    cy={tempDrawingPoints[0].y} 
                    r="5" 
                    fill="#f97316" 
                    stroke="#ffffff" 
                    strokeWidth="1" 
                  />
                  <text 
                    x={tempDrawingPoints[0].x} 
                    y={tempDrawingPoints[0].y - 8} 
                    fill="#f97316" 
                    fontSize="10" 
                    fontFamily="monospace" 
                    textAnchor="middle"
                  >
                    Center
                  </text>
                  
                  {isInsideMap && (
                    <>
                      {/* Temporary circle radius dynamic preview chord */}
                      <circle 
                        cx={tempDrawingPoints[0].x} 
                        cy={tempDrawingPoints[0].y} 
                        r={Math.hypot(hoverPos.x - tempDrawingPoints[0].x, hoverPos.y - tempDrawingPoints[0].y)}
                        fill="rgba(249, 115, 22, 0.05)"
                        stroke="#f97316"
                        strokeWidth="1.5"
                        strokeDasharray="4,4"
                      />
                      <line 
                        x1={tempDrawingPoints[0].x}
                        y1={tempDrawingPoints[0].y}
                        x2={hoverPos.x}
                        y2={hoverPos.y}
                        stroke="#f97316"
                        strokeWidth="1"
                        strokeDasharray="2,2"
                      />
                    </>
                  )}
                </g>
              )
            )}
          </g>
        )}

        {/* SECTION 5: WAYPOINT SEQUENCER ROUTE PATH LINES */}
        {waypoints.length > 1 && (
          <g>
            {/* Connecting flight route line */}
            <path 
              d={waypoints.map((wp, i) => `${i === 0 ? 'M' : 'L'} ${wp.x} ${wp.y}`).join(' ')}
              fill="none"
              stroke="#f97316" // Orange route line
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.8"
            />

            {/* Glowing dots along the route track */}
            <path 
              d={waypoints.map((wp, i) => `${i === 0 ? 'M' : 'L'} ${wp.x} ${wp.y}`).join(' ')}
              fill="none"
              stroke="#ffedd5" // warm orange glow
              strokeWidth="1"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="5,15"
              className="animate-pulse"
            />
          </g>
        )}

        {/* SECTION 6: ACTUATOR WAYPOINT NODE CIRCLES */}
        {waypoints.map((wp, i) => {
          const isSelected = i === activeWpIndex;
          
          let fillColor = '#0c0d0e';
          let strokeColor = '#f97316';
          let radius = 10;
          let nodeLabel = `${i}`;
          
          if (wp.type === 'takeoff') {
            fillColor = 'rgba(16, 185, 129, 0.25)';
            strokeColor = '#10b981';
            radius = 12;
            nodeLabel = '🛫';
          } else if (wp.type === 'land') {
            fillColor = 'rgba(239, 68, 68, 0.25)';
            strokeColor = '#ef4444';
            radius = 12;
            nodeLabel = '🛬';
          } else if (wp.type === 'rtl') {
            fillColor = 'rgba(249, 115, 22, 0.25)';
            strokeColor = '#f97316';
            radius = 12;
            nodeLabel = '🏘️';
          }

          if (isSelected) {
            strokeColor = '#eab308'; // alert orange yellow
            radius += 2;
          }

          return (
            <g 
              key={`wp-node-${wp.id}`} 
              className={`cursor-move group/wp`}
              onMouseDown={() => handleMouseDown('waypoint', undefined, i)}
            >
              {/* Outer halo highlight */}
              <circle 
                cx={wp.x} 
                cy={wp.y} 
                r={radius + 4} 
                fill="none" 
                stroke={isSelected ? 'rgba(234, 179, 8, 0.4)' : 'rgba(249, 115, 22, 0.15)'} 
                strokeWidth="1.5"
                className="group-hover/wp:stroke-orange-400 group-hover/wp:scale-110 transition duration-150"
              />
              
              {/* Central node block */}
              <circle 
                cx={wp.x} 
                cy={wp.y} 
                r={radius} 
                fill={fillColor} 
                stroke={strokeColor} 
                strokeWidth="2" 
              />

              {/* Waypoint label ID or emoji */}
              <text 
                x={wp.x} 
                y={wp.type === 'takeoff' || wp.type === 'land' || wp.type === 'rtl' ? wp.y + 3.5 : wp.y + 3} 
                fontSize={wp.type === 'waypoint' ? '9' : '10'} 
                fontFamily="monospace" 
                fill={isSelected ? '#eab308' : '#ffffff'} 
                fontWeight="black"
                textAnchor="middle"
              >
                {nodeLabel}
              </text>

              {/* Multi-parameter visual overlays */}
              <text 
                x={wp.x} 
                y={wp.y - (radius + 6)} 
                fontSize="9" 
                fontFamily="monospace" 
                fill="#94a3b8" 
                textAnchor="middle"
                className="font-bold opacity-80 pointer-events-none"
              >
                {wp.altitude}m
              </text>
            </g>
          );
        })}

        {/* SECTION 7: GCS TACTICAL HOME GROUND BASE MARKER */}
        <g id="gcs-home-anchor" className="opacity-90">
          <circle 
            cx={GCS_HOME.x} 
            cy={GCS_HOME.y} 
            r="16" 
            fill="rgba(255, 255, 255, 0.02)" 
            stroke="rgba(255, 255, 255, 0.1)" 
            strokeWidth="1" 
            strokeDasharray="2,2" 
          />
          <circle cx={GCS_HOME.x} cy={GCS_HOME.y} r="3" fill="#94a3b8" />
          <path d="M 500 878 L 500 902" stroke="rgba(255, 255, 255, 0.1)" strokeWidth="1" />
          <path d="M 488 890 L 512 890" stroke="rgba(255, 255, 255, 0.1)" strokeWidth="1" />
          <text 
            x={GCS_HOME.x} 
            y={GCS_HOME.y + 24} 
            fill="#94a3b8" 
            fontSize="9" 
            fontFamily="monospace" 
            textAnchor="middle"
          >
            H (GCS Origin)
          </text>
        </g>

        {/* SECTION 8: FLYING ACTIVE UAV DRONE INDICATOR AND PULSING BEACON */}
        {flightState !== 'DISARMED' && (
          <g transform={`translate(${dronePos.x}, ${dronePos.y})`} className="transition duration-100 ease-out">
            
            {/* Large glowing tactical pulsing signal wave */}
            <circle 
              r="22" 
              fill="none" 
              stroke={flightState === 'FAILSAFE_RTL' ? 'rgba(249, 115, 22, 0.4)' : 'rgba(249, 115, 22, 0.3)'} 
              strokeWidth="2" 
              className="animate-ping" 
            />

            <circle 
              r="28" 
              fill="none" 
              stroke={flightState === 'FAILSAFE_RTL' ? 'rgba(249, 115, 22, 0.15)' : 'rgba(249, 115, 22, 0.1)'} 
              strokeWidth="1" 
            />

            {/* Simulated beam sensor ray heading towards active waypoint */}
            {activeWpIndex >= 0 && activeWpIndex < waypoints.length && (
              <line 
                x1="0" 
                y1="0" 
                x2={waypoints[activeWpIndex].x - dronePos.x} 
                y2={waypoints[activeWpIndex].y - dronePos.y} 
                stroke="rgba(249, 115, 22, 0.4)" 
                strokeWidth="1.5" 
                strokeDasharray="3,3" 
              />
            )}

            {/* Rotative Drone Body (re-aligned to droneYaw heading) */}
            <g transform={`rotate(${droneYaw})`}>
              {/* Drone visual: Quadrotor frame arms */}
              <line x1="-12" y1="-12" x2="12" y2="12" stroke="#64748b" strokeWidth="2.5" />
              <line x1="12" y1="-12" x2="-12" y2="12" stroke="#64748b" strokeWidth="2.5" />
              
              {/* 4 Brushless motors */}
              <circle cx="-12" cy="-12" r="3" fill="#1e293b" stroke="#e2e8f0" strokeWidth="1" />
              <circle cx="12" cy="-12" r="3" fill="#1e293b" stroke="#e2e8f0" strokeWidth="1" />
              <circle cx="-12" cy="12" r="3" fill="#1e293b" stroke="#e2e8f0" strokeWidth="1" />
              <circle cx="12" cy="12" r="3" fill="#1e293b" stroke="#e2e8f0" strokeWidth="1" />

              {/* Propeller rotor tracks */}
              <circle cx="-12" cy="-12" r="7" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="0.5" className="animate-spin" />
              <circle cx="12" cy="-12" r="7" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="0.5" className="animate-spin" />
              <circle cx="-12" cy="12" r="7" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="0.5" className="animate-spin" />
              <circle cx="12" cy="12" r="7" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="0.5" className="animate-spin" />

              {/* Flight vector triangle / fuselage */}
              <polygon 
                points="0,-16 -10,12 10,12" 
                fill={flightState === 'FAILSAFE_RTL' ? '#ea580c' : '#f97316'} 
                stroke="#ffffff" 
                strokeWidth="1.5" 
              />
              {/* Heading nose indicator dot */}
              <circle cx="0" cy="-10" r="1.5" fill="#facc15" />
            </g>

          </g>
        )}

      </svg>

      {/* Dynamic Flight Compass Card / Stats on Bottom Corners */}
      <div className="absolute bottom-3 left-3 bg-black/85 border border-white/10 px-2 py-1 rounded text-[10px] font-mono text-slate-400 pointer-events-none select-none">
        GRID SIZE: 1000m x 1000m
      </div>
      <div className="absolute bottom-3 right-3 bg-black/85 border border-white/10 px-2 py-1 rounded text-[10px] font-mono text-orange-400 pointer-events-none select-none">
        UAV FLIGHT ENGINE ACTIVE
      </div>
    </div>
  );
};
