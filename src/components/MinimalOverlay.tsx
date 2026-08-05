import React from 'react';
import { Point, EffectMode } from '../types';

interface MinimalOverlayProps {
  points: Point[];
  effectMode: EffectMode;
}

export const MinimalOverlay: React.FC<MinimalOverlayProps> = ({ points, effectMode }) => {
  if (!points || points.length !== 4) return null;

  return (
    <div className="absolute inset-0 z-20 pointer-events-none">
      {/* SVG Quadrilateral Border */}
      <svg className="w-full h-full">
        <polygon
          points={points.map((p) => `${p.x * 100}%,${p.y * 100}%`).join(' ')}
          fill="none"
          stroke={effectMode === 'xray' ? '#ff007f' : '#00ff66'}
          strokeWidth="1.5"
          style={{
            filter: effectMode === 'xray'
              ? 'drop-shadow(0 0 8px rgba(255, 0, 127, 0.8))'
              : 'drop-shadow(0 0 8px rgba(0, 255, 102, 0.8))'
          }}
        />
      </svg>

      {/* 4 Glowing Green Corner Squares */}
      {points.map((pt, i) => (
        <div
          key={i}
          className="absolute pointer-events-none"
          style={{
            left: `${pt.x * 100}%`,
            top: `${pt.y * 100}%`,
            transform: 'translate(-50%, -50%)',
            width: '12px',
            height: '12px',
            backgroundColor: effectMode === 'xray' ? '#ff007f' : '#00ff66',
            boxShadow: effectMode === 'xray'
              ? '0 0 10px #ff007f, 0 0 20px #ff007f'
              : '0 0 10px #00ff66, 0 0 20px #00ff66',
          }}
        />
      ))}
    </div>
  );
};
