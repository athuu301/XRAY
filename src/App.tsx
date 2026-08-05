import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { Point, EffectMode, HandData } from './types';
import { XRayWindow } from './components/XRayWindow';
import { HandSkeletonCanvas } from './components/HandSkeletonCanvas';
import { MinimalOverlay } from './components/MinimalOverlay';

export const App: React.FC = () => {
  // Video & Container Refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // State
  const [videoTexture, setVideoTexture] = useState<THREE.VideoTexture | null>(null);
  const [videoDimensions, setVideoDimensions] = useState<{ width: number; height: number }>({
    width: 1280,
    height: 720,
  });
  const [containerStyle, setContainerStyle] = useState<{ width: string; height: string }>({
    width: '100%',
    height: '100%',
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isCameraActive, setIsCameraActive] = useState<boolean>(true);
  const [handsData, setHandsData] = useState<HandData[]>([]);
  const [effectMode, setEffectMode] = useState<EffectMode>('particle');

  // Mutable Refs for 60fps rendering loop
  const pointsRef = useRef<Point[]>([
    { x: 0.2, y: 0.2 },
    { x: 0.8, y: 0.2 },
    { x: 0.2, y: 0.8 },
    { x: 0.8, y: 0.8 },
  ]);
  const [pointsState, setPointsState] = useState<Point[]>(pointsRef.current);

  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const requestRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef<number>(-1);

  // 1. Maintain video 16:9 aspect ratio responsive scaling
  useEffect(() => {
    const handleResize = () => {
      const videoAspect = videoDimensions.width / videoDimensions.height;
      const windowAspect = window.innerWidth / window.innerHeight;

      if (windowAspect > videoAspect) {
        setContainerStyle({
          width: `${window.innerHeight * videoAspect}px`,
          height: '100%',
        });
      } else {
        setContainerStyle({
          width: '100%',
          height: `${window.innerWidth / videoAspect}px`,
        });
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [videoDimensions]);

  // 2. Initialize MediaPipe & Camera Stream
  useEffect(() => {
    let isSubscribed = true;

    const initializeMediaPipeAndCamera = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.34/wasm'
        );

        if (!isSubscribed) return;

        const landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: 2,
        });

        if (!isSubscribed) return;
        landmarkerRef.current = landmarker;

        // Webcam stream
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          try {
            const stream = await navigator.mediaDevices.getUserMedia({
              video: {
                width: { ideal: 1280 },
                height: { ideal: 720 },
                facingMode: 'user',
              },
            });

            if (videoRef.current && isSubscribed) {
              videoRef.current.srcObject = stream;
              videoRef.current.onloadedmetadata = () => {
                if (videoRef.current) {
                  videoRef.current.play();
                  const vw = videoRef.current.videoWidth || 1280;
                  const vh = videoRef.current.videoHeight || 720;
                  setVideoDimensions({ width: vw, height: vh });

                  const texture = new THREE.VideoTexture(videoRef.current);
                  texture.minFilter = THREE.LinearFilter;
                  texture.magFilter = THREE.LinearFilter;
                  texture.format = THREE.RGBAFormat;
                  setVideoTexture(texture);

                  setIsLoading(false);
                  setIsCameraActive(true);
                }
              };
            }
          } catch (camErr) {
            console.warn('Camera access fallback to simulated animation:', camErr);
            setIsCameraActive(false);
            setIsLoading(false);
          }
        } else {
          setIsCameraActive(false);
          setIsLoading(false);
        }
      } catch (err) {
        console.error('Failed to initialize MediaPipe:', err);
        setIsCameraActive(false);
        setIsLoading(false);
      }
    };

    initializeMediaPipeAndCamera();

    return () => {
      isSubscribed = false;
      if (landmarkerRef.current) {
        landmarkerRef.current.close();
      }
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  // 3. MediaPipe Continuous Detection Loop
  const detectHands = useCallback(() => {
    if (!videoRef.current || !landmarkerRef.current || !isCameraActive) return;

    const video = videoRef.current;

    if (video.readyState >= 2 && video.currentTime !== lastVideoTimeRef.current) {
      lastVideoTimeRef.current = video.currentTime;
      const startTimeMs = performance.now();

      const results = landmarkerRef.current.detectForVideo(video, startTimeMs);

      if (results && results.landmarks && results.landmarks.length > 0) {
        const detectedHands: HandData[] = results.landmarks.map((lmList, idx) => {
          const handednessCategory = results.handednesses?.[idx]?.[0]?.categoryName || (idx === 0 ? 'Left' : 'Right');
          return {
            landmarks: lmList,
            handedness: handednessCategory as 'Left' | 'Right',
          };
        });

        setHandsData(detectedHands);

        // Sort hands by X position
        const sortedHands = [...detectedHands].sort((a, b) => a.landmarks[0].x - b.landmarks[0].x);

        let pinchingLeft = false;
        let pinchingRight = false;
        const pinchThreshold = 0.20; // 0.20 normalized distance threshold

        if (sortedHands.length >= 1) {
          const h1 = sortedHands[0].landmarks;
          const dx = h1[8].x - h1[4].x;
          const dy = h1[8].y - h1[4].y;
          pinchingLeft = Math.sqrt(dx * dx + dy * dy) < pinchThreshold;
        }

        if (sortedHands.length >= 2) {
          const h2 = sortedHands[1].landmarks;
          const dx = h2[8].x - h2[4].x;
          const dy = h2[8].y - h2[4].y;
          pinchingRight = Math.sqrt(dx * dx + dy * dy) < pinchThreshold;
        }

        const isDualPinch = pinchingLeft && pinchingRight;
        const currentMode: EffectMode = isDualPinch ? 'xray' : 'particle';
        setEffectMode(currentMode);

        let newPoints: Point[] = [];

        if (currentMode === 'xray' || isDualPinch) {
          // X-RAY MODE: 15% screen height horizontal strip between pinch centers
          let p1Center = { x: 0.3, y: 0.5 };
          let p2Center = { x: 0.7, y: 0.5 };

          if (sortedHands.length >= 2) {
            const h1 = sortedHands[0].landmarks;
            const h2 = sortedHands[1].landmarks;
            p1Center = { x: (h1[8].x + h1[4].x) / 2, y: (h1[8].y + h1[4].y) / 2 };
            p2Center = { x: (h2[8].x + h2[4].x) / 2, y: (h2[8].y + h2[4].y) / 2 };
          }

          const leftC = p1Center.x < p2Center.x ? p1Center : p2Center;
          const rightC = p1Center.x < p2Center.x ? p2Center : p1Center;
          const halfHeight = 0.075; // 7.5% up and down

          newPoints = [
            { x: leftC.x, y: Math.max(0.02, leftC.y - halfHeight) },
            { x: rightC.x, y: Math.max(0.02, rightC.y - halfHeight) },
            { x: leftC.x, y: Math.min(0.98, leftC.y + halfHeight) },
            { x: rightC.x, y: Math.min(0.98, rightC.y + halfHeight) },
          ];
        } else {
          // PARTICLE MODE: Index & Thumb corners
          if (sortedHands.length >= 2) {
            const h1 = sortedHands[0].landmarks;
            const h2 = sortedHands[1].landmarks;

            newPoints = [
              { x: h1[8].x, y: h1[8].y }, // Top-Left: Index finger top
              { x: h2[8].x, y: h2[8].y }, // Top-Right: Other index finger top
              { x: h1[4].x, y: h1[4].y }, // Bottom-Left: Thumb bottom
              { x: h2[4].x, y: h2[4].y }, // Bottom-Right: Other thumb bottom
            ];
          } else if (sortedHands.length === 1) {
            const h1 = sortedHands[0].landmarks;
            const idxTip = h1[8];
            const thumbTip = h1[4];
            const dx = Math.abs(idxTip.x - thumbTip.x) * 1.5;

            newPoints = [
              { x: Math.max(0.05, idxTip.x - dx), y: idxTip.y },
              { x: Math.min(0.95, idxTip.x + dx), y: idxTip.y },
              { x: Math.max(0.05, thumbTip.x - dx), y: thumbTip.y },
              { x: Math.min(0.95, thumbTip.x + dx), y: thumbTip.y },
            ];
          }
        }

        if (newPoints.length === 4) {
          pointsRef.current = newPoints;
          setPointsState(newPoints);
        }
      } else {
        setHandsData([]);
      }
    }

    requestRef.current = requestAnimationFrame(detectHands);
  }, [isCameraActive]);

  useEffect(() => {
    if (isCameraActive && !isLoading) {
      requestRef.current = requestAnimationFrame(detectHands);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isCameraActive, isLoading, detectHands]);

  // Offline Simulation Animation Loop
  useEffect(() => {
    if (isCameraActive || isLoading) return;

    let animId: number;
    let t = 0;

    const animateSim = () => {
      animId = requestAnimationFrame(animateSim);
      t += 0.015;

      const cx1 = 0.35 + Math.sin(t * 0.8) * 0.1;
      const cy1 = 0.35 + Math.cos(t * 0.9) * 0.1;
      const cx2 = 0.65 + Math.cos(t * 0.7) * 0.1;
      const cy2 = 0.35 + Math.sin(t * 1.1) * 0.1;

      const pts: Point[] = [
        { x: cx1 - 0.1, y: cy1 - 0.1 },
        { x: cx2 + 0.1, y: cy2 - 0.1 },
        { x: cx1 - 0.1, y: cy1 + 0.15 },
        { x: cx2 + 0.1, y: cy2 + 0.15 },
      ];

      pointsRef.current = pts;
      setPointsState(pts);
    };

    animateSim();
    return () => cancelAnimationFrame(animId);
  }, [isCameraActive, isLoading]);

  return (
    <div className="w-screen h-screen bg-black flex items-center justify-center overflow-hidden font-mono select-none">
      
      {/* 1. RELATIVE CONTAINER (Calculated Aspect Ratio) */}
      <div
        ref={containerRef}
        style={containerStyle}
        className="relative bg-black overflow-hidden flex items-center justify-center"
      >
        {/* 2. HIDDEN VIDEO ELEMENT */}
        <video
          ref={videoRef}
          playsInline
          muted
          className="absolute opacity-0 pointer-events-none -z-50 w-full h-full object-cover"
        />

        {/* 3. BACKGROUND VIDEO LAYER (Mirrored) */}
        {isCameraActive && (
          <video
            ref={(el) => {
              if (el && videoRef.current && el.srcObject !== videoRef.current.srcObject) {
                el.srcObject = videoRef.current.srcObject;
                el.play().catch(() => {});
              }
            }}
            playsInline
            muted
            className="absolute inset-0 w-full h-full object-cover transform scale-x-[-1] z-0 opacity-100"
          />
        )}

        {/* 4. THREE.JS CANVAS LAYER (z-10) */}
        <XRayWindow
          pointsRef={pointsRef}
          videoTexture={videoTexture}
          videoWidth={videoDimensions.width}
          videoHeight={videoDimensions.height}
          effectMode={effectMode}
        />

        {/* 5. 2D CANVAS LANDMARK LAYER (z-20) */}
        <HandSkeletonCanvas
          hands={handsData}
          width={videoDimensions.width}
          height={videoDimensions.height}
          showSkeleton={true}
          showPoints={true}
          pinchSensitivity={0.20}
        />

        {/* 6. SVG OVERLAY & GREEN MARKER DIVS (z-20) */}
        <MinimalOverlay points={pointsState} effectMode={effectMode} />

        {/* 7. LOADING OVERLAY (z-30) */}
        {isLoading && (
          <div className="absolute inset-0 z-30 bg-black flex items-center justify-center">
            <span className="text-white text-lg md:text-xl font-mono tracking-wider font-normal">
              Loading AI Models & Camera...
            </span>
          </div>
        )}
      </div>

    </div>
  );
};

export default App;
