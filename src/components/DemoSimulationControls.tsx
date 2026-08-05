import React, { useEffect, useState } from 'react';
import { MousePointer, Play, Pause, RefreshCw } from 'lucide-react';
import { Point } from '../types';

interface DemoSimulationControlsProps {
  onUpdateSimulatedPoints: (pts: Point[], isSimulatingPinch: boolean) => void;
  isActive: boolean;
}

export const DemoSimulationControls: React.FC<DemoSimulationControlsProps> = ({
  onUpdateSimulatedPoints,
  isActive
}) => {
  const [isAutoAnimating, setIsAutoAnimating] = useState(true);
  const [simulateDualPinch, setSimulateDualPinch] = useState(false);

  useEffect(() => {
    if (!isActive) return;

    let frameId: number;
    let t = 0;

    const animateSim = () => {
      frameId = requestAnimationFrame(animateSim);
      if (!isAutoAnimating) return;

      t += 0.02;

      // Generate smooth floating motions for 4 quadrilateral points
      const cx1 = 0.35 + Math.sin(t * 0.8) * 0.1;
      const cy1 = 0.35 + Math.cos(t * 0.9) * 0.1;

      const cx2 = 0.65 + Math.cos(t * 0.7) * 0.1;
      const cy2 = 0.35 + Math.sin(t * 1.1) * 0.1;

      let pts: Point[];

      if (simulateDualPinch) {
        // Dual pinch creates X-Ray strip: 15% height horizontal strip centered between pinch centers
        const leftCenter = { x: cx1, y: cy1 };
        const rightCenter = { x: cx2, y: cy2 };

        pts = [
          { x: leftCenter.x, y: Math.max(0.05, leftCenter.y - 0.075) },  // P00 Top-Left
          { x: rightCenter.x, y: Math.max(0.05, rightCenter.y - 0.075) }, // P10 Top-Right
          { x: leftCenter.x, y: Math.min(0.95, leftCenter.y + 0.075) },  // P01 Bottom-Left
          { x: rightCenter.x, y: Math.min(0.95, rightCenter.y + 0.075) }, // P11 Bottom-Right
        ];
      } else {
        // Normal particle mode quadrilateral
        pts = [
          { x: cx1 - 0.1, y: cy1 - 0.1 }, // Top-Left
          { x: cx2 + 0.1, y: cy2 - 0.1 }, // Top-Right
          { x: cx1 - 0.1, y: cy1 + 0.15 }, // Bottom-Left
          { x: cx2 + 0.1, y: cy2 + 0.15 }, // Bottom-Right
        ];
      }

      onUpdateSimulatedPoints(pts, simulateDualPinch);
    };

    animateSim();

    return () => cancelAnimationFrame(frameId);
  }, [isActive, isAutoAnimating, simulateDualPinch, onUpdateSimulatedPoints]);

  if (!isActive) return null;

  return (
    <div className="absolute bottom-16 left-6 z-40 bg-slate-950/90 backdrop-blur-md p-3 rounded-2xl border border-cyan-500/30 text-xs font-mono flex items-center space-x-3 pointer-events-auto shadow-xl">
      <span className="text-cyan-400 font-bold flex items-center gap-1.5">
        <MousePointer className="w-3.5 h-3.5" /> SIMULATOR:
      </span>

      <button
        onClick={() => setIsAutoAnimating(!isAutoAnimating)}
        className={`px-2.5 py-1 rounded-lg flex items-center gap-1 font-bold border transition-colors ${
          isAutoAnimating
            ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
            : 'bg-slate-800 text-slate-400 border-slate-700'
        }`}
      >
        {isAutoAnimating ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
        {isAutoAnimating ? 'PAUSE' : 'FLOAT'}
      </button>

      <button
        onClick={() => setSimulateDualPinch(!simulateDualPinch)}
        className={`px-3 py-1 rounded-lg font-bold border transition-colors ${
          simulateDualPinch
            ? 'bg-rose-500/20 text-rose-300 border-rose-500/40 animate-pulse'
            : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white'
        }`}
      >
        {simulateDualPinch ? '⚡ DUAL PINCH ON' : 'PINCH GESTURE'}
      </button>
    </div>
  );
};
