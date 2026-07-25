"use client";

import { useEffect, useRef, useState } from "react";

const BASE_SCALE = 1.08;
const MAX_SCALE = 1.5;

const vertexShader = `#version 300 es
precision highp float;

void main() {
  vec2 position = vec2(
    (gl_VertexID == 1) ? 3.0 : -1.0,
    (gl_VertexID == 2) ? 3.0 : -1.0
  );
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const fragmentShader = `#version 300 es
precision highp float;

uniform vec2 uResolution;
uniform vec2 uPointer;
uniform vec2 uCenter;
uniform vec2 uIsland;
uniform vec2 uIsland2;
uniform vec2 uIsland3;
uniform float uTime;
uniform float uAgitation;
uniform vec2 uVelocity;
uniform float uIslandEnergy;
uniform float uIslandEnergy2;
uniform float uIslandEnergy3;
uniform float uPulse;
uniform float uScale;
uniform float uIterations;
uniform float uHasHistory;
uniform sampler2D uPrevious;

out vec4 outColor;

const float PI = 3.141592653589793;
const float TAU = 6.283185307179586;
const int MAX_ITERATIONS = 360;

vec2 complexSquare(vec2 z) {
  return vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y);
}

vec2 complexMultiply(vec2 a, vec2 b) {
  return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x);
}

