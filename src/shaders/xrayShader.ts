export const vertexShader = `
varying vec2 vUv;
varying vec3 vPosition;

void main() {
  vUv = uv;
  vPosition = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const fragmentShader = `
uniform sampler2D tDiffuse;
uniform vec2 resolution;
uniform float time;
uniform float uMode; // 0.0 = particle, 1.0 = X-Ray

varying vec2 vUv;
varying vec3 vPosition;

// Pseudo-random noise function
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec2 uv = vUv;
  
  // Sample original video frame
  vec4 texColor = texture2D(tDiffuse, uv);
  float brightness = dot(texColor.rgb, vec3(0.299, 0.587, 0.114));

  // =========================================================
  // MODE 0: PARTICLE EFFECT
  // =========================================================
  
  // 1. Topographic Background (Contour lines)
  float bands = 14.0;
  float contourVal = fract(brightness * bands - time * 0.5);
  float contourLine = smoothstep(0.04, 0.08, contourVal) - smoothstep(0.92, 0.96, contourVal);
  vec3 contourColor = vec3(0.05, 0.3, 0.9) * 1.5 * (1.0 - contourLine);
  
  // 2. 90x90 Particle Grid Sampling
  vec2 gridSize = vec2(90.0, 90.0);
  vec2 gridCell = floor(uv * gridSize) / gridSize + (0.5 / gridSize);
  vec4 sampledCell = texture2D(tDiffuse, gridCell);
  float cellBrightness = dot(sampledCell.rgb, vec3(0.299, 0.587, 0.114));
  
  // Local coordinate inside each cell (-0.5 to 0.5)
  vec2 cellUV = fract(uv * gridSize) - vec2(0.5);
  float cellDist = length(cellUV);
  
  // Particle radius scales with video cell brightness
  float particleRadius = smoothstep(0.05, 0.8, cellBrightness) * 0.42;
  float particleShape = step(cellDist, particleRadius);
  
  // 3. Strobing Color Cycling (15 Hz)
  float phaseOffset = (gridCell.x * 12.0 + gridCell.y * 12.0) + time * 15.0;
  float cycleProgress = mod(phaseOffset, 3.0);
  
  vec3 magenta = vec3(1.0, 0.2, 0.6);
  vec3 yellow = vec3(1.0, 0.9, 0.2);
  vec3 white = vec3(1.0, 1.0, 1.0);
  
  vec3 cycleColor = mix(magenta, yellow, clamp(cycleProgress, 0.0, 1.0));
  cycleColor = mix(cycleColor, white, clamp(cycleProgress - 1.0, 0.0, 1.0));
  cycleColor = mix(cycleColor, magenta, clamp(cycleProgress - 2.0, 0.0, 1.0));
  
  // Twinkle strobing
  float strobe = 0.8 + 0.2 * sin(time * 25.0 + gridCell.x * 50.0);
  cycleColor *= strobe;
  
  // 4. Subject Glow
  vec3 subjectGlow = vec3(0.1, 0.3, 0.9) * smoothstep(0.2, 0.8, cellBrightness) * 0.6;
  
  vec3 particleFinalColor = mix(
    contourColor + subjectGlow,
    cycleColor,
    particleShape * step(0.1, cellBrightness)
  );

  // =========================================================
  // MODE 1: X-RAY EFFECT
  // =========================================================
  
  // 1. Base Volume Color (Medical X-Ray Density mapping)
  vec3 baseBlue = vec3(0.01, 0.10, 0.35); // Dense structure / bone
  vec3 darkBlue = vec3(0.08, 0.45, 0.85); // Soft tissue / background
  float faceMask = smoothstep(0.1, 0.9, brightness);
  vec3 xrayVolumeColor = mix(darkBlue, baseBlue, faceMask);
  
  // 2. Cyan Sobel Edge Detection
  vec2 texel = 1.0 / max(resolution, vec2(1.0));
  float tL = dot(texture2D(tDiffuse, uv + vec2(-texel.x, texel.y)).rgb, vec3(0.333));
  float tR = dot(texture2D(tDiffuse, uv + vec2(texel.x, texel.y)).rgb, vec3(0.333));
  float bL = dot(texture2D(tDiffuse, uv + vec2(-texel.x, -texel.y)).rgb, vec3(0.333));
  float bR = dot(texture2D(tDiffuse, uv + vec2(texel.x, -texel.y)).rgb, vec3(0.333));
  float L  = dot(texture2D(tDiffuse, uv + vec2(-texel.x, 0.0)).rgb, vec3(0.333));
  float R  = dot(texture2D(tDiffuse, uv + vec2(texel.x, 0.0)).rgb, vec3(0.333));
  float T  = dot(texture2D(tDiffuse, uv + vec2(0.0, texel.y)).rgb, vec3(0.333));
  float B  = dot(texture2D(tDiffuse, uv + vec2(0.0, -texel.y)).rgb, vec3(0.333));
  
  float edgeX = (tR + 2.0 * R + bR) - (tL + 2.0 * L + bL);
  float edgeY = (tL + 2.0 * T + tR) - (bL + 2.0 * B + bR);
  float edgeMag = sqrt(edgeX * edgeX + edgeY * edgeY) * 2.0;
  vec3 cyanEdges = vec3(0.0, 0.95, 1.0) * edgeMag;
  
  // 3. Film Grain Noise
  float grain = (hash(uv * (time * 100.0)) - 0.5) * 0.1;
  
  // 4. Subtle Scanlines
  float scanline = sin(uv.y * resolution.y * 1.5) * 0.05;
  
  vec3 xrayFinalColor = xrayVolumeColor + cyanEdges + vec3(grain) - vec3(scanline);

  // =========================================================
  // BLEND MODES
  // =========================================================
  float modeFactor = clamp(uMode, 0.0, 1.0);
  vec3 finalColor = mix(particleFinalColor, xrayFinalColor, modeFactor);
  
  gl_FragColor = vec4(finalColor, 0.95);
}
`;
