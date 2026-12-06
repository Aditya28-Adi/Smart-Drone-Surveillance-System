/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Waypoint, 
  Geofence, 
  Coordinate, 
  DroneTelemetry, 
  PreflightChecklist as ChecklistType, 
  SavedMission, 
  FenceType, 
  FenceShape, 
  FenceViolation
} from './types';
import { checkPointViolations, validateMissionPath, getDistance } from './lib/geoUtils';
import { 
  defaultWaypoints, 
  defaultGeofences, 
  presetMissions 
} from './data/mockEnvironment';

// Visual Components
import { ArtificialHorizon } from './components/ArtificialHorizon';
import { TelemetryPanel } from './components/TelemetryPanel';
import { AltitudeProfile } from './components/AltitudeProfile';
import { PreflightChecklist } from './components/PreflightChecklist';
import { WaypointList } from './components/WaypointList';
import { FenceEditor } from './components/FenceEditor';
import { TacticalMap } from './components/TacticalMap';

// Lucide Icons
import {
  ShieldAlert,
  Play,
  Briefcase,
  Download,
  Upload,
  RefreshCw,
  Terminal,
  Grid,
  Volume2,
  Trash2,
  HelpCircle
} from 'lucide-react';

interface ConsoleLog {
  time: string;
  text: string;
  type: 'info' | 'warn' | 'success' | 'alert';
}