mat2 rotate2d(float angle) {
  float s = sin(angle);
  float c = cos(angle);
  return mat2(c, -s, s, c);
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec3 spectrum(float phase) {
  vec3 base = 0.5 + 0.5 * cos(TAU * (phase + vec3(0.02, 0.31, 0.61)));
  vec3 electric = pow(base, vec3(1.25)) * vec3(1.22, 1.08, 1.35);
  return electric;
}

bool insideMainBody(vec2 c) {
  float x = c.x;
  float y = c.y;
  float y2 = y * y;
  float q = (x - 0.25) * (x - 0.25) + y2;
  bool cardioid = q * (q + (x - 0.25)) <= 0.25 * y2;
  bool bulb = (x + 1.0) * (x + 1.0) + y2 <= 0.0625;
  return cardioid || bulb;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec2 p = (2.0 * gl_FragCoord.xy - uResolution) / uResolution.y;
  vec2 m = (2.0 * (uPointer * uResolution) - uResolution) / uResolution.y;
  vec2 islandPoint = (2.0 * (uIsland * uResolution) - uResolution) / uResolution.y;
  vec2 islandPoint2 = (2.0 * (uIsland2 * uResolution) - uResolution) / uResolution.y;
  vec2 islandPoint3 = (2.0 * (uIsland3 * uResolution) - uResolution) / uResolution.y;

  vec2 delta = p - m;
  float distanceToPointer = length(delta);
  float distanceToIsland = length(p - islandPoint);
  float distanceToIsland2 = length(p - islandPoint2);
  float distanceToIsland3 = length(p - islandPoint3);
  float calmRadius = mix(0.46, 0.19, uAgitation);
  float calm = 1.0 - smoothstep(calmRadius * 0.54, calmRadius, distanceToPointer);
  float islandRadius = mix(0.13, 0.19, uIslandEnergy);
  float islandRadius2 = mix(0.115, 0.175, uIslandEnergy2);
  float islandRadius3 = mix(0.12, 0.18, uIslandEnergy3);
  float islandCalm = 1.0 - smoothstep(islandRadius * 0.46, islandRadius, distanceToIsland);
  float islandCalm2 = 1.0 - smoothstep(islandRadius2 * 0.46, islandRadius2, distanceToIsland2);
  float islandCalm3 = 1.0 - smoothstep(islandRadius3 * 0.46, islandRadius3, distanceToIsland3);
  float islandReveal = pow(clamp(1.0 - uAgitation, 0.0, 1.0), 2.35);
  float islandProtection = mix(0.06, 1.0, islandReveal);
  calm = max(calm, islandCalm * mix(0.84, 1.0, uIslandEnergy) * islandProtection);
  calm = max(calm, islandCalm2 * mix(0.82, 1.0, uIslandEnergy2) * islandProtection);
  calm = max(calm, islandCalm3 * mix(0.83, 1.0, uIslandEnergy3) * islandProtection);

  float turbulence = (1.0 - calm) * uAgitation;
  float pointerAngle = atan(delta.y, delta.x);
  float spiral = turbulence * (
    1.26 * sin(distanceToPointer * 7.0 - uTime * 1.8) +
    0.43 * sin(pointerAngle * 5.0 + uTime * 1.15) +
    0.28 * sin((p.x - p.y) * 13.0 + uTime * 2.1)
  );
  delta = rotate2d(spiral) * delta;
  delta *= 1.0 + turbulence * (
    0.24 * sin(pointerAngle * 7.0 - uTime * 2.4) +
    0.1 * sin(distanceToPointer * 31.0)
  );
  p = m + delta;

  float tearBand = floor((p.y + 1.6) * 17.0) / 17.0;
  p.x += turbulence * (
    0.13 * sin(tearBand * 39.0 + uTime * 4.2) +
    uVelocity.x * 0.19
  );
  p.y += turbulence * uVelocity.y * 0.12;
  p += turbulence * 0.19 * vec2(
    sin(p.y * 8.0 + uTime * 2.7 + sin(p.x * 4.0)),
    cos(p.x * 9.0 - uTime * 2.3 + sin(p.y * 5.0))
  );

  vec2 c = uCenter + p * uScale;

  vec2 z = vec2(0.0);
  vec2 dz = vec2(0.0);
  float smoothIteration = 0.0;
  float orbitTrap = 100.0;
  float axisTrap = 100.0;
  bool escaped = false;

  if (!insideMainBody(c)) {
    for (int i = 0; i < MAX_ITERATIONS; i++) {
      if (float(i) >= uIterations) break;

      dz = 2.0 * complexMultiply(z, dz) + vec2(1.0, 0.0);
      z = complexSquare(z) + c;

      orbitTrap = min(orbitTrap, abs(length(z - vec2(-0.15, 0.0)) - 0.72));
      axisTrap = min(axisTrap, min(abs(z.x), abs(z.y)));

      float radiusSquared = dot(z, z);
      if (radiusSquared > 256.0) {
        float logLength = log(length(z));
        smoothIteration = float(i) + 1.0 - log2(max(logLength, 0.0001));
        escaped = true;
        break;
      }
    }
  }

  vec3 color = vec3(0.0006, 0.0008, 0.0015);

  if (escaped) {
    float radiusSquared = max(dot(z, z), 1.0001);
    float derivativeLength = max(length(dz), 0.0001);
    float distanceEstimate = 0.5 * log(radiusSquared) * sqrt(radiusSquared) / derivativeLength;
    float unitsPerPixel = max(2.0 * uScale / uResolution.y, 1e-30);
    float distanceInPixels = distanceEstimate / unitsPerPixel;
    float boundary = exp(-distanceInPixels / 5.2);
    float lateEscape = clamp(smoothIteration / uIterations, 0.0, 1.0);
    float density = pow(lateEscape, 0.42);

    float phase = smoothIteration * 0.037 + uTime * (0.018 + 0.085 * uAgitation);
    phase += turbulence * sin(distanceToPointer * 34.0 - uTime * 2.4) * 0.18;
    vec3 wild = spectrum(phase);

    float goldBand = 0.5 + 0.5 * sin(smoothIteration * 0.52 - uTime * 0.42);
    vec3 gold = vec3(1.55, 0.47, 0.025) * pow(goldBand, 5.0);
    float blueBand = 0.5 + 0.5 * sin(smoothIteration * 0.29 + 2.2);
    vec3 blue = vec3(0.015, 0.24, 1.65) * pow(blueBand, 3.0);

    float orbitFilament = exp(-orbitTrap * mix(25.0, 52.0, uAgitation));
    float axisFilament = exp(-axisTrap * 38.0);
    float interference = 0.58 + 0.42 * sin(
      smoothIteration * mix(1.05, 2.65, uAgitation) +
      distanceToPointer * 31.0 - uTime * 2.1
    );

    color = wild * density * (0.10 + boundary * mix(2.3, 4.8, uAgitation));
    color += gold * (boundary * 1.8 + orbitFilament * mix(0.16, 0.82, uAgitation));
    color += blue * (boundary * 1.15 + axisFilament * mix(0.18, 0.68, uAgitation));
    color *= mix(1.0, 0.58 + 1.22 * interference, uAgitation * 0.72);
    color += vec3(1.55, 1.72, 1.92) * pow(boundary, 5.0) * mix(0.95, 2.2, uAgitation);

    float angularShard = pow(
      0.5 + 0.5 * sin(pointerAngle * 19.0 + smoothIteration * 0.23 - uTime * 4.1),
      8.0
    );
    float stormMist = 0.5 + 0.5 * sin(
      p.x * 15.0 - p.y * 11.0 + smoothIteration * 0.17 + uTime * 2.6
    );
    color += spectrum(phase + distanceToPointer * 0.29) * turbulence * (
      0.045 + 0.34 * angularShard + 0.16 * stormMist * orbitFilament
    );

    vec3 quiet = vec3(0.001, 0.0035, 0.0045);
    quiet += vec3(0.16, 0.48, 0.61) * boundary * 1.55;
    quiet += vec3(1.0, 0.54, 0.13) * pow(boundary, 4.0) * 0.75;
    quiet += vec3(0.72, 0.84, 0.86) * axisFilament * 0.18;
    color = mix(color, quiet, calm * 0.94);
  } else {
    float innerSpiral = pow(
      0.5 + 0.5 * sin(pointerAngle * 9.0 + distanceToPointer * 33.0 - uTime * 3.4),
      12.0
    );
    float innerVeil = 0.5 + 0.5 * sin(p.x * 16.0 + p.y * 19.0 + uTime * 1.7);
    color += spectrum(pointerAngle / TAU + uTime * 0.027) * turbulence * (
      0.012 + innerSpiral * 0.21 + innerVeil * 0.018
    );
  }

  float lensEdge = exp(-abs(distanceToPointer - calmRadius) * 105.0);
  float ringField = max(0.0, 1.0 - abs(sin(distanceToPointer * 71.0)) * 30.0);
  ringField *= calm * (0.08 + 0.34 * (1.0 - uAgitation));
  float crosshair = max(
    1.0 - smoothstep(0.0, 0.0021, abs(delta.x)),
    1.0 - smoothstep(0.0, 0.0021, abs(delta.y))
  ) * calm;

  color += vec3(0.04, 0.36, 0.63) * ringField;
  color += vec3(1.1, 0.49, 0.09) * lensEdge * (0.08 + 0.24 * uAgitation);
  color += vec3(0.84, 0.68, 0.36) * crosshair * (0.08 + 0.22 * (1.0 - uAgitation));

  float islandCore = 1.0 - smoothstep(islandRadius * 0.26, islandRadius * 0.66, distanceToIsland);
  float islandEdge = exp(-abs(distanceToIsland - islandRadius * 0.67) * 86.0);
  float islandOrbit = exp(-abs(distanceToIsland - islandRadius) * 58.0);
  float islandWave = 0.5 + 0.5 * sin(
    (uv.y - uIsland.y) * uResolution.y * 0.23 +
    uTime * 10.0 + uVelocity.x * 24.0
  );
  float islandFragment = smoothstep(0.64, 0.93, islandWave) * uAgitation;
  float islandSignal = islandReveal + islandFragment * 0.16;
  color = mix(
    color,
    vec3(0.0004, 0.0012, 0.0028),
    islandCore * mix(0.74, 0.9, uIslandEnergy) * islandReveal
  );
  color += vec3(0.3, 0.78, 1.28) * islandEdge * (0.18 + uIslandEnergy * 0.38) * islandSignal;
  color += vec3(1.22, 0.5, 0.08) * islandOrbit * (0.08 + uIslandEnergy * 0.28) * islandSignal;

  float islandCore2 = 1.0 - smoothstep(islandRadius2 * 0.26, islandRadius2 * 0.66, distanceToIsland2);
  float islandEdge2 = exp(-abs(distanceToIsland2 - islandRadius2 * 0.67) * 92.0);
  float islandOrbit2 = exp(-abs(distanceToIsland2 - islandRadius2) * 62.0);
  float islandWave2 = 0.5 + 0.5 * sin(
    (uv.x - uIsland2.x) * uResolution.x * 0.21 -
    uTime * 8.5 + uVelocity.y * 27.0
  );
  float islandFragment2 = smoothstep(0.64, 0.93, islandWave2) * uAgitation;
  float islandSignal2 = islandReveal + islandFragment2 * 0.16;
  color = mix(
    color,
    vec3(0.0018, 0.0008, 0.0018),
    islandCore2 * mix(0.72, 0.88, uIslandEnergy2) * islandReveal
  );
  color += vec3(1.28, 0.46, 0.08) * islandEdge2 * (0.17 + uIslandEnergy2 * 0.36) * islandSignal2;
  color += vec3(0.22, 0.8, 1.34) * islandOrbit2 * (0.08 + uIslandEnergy2 * 0.27) * islandSignal2;

  if (uHasHistory > 0.5) {
    vec2 flow = 0.0058 * uAgitation * vec2(
      sin(uv.y * 18.0 + uTime),
      cos(uv.x * 15.0 - uTime * 0.7)
    );
    vec2 chromaDrift = uVelocity * (0.002 + 0.017 * uAgitation);
    vec3 previous = vec3(
      texture(uPrevious, clamp(uv + flow + chromaDrift * 1.35, 0.001, 0.999)).r,
      texture(uPrevious, clamp(uv + flow - chromaDrift * 0.15, 0.001, 0.999)).g,
      texture(uPrevious, clamp(uv + flow - chromaDrift * 1.2, 0.001, 0.999)).b
    );
    float memory = mix(0.025, 0.91, pow(uAgitation, 0.72)) * (1.0 - calm * 0.86);
    color = max(color, previous * memory);
    color += abs(previous - previous.gbr) * uAgitation * 0.12;
  }

  float pulseRing = exp(-abs(distanceToPointer - (0.05 + (1.0 - uPulse) * 0.76)) * 48.0);
  color += vec3(1.65, 1.72, 1.9) * pulseRing * uPulse;
  color = mix(color, vec3(1.18) - color * 0.2, uPulse * calm * 0.2);

  float vignette = 1.0 - 0.18 * dot(uv - 0.5, uv - 0.5);
  color *= vignette;
  color += (hash21(gl_FragCoord.xy + floor(uTime * 12.0)) - 0.5) / 255.0;
  color = vec3(1.0) - exp(-color * 1.32);
  color = pow(max(color, 0.0), vec3(0.82));

  outColor = vec4(color, 1.0);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Unable to create shader");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader) ?? "Unknown shader error";
    gl.deleteShader(shader);
    throw new Error(message);
  }
  return shader;
}

