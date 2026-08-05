import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Point, EffectMode } from '../types';
import { vertexShader, fragmentShader } from '../shaders/xrayShader';

interface XRayWindowProps {
  pointsRef: React.MutableRefObject<Point[]>;
  videoTexture: THREE.VideoTexture | null;
  videoWidth: number;
  videoHeight: number;
  effectMode: EffectMode;
}

export const XRayWindow: React.FC<XRayWindowProps> = ({
  pointsRef,
  videoTexture,
  videoWidth,
  videoHeight,
  effectMode,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Refs for WebGL resources
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.OrthographicCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);
  const geometryRef = useRef<THREE.PlaneGeometry | null>(null);
  const currentUModeRef = useRef<number>(0);

  // Default fallback video texture if videoTexture is loading/null
  const dummyTextureRef = useRef<THREE.DataTexture | null>(null);

  // Initialize Three.js scene
  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth || 1280;
    const height = containerRef.current.clientHeight || 720;

    // 1. Create Scene & Orthographic Camera
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 1;
    cameraRef.current = camera;

    // 2. Renderer
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    rendererRef.current = renderer;

    // Create 1x1 black fallback texture
    const data = new Uint8Array([0, 20, 40, 255]);
    const dummyTexture = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
    dummyTexture.needsUpdate = true;
    dummyTextureRef.current = dummyTexture;

    // 3. Subdivided 32x32 Plane Geometry
    const gridCols = 32;
    const gridRows = 32;
    const geometry = new THREE.PlaneGeometry(2, 2, gridCols, gridRows);
    geometryRef.current = geometry;

    // 4. Shader Material
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        tDiffuse: { value: videoTexture || dummyTexture },
        resolution: { value: new THREE.Vector2(videoWidth || 1280, videoHeight || 720) },
        time: { value: 0 },
        uMode: { value: 0.0 }, // 0.0 particle, 1.0 xray
      },
      transparent: true,
      side: THREE.DoubleSide,
    });
    materialRef.current = material;

    // 5. Mesh
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    // Resize Handler
    const handleResize = () => {
      if (!containerRef.current || !rendererRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      rendererRef.current.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    // Animation Loop
    let animationFrameId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      const elapsedTime = clock.getElapsedTime();

      // Update shader uniforms
      if (materialRef.current) {
        materialRef.current.uniforms.time.value = elapsedTime;

        // Smoothly interpolate uMode towards target (0 for particle, 1 for xray)
        const targetUMode = effectMode === 'xray' ? 1.0 : 0.0;
        currentUModeRef.current += (targetUMode - currentUModeRef.current) * 0.15;
        materialRef.current.uniforms.uMode.value = currentUModeRef.current;

        if (videoTexture) {
          materialRef.current.uniforms.tDiffuse.value = videoTexture;
        }

        if (videoWidth && videoHeight) {
          materialRef.current.uniforms.resolution.value.set(videoWidth, videoHeight);
        }
      }

      // Update Geometry Deformation based on pointsRef
      const pts = pointsRef.current;
      if (pts && pts.length === 4 && geometryRef.current) {
        const posAttr = geometryRef.current.attributes.position;
        const uvAttr = geometryRef.current.attributes.uv;

        const P00 = pts[0]; // top-left
        const P10 = pts[1]; // top-right
        const P01 = pts[2]; // bottom-left
        const P11 = pts[3]; // bottom-right

        const cols = gridCols;
        const rows = gridRows;

        let index = 0;
        for (let r = 0; r <= rows; r++) {
          const v_norm = r / rows; // 0 (top) to 1 (bottom) in standard plane

          for (let c = 0; c <= cols; c++) {
            const u_norm = c / cols; // 0 (left) to 1 (right)

            // Bilinear Interpolation of Screen Corner Coordinates (0..1 range)
            // Top edge blend: (1-u)*P00 + u*P10
            const topX = (1 - u_norm) * P00.x + u_norm * P10.x;
            const topY = (1 - u_norm) * P00.y + u_norm * P10.y;

            // Bottom edge blend: (1-u)*P01 + u*P11
            const botX = (1 - u_norm) * P01.x + u_norm * P11.x;
            const botY = (1 - u_norm) * P01.y + u_norm * P11.y;

            // Final screen coordinate
            const screenX = (1 - v_norm) * topX + v_norm * botX;
            const screenY = (1 - v_norm) * topY + v_norm * botY;

            // Convert Screen normalized coords (0..1) to WebGL Clip Space (-1..1)
            // Note: Camera feed is mirrored horizontally, so screenX 0 is left, 1 is right
            const glX = (screenX - 0.5) * 2.0;
            const glY = (0.5 - screenY) * 2.0;

            posAttr.setXYZ(index, glX, glY, 0);

            // Bilinear UV interpolation for video sampling
            // In Three.js UV space, u: 0..1, v: 0..1 (0 at bottom, 1 at top)
            uvAttr.setXY(index, screenX, 1.0 - screenY);

            index++;
          }
        }

        posAttr.needsUpdate = true;
        uvAttr.needsUpdate = true;
      }

      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
    };

    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      geometry.dispose();
      material.dispose();
      if (dummyTextureRef.current) dummyTextureRef.current.dispose();
    };
  }, []);

  // Update texture uniform when videoTexture changes
  useEffect(() => {
    if (materialRef.current && videoTexture) {
      materialRef.current.uniforms.tDiffuse.value = videoTexture;
    }
  }, [videoTexture]);

  return (
    <div ref={containerRef} className="absolute inset-0 z-10 pointer-events-none">
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
};