export default function App() {
  // 1. Mission, waypoints and fence state
  const [waypoints, setWaypoints] = useState<Waypoint[]>(defaultWaypoints);
  const [fences, setFences] = useState<Geofence[]>(defaultGeofences);
  const [savedMissions, setSavedMissions] = useState<SavedMission[]>(presetMissions);
  const [selectedPresetId, setSelectedPresetId] = useState<string>('m_survey_alpha');

  // 2. Drone Telemetry State
  const [dronePos, setDronePos] = useState<Coordinate>({ x: 500, y: 890 });
  const [droneAltitude, setDroneAltitude] = useState<number>(0);
  const [droneYaw, setDroneYaw] = useState<number>(0); // compass heading 0-359
  const [dronePitch, setDronePitch] = useState<number>(0);
  const [droneRoll, setDroneRoll] = useState<number>(0);
  const [activeWaypointIdx, setActiveWaypointIdx] = useState<number>(-1);
  const [battery, setBattery] = useState<number>(100);
  const [voltage, setVoltage] = useState<number>(25.2); // 6S Battery representation (4.2V * 6 cells)
  const [flightState, setFlightState] = useState<string>('DISARMED');
  const [flightTime, setFlightTime] = useState<number>(0);
  const [isArmed, setIsArmed] = useState<boolean>(false);

  // 3. User Experience & Simulation parameters
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(1);
  const [drawingMode, setDrawingMode] = useState<{ active: boolean; type?: FenceType; shape?: FenceShape } | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  
  // Console Logging state
  const [logs, setLogs] = useState<ConsoleLog[]>([
    { time: '14:47:04', text: 'Ground Control Station initialized. RF Telemetry synced.', type: 'info' },
    { time: '14:47:05', text: 'Geofencing firmware load check complete. FAA Sector-4 boundaries active.', type: 'success' },
    { time: '14:47:06', text: 'Double-click empty grid points on map to insert new waypoint sequences.', type: 'info' }
  ]);

  // Checklist states
  const [checklist, setChecklist] = useState<ChecklistType>({
    batteryOk: true,
    gpsOk: true,
    imuCalibrated: true,
    gcsHeartbeat: true,
    fencesValid: true
  });

  // Dynamic simulation timing reference
  const simulationRef = useRef<NodeJS.Timeout | null>(null);
  const hoverTimerRef = useRef<number>(0);

  // Math Helper: add log output on dashboard
  const addLog = (text: string, type: 'info' | 'warn' | 'success' | 'alert' = 'info') => {
    const now = new Date();
    const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;
    setLogs(prev => [{ time: timeStr, text, type }, ...prev].slice(0, 40));
    
    // Play optional browser-native beep for logs
    if (soundEnabled && typeof window !== 'undefined' && 'AudioContext' in window) {
      try {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.frequency.setValueAtTime(type === 'alert' ? 880 : 440, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.01, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + (type === 'alert' ? 0.3 : 0.08));
      } catch (e) {
        // audio context blocked by browser
      }
    }
  };

  // Generate real-time warnings on current designs
  const activePathViolations = validateMissionPath(waypoints, fences);

  // Initialize and check presets from LocalStorage
  useEffect(() => {
    const saved = localStorage.getItem('drone_gcs_missions');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setSavedMissions(parsed);
      } catch (e) {
        // fallback
      }
    }
  }, []);

  // Save changes automatically
  const persistMissions = (missionsList: SavedMission[]) => {
    setSavedMissions(missionsList);
    localStorage.setItem('drone_gcs_missions', JSON.stringify(missionsList));
  };

  // Pre-flight checks manager: automatically updates GPS / Fences flags when states morph
  useEffect(() => {
    setChecklist(prev => ({
      ...prev,
      batteryOk: battery > 20,
      gpsOk: true, // Mock fix
      fencesValid: activePathViolations.length === 0,
      gcsHeartbeat: prev.gcsHeartbeat
    }));
  }, [battery, waypoints, fences, activePathViolations.length]);

  // WAYPOINT HANDLERS
  const handleUpdateWaypoint = (index: number, updatedFields: Partial<Waypoint>) => {
    const updated = [...waypoints];
    updated[index] = { ...updated[index], ...updatedFields } as Waypoint;
    setWaypoints(updated);
    addLog(`Modified WP #${index} properties: ${Object.keys(updatedFields).join(', ')}`, 'info');
  };

  const handleRemoveWaypoint = (index: number) => {
    if (flightState !== 'DISARMED' && flightState !== 'STANDBY') {
      addLog(`Cannot remove waypoint index ${index} during active autonomous flight!`, 'warn');
      return;
    }
    const filtered = waypoints.filter((_, i) => i !== index).map((wp, i) => ({
      ...wp,
      index: i
    }));
    setWaypoints(filtered);
    addLog(`Removed waypoint index ${index}. Path sequence recalculated.`, 'info');
  };

  const handleAddWaypointAt = (x: number, y: number) => {
    const newWp: Waypoint = {
      id: `wp_${Date.now()}`,
      index: waypoints.length,
      type: 'waypoint',
      x,
      y,
      altitude: waypoints.length > 0 ? waypoints[waypoints.length - 1].altitude : 40,
      speed: waypoints.length > 0 ? waypoints[waypoints.length - 1].speed : 6,
      hoverTime: 0,
      action: 'none'
    };

    // Logical insertion: insert land / RTL ways always at absolute end of queue!
    const indexToInsert = waypoints.findIndex(w => w.type === 'land' || w.type === 'rtl');
    if (indexToInsert !== -1) {
      const copy = [...waypoints];
      newWp.index = indexToInsert;
      copy.splice(indexToInsert, 0, newWp);
      // Remap all indices
      const remapped = copy.map((wp, i) => ({ ...wp, index: i }));
      setWaypoints(remapped);
    } else {
      setWaypoints([...waypoints, newWp]);
    }
    
    addLog(`Placed new Waypoint sequence at position (${Math.round(x)}m, ${Math.round(y)}m).`, 'info');
  };

  const handleDragWaypointPos = (index: number, x: number, y: number) => {
    setWaypoints(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], x, y };
      return copy;
    });
  };

  // GEOFENCE HANDLERS
  const handleToggleFence = (id: string) => {
    setFences(prev => prev.map(f => f.id === id ? { ...f, enabled: !f.enabled } : f));
    const target = fences.find(f => f.id === id);
    if (target) {
      addLog(`Toggled Geofence boundary [${target.name}] to ${!target.enabled ? 'ENABLED' : 'DISABLED'}`, !target.enabled ? 'success' : 'warn');
    }
  };

  const handleUpdateFenceValue = (id: string, updatedFields: Partial<Geofence>) => {
    setFences(prev => prev.map(f => f.id === id ? { ...f, ...updatedFields } as Geofence : f));
  };

  const handleRemoveFence = (id: string) => {
    if (flightState !== 'DISARMED' && flightState !== 'STANDBY') return;
    setFences(prev => prev.filter(f => f.id !== id));
    addLog('Removed geofence constraint instance.', 'warn');
  };

  const handleDragFenceVertex = (fenceId: string, vertexIndex: number, x: number, y: number) => {
    setFences(prev => prev.map(f => {
      if (f.id !== fenceId) return f;
      const copyPoints = [...f.points];
      copyPoints[vertexIndex] = { ...copyPoints[vertexIndex], x, y };
      return { ...f, points: copyPoints };
    }));
  };

  const handleDragFenceCenter = (fenceId: string, x: number, y: number) => {
    setFences(prev => prev.map(f => {
      if (f.id !== fenceId) return f;
      return { ...f, center: { x, y } };
    }));
  };

  // START MAP DRAWING UTILITY
  const handleStartDrawingTool = (type: FenceType, shape: FenceShape) => {
    setDrawingMode({ active: true, type, shape });
    addLog(`Activated tactical boundary designer: Draw ${type} ${shape}.`, 'info');
  };

  const handleFinishedDrawing = (points: Coordinate[], center?: Coordinate, radius?: number) => {
    if (!drawingMode) return;
    const { type, shape } = drawingMode;
    const newId = `fence_${Date.now()}`;
    
    // Auto-generate standard naming
    const name = `Zone ${fences.length + 1} (${type === 'inclusion' ? 'Keep-In' : 'Keep-Out'})`;

    const newFence: Geofence = {
      id: newId,
      name,
      type: type!,
      shape: shape!,
      points: points.map((p, i) => ({ id: `v_${i}`, x: p.x, y: p.y })),
      center,
      radius,
      maxAltitude: type === 'inclusion' ? 120 : 60, // custom parameters
      minAltitude: 0,
      enabled: true
    };

    setFences(prev => [...prev, newFence]);
    setDrawingMode(null);
    addLog(`Successfully registered [${name}] boundary in database state.`, 'success');
  };

  const handleCancelDrawing = () => {
    setDrawingMode(null);
    addLog('Drawing mode canceled.', 'info');
  };

  // PRE-ARM TRIGGER ACTIONS
  const handleCalibrateImu = () => {
    setChecklist(prev => ({ ...prev, imuCalibrated: false }));
    addLog('Calibrating high precision IMU gyroscopes & local compass. Do not list elements.', 'warn');
    
    setTimeout(() => {
      setChecklist(prev => ({ ...prev, imuCalibrated: true }));
      addLog('IMU Magnetometer sequence fully aligned and locked.', 'success');
    }, 2000);
  };

  const handleToggleTelemLink = () => {
    const nextState = !checklist.gcsHeartbeat;
    setChecklist(prev => ({ ...prev, gcsHeartbeat: nextState }));
    
    if (nextState) {
      addLog('RF downlink receiver packet lock: 100% telemetry flow.', 'success');
    } else {
      addLog('DISCOVERY WARNING: GCS Heartbeat missing. Fail-safes active.', 'alert');
      if (flightState !== 'DISARMED' && flightState !== 'STANDBY') {
        // Trigger RTL safety if telemetry link dies mid-flight!
        handleEmergencyRtlTrigger(true);
      }
    }
  };

  const handleArmToggle = () => {
    if (isArmed) {
      // Disarm
      setIsArmed(false);
      setFlightState('DISARMED');
      setActiveWaypointIdx(-1);
      setDronePos({ x: 500, y: 890 });
      setDroneAltitude(0);
      addLog('UAV Disarmed. Rotors spun down. Standby mode.', 'info');
    } else {
      // Arm GCS
      setIsArmed(true);
      setFlightState('STANDBY');
      setDronePos({ x: 500, y: 890 });
      setDroneAltitude(0);
      addLog('UAV Armed! Pre-flight checklists complete. Pre-spinned status.', 'success');
    }
  };

  // AUTOMATED LAWNMOWER PATTERN GENERATOR (Awesome tactical addition!)
  const handleAutoGenerateSurvey = () => {
    if (flightState !== 'DISARMED' && flightState !== 'STANDBY') {
      addLog('Cannot re-plan sector grids during active mission flight!', 'warn');
      return;
    }

    addLog('Synthesizing agricultural lawnmower sweep bounds...', 'info');

    // Find bounding boundaries of primary inclusion geofence (if enabled)
    const activeInclusion = fences.find(f => f.enabled && f.type === 'inclusion');
    
    let minX = 150, maxX = 850, minY = 150, maxY = 750;
    if (activeInclusion && activeInclusion.shape === 'polygon' && activeInclusion.points.length >= 3) {
      const xs = activeInclusion.points.map(p => p.x);
      const ys = activeInclusion.points.map(p => p.y);
      minX = Math.min(...xs) + 60;
      maxX = Math.max(...xs) - 60;
      minY = Math.min(...ys) + 60;
      maxY = Math.max(...ys) - 60;
    }

    // Spawn perfect lawnmower coordinate sweeping waypoints
    const surveyWaypoints: Waypoint[] = [];
    surveyWaypoints.push({
      id: 'swp_tk',
      index: 0,
      type: 'takeoff',
      x: 500,
      y: 890,
      altitude: 15,
      speed: 4,
      hoverTime: 3,
      action: 'none'
    });

    const colInterval = 140; // column scan spacing
    let leftToRight = true;
    let idx = 1;

    for (let currentX = minX; currentX <= maxX; currentX += colInterval) {
      if (leftToRight) {
        surveyWaypoints.push({
          id: `swp_${idx}`,
          index: idx,
          type: 'waypoint',
          x: currentX,
          y: minY,
          altitude: 45,
          speed: 6,
          hoverTime: 0,
          action: 'camera_trigger'
        });
        idx++;
        surveyWaypoints.push({
          id: `swp_${idx}`,
          index: idx,
          type: 'waypoint',
          x: currentX,
          y: maxY,
          altitude: 50,
          speed: 6,
          hoverTime: 0,
          action: 'camera_trigger'
        });
        idx++;
      } else {
        surveyWaypoints.push({
          id: `swp_${idx}`,
          index: idx,
          type: 'waypoint',
          x: currentX,
          y: maxY,
          altitude: 45,
          speed: 6,
          hoverTime: 0,
          action: 'camera_trigger'
        });
        idx++;
        surveyWaypoints.push({
          id: `swp_${idx}`,
          index: idx,
          type: 'waypoint',
          x: currentX,
          y: minY,
          altitude: 50,
          speed: 6,
          hoverTime: 0,
          action: 'camera_trigger'
        });
        idx++;
      }
      leftToRight = !leftToRight;
    }

    surveyWaypoints.push({
      id: 'swp_land',
      index: idx,
      type: 'land',
      x: 500,
      y: 890,
      altitude: 0,
      speed: 3,
      hoverTime: 0,
      action: 'none'
    });

    setWaypoints(surveyWaypoints);
    addLog(`Generated fully automated search-grid sweeping sequence covering ${idx - 1} scan segments.`, 'success');
  };

  // FLIGHT FLIGHT FLIGHT SIMULATOR TIMER ENGINE LOOP
  const handleStartFlightSim = () => {
    if (!isArmed || waypoints.length === 0) return;
    
    addLog('Autonomous flight mission sequence launched! Autopilot engaged.', 'success');
    setFlightState('TAKEOFF');
    setActiveWaypointIdx(0);
    setDronePos({ x: waypoints[0].x, y: waypoints[0].y });
    setDroneAltitude(0.5);
    setFlightTime(0);
    hoverTimerRef.current = 0;
  };

  // EMERGENCY RECALL / MANUAL RTL FAILSAFE
  const handleEmergencyRtlTrigger = (isFailsafe: boolean = false) => {
    setFlightState(isFailsafe ? 'FAILSAFE_RTL' : 'RTL');
    addLog(
      isFailsafe 
        ? '[ALERT] CRITICAL FAILSAFE SEQUENCE TRIGGERED! COMMANDEERING VEHICLE STEERING OVERRIDE.' 
        : 'Operator initiated Return-To-Launch (RTL) protocol.',
      isFailsafe ? 'alert' : 'warn'
    );
  };

  // MANUAL EMERGENCY ROTOR KILL SWITCH
  const handleHardKillSwitch = () => {
    setFlightState('CRASHED');
    setIsArmed(false);
    addLog('[ALERT] OPERATOR INITIATED ROTOR EMERGENCY EXCLUSION KILL SWITCH! DRONE FALLING.', 'alert');
  };

  // PRESET PRESETS SELECTOR
  const handleLoadPresetMission = (presetId: string) => {
    if (flightState !== 'DISARMED' && flightState !== 'STANDBY') {
      addLog('Arm protection active: Cannot swap plans mid-flight.', 'warn');
      return;
    }
    const found = presetMissions.find(m => m.id === presetId);
    if (found) {
      setSelectedPresetId(presetId);
      setWaypoints(found.waypoints);
      setFences(found.fences);
      setDronePos({ x: found.waypoints[0].x, y: found.waypoints[0].y });
      setDroneAltitude(0);
      addLog(`Loaded mission dossier: ${found.name}`, 'info');
    }
  };

  // CRITICAL: GPS EXCLUSION / INCLUSION REAL-TIME TRACKING INSIDE FLYING ENGINE
  useEffect(() => {
    if (flightState === 'DISARMED' || flightState === 'STANDBY' || flightState === 'CRASHED') {
      if (simulationRef.current) clearInterval(simulationRef.current);
      return;
    }

    // Tick Interval runs state updates
    const tickTime = 100; // ms
    simulationRef.current = setInterval(() => {
      
      setFlightTime(prev => prev + (tickTime / 1000) * speedMultiplier);
      
      // Decrypt battery
      setBattery(prev => {
        const decay = 0.03 * speedMultiplier;
        const next = Math.max(0, prev - decay);
        if (prev > 15 && next <= 15) {
          addLog('[CRITICAL FAILSAFE] VOLTAGE CRITICAL ALERT (<15%). RTL OVERRIDE COMMENCING.', 'alert');
          handleEmergencyRtlTrigger(true);
        }
        return next;
      });

      // Map voltage
      setVoltage(prev => Math.max(18.5, 25.2 - (100 - battery) * 0.055));

      setDronePos(curPos => {
        let curAlt = droneAltitude;
        let curYaw = droneYaw;
        let curPitch = dronePitch;
        let curRoll = droneRoll;

        // EMERGENCY CRASH SIMS
        if (flightState === 'CRASHED') {
          if (curAlt > 0) {
            setDroneAltitude(Math.max(0, curAlt - 8 * speedMultiplier));
            setDronePitch(-60);
            setDroneRoll(90);
          }
          return curPos;
        }

        // 1. FAIL-SAFE / RETURN TO LAUNCH (RTL) FLYING LOOPS
        if (flightState === 'RTL' || flightState === 'FAILSAFE_RTL') {
          const GCS_HOME = { x: 500, y: 890 };
          const dx = GCS_HOME.x - curPos.x;
          const dy = GCS_HOME.y - curPos.y;
          const dist = Math.hypot(dx, dy);

          // Fly at safety altitude
          const safetyAlt = 50;
          if (curAlt < safetyAlt) {
            setDroneAltitude(prev => Math.min(safetyAlt, prev + 2 * speedMultiplier));
            setClimbRate(2);
            setDronePitch(15);
          } else {
            setClimbRate(0);
            setDronePitch(2); // Cruise
          }

          if (dist > 3) {
            // Steering home
            const step = 8 * (tickTime / 1000) * speedMultiplier; // m/s speed
            const nextX = curPos.x + (dx / dist) * step;
            const nextY = curPos.y + (dy / dist) * step;
            
            // Calc yaw
            const targetYaw = Math.atan2(dx, -dy) * (180 / Math.PI);
            setDroneYaw(targetYaw);
            setDroneRoll(4); // Gentle bank
            
            setTelemetrySpeed(8);
            return { x: nextX, y: nextY };
          } else {
            // Reached Home coordinates, land vertically!
            setFlightState('LANDING');
            addLog('UAV reached Home vertical terminal. Decelerating and landing.', 'info');
            return curPos;
          }
        }

        // 2. REGULAR AUTONOMOUS MISSION STATE MACHINE
        if (activeWaypointIdx < 0 || activeWaypointIdx >= waypoints.length) {
          return curPos;
        }

        const targetWp = waypoints[activeWaypointIdx];
        const dx = targetWp.x - curPos.x;
        const dy = targetWp.y - curPos.y;
        const dist = Math.hypot(dx, dy);

        // Hover delay ticks
        if (flightState === 'HOVERING') {
          hoverTimerRef.current -= (tickTime / 1000) * speedMultiplier;
          setDronePitch(1);
          setDroneRoll(Math.sin(flightTime * 2) * 2); // Sim hover atmospheric roll shake
          setTelemetrySpeed(0);
          setClimbRate(0);
          
          if (hoverTimerRef.current <= 0) {
            setFlightState('EN_ROUTE');
            const nextIdx = activeWaypointIdx + 1;
            if (nextIdx < waypoints.length) {
              setActiveWaypointIdx(nextIdx);
              addLog(`Autopilot en-route: Steer heading to Airspace WP #${nextIdx}.`, 'info');
            } else {
              // End of track reached
              setFlightState('RTL');
              addLog('Completed all scheduled waypoints! Activating return safety loop.', 'success');
            }
          }
          return curPos;
        }

        // TAKEOFF VERTICAL CLIMB segment
        if (flightState === 'TAKEOFF') {
          const takeoffAlt = targetWp.altitude || 15;
          if (curAlt < takeoffAlt) {
            setDroneAltitude(v => Math.min(takeoffAlt, v + 2.5 * (tickTime / 1000) * speedMultiplier));
            setClimbRate(2.5);
            setDronePitch(15);
            setDroneRoll(0);
            setTelemetrySpeed(0.2);
            return curPos;
          } else {
            // Vertically aligned
            setFlightState('EN_ROUTE');
            addLog(`Takeoff target height reached (${takeoffAlt}m). Trajectory tracking start.`, 'success');
            setActiveWaypointIdx(1); // Proceed to first scan WP
            return curPos;
          }
        }

        // LAND LAND segment
        if (flightState === 'LANDING') {
          if (curAlt > 0.1) {
            setDroneAltitude(v => Math.max(0, v - 1.8 * (tickTime / 1000) * speedMultiplier));
            setClimbRate(-1.8);
            setDronePitch(-10);
            setDroneRoll(0);
            setTelemetrySpeed(0.1);
            return curPos;
          } else {
            // Grounded!
            setDroneAltitude(0);
            setIsArmed(false);
            setFlightState('DISARMED');
            setActiveWaypointIdx(-1);
            addLog('Vehicle successfully landed on ground deck! Rotors secured.', 'success');
            return curPos;
          }
        }

        // CRUISE EN_ROUTE navigation segment
        const cruisingSpeed = targetWp.speed || 6;
        const step = cruisingSpeed * (tickTime / 1000) * speedMultiplier;

        if (dist > 3) {
          // Track position step
          const nextX = curPos.x + (dx / dist) * step;
          const nextY = curPos.y + (dy / dist) * step;

          // Adjust Altitude climber
          const dAlt = targetWp.altitude - curAlt;
          if (Math.abs(dAlt) > 0.5) {
            const pitchShift = dAlt > 0 ? 12 : -10;
            setDronePitch(pitchShift);
            const vertStep = (dAlt > 0 ? 3 : -2) * (tickTime / 1000) * speedMultiplier;
            setDroneAltitude(a => Math.max(1, a + vertStep));
            setClimbRate(dAlt > 0 ? 3 : -2);
          } else {
            setDronePitch(1); 
            setClimbRate(0);
          }

          // Adjust Yaw heading Angle
          const desiredYaw = Math.atan2(dx, -dy) * (180 / Math.PI);
          setDroneYaw(desiredYaw);
          setDroneRoll(6); // Flight tilt banking

          setTelemetrySpeed(cruisingSpeed);
          return { x: nextX, y: nextY };
        } else {
          // Target node reached!
          addLog(`Segment clearance: Drone reached WP #${activeWaypointIdx}!`, 'success');

          // Trigger Custom Actions
          if (targetWp.action === 'camera_trigger') {
            addLog(`[ACTION COMMAND]: High-res multispectral camera capture fired at (${Math.round(curPos.x)}x, ${Math.round(curPos.y)}y).`, 'success');
          } else if (targetWp.action === 'panoramic_scan') {
             addLog(`[ACTION COMMAND]: Firing 360-degree LIDAR telemetry scan loop.`, 'success');
          } else if (targetWp.action === 'payload_release') {
             addLog(`[ACTION COMMAND]: Emergency payload magnetic clamp released. Safe target payload separation achieved.`, 'warn');
          }

          // Trigger Hover logic or shift directly to next
          if (targetWp.hoverTime > 0) {
            setFlightState('HOVERING');
            hoverTimerRef.current = targetWp.hoverTime;
            addLog(`Hover delay active: Holding altitude for ${targetWp.hoverTime} sec.`, 'info');
          } else {
            const nextIdx = activeWaypointIdx + 1;
            if (nextIdx < waypoints.length) {
              
              if (waypoints[nextIdx].type === 'land') {
                setFlightState('LANDING');
                setActiveWaypointIdx(nextIdx);
                addLog('Entering vertical landing sequence terminal overhead.', 'info');
              } else if (waypoints[nextIdx].type === 'rtl') {
                handleEmergencyRtlTrigger(false);
              } else {
                setActiveWaypointIdx(nextIdx);
                addLog(`Autopilot en-route: Steer heading to Airspace WP #${nextIdx}.`, 'info');
              }

            } else {
              setFlightState('RTL');
              addLog('Mission queue empty! Autopilot initiating return routing.', 'info');
            }
          }

          return curPos;
        }
      });

      // SECTION 3: LIVE ACTIVE GEOMETRY BREACH CRITICAL CHECKS
      // On every tick step: evaluate if drone's current meters breach exclusion fences!
      setDronePos(testPos => {
        const liveBreaches = checkPointViolations(testPos, droneAltitude, fences, true);
        if (liveBreaches.length > 0 && flightState !== 'FAILSAFE_RTL' && flightState !== 'LANDING') {
          // IMMEDIATELY TRIGGER RECALL FAILSAFE DEFENSE
          handleEmergencyRtlTrigger(true);
        }
        return testPos;
      });

    }, tickTime);

    return () => {
      if (simulationRef.current) clearInterval(simulationRef.current);
    };
  }, [flightState, activeWaypointIdx, waypoints, fences, droneAltitude, speedMultiplier]);

  const [telemetrySpeed, setTelemetrySpeed] = useState<number>(0);
  const [climbRate, setClimbRate] = useState<number>(0);

  // Package Telemetry Object
  const liveTelemetry: DroneTelemetry = {
    isArmed,
    flightState: flightState as any,
    activeWaypointIndex: activeWaypointIdx,
    x: dronePos.x,
    y: dronePos.y,
    altitude: droneAltitude,
    yaw: droneYaw,
    pitch: dronePitch,
    roll: droneRoll,
    speed: telemetrySpeed,
    climbRate,
    battery,
    voltage,
    satsLocked: checklist.gpsOk ? 17 : 3,
    signalStrength: checklist.gcsHeartbeat ? (92 - Math.min(25, getDistance(dronePos, { x: 500, y: 890 }) * 0.04)) : 0,
    vibration: isArmed ? (18 + Math.sin(flightTime * 4) * 3 + (flightState === 'TAKEOFF' ? 12 : 0)) : 0.8,
    flightTime: Math.floor(flightTime),
    estimatedTimeRemaining: Math.floor(battery * 5.2),
    distanceToHome: getDistance(dronePos, { x: 500, y: 890 }),
    distanceToNextWP: activeWaypointIdx >= 0 && activeWaypointIdx < waypoints.length 
      ? getDistance(dronePos, waypoints[activeWaypointIdx]) 
      : 0,
    gpsFixType: checklist.gpsOk ? 'RTK Fixed' : 'None'
  };

  // EXPORT MISSION TO TEXT LOADER (.waypoints ArduPilot format)
  const handleExportMissionJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({ waypoints, fences }));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `Mission_Planner_Clearance_Plan_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    addLog('Exported flight schedule configuration JSON file.', 'success');
  };

  const handleImportMissionFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.waypoints) setWaypoints(parsed.waypoints);
        if (parsed.fences) setFences(parsed.fences);
        addLog('Mission dossier database loaded from local JSON file.', 'success');
      } catch (err) {
        addLog('Invalid GCS schema file layout format.', 'alert');
      }
    };
    reader.readAsText(files[0]);
  };

  return (
    <div className="min-h-screen bg-[#0c0d0e] text-slate-300 flex flex-col font-sans selection:bg-orange-600/30 selection:text-white">
      
      {/* SECTION 1: HEADER CONTROLS TAPE */}
      <header className="border-b border-white/10 bg-[#121417] px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 sticky top-0 z-50">
        
        {/* Title branding text */}
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-orange-500 rounded-sm flex items-center justify-center shadow-[0_0_8px_rgba(234,88,12,0.4)]">
            <div className="w-4 h-4 bg-white rotate-45 flex items-center justify-center">
              <span className="text-[10px] text-orange-500 font-bold -rotate-45">A</span>
            </div>
          </div>
          <div className="flex flex-col">
            <h1 className="text-xs font-display font-bold tracking-wider text-white uppercase">AeroPlan v2.4</h1>
            <span className="text-[9px] font-mono text-slate-500">ArduPlane & ArduCopter Geofence Management Panel (GCS)</span>
          </div>
        </div>

        {/* Global actions row */}
        <div id="header-interactive-menu" className="flex flex-wrap items-center gap-3">
          
          {/* Preset selector dropdown */}
          <div className="flex items-center gap-1.5 bg-black/40 px-2.5 py-1.5 rounded border border-white/10 text-xs font-mono">
            <Briefcase className="w-3.5 h-3.5 text-slate-500" />
            <span className="text-slate-500">Preset:</span>
            <select
              value={selectedPresetId}
              disabled={flightState !== 'DISARMED' && flightState !== 'STANDBY'}
              onChange={(e) => handleLoadPresetMission(e.target.value)}
              className="bg-transparent text-slate-300 font-semibold focus:outline-none cursor-pointer"
            >
              <option value="m_survey_alpha">Sector-4 Grid (Safe)</option>
              <option value="m_perimeter_patrol">Border Boundary Run</option>
            </select>
          </div>

          {/* Lawnmower Grid automative sweep tool */}
          <button
            onClick={handleAutoGenerateSurvey}
            disabled={flightState !== 'DISARMED' && flightState !== 'STANDBY'}
            className="flex items-center gap-1.5 text-xs font-mono font-bold text-orange-400 hover:text-orange-300 bg-orange-950/20 border border-orange-900/50 hover:bg-orange-950/45 px-3 py-1.5 rounded transition cursor-pointer disabled:opacity-40"
            title="Auto-fill sweeping waypoints inside keep-in bounds"
          >
            <Grid className="w-3.5 h-3.5" />
            <span>SWEEP GRID</span>
          </button>

          {/* Import / Export JSON buttons */}
          <div className="flex items-center border border-white/10 rounded bg-black/40 p-0.5">
            <label className="flex items-center gap-1 text-xs font-mono font-bold text-slate-400 hover:text-slate-200 cursor-pointer hover:bg-white/5 px-2.5 py-1 rounded transition">
              <Upload className="w-3.5 h-3.5" />
              <span>Import</span>
              <input 
                type="file" 
                accept=".json"
                onChange={handleImportMissionFiles} 
                className="hidden" 
              />
            </label>
            <button
              onClick={handleExportMissionJSON}
              className="flex items-center gap-1 text-xs font-mono font-bold text-slate-400 hover:text-slate-200 hover:bg-white/5 px-2.5 py-1 rounded transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
          </div>

          {/* Speed simulator factor controller */}
          <div className="flex items-center border border-white/10 rounded bg-black/40 p-0.5 text-xs font-mono">
            <span className="text-slate-500 px-2">SIM:</span>
            {[1, 2, 4].map((mult) => (
              <button
                key={`speed-${mult}`}
                onClick={() => setSpeedMultiplier(mult)}
                className={`px-2 py-0.5 rounded text-[10px] font-bold transition cursor-pointer ${speedMultiplier === mult ? 'bg-orange-600 text-white shadow-[0_2px_8px_rgba(234,88,12,0.4)]' : 'text-slate-400 hover:bg-white/5'}`}
              >
                {mult}X
              </button>
            ))}
          </div>

          {/* Sound control Toggle */}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-1.5 rounded border transition cursor-pointer ${soundEnabled ? 'bg-orange-950/25 border-orange-900/50 text-orange-400' : 'bg-black/40 border-white/10 text-slate-500 hover:bg-white/5'}`}
            title="Sound effects indicator"
          >
            <Volume2 className="w-4 h-4" />
          </button>

        </div>

      </header>

      {/* SECTION 2: PRIMARY BENTO GRID INTERFACE */}
      <main id="gcs-primary-workbench-grid" className="flex-1 p-6 grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-[1500px] w-full mx-auto">
        
        {/* Left Col: Tactical Navigation Matrix (Grid Map is full width spanning 2 cols on desktop) */}
        <div id="map-radar-container" className="lg:col-span-2 flex flex-col gap-4">
          
          <div className="flex-1 flex flex-col relative">
            {/* Embedded simulation status overlay when drone airborne */}
            {flightState !== 'DISARMED' && (
              <div className="absolute top-18 right-3 z-10 bg-[#121417]/95 border border-white/15 px-3 py-1.5 rounded flex items-center gap-2 pointer-events-auto shadow-xl">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500" />
                </span>
                <span className="text-[9px] font-mono font-bold text-slate-300">FLIGHT PATH TRACKER</span>

                {/* Return Safety Trigger */}
                <button
                  onClick={() => handleEmergencyRtlTrigger(false)}
                  disabled={flightState === 'RTL' || flightState === 'FAILSAFE_RTL'}
                  className="ml-3 px-2 py-0.5 bg-orange-950 border border-orange-850 text-orange-400 text-[9px] font-mono font-bold rounded cursor-pointer transition disabled:opacity-45 hover:bg-orange-900/50"
                >
                  TRIGGER MANUAL RTL
                </button>

                {/* Emergency Killer */}
                <button
                  onClick={handleHardKillSwitch}
                  className="px-2 py-0.5 bg-red-950 border border-red-900 text-red-400 text-[9px] font-mono font-bold rounded cursor-pointer transition hover:bg-red-900/50"
                >
                  ROTOR KILL
                </button>
              </div>
            )}

            <TacticalMap
              waypoints={waypoints}
              fences={fences}
              dronePos={dronePos}
              droneYaw={droneYaw}
              flightState={flightState}
              activeWpIndex={activeWaypointIdx}
              onUpdateWaypointPos={handleDragWaypointPos}
              onUpdateFenceVertexPos={handleDragFenceVertex}
              onUpdateFenceCenterPos={handleDragFenceCenter}
              onAddWaypointAt={handleAddWaypointAt}
              drawingMode={drawingMode}
              onFinishedDrawing={handleFinishedDrawing}
              onCancelDrawing={handleCancelDrawing}
            />
          </div>

          <TelemetryPanel telemetry={liveTelemetry} />

        </div>

        {/* Right Columns: Tactical Widgets (Cockpit Indicator, Checklists & Logs) */}
        <div id="sidebar-widgets-panel" className="flex flex-col gap-6">
          
          {/* Glass cockpit HUD indicator ball */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
            <ArtificialHorizon 
              pitch={liveTelemetry.pitch} 
              roll={liveTelemetry.roll} 
              yaw={liveTelemetry.yaw} 
            />
            
            <PreflightChecklist 
              checklist={checklist}
              violations={activePathViolations}
              isArmed={isArmed}
              onCalibrateImu={handleCalibrateImu}
              onToggleTelemLink={handleToggleTelemLink}
              onArmToggle={handleArmToggle}
              onStartPayloadDroneSimulation={handleStartFlightSim}
              flightState={flightState}
            />
          </div>

          {/* Profile visualization chart preview */}
          <div className="h-44">
            <AltitudeProfile 
              waypoints={waypoints} 
              fences={fences} 
              activeWpIndex={activeWaypointIdx} 
              droneAltitude={droneAltitude}
            />
          </div>

          {/* Real-time radar system log feed console */}
          <div id="live-telem-terminal" className="flex-1 min-h-[160px] bg-[#121417] border border-white/10 p-4 rounded-xl flex flex-col justify-between shadow-lg">
            <div className="flex items-center justify-between border-b border-white/5 pb-2 mb-2">
              <div className="flex items-center gap-1.5">
                <Terminal className="w-3.5 h-3.5 text-orange-500 animate-pulse" />
                <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-widest">GCS Radar Console Feed</span>
              </div>
              <button 
                onClick={() => setLogs([])}
                className="text-[9px] font-mono text-slate-500 hover:text-slate-300 cursor-pointer"
              >
                CLEAR LOGS
              </button>
            </div>

            <div className="flex-1 overflow-y-auto max-h-48 text-[10px] font-mono space-y-1 pr-1 select-text">
              {logs.length === 0 ? (
                <div className="text-slate-700 italic py-6">Logs empty. Standby.</div>
              ) : (
                logs.map((log, i) => (
                  <div key={i} className="leading-tight">
                    <span className="text-slate-600 mr-2">[{log.time}]</span>
                    <span className={
                      log.type === 'alert' ? 'text-red-400 font-bold animate-pulse' :
                      log.type === 'success' ? 'text-green-400 font-semibold' :
                      log.type === 'warn' ? 'text-amber-400' : 'text-slate-300'
                    }>
                      {log.text}
                    </span>
                  </div>
                ))
              )}
            </div>
            
            <div className="mt-2 text-[9px] font-mono text-slate-500 text-right">
              GPS STATUS: {liveTelemetry.satsLocked} Sats locked (3D Diff)
            </div>
          </div>

        </div>

        {/* Column details bottom layer: Waypoints sequences & Fences safeguards */}
        <div className="col-span-1 lg:col-span-2">
          <WaypointList
            waypoints={waypoints}
            activeWpIndex={activeWaypointIdx}
            violations={activePathViolations}
            onUpdateWaypoint={handleUpdateWaypoint}
            onRemoveWaypoint={handleRemoveWaypoint}
            onAddDefaultWaypoint={handleAutoGenerateSurvey}
            flightState={flightState}
          />
        </div>

        <div className="col-span-1">
          <FenceEditor
            fences={fences}
            onToggleFence={handleToggleFence}
            onUpdateFence={handleUpdateFenceValue}
            onRemoveFence={handleRemoveFence}
            onStartDrawing={handleStartDrawingTool}
            drawingMode={drawingMode}
            flightState={flightState}
          />
        </div>

      </main>

      {/* FOOTER METRIC STATUS STRIP */}
      <footer className="mt-auto border-t border-white/5 bg-[#0c0d0e] py-3 px-6 flex items-center justify-between text-[10px] font-mono text-slate-500">
        <div>
          CONNECTION: <span className="text-green-400">MAVLINK-2 ACTIVE</span>
        </div>
        <div id="authoritative-credit" className="text-right">
          AeroPlan v2.4 Ground Station Active
        </div>
      </footer>

    </div>
  );
}
