import React, { useEffect, useRef } from 'react';
import { HandData } from '../types';

interface HandSkeletonCanvasProps {
  hands: HandData[];
  width: number;
  height: number;
  showSkeleton: boolean;
  showPoints: boolean;
  pinchSensitivity: number;
}

// MediaPipe 21 Hand Connections
const CONNECTIONS = [
  // Thumb
  [0, 1], [1, 2], [2, 3], [3, 4],
  // Index finger
  [0, 5], [5, 6], [6, 7], [7, 8],
  // Middle finger
  [5, 9], [9, 10], [10, 11], [11, 12],
  // Ring finger
  [9, 13], [13, 14], [14, 15], [15, 16],
  // Pinky
  [13, 17], [17, 18], [18, 19], [19, 20],
  // Palm base
  [0, 17]
];

export const HandSkeletonCanvas: React.FC<HandSkeletonCanvasProps> = ({
  hands,
  width,
  height,
  showSkeleton = true,
  showPoints = true,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!showSkeleton && !showPoints) return;

    hands.forEach((hand) => {
      const landmarks = hand.landmarks;
      if (!landmarks || landmarks.length < 21) return;

      // 1. Draw Skeleton Lines (Section 3.7 spec)
      if (showSkeleton) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = 1;
        ctx.shadowColor = 'rgba(255, 255, 255, 0.5)';
        ctx.shadowBlur = 3;

        CONNECTIONS.forEach(([startIdx, endIdx]) => {
          const p1 = landmarks[startIdx];
          const p2 = landmarks[endIdx];

          const x1 = p1.x * canvas.width;
          const y1 = p1.y * canvas.height;
          const x2 = p2.x * canvas.width;
          const y2 = p2.y * canvas.height;

          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        });
        ctx.restore();
      }

      // 2. Draw Joint Circles (1.5 pixel radius)
      if (showPoints) {
        landmarks.forEach((lm) => {
          const x = lm.x * canvas.width;
          const y = lm.y * canvas.height;

          ctx.save();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
          ctx.shadowColor = 'rgba(255, 255, 255, 0.6)';
          ctx.shadowBlur = 3;
          ctx.beginPath();
          ctx.arc(x, y, 1.5, 0, 2 * Math.PI);
          ctx.fill();
          ctx.restore();
        });
      }
    });
  }, [hands, width, height, showSkeleton, showPoints]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="absolute inset-0 z-20 pointer-events-none w-full h-full"
    />
  );
};
