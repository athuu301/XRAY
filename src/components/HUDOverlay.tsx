import React, { useState } from 'react';
import {
  Activity,
  Layers,
  Settings,
  Eye,
  Hand,
  Sliders,
  Cpu,
  Video,
  Play,
  Volume2,
  VolumeX,
  HelpCircle,
  Maximize2
} from 'lucide-react';
import { EffectMode, Point, UIControlsState } from '../types';

interface HUDOverlayProps {
  effectMode: EffectMode;
  isPinchingLeft: boolean;
  isPinchingRight: boolean;
  leftDist: number | null;
  rightDist: number | null;
  handsCount: number;
  points: Point[];
  fps: number;
  uiControls: UIControlsState;
  onUpdateUIControls: (updater: (prev: UIControlsState) => UIControlsState) => void;
  isCameraActive: boolean;
  onToggleCamera: () => void;
}

export const HUDOverlay: React.FC<HUDOverlayProps> = ({
  effectMode,
  isPinchingLeft,
  isPinchingRight,
  leftDist,
  rightDist,
  handsCount,
  points,
  fps,
  uiControls,
  onUpdateUIControls,
  isCameraActive,
  onToggleCamera,
}) => {
  const [showSettings, setShowSettings] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  // Convert 4 corner points to SVG polygon points string
  const polygonPoints = points && points.length === 4
    ? points.map(p => `${p.x * 100}% ${p.y * 100}%`).join(', ')
    : '';

  return (
    <div className="absolute inset-0 z-30 pointer-events-none flex flex-col justify-between p-4 md:p-6 overflow-hidden">
      
      {/* 1. TOP HUD BAR */}
      <header className="flex items-center justify-between pointer-events-auto">
        <div className="flex items-center space-x-3 bg-slate-950/80 backdrop-blur-md px-4 py-2.5 rounded-xl border border-cyan-500/30 shadow-lg shadow-cyan-950/30">
          <div className="relative flex items-center justify-center">
            <Activity className="w-6 h-6 text-cyan-400 animate-pulse" />
            <span className="absolute w-2 h-2 rounded-full bg-cyan-400 animate-ping"></span>
          </div>
          <div>
            <h1 className="text-base font-extrabold tracking-wider text-white font-mono flex items-center gap-2">
              X-RAY HAND TRACKER
              <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-500/40 font-sans uppercase">
                v1.0 AI
              </span>
            </h1>
            <p className="text-[11px] text-slate-400 font-mono flex items-center gap-2">
              <span className={`inline-block w-2 h-2 rounded-full ${isCameraActive ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'}`}></span>
              {isCameraActive ? 'CAMERA LIVE' : 'SIMULATION MODE'}
            </p>
          </div>
        </div>

        {/* MODE BADGE */}
        <div className="flex items-center space-x-3">
          <div
            className={`px-4 py-2 rounded-xl font-mono text-xs font-bold uppercase tracking-wider border transition-all duration-300 backdrop-blur-md flex items-center space-x-2 ${
              effectMode === 'xray'
                ? 'bg-rose-950/80 border-rose-500 text-rose-300 text-glow-magenta shadow-lg shadow-rose-950/50'
                : 'bg-cyan-950/80 border-cyan-500 text-cyan-300 text-glow-cyan shadow-lg shadow-cyan-950/50'
            }`}
          >
            <span className={`w-2.5 h-2.5 rounded-full ${effectMode === 'xray' ? 'bg-rose-500 animate-ping' : 'bg-cyan-400 animate-pulse'}`}></span>
            <span>{effectMode === 'xray' ? '⚡ DUAL PINCH X-RAY MODE' : '✨ PARTICLE GRID MODE'}</span>
          </div>

          {/* QUICK TOGGLE BUTTONS */}
          <div className="flex items-center space-x-2 bg-slate-950/80 backdrop-blur-md p-1.5 rounded-xl border border-slate-800 pointer-events-auto">
            <button
              onClick={() => setShowHelp(!showHelp)}
              className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors"
              title="Gesture Controls Guide"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
            <button
              onClick={() => setShowSettings(!showSettings)}
              className={`p-2 rounded-lg transition-colors ${
                showSettings
                  ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
              }`}
              title="Settings & Controls"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* 2. SVG QUADRILATERAL BORDER OVERLAY & GREEN CORNER MARKERS */}
      {points && points.length === 4 && (
        <div className="absolute inset-0 pointer-events-none z-20">
          <svg className="w-full h-full">
            <polygon
              points={points.map(p => `${p.x * 100}%,${p.y * 100}%`).join(' ')}
              fill={effectMode === 'xray' ? 'rgba(255, 0, 127, 0.08)' : 'rgba(0, 243, 255, 0.05)'}
              stroke={effectMode === 'xray' ? '#ff007f' : '#00f3ff'}
              strokeWidth="2"
              strokeDasharray={effectMode === 'xray' ? 'none' : '6 4'}
              style={{ filter: 'drop-shadow(0 0 10px rgba(0, 243, 255, 0.5))' }}
            />
          </svg>

          {/* 4 Green Glowing Corner Squares */}
          {points.map((pt, i) => (
            <div
              key={i}
              className="corner-marker"
              style={{
                left: `${pt.x * 100}%`,
                top: `${pt.y * 100}%`,
                borderColor: effectMode === 'xray' ? '#ff007f' : '#00ff66',
                boxShadow: effectMode === 'xray' ? '0 0 12px #ff007f' : '0 0 12px #00ff66',
                backgroundColor: effectMode === 'xray' ? 'rgba(255, 0, 127, 0.4)' : 'rgba(0, 255, 102, 0.4)',
              }}
            >
              <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[9px] font-mono font-bold text-cyan-300 bg-black/80 px-1 rounded">
                P{i + 1}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* 3. FLOATING SETTINGS DRAWER */}
      {showSettings && (
        <div className="absolute top-20 right-6 w-80 glass-panel rounded-2xl p-5 text-xs pointer-events-auto shadow-2xl z-40 animate-in fade-in slide-in-from-right-4 duration-200">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
            <h3 className="font-mono font-bold text-cyan-400 flex items-center gap-2 text-sm">
              <Sliders className="w-4 h-4" /> ENGINE CONTROLS
            </h3>
            <button
              onClick={() => setShowSettings(false)}
              className="text-slate-400 hover:text-white"
            >
              ✕
            </button>
          </div>

          <div className="space-y-4 font-mono">
            {/* Camera / Sim Toggle */}
            <div className="flex items-center justify-between bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
              <span className="text-slate-300 flex items-center gap-2">
                <Video className="w-3.5 h-3.5 text-cyan-400" /> Camera Feed
              </span>
              <button
                onClick={onToggleCamera}
                className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase transition-all ${
                  isCameraActive
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                }`}
              >
                {isCameraActive ? 'Active' : 'Simulation'}
              </button>
            </div>

            {/* Skeleton Toggle */}
            <div className="flex items-center justify-between">
              <span className="text-slate-300 flex items-center gap-2">
                <Eye className="w-3.5 h-3.5 text-cyan-400" /> Draw 21 Skeleton
              </span>
              <input
                type="checkbox"
                checked={uiControls.showSkeleton}
                onChange={(e) =>
                  onUpdateUIControls((prev) => ({ ...prev, showSkeleton: e.target.checked }))
                }
                className="accent-cyan-400 w-4 h-4 cursor-pointer"
              />
            </div>

            {/* Landmark Joint Points */}
            <div className="flex items-center justify-between">
              <span className="text-slate-300 flex items-center gap-2">
                <Hand className="w-3.5 h-3.5 text-cyan-400" /> Joint Markers
              </span>
              <input
                type="checkbox"
                checked={uiControls.showLandmarkPoints}
                onChange={(e) =>
                  onUpdateUIControls((prev) => ({ ...prev, showLandmarkPoints: e.target.checked }))
                }
                className="accent-cyan-400 w-4 h-4 cursor-pointer"
              />
            </div>

            {/* Pinch Distance Threshold Slider */}
            <div>
              <div className="flex justify-between text-slate-300 mb-1">
                <span>Pinch Sensitivity</span>
                <span className="text-cyan-400">{uiControls.pinchSensitivity.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.10"
                max="0.35"
                step="0.01"
                value={uiControls.pinchSensitivity}
                onChange={(e) =>
                  onUpdateUIControls((prev) => ({
                    ...prev,
                    pinchSensitivity: parseFloat(e.target.value),
                  }))
                }
                className="w-full accent-cyan-400 bg-slate-800 h-1.5 rounded-lg cursor-pointer"
              />
            </div>

            {/* Manual Mode Override */}
            <div className="pt-2 border-t border-slate-800">
              <span className="text-slate-400 text-[10px] uppercase block mb-2">Mode Override</span>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  onClick={() =>
                    onUpdateUIControls((prev) => ({ ...prev, manualModeOverride: false }))
                  }
                  className={`py-1.5 px-2 rounded text-[10px] font-bold ${
                    !uiControls.manualModeOverride
                      ? 'bg-cyan-500 text-black'
                      : 'bg-slate-900 text-slate-400 hover:text-white'
                  }`}
                >
                  AUTO AI
                </button>
                <button
                  onClick={() =>
                    onUpdateUIControls((prev) => ({
                      ...prev,
                      manualModeOverride: true,
                      forcedMode: 'particle',
                    }))
                  }
                  className={`py-1.5 px-2 rounded text-[10px] font-bold ${
                    uiControls.manualModeOverride && uiControls.forcedMode === 'particle'
                      ? 'bg-cyan-500 text-black'
                      : 'bg-slate-900 text-slate-400 hover:text-white'
                  }`}
                >
                  PARTICLE
                </button>
                <button
                  onClick={() =>
                    onUpdateUIControls((prev) => ({
                      ...prev,
                      manualModeOverride: true,
                      forcedMode: 'xray',
                    }))
                  }
                  className={`py-1.5 px-2 rounded text-[10px] font-bold ${
                    uiControls.manualModeOverride && uiControls.forcedMode === 'xray'
                      ? 'bg-rose-500 text-white'
                      : 'bg-slate-900 text-slate-400 hover:text-white'
                  }`}
                >
                  X-RAY
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* 4. GESTURE GUIDE MODAL */}
      {showHelp && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-6 pointer-events-auto">
          <div className="glass-panel max-w-lg w-full rounded-2xl p-6 relative">
            <button
              onClick={() => setShowHelp(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white text-lg font-bold"
            >
              ✕
            </button>
            <h2 className="text-lg font-mono font-extrabold text-cyan-400 mb-4 flex items-center gap-2">
              <HelpCircle className="w-5 h-5" /> GESTURE INSTRUCTIONS
            </h2>
            <div className="space-y-4 text-sm text-slate-300 font-sans">
              <div className="p-3 rounded-xl bg-cyan-950/40 border border-cyan-500/30 flex items-start gap-3">
                <div className="p-2 rounded-lg bg-cyan-500/20 text-cyan-400 font-mono font-bold text-xs">
                  01
                </div>
                <div>
                  <h4 className="font-bold text-white font-mono">Particle Grid Window</h4>
                  <p className="text-xs text-slate-400">
                    Hold up hands to the camera. The quadrilateral effect window forms between index finger tips (Landmark 8) and thumb tips (Landmark 4).
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/30 flex items-start gap-3">
                <div className="p-2 rounded-lg bg-rose-500/20 text-rose-400 font-mono font-bold text-xs">
                  02
                </div>
                <div>
                  <h4 className="font-bold text-white font-mono">Dual Pinch X-Ray Mode</h4>
                  <p className="text-xs text-slate-400">
                    Pinch index finger & thumb on <strong className="text-rose-400">BOTH hands simultaneously</strong>. This transforms the viewport into a medical X-Ray scan strip between the pinch centers!
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-start gap-3">
                <div className="p-2 rounded-lg bg-slate-800 text-slate-300 font-mono font-bold text-xs">
                  03
                </div>
                <div>
                  <h4 className="font-bold text-white font-mono">Interactive Simulation Fallback</h4>
                  <p className="text-xs text-slate-400">
                    If no camera is attached, use the simulation mode on screen to drag and simulate hand gestures with mouse or touch.
                  </p>
                </div>
              </div>
            </div>
            <button
              onClick={() => setShowHelp(false)}
              className="mt-6 w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-mono font-bold text-xs uppercase tracking-wider transition-colors"
            >
              GOT IT, START SCANNING
            </button>
          </div>
        </div>
      )}

      {/* 5. BOTTOM HUD STATS & SENSORS BAR */}
      <footer className="flex flex-col md:flex-row items-center justify-between gap-3 pointer-events-auto">
        <div className="flex items-center space-x-2 font-mono text-xs text-slate-400 bg-slate-950/80 backdrop-blur-md px-4 py-2 rounded-xl border border-slate-800">
          <span className="text-cyan-400 font-bold">{handsCount} HANDS DETECTED</span>
          <span>•</span>
          <span className="text-emerald-400 font-bold">{fps} FPS</span>
          <span>•</span>
          <span>1280x720 16:9</span>
        </div>

        {/* PINCH SENSORS DISPLAY */}
        <div className="flex items-center space-x-3 font-mono text-xs">
          {/* Left Hand Sensor */}
          <div
            className={`px-3 py-1.5 rounded-xl border backdrop-blur-md flex items-center space-x-2 transition-all ${
              isPinchingLeft
                ? 'bg-rose-950/80 border-rose-500 text-rose-300 text-glow-magenta'
                : 'bg-slate-950/80 border-slate-800 text-slate-400'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${isPinchingLeft ? 'bg-rose-500 animate-ping' : 'bg-slate-600'}`}></span>
            <span>HAND 1: {isPinchingLeft ? 'PINCH ACTIVE' : leftDist ? `DIST ${leftDist.toFixed(2)}` : 'IDLE'}</span>
          </div>

          {/* Right Hand Sensor */}
          <div
            className={`px-3 py-1.5 rounded-xl border backdrop-blur-md flex items-center space-x-2 transition-all ${
              isPinchingRight
                ? 'bg-rose-950/80 border-rose-500 text-rose-300 text-glow-magenta'
                : 'bg-slate-950/80 border-slate-800 text-slate-400'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${isPinchingRight ? 'bg-rose-500 animate-ping' : 'bg-slate-600'}`}></span>
            <span>HAND 2: {isPinchingRight ? 'PINCH ACTIVE' : rightDist ? `DIST ${rightDist.toFixed(2)}` : 'IDLE'}</span>
          </div>
        </div>
      </footer>

    </div>
  );
};