function createProgram(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  if (!program) throw new Error("Unable to create WebGL program");

  const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexShader);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentShader);
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program) ?? "Unknown program error";
    gl.deleteProgram(program);
    throw new Error(message);
  }

  return program;
}

type RenderTarget = {
  framebuffer: WebGLFramebuffer;
  texture: WebGLTexture;
};

function createRenderTarget(gl: WebGL2RenderingContext, width: number, height: number): RenderTarget {
  const texture = gl.createTexture();
  const framebuffer = gl.createFramebuffer();
  if (!texture || !framebuffer) throw new Error("Unable to create render target");

  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);

  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
    gl.deleteFramebuffer(framebuffer);
    gl.deleteTexture(texture);
    throw new Error("Incomplete render target");
  }

  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { framebuffer, texture };
}

export default function FractalField() {
  const experienceRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const islandRef = useRef<HTMLAnchorElement>(null);
  const islandSurfaceRef = useRef<HTMLSpanElement>(null);
  const islandNameRef = useRef<HTMLSpanElement>(null);
  const islandCyanRef = useRef<HTMLSpanElement>(null);
  const islandOrangeRef = useRef<HTMLSpanElement>(null);
  const spaceshipRef = useRef<HTMLAnchorElement>(null);
  const spaceshipSurfaceRef = useRef<HTMLSpanElement>(null);
  const spaceshipNameRef = useRef<HTMLSpanElement>(null);
  const spaceshipCyanRef = useRef<HTMLSpanElement>(null);
  const spaceshipOrangeRef = useRef<HTMLSpanElement>(null);
  const lifeRef = useRef<HTMLAnchorElement>(null);
  const lifeSurfaceRef = useRef<HTMLSpanElement>(null);
  const lifeNameRef = useRef<HTMLSpanElement>(null);
  const lifeCyanRef = useRef<HTMLSpanElement>(null);
  const lifeOrangeRef = useRef<HTMLSpanElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const pausedRef = useRef(false);
  const islandActiveRef = useRef(false);
  const spaceshipActiveRef = useRef(false);
  const lifeActiveRef = useRef(false);
  const [paused, setPaused] = useState(false);
  const [hint, setHint] = useState("move softly · the hidden opens");

  useEffect(() => {
    const canvas = canvasRef.current;
    const experience = experienceRef.current;
    if (!canvas || !experience) return;

    const gl = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      preserveDrawingBuffer: false,
      powerPreference: "high-performance",
    });

    if (!gl) {
      canvas.parentElement?.setAttribute("data-fallback", "true");
      return;
    }

    const precisionBits = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)?.precision ?? 23;
    const maxReliableZoom = Math.min(20_000, Math.max(4_096, 2 ** Math.max(12, precisionBits - 10)));
    const minScale = BASE_SCALE / maxReliableZoom;

    let program: WebGLProgram;
    let vao: WebGLVertexArrayObject | null;
    let targets: RenderTarget[] = [];
    let readIndex = 0;
    let frame = 0;
    let animationFrame = 0;
    let previousTime = performance.now();
    const startedAt = previousTime;
    let frozenTime = 0;
    let contextLost = false;
    let visible = document.visibilityState === "visible";
    let hasPointer = false;
    let stormState = false;
    let lastPointerEvent = previousTime;
    let lastPointerX = window.innerWidth * 0.38;
    let lastPointerY = window.innerHeight * 0.5;
    let targetX = 0.38;
    let targetY = 0.5;
    let pointerX = targetX;
    let pointerY = targetY;
    let agitation = 0;
    let agitationKick = 0;
    let velocityX = 0;
    let velocityY = 0;
    let pulse = 0;
    let scale = BASE_SCALE;
    let targetScale = BASE_SCALE;
    let centerX = -0.48;
    let centerY = 0;
    let anchorQX = 0;
    let anchorQY = 0;
    let anchorCX = centerX;
    let anchorCY = centerY;
    let islandX = 0.62;
    let islandY = 0.44;
    let island2X = 0.24;
    let island2Y = 0.68;
    let island3X = 0.79;
    let island3Y = 0.28;
    let islandEnergy = 0;
    let islandEnergy2 = 0;
    let islandEnergy3 = 0;
    let reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const activeTouches = new Map<number, { x: number; y: number }>();
    let pinchStartDistance = 0;
    let pinchStartScale = BASE_SCALE;

    const uniforms: Record<string, WebGLUniformLocation | null> = {};

    const deleteTargets = () => {
      targets.forEach(({ framebuffer, texture }) => {
        gl.deleteFramebuffer(framebuffer);
        gl.deleteTexture(texture);
      });
      targets = [];
    };

    const resize = () => {
      const width = Math.max(1, canvas.clientWidth);
      const height = Math.max(1, canvas.clientHeight);
      const pixelBudget = 1_900_000;
      const ratio = Math.min(
        window.devicePixelRatio || 1,
        1.5,
        Math.sqrt(pixelBudget / (width * height)),
      );
      const nextWidth = Math.max(1, Math.round(width * ratio));
      const nextHeight = Math.max(1, Math.round(height * ratio));

      if (canvas.width === nextWidth && canvas.height === nextHeight && targets.length === 2) return;
      canvas.width = nextWidth;
      canvas.height = nextHeight;
      deleteTargets();
      targets = [
        createRenderTarget(gl, nextWidth, nextHeight),
        createRenderTarget(gl, nextWidth, nextHeight),
      ];
      readIndex = 0;
      frame = 0;
      gl.viewport(0, 0, nextWidth, nextHeight);
      targets.forEach(({ framebuffer }) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
        gl.clearColor(0, 0, 0, 1);
        gl.clear(gl.COLOR_BUFFER_BIT);
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };

    const initialize = () => {
      program = createProgram(gl);
      vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.useProgram(program);
      [
        "uResolution",
        "uPointer",
        "uCenter",
        "uIsland",
        "uIsland2",
        "uIsland3",
        "uTime",
        "uAgitation",
        "uVelocity",
        "uIslandEnergy",
        "uIslandEnergy2",
        "uIslandEnergy3",
        "uPulse",
        "uScale",
        "uIterations",
        "uHasHistory",
        "uPrevious",
      ].forEach((name) => {
        uniforms[name] = gl.getUniformLocation(program, name);
      });
      gl.uniform1i(uniforms.uPrevious, 0);
      resize();
    };

    try {
      initialize();
    } catch (error) {
      console.error("Fractal renderer failed to initialize", error);
      canvas.parentElement?.setAttribute("data-fallback", "true");
      return;
    }

    const disruptIsland = (
      element: HTMLAnchorElement | null,
      surface: HTMLSpanElement | null,
      name: HTMLSpanElement | null,
      cyanEcho: HTMLSpanElement | null,
      orangeEcho: HTMLSpanElement | null,
      elapsed: number,
      phase: number,
      polarity: number,
    ) => {
      if (!element) return;

      const disruption = reducedMotion ? 0 : agitation;
      const waveX = (velocityX * 16 * polarity + Math.sin(elapsed * 13 + phase) * 3.5) * disruption;
      const waveY = (velocityY * 12 * polarity + Math.cos(elapsed * 11 + phase) * 2.4) * disruption;
      const skew = (velocityX * 15 * polarity + Math.sin(elapsed * 9 + phase) * 4) * disruption;
      const echoStrength = disruption * (1 - disruption * 0.7) * 0.9;
      const blur = disruption * 3.6;
      const opacity = Math.max(0.035, 1 - disruption * 0.96);
      const echoX = waveX * -1.8;
      const echoY = waveY * 1.6;

      element.style.transform = [
        `translate3d(${waveX.toFixed(2)}px, ${waveY.toFixed(2)}px, 0)`,
        `skewX(${skew.toFixed(2)}deg)`,
        `scale(${(1 + disruption * 0.16).toFixed(3)}, ${(1 - disruption * 0.09).toFixed(3)})`,
      ].join(" ");
      if (surface) {
        surface.style.filter = `blur(${blur.toFixed(2)}px) opacity(${opacity.toFixed(3)})`;
      }
      if (name) {
        name.style.filter = `blur(${(blur * 0.72).toFixed(2)}px) opacity(${opacity.toFixed(3)})`;
      }
      if (cyanEcho) {
        cyanEcho.style.opacity = echoStrength.toFixed(3);
        cyanEcho.style.transform = `translate(${echoX.toFixed(2)}px, ${echoY.toFixed(2)}px)`;
      }
      if (orangeEcho) {
        orangeEcho.style.opacity = echoStrength.toFixed(3);
        orangeEcho.style.transform = `translate(${(echoX * -0.72).toFixed(2)}px, ${(echoY * -0.88).toFixed(2)}px)`;
      }
    };

    const render = (now: number) => {
      if (contextLost || !visible) return;

      const dt = Math.min((now - previousTime) / 1000, 0.05);
      previousTime = now;
      const elapsed = (now - startedAt) / 1000;

      if (!hasPointer && !reducedMotion) {
        targetX = 0.38 + Math.sin(elapsed * 0.17) * 0.08;
        targetY = 0.5 + Math.cos(elapsed * 0.13) * 0.07;
      }

      const follow = reducedMotion ? 1 : 1 - Math.exp(-dt * 7.5);
      pointerX += (targetX - pointerX) * follow;
      pointerY += (targetY - pointerY) * follow;

      agitationKick *= Math.exp(-dt * 1.55);
      const desiredAgitation = reducedMotion || pausedRef.current ? 0 : agitationKick;
      const agitationRate = desiredAgitation > agitation ? 12 : 1.05;
      agitation += (desiredAgitation - agitation) * (1 - Math.exp(-dt * agitationRate));
      velocityX *= Math.exp(-dt * 1.7);
      velocityY *= Math.exp(-dt * 1.7);
      pulse *= Math.exp(-dt * 2.8);
      const scaleFollow = 1 - Math.exp(-dt * 7);
      scale = Math.exp(Math.log(scale) + (Math.log(targetScale) - Math.log(scale)) * scaleFollow);
      centerX = anchorCX - anchorQX * scale;
      centerY = anchorCY - anchorQY * scale;
      islandEnergy += ((islandActiveRef.current ? 1 : 0) - islandEnergy) * (1 - Math.exp(-dt * 8));
      islandEnergy2 += ((spaceshipActiveRef.current ? 1 : 0) - islandEnergy2) * (1 - Math.exp(-dt * 8));
      islandEnergy3 += ((lifeActiveRef.current ? 1 : 0) - islandEnergy3) * (1 - Math.exp(-dt * 8));

      disruptIsland(
        islandRef.current,
        islandSurfaceRef.current,
        islandNameRef.current,
        islandCyanRef.current,
        islandOrangeRef.current,
        elapsed,
        0,
        1,
      );
      disruptIsland(
        spaceshipRef.current,
        spaceshipSurfaceRef.current,
        spaceshipNameRef.current,
        spaceshipCyanRef.current,
        spaceshipOrangeRef.current,
        elapsed,
        2.3,
        -0.82,
      );
      disruptIsland(
        lifeRef.current,
        lifeSurfaceRef.current,
        lifeNameRef.current,
        lifeCyanRef.current,
        lifeOrangeRef.current,
        elapsed,
        4.7,
        0.72,
      );

      const isStorm = agitation > 0.28;
      if (isStorm !== stormState) {
        stormState = isStorm;
        setHint(isStorm ? "yield · form returns" : "move softly · the hidden opens");
      }

      if (!pausedRef.current || frame === 0) {
        frozenTime = reducedMotion ? 0 : elapsed;
        const writeIndex = 1 - readIndex;
        const writeTarget = targets[writeIndex];
        const readTarget = targets[readIndex];

        gl.bindVertexArray(vao);
        gl.useProgram(program);
        gl.bindFramebuffer(gl.FRAMEBUFFER, writeTarget.framebuffer);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, readTarget.texture);

        gl.uniform2f(uniforms.uResolution, canvas.width, canvas.height);
        gl.uniform2f(uniforms.uPointer, pointerX, 1 - pointerY);
        gl.uniform2f(uniforms.uCenter, centerX, centerY);
        gl.uniform2f(uniforms.uIsland, islandX, islandY);
        gl.uniform2f(uniforms.uIsland2, island2X, island2Y);
        gl.uniform2f(uniforms.uIsland3, island3X, island3Y);
        gl.uniform1f(uniforms.uTime, frozenTime);
        gl.uniform1f(uniforms.uAgitation, agitation);
        gl.uniform2f(uniforms.uVelocity, velocityX, -velocityY);
        gl.uniform1f(uniforms.uIslandEnergy, islandEnergy);
        gl.uniform1f(uniforms.uIslandEnergy2, islandEnergy2);
        gl.uniform1f(uniforms.uIslandEnergy3, islandEnergy3);
        gl.uniform1f(uniforms.uPulse, pulse);
        gl.uniform1f(uniforms.uScale, scale);
        const zoomDepth = Math.max(0, Math.log2(BASE_SCALE / scale));
        const iterations = Math.min(360, (canvas.width < 900 ? 96 : 136) + zoomDepth * 18);
        const cameraMoving = Math.abs(Math.log(targetScale / scale)) > 0.00035;
        gl.uniform1f(uniforms.uIterations, iterations);
        gl.uniform1f(uniforms.uHasHistory, frame > 1 && !reducedMotion && !cameraMoving ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, writeTarget.framebuffer);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
        gl.blitFramebuffer(
          0,
          0,
          canvas.width,
          canvas.height,
          0,
          0,
          canvas.width,
          canvas.height,
          gl.COLOR_BUFFER_BIT,
          gl.NEAREST,
        );

        readIndex = writeIndex;
        frame += 1;
      }

      animationFrame = requestAnimationFrame(render);
    };

    const onPointerMove = (event: PointerEvent) => {
      const now = performance.now();
      const elapsedMs = Math.max(now - lastPointerEvent, 8);
      const movementX = event.clientX - lastPointerX;
      const movementY = event.clientY - lastPointerY;
      const distance = Math.hypot(movementX, movementY);
      const speed = distance / elapsedMs;
      const velocityStrength = Math.min(1, speed * 0.24);

      lastPointerEvent = now;
      lastPointerX = event.clientX;
      lastPointerY = event.clientY;
      targetX = Math.min(1, Math.max(0, event.clientX / window.innerWidth));
      targetY = Math.min(1, Math.max(0, event.clientY / window.innerHeight));
      hasPointer = true;
      agitationKick = Math.max(agitationKick, Math.min(1, speed * 0.2));
      if (distance > 0.5) {
        velocityX = (movementX / distance) * velocityStrength;
        velocityY = (movementY / distance) * velocityStrength;
      }

      if (reducedMotion && !pausedRef.current) {
        previousTime = performance.now();
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      targetX = Math.min(1, Math.max(0, event.clientX / window.innerWidth));
      targetY = Math.min(1, Math.max(0, event.clientY / window.innerHeight));
      const linkTarget = event.target instanceof Element && event.target.closest(".link-island");
      pulse = linkTarget ? 0.72 : 1;
      agitationKick = Math.max(agitationKick, linkTarget ? 0.08 : 0.55);
    };

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = experience.getBoundingClientRect();
      const localX = event.clientX - rect.left;
      const localY = event.clientY - rect.top;
      const qx = (2 * localX - rect.width) / rect.height;
      const qy = (rect.height - 2 * localY) / rect.height;
      const modeMultiplier = event.deltaMode === WheelEvent.DOM_DELTA_LINE
        ? 16
        : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
          ? rect.height
          : 1;
      const delta = Math.max(-800, Math.min(800, event.deltaY * modeMultiplier));

      anchorQX = qx;
      anchorQY = qy;
      anchorCX = centerX + qx * scale;
      anchorCY = centerY + qy * scale;
      targetScale = Math.min(MAX_SCALE, Math.max(minScale, targetScale * Math.exp(delta * 0.00125)));

      targetX = Math.min(1, Math.max(0, localX / rect.width));
      targetY = Math.min(1, Math.max(0, localY / rect.height));
      pointerX = targetX;
      pointerY = targetY;
      hasPointer = true;
      agitationKick = Math.max(agitationKick, Math.min(0.58, Math.abs(delta) * 0.0012));
    };

    const beginPinch = () => {
      const [first, second] = Array.from(activeTouches.values());
      if (!first || !second) return;

      const rect = experience.getBoundingClientRect();
      const midpointX = (first.x + second.x) / 2 - rect.left;
      const midpointY = (first.y + second.y) / 2 - rect.top;

      pinchStartDistance = Math.hypot(second.x - first.x, second.y - first.y);
      pinchStartScale = scale;
      targetScale = scale;
      anchorQX = (2 * midpointX - rect.width) / rect.height;
      anchorQY = (rect.height - 2 * midpointY) / rect.height;
      anchorCX = centerX + anchorQX * scale;
      anchorCY = centerY + anchorQY * scale;
    };

    const onTouchPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;

      activeTouches.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (activeTouches.size === 2) beginPinch();
    };

    const onTouchPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "touch" || !activeTouches.has(event.pointerId)) return;

      activeTouches.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (activeTouches.size < 2 || pinchStartDistance <= 0) return;

      event.preventDefault();
      const [first, second] = Array.from(activeTouches.values());
      const distance = Math.hypot(second.x - first.x, second.y - first.y);
      const rect = experience.getBoundingClientRect();
      const midpointX = (first.x + second.x) / 2 - rect.left;
      const midpointY = (first.y + second.y) / 2 - rect.top;

      anchorQX = (2 * midpointX - rect.width) / rect.height;
      anchorQY = (rect.height - 2 * midpointY) / rect.height;
      targetScale = Math.min(
        MAX_SCALE,
        Math.max(minScale, pinchStartScale * pinchStartDistance / Math.max(distance, 1)),
      );
      targetX = Math.min(1, Math.max(0, midpointX / rect.width));
      targetY = Math.min(1, Math.max(0, midpointY / rect.height));
      pointerX = targetX;
      pointerY = targetY;
      hasPointer = true;
      agitationKick = Math.max(agitationKick, 0.18);
    };

    const onTouchPointerEnd = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;

      activeTouches.delete(event.pointerId);
      pinchStartDistance = 0;
      if (activeTouches.size >= 2) beginPinch();
    };

    const onVisibilityChange = () => {
      visible = document.visibilityState === "visible";
      if (visible) {
        previousTime = performance.now();
        cancelAnimationFrame(animationFrame);
        animationFrame = requestAnimationFrame(render);
      } else {
        cancelAnimationFrame(animationFrame);
      }
    };

    const onMotionPreference = (event: MediaQueryListEvent) => {
      reducedMotion = event.matches;
      frame = 0;
    };

    const onContextLost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
      cancelAnimationFrame(animationFrame);
      canvas.parentElement?.setAttribute("data-fallback", "true");
    };

    const onContextRestored = () => {
      contextLost = false;
      canvas.parentElement?.removeAttribute("data-fallback");
      try {
        initialize();
        previousTime = performance.now();
        animationFrame = requestAnimationFrame(render);
      } catch {
        canvas.parentElement?.setAttribute("data-fallback", "true");
      }
    };

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    const updateIslandPosition = () => {
      const rect = islandRef.current?.getBoundingClientRect();
      if (rect) {
        islandX = (rect.left + rect.width / 2) / window.innerWidth;
        islandY = 1 - (rect.top + rect.height / 2) / window.innerHeight;
      }

      const rect2 = spaceshipRef.current?.getBoundingClientRect();
      if (rect2) {
        island2X = (rect2.left + rect2.width / 2) / window.innerWidth;
        island2Y = 1 - (rect2.top + rect2.height / 2) / window.innerHeight;
      }

      const rect3 = lifeRef.current?.getBoundingClientRect();
      if (rect3) {
        island3X = (rect3.left + rect3.width / 2) / window.innerWidth;
        island3Y = 1 - (rect3.top + rect3.height / 2) / window.innerHeight;
      }
    };
    updateIslandPosition();
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    experience.addEventListener("pointerdown", onTouchPointerDown, { passive: true });
    window.addEventListener("pointermove", onTouchPointerMove, { passive: false });
    window.addEventListener("pointerup", onTouchPointerEnd, { passive: true });
    window.addEventListener("pointercancel", onTouchPointerEnd, { passive: true });
    experience.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("resize", updateIslandPosition);
    document.addEventListener("visibilitychange", onVisibilityChange);
    motionQuery.addEventListener("change", onMotionPreference);
    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);
    animationFrame = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrame);
      observer.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      experience.removeEventListener("pointerdown", onTouchPointerDown);
      window.removeEventListener("pointermove", onTouchPointerMove);
      window.removeEventListener("pointerup", onTouchPointerEnd);
      window.removeEventListener("pointercancel", onTouchPointerEnd);
      experience.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", updateIslandPosition);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      motionQuery.removeEventListener("change", onMotionPreference);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      deleteTargets();
      if (vao) gl.deleteVertexArray(vao);
      if (program) gl.deleteProgram(program);
    };
  }, []);

  const toggleMotion = () => {
    const next = !pausedRef.current;
    pausedRef.current = next;
    setPaused(next);
  };

  return (
    <main ref={experienceRef} className="fractal-experience">
      <canvas ref={canvasRef} className="fractal-canvas" aria-hidden="true" />
      <div className="chromatic-veil" aria-hidden="true" />
      <nav className="link-archipelago" aria-label="Selected work">
        <ul>
          <li className="link-island-slot">
            <a
              ref={islandRef}
              className="link-island"
              href="https://sapiensscientia.org"
              target="_blank"
              rel="noopener noreferrer"
              aria-describedby="sapiens-description"
              onPointerEnter={() => { islandActiveRef.current = true; }}
              onPointerLeave={() => { islandActiveRef.current = false; }}
              onFocus={() => { islandActiveRef.current = true; }}
              onBlur={() => { islandActiveRef.current = false; }}
            >
              <span ref={islandSurfaceRef} className="link-island-surface" aria-hidden="true" />
              <span ref={islandCyanRef} className="link-island-echo link-island-echo-cyan" aria-hidden="true">
                sapiens<br />scientia
              </span>
              <span ref={islandOrangeRef} className="link-island-echo link-island-echo-orange" aria-hidden="true">
                sapiens<br />scientia
              </span>
              <span ref={islandNameRef} className="link-island-name">sapiens<br />scientia</span>
              <span id="sapiens-description" className="sr-only">
                A living atlas of human knowledge. Opens in a new tab.
              </span>
            </a>
          </li>
          <li className="link-island-slot link-island-slot-spaceship">
            <a
              ref={spaceshipRef}
              className="link-island link-island-spaceship"
              href="https://spaceship-earth-manual.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              aria-describedby="spaceship-description"
              onPointerEnter={() => { spaceshipActiveRef.current = true; }}
              onPointerLeave={() => { spaceshipActiveRef.current = false; }}
              onFocus={() => { spaceshipActiveRef.current = true; }}
              onBlur={() => { spaceshipActiveRef.current = false; }}
            >
              <span ref={spaceshipSurfaceRef} className="link-island-surface" aria-hidden="true" />
              <span ref={spaceshipCyanRef} className="link-island-echo link-island-echo-cyan" aria-hidden="true">
                spaceship<br />earth
              </span>
              <span ref={spaceshipOrangeRef} className="link-island-echo link-island-echo-orange" aria-hidden="true">
                spaceship<br />earth
              </span>
              <span ref={spaceshipNameRef} className="link-island-name">spaceship<br />earth</span>
              <span id="spaceship-description" className="sr-only">
                Spaceship Earth. Opens in a new tab.
              </span>
            </a>
          </li>
          <li className="link-island-slot link-island-slot-life">
            <a
              ref={lifeRef}
              className="link-island link-island-life"
              href="https://how-life-works.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              aria-describedby="life-description"
              onPointerEnter={() => { lifeActiveRef.current = true; }}
              onPointerLeave={() => { lifeActiveRef.current = false; }}
              onFocus={() => { lifeActiveRef.current = true; }}
              onBlur={() => { lifeActiveRef.current = false; }}
            >
              <span ref={lifeSurfaceRef} className="link-island-surface" aria-hidden="true" />
              <span ref={lifeCyanRef} className="link-island-echo link-island-echo-cyan" aria-hidden="true">
                how life<br />works
              </span>
              <span ref={lifeOrangeRef} className="link-island-echo link-island-echo-orange" aria-hidden="true">
                how life<br />works
              </span>
              <span ref={lifeNameRef} className="link-island-name">how life<br />works</span>
              <span id="life-description" className="sr-only">
                How Life Works. Opens in a new tab.
              </span>
            </a>
          </li>
        </ul>
      </nav>
      <span className="signature">bnpndk</span>
      <div className="motion-hint" aria-hidden="true">
        <span className="motion-instruction">scroll or pinch to zoom</span>
        <span>{hint}</span>
      </div>
      <div className="sr-only">
        <h1>bnpndk</h1>
        <p>An interactive Mandelbrot field. Scroll or pinch to zoom. Movement creates turbulence; stillness restores order.</p>
      </div>
      <button
        ref={toggleRef}
        className="motion-toggle"
        type="button"
        aria-label={paused ? "Resume motion" : "Pause motion"}
        aria-pressed={paused}
        onClick={toggleMotion}
      >
        {paused ? "resume" : "pause"}
      </button>
    </main>
  );
}
