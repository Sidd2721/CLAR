'use client';

import { useEffect, useRef } from 'react';
import {
  Camera,
  Color,
  Cylinder,
  Mesh,
  Plane,
  Program,
  Renderer,
  Sphere,
  Torus,
  Transform,
  Vec2,
} from 'ogl';
import {
  createCachedRectTracker,
  subscribe,
  subscribePointer,
} from '@/lib/scheduler';
import type { ClarTheme, ResolvedClarMode } from '@/lib/theme-config';
import type { HeroSceneCanvasProps } from './hero-scene';

interface WebGLThemeColors {
  canvas: string;
  panel: string;
  brandA: string;
  brandB: string;
  brandC: string;
}

const THEME_PALETTES: Record<
  ClarTheme,
  { light: WebGLThemeColors; dark: WebGLThemeColors }
> = {
  'indigo-night': {
    light: {
      canvas: '#F5F7FB',
      panel: '#FFFFFF',
      brandA: '#4F46E5',
      brandB: '#0EA5E9',
      brandC: '#14B8A6',
    },
    dark: {
      canvas: '#060A17',
      panel: '#0E1530',
      brandA: '#4F46E5',
      brandB: '#0EA5E9',
      brandC: '#14B8A6',
    },
  },
  'ocean-ink': {
    light: {
      canvas: '#F2F8FA',
      panel: '#FFFFFF',
      brandA: '#155E75',
      brandB: '#22D3EE',
      brandC: '#818CF8',
    },
    dark: {
      canvas: '#04141C',
      panel: '#0A2230',
      brandA: '#155E75',
      brandB: '#22D3EE',
      brandC: '#818CF8',
    },
  },
  'violet-dusk': {
    light: {
      canvas: '#F7F5FD',
      panel: '#FFFFFF',
      brandA: '#6D28D9',
      brandB: '#A78BFA',
      brandC: '#F0ABFC',
    },
    dark: {
      canvas: '#0B0714',
      panel: '#150E26',
      brandA: '#6D28D9',
      brandB: '#A78BFA',
      brandC: '#F0ABFC',
    },
  },
  'graphite-ice': {
    light: {
      canvas: '#F4F5F7',
      panel: '#FFFFFF',
      brandA: '#2563EB',
      brandB: '#60A5FA',
      brandC: '#94A3B8',
    },
    dark: {
      canvas: '#0B0C0F',
      panel: '#14161B',
      brandA: '#2563EB',
      brandB: '#60A5FA',
      brandC: '#E2E8F0',
    },
  },
  'clarity-classic': {
    light: {
      canvas: '#F8FAFC',
      panel: '#FFFFFF',
      brandA: '#0F766E',
      brandB: '#2DD4BF',
      brandC: '#38BDF8',
    },
    dark: {
      canvas: '#0B1220',
      panel: '#121C30',
      brandA: '#0F766E',
      brandB: '#2DD4BF',
      brandC: '#38BDF8',
    },
  },
};

const MAX_TILT_RAD = (6 * Math.PI) / 180; // <= 6 degrees per Spec 6.11 / 7.3

const BACKDROP_VERTEX = /* glsl */ `
  attribute vec2 uv;
  attribute vec3 position;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.999, 1.0);
  }
`;

const BACKDROP_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform vec3 uCanvas;
  uniform vec3 uPanel;
  uniform vec3 uBrandA;
  uniform vec3 uBrandB;
  uniform vec3 uBrandC;
  uniform float uIsDark;
  uniform float uTime;
  uniform vec2 uPointer;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv - 0.5;
    float driftX = sin(uTime * 0.22) * 0.03 + uPointer.x * 0.025;
    float driftY = cos(uTime * 0.18) * 0.025 + uPointer.y * 0.025;

    float glowA = exp(-dot(p - vec2(-0.18 + driftX, 0.16 + driftY), p - vec2(-0.18 + driftX, 0.16 + driftY)) * 4.5);
    float glowB = exp(-dot(p - vec2(0.24 - driftX, -0.08 - driftY), p - vec2(0.24 - driftX, -0.08 - driftY)) * 4.0);
    float glowC = exp(-dot(p - vec2(0.0, 0.08), p - vec2(0.0, 0.08)) * 3.4);

    vec3 base = mix(uPanel, uCanvas, smoothstep(0.1, 0.85, length(p) * 1.45));
    float strength = mix(0.16, 0.34, uIsDark);

    vec3 col = base;
    col = mix(col, uBrandA, glowA * strength * 0.95);
    col = mix(col, uBrandB, glowB * strength * 0.85);
    col = mix(col, uBrandC, glowC * strength * 0.55);

    // Subtle warm gold halo directly behind the coin
    float goldHalo = exp(-dot(p - vec2(0.0, 0.10), p - vec2(0.0, 0.10)) * 7.5);
    col += vec3(0.95, 0.76, 0.31) * goldHalo * mix(0.08, 0.12, uIsDark);

    gl_FragColor = vec4(col, 1.0);
  }
`;

const LIQUID_VERTEX = /* glsl */ `
  precision highp float;
  attribute vec3 position;
  attribute vec2 uv;
  uniform mat4 modelMatrix;
  uniform mat4 viewMatrix;
  uniform mat4 projectionMatrix;
  uniform float uTime;
  uniform vec2 uRippleCenter;
  uniform float uRippleAge;
  uniform float uRippleStrength;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vWaveHeight;
  varying float vRippleMask;

  float sampleWave(vec2 xz, float t, vec2 rCenter, float rAge, float rAmp, out float rippleOut) {
    float w1 = sin(xz.x * 1.35 + t * 0.85) * cos(xz.y * 1.15 - t * 0.65) * 0.10;
    float w2 = sin(xz.x * 2.4 - xz.y * 1.9 + t * 1.25) * 0.045;
    float w3 = cos(length(xz) * 2.2 - t * 1.05) * 0.032;

    float d = length(xz - rCenter);
    float env = exp(-d * 1.05) * exp(-rAge * 1.45) * smoothstep(0.0, 0.08, rAge);
    float rip = sin(d * 8.5 - rAge * 7.5) * env * rAmp * 0.11;
    rippleOut = abs(sin(d * 8.5 - rAge * 7.5)) * env * rAmp;
    return w1 + w2 + w3 + rip;
  }

  void main() {
    vUv = uv;
    vec4 baseWorld = modelMatrix * vec4(position, 1.0);
    vec2 xz = baseWorld.xz;

    float rippleMask = 0.0;
    float h = sampleWave(xz, uTime, uRippleCenter, uRippleAge, uRippleStrength, rippleMask);

    float eps = 0.08;
    float dummy = 0.0;
    float hx = sampleWave(xz + vec2(eps, 0.0), uTime, uRippleCenter, uRippleAge, uRippleStrength, dummy);
    float hz = sampleWave(xz + vec2(0.0, eps), uTime, uRippleCenter, uRippleAge, uRippleStrength, dummy);

    vec3 n = normalize(vec3(h - hx, eps, h - hz));
    vNormal = n;
    vWaveHeight = h;
    vRippleMask = rippleMask;

    baseWorld.y += h;
    vWorldPos = baseWorld.xyz;
    gl_Position = projectionMatrix * viewMatrix * baseWorld;
  }
`;

const LIQUID_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform vec3 cameraPosition;
  uniform vec3 uCanvas;
  uniform vec3 uBrandA;
  uniform vec3 uBrandB;
  uniform vec3 uBrandC;
  uniform float uIsDark;
  uniform float uTime;
  uniform vec3 uCoinPos;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vWaveHeight;
  varying float vRippleMask;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);

    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

    // Organic theme-parameterized liquid gradient
    float swirl = 0.5 + 0.5 * sin(vWorldPos.x * 0.9 + vWorldPos.z * 0.7 + uTime * 0.35 + vWaveHeight * 5.0);
    vec3 deepLiquid = mix(uCanvas, uBrandA, mix(0.28, 0.55, uIsDark));
    vec3 midLiquid = mix(uBrandA, uBrandB, swirl);
    vec3 surfaceCol = mix(deepLiquid, midLiquid, 0.52 + fresnel * 0.48);
    surfaceCol = mix(surfaceCol, uBrandC, smoothstep(0.02, 0.14, vWaveHeight) * 0.45);

    // Specular highlights from key and rim lights
    vec3 L1 = normalize(vec3(2.4, 4.2, 2.8));
    vec3 H1 = normalize(L1 + V);
    float spec1 = pow(max(dot(N, H1), 0.0), 64.0);

    vec3 L2 = normalize(vec3(-3.0, 2.2, -1.5));
    vec3 H2 = normalize(L2 + V);
    float spec2 = pow(max(dot(N, H2), 0.0), 32.0);

    surfaceCol += mix(uBrandB, vec3(1.0), 0.65) * spec1 * mix(0.6, 0.95, uIsDark);
    surfaceCol += uBrandC * spec2 * 0.42;

    // Warm golden bounce reflection on the liquid surface directly beneath the hovering coin
    float distUnderCoin = length(vWorldPos.xz - uCoinPos.xz);
    float coinBounce = exp(-distUnderCoin * distUnderCoin * 1.15);
    vec3 goldTint = vec3(0.95, 0.76, 0.31);
    surfaceCol += goldTint * coinBounce * mix(0.22, 0.34, uIsDark);

    // Subtle shadow footprint beneath the coin
    float coinShadow = exp(-distUnderCoin * distUnderCoin * 3.2);
    surfaceCol *= (1.0 - coinShadow * mix(0.18, 0.30, uIsDark));

    // Expanding click ripple sheen
    surfaceCol += mix(uBrandC, vec3(1.0), 0.55) * vRippleMask * 0.55;

    // Radial fade to blend seamlessly into atmospheric backdrop
    float radial = length((vUv - 0.5) * vec2(1.9, 2.1));
    float alpha = (1.0 - smoothstep(0.45, 0.95, radial)) * mix(0.86, 0.94, uIsDark);

    gl_FragColor = vec4(surfaceCol, alpha);
  }
`;

const COIN_VERTEX = /* glsl */ `
  precision highp float;
  attribute vec3 position;
  attribute vec3 normal;
  attribute vec2 uv;
  uniform mat4 modelMatrix;
  uniform mat4 viewMatrix;
  uniform mat4 projectionMatrix;
  uniform mat3 normalMatrix;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;
  varying vec3 vLocalNormal;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vLocalPos = position;
    vLocalNormal = normal;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const COIN_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform vec3 cameraPosition;
  uniform vec3 uBrandB;
  uniform vec3 uBrandC;
  uniform float uTime;
  uniform float uIsRim;
  uniform float uIsDark;

  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;
  varying vec3 vLocalNormal;
  varying vec2 vUv;

  float sdSegment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a, ba = b - a;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    return length(pa - ba * h);
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);

    // Metallic liquid-gold palette anchored at #F2C14E
    vec3 goldHighlight = vec3(1.00, 0.96, 0.82); // #FFF6D1
    vec3 goldBase      = vec3(0.95, 0.76, 0.31); // #F2C14E
    vec3 goldMid       = vec3(0.84, 0.60, 0.14); // #D69A24
    vec3 goldDeep      = vec3(0.45, 0.28, 0.03); // #734708

    // Face coordinates when rendering the cylinder caps (local +Z rotates to screen -Y under +90deg X rotation)
    float isCap = step(0.85, abs(vLocalNormal.y)) * (1.0 - uIsRim);
    vec2 fc = vec2(vLocalPos.x, -vLocalPos.z);
    float r = length(fc);

    // Subtle concentric liquid-gold micro-ripples and milled inner ring on coin face
    float milledRing = smoothstep(0.026, 0.0, abs(r - 0.74));
    float innerRipple = sin(r * 20.0 - uTime * 1.4) * 0.5 + 0.5;
    float radialAngle = atan(fc.y, fc.x);
    float brushed = sin(radialAngle * 8.0 + r * 4.0) * 0.06;

    // Crisp embossed rupee glyph (₹) centered on coin face using SDF segments
    float dTop = sdSegment(fc, vec2(-0.15, 0.19), vec2(0.16, 0.19));
    float dMid = sdSegment(fc, vec2(-0.15, 0.06), vec2(0.14, 0.06));
    float dStem = sdSegment(fc, vec2(-0.03, 0.19), vec2(0.04, 0.125));
    float dCurveLower = sdSegment(fc, vec2(0.04, 0.125), vec2(-0.08, 0.01));
    float dDiag = sdSegment(fc, vec2(-0.10, 0.01), vec2(0.12, -0.22));
    float dRupee = min(min(dTop, dMid), min(min(dStem, dCurveLower), dDiag));
    float emblem = smoothstep(0.032, 0.015, dRupee) * isCap;

    // Perturb normal slightly for milled ring & embossed rupee emblem
    vec3 perturbedN = normalize(N + vec3(
      cos(radialAngle) * milledRing * 0.16 + brushed * 0.22,
      emblem * 0.24,
      -sin(radialAngle) * milledRing * 0.16
    ));

    // Dual-light metallic shading (warm key + theme-colored liquid rim)
    vec3 Lkey = normalize(vec3(2.1, 3.2, 3.6));
    vec3 Hkey = normalize(Lkey + V);
    float diffKey = max(dot(perturbedN, Lkey), 0.0);
    float specKey = pow(max(dot(perturbedN, Hkey), 0.0), 48.0);
    float broadSheen = pow(max(dot(perturbedN, Hkey), 0.0), 7.5);

    vec3 Lfill = normalize(vec3(-2.6, -0.8, 2.2));
    vec3 Hfill = normalize(Lfill + V);
    float specFill = pow(max(dot(perturbedN, Hfill), 0.0), 18.0);

    float fresnel = pow(1.0 - max(dot(perturbedN, V), 0.0), 3.0);

    vec3 baseTone = mix(goldDeep, goldMid, 0.42 + 0.58 * diffKey);
    baseTone = mix(baseTone, goldBase, broadSheen * 0.88 + innerRipple * 0.09 * isCap);
    baseTone = mix(baseTone, goldHighlight, milledRing * 0.35 * isCap + emblem * 0.48);

    // Moving liquid specular sweep across the coin face
    float sweep = smoothstep(0.42, 0.0, abs((fc.x * 0.72 + fc.y * 0.52) - sin(uTime * 0.75) * 0.90));
    vec3 color = baseTone;
    color += goldHighlight * (specKey * 1.2 + sweep * 0.16 * isCap);
    color += goldBase * specFill * 0.38;

    // Theme-tinted rim reflection so the gold coin sits naturally inside the active theme
    vec3 themeRim = mix(uBrandB, uBrandC, 0.5);
    color += mix(goldHighlight, themeRim, 0.42) * fresnel * mix(0.48, 0.78, uIsDark);

    // Subtle dark groove along milled ring edge for depth
    color *= 1.0 - smoothstep(0.018, 0.0, abs(r - 0.70)) * 0.24 * isCap;

    gl_FragColor = vec4(color, 1.0);
  }
`;

const DROPLET_VERTEX = /* glsl */ `
  precision highp float;
  attribute vec3 position;
  attribute vec3 normal;
  uniform mat4 modelMatrix;
  uniform mat4 viewMatrix;
  uniform mat4 projectionMatrix;
  uniform mat3 normalMatrix;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const DROPLET_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform vec3 cameraPosition;
  uniform vec3 uBrandB;
  uniform vec3 uBrandC;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(vec3(2.0, 3.0, 3.0));
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 36.0);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.5);
    vec3 base = mix(vec3(0.95, 0.76, 0.31), mix(uBrandB, uBrandC, 0.5), 0.35 + fresnel * 0.45);
    vec3 col = base * (0.55 + 0.45 * max(dot(N, L), 0.0)) + vec3(1.0, 0.96, 0.85) * spec;
    gl_FragColor = vec4(col, 0.92);
  }
`;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export interface HeroWebGLHandle {
  updateTheme: (theme: ClarTheme, mode: ResolvedClarMode) => void;
  resize: (width: number, height: number, dpr?: number) => void;
  setPointer: (nx: number, ny: number) => void;
  triggerRipple: (nx: number, ny: number) => void;
  renderFrame: (dtMs?: number) => void;
  destroy: () => void;
}

export function mountHeroWebGLScene(
  canvas: HTMLCanvasElement,
  options: {
    theme: ClarTheme;
    mode: ResolvedClarMode;
    initialTime?: number;
    onContextLost?: () => void;
  }
): HeroWebGLHandle | null {
  const testGl =
    canvas.getContext('webgl2', { alpha: true, antialias: true }) ||
    canvas.getContext('webgl', { alpha: true, antialias: true });
  if (!testGl) {
    return null;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const initialWidth = Math.max(1, canvas.clientWidth || canvas.width || 640);
  const initialHeight = Math.max(1, canvas.clientHeight || canvas.height || 480);

  const renderer = new Renderer({
    canvas,
    width: initialWidth,
    height: initialHeight,
    dpr,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  const gl = renderer.gl;
  gl.clearColor(0, 0, 0, 0);

  const camera = new Camera(gl, {
    fov: 35,
    aspect: initialWidth / initialHeight,
    near: 0.1,
    far: 30,
  });
  camera.position.set(0, 1.15, 4.9);
  camera.lookAt([0, -0.1, 0]);

  const scene = new Transform();

  const initialPalette =
    THEME_PALETTES[options.theme]?.[options.mode] ??
    THEME_PALETTES['indigo-night'].dark;

  const uCanvas = new Color(initialPalette.canvas);
  const uPanel = new Color(initialPalette.panel);
  const uBrandA = new Color(initialPalette.brandA);
  const uBrandB = new Color(initialPalette.brandB);
  const uBrandC = new Color(initialPalette.brandC);
  const uIsDark = { value: options.mode === 'dark' ? 1.0 : 0.0 };
  const uTime = { value: options.initialTime ?? 1.4 };
  const uPointer = { value: new Vec2(0, 0) };
  const uRippleCenter = { value: new Vec2(0, 0) };
  const uRippleAge = { value: 10.0 };
  const uRippleStrength = { value: 0.0 };
  const uCoinPos = { value: [0, 0.25, 0] };

  // 1. Atmospheric theme backdrop plane
  const backdropGeometry = new Plane(gl, { width: 2, height: 2 });
  const backdropProgram = new Program(gl, {
    vertex: BACKDROP_VERTEX,
    fragment: BACKDROP_FRAGMENT,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uCanvas: { value: uCanvas },
      uPanel: { value: uPanel },
      uBrandA: { value: uBrandA },
      uBrandB: { value: uBrandB },
      uBrandC: { value: uBrandC },
      uIsDark,
      uTime,
      uPointer,
    },
  });
  const backdropMesh = new Mesh(gl, {
    geometry: backdropGeometry,
    program: backdropProgram,
  });
  backdropMesh.setParent(scene);

  // 2. Undulating theme-tinted liquid surface beneath the coin
  const liquidGeometry = new Plane(gl, {
    width: 8.4,
    height: 6.2,
    widthSegments: 64,
    heightSegments: 64,
  });
  const liquidProgram = new Program(gl, {
    vertex: LIQUID_VERTEX,
    fragment: LIQUID_FRAGMENT,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime,
      uCanvas: { value: uCanvas },
      uBrandA: { value: uBrandA },
      uBrandB: { value: uBrandB },
      uBrandC: { value: uBrandC },
      uIsDark,
      uRippleCenter,
      uRippleAge,
      uRippleStrength,
      uCoinPos,
    },
  });
  const liquidMesh = new Mesh(gl, {
    geometry: liquidGeometry,
    program: liquidProgram,
  });
  liquidMesh.rotation.x = -Math.PI * 0.5;
  liquidMesh.position.set(0, -0.86, -0.2);
  liquidMesh.setParent(scene);

  // 3. Hovering liquid-gold 3D coin (Cylinder body + chamfered outer rim Torus)
  const coinGroup = new Transform();
  coinGroup.position.set(0, 0.24, 0);
  coinGroup.setParent(scene);

  const coinBodyGeo = new Cylinder(gl, {
    radiusTop: 0.96,
    radiusBottom: 0.96,
    height: 0.13,
    radialSegments: 72,
    heightSegments: 2,
  });
  const coinBodyProg = new Program(gl, {
    vertex: COIN_VERTEX,
    fragment: COIN_FRAGMENT,
    uniforms: {
      uBrandB: { value: uBrandB },
      uBrandC: { value: uBrandC },
      uTime,
      uIsRim: { value: 0.0 },
      uIsDark,
    },
  });
  const coinBodyMesh = new Mesh(gl, {
    geometry: coinBodyGeo,
    program: coinBodyProg,
  });
  coinBodyMesh.rotation.x = Math.PI * 0.5;
  coinBodyMesh.setParent(coinGroup);

  const coinRimGeo = new Torus(gl, {
    radius: 0.95,
    tube: 0.068,
    radialSegments: 16,
    tubularSegments: 72,
  });
  const coinRimProg = new Program(gl, {
    vertex: COIN_VERTEX,
    fragment: COIN_FRAGMENT,
    uniforms: {
      uBrandB: { value: uBrandB },
      uBrandC: { value: uBrandC },
      uTime,
      uIsRim: { value: 1.0 },
      uIsDark,
    },
  });
  const coinRimMesh = new Mesh(gl, {
    geometry: coinRimGeo,
    program: coinRimProg,
  });
  coinRimMesh.setParent(coinGroup);

  // 4. Three subtle orbiting liquid-gold droplets for spatial depth
  const dropletGeo = new Sphere(gl, {
    radius: 0.048,
    widthSegments: 18,
    heightSegments: 14,
  });
  const dropletProg = new Program(gl, {
    vertex: DROPLET_VERTEX,
    fragment: DROPLET_FRAGMENT,
    transparent: true,
    uniforms: {
      uBrandB: { value: uBrandB },
      uBrandC: { value: uBrandC },
    },
  });

  const dropletConfigs = [
    { base: [-1.28, -0.18, 0.35] as const, scale: 1.0, speed: 0.85, phase: 0.2 },
    { base: [1.34, 0.36, -0.18] as const, scale: 0.72, speed: 1.1, phase: 2.1 },
    { base: [0.96, -0.34, 0.48] as const, scale: 0.62, speed: 0.95, phase: 4.0 },
  ];
  const droplets = dropletConfigs.map((cfg) => {
    const m = new Mesh(gl, { geometry: dropletGeo, program: dropletProg });
    m.scale.set(cfg.scale);
    m.position.set(cfg.base[0], cfg.base[1], cfg.base[2]);
    m.setParent(scene);
    return { mesh: m, cfg };
  });

  let targetPtrX = 0;
  let targetPtrY = 0;
  let currentPtrX = 0;
  let currentPtrY = 0;
  let clickImpulseX = 0;
  let clickImpulseY = 0;
  let isLost = false;

  const handleLost = (e: Event) => {
    e.preventDefault();
    isLost = true;
    options.onContextLost?.();
  };
  canvas.addEventListener('webglcontextlost', handleLost, false);

  return {
    updateTheme(nextTheme: ClarTheme, nextMode: ResolvedClarMode) {
      const palette =
        THEME_PALETTES[nextTheme]?.[nextMode] ??
        THEME_PALETTES['indigo-night'].dark;
      uCanvas.set(palette.canvas);
      uPanel.set(palette.panel);
      uBrandA.set(palette.brandA);
      uBrandB.set(palette.brandB);
      uBrandC.set(palette.brandC);
      uIsDark.value = nextMode === 'dark' ? 1.0 : 0.0;
    },
    resize(width: number, height: number, nextDpr?: number) {
      const w = Math.max(1, width);
      const h = Math.max(1, height);
      renderer.dpr = clamp(nextDpr ?? (window.devicePixelRatio || 1), 1, 1.5);
      renderer.setSize(w, h);
      camera.perspective({ aspect: w / h });
    },
    setPointer(nx: number, ny: number) {
      targetPtrX = clamp(nx, -1, 1);
      targetPtrY = clamp(ny, -1, 1);
    },
    triggerRipple(nx: number, ny: number) {
      const cx = clamp(nx, -1, 1);
      const cy = clamp(ny, -1, 1);
      uRippleCenter.value.set(cx * 2.1, cy * 1.4);
      uRippleAge.value = 0.01;
      uRippleStrength.value = 1.0;
      clickImpulseX = clamp(-cy * MAX_TILT_RAD, -MAX_TILT_RAD, MAX_TILT_RAD);
      clickImpulseY = clamp(cx * MAX_TILT_RAD, -MAX_TILT_RAD, MAX_TILT_RAD);
    },
    renderFrame(dtMs = 16.67) {
      if (isLost) return;
      const dt = clamp(dtMs / 1000, 0.001, 0.05);
      uTime.value += dt;

      if (uRippleStrength.value > 0.002) {
        uRippleAge.value += dt;
        if (uRippleAge.value > 4.2) {
          uRippleStrength.value = 0;
        }
      }

      const lerpFactor = Math.min(1, dt * 6.5);
      currentPtrX += (targetPtrX - currentPtrX) * lerpFactor;
      currentPtrY += (targetPtrY - currentPtrY) * lerpFactor;
      uPointer.value.set(currentPtrX, currentPtrY);

      clickImpulseX *= Math.exp(-dt * 4.5);
      clickImpulseY *= Math.exp(-dt * 4.5);

      const t = uTime.value;
      const floatY = 0.24 + Math.sin(t * 1.15) * 0.065;
      const offsetX = currentPtrX * 0.075;
      const offsetY = -currentPtrY * 0.05;

      coinGroup.position.set(offsetX, floatY + offsetY, 0);
      uCoinPos.value[0] = coinGroup.position.x;
      uCoinPos.value[1] = coinGroup.position.y;
      uCoinPos.value[2] = coinGroup.position.z;

      // Clamp dynamic tilt strictly <= 6 deg
      const basePitch = -0.14;
      const baseYaw = 0.24;
      const idleRoll = Math.sin(t * 0.85) * 0.032;
      const ptrPitch = clamp(
        -currentPtrY * 0.078 + clickImpulseX,
        -MAX_TILT_RAD,
        MAX_TILT_RAD
      );
      const ptrYaw = clamp(
        currentPtrX * 0.092 + clickImpulseY,
        -MAX_TILT_RAD,
        MAX_TILT_RAD
      );

      coinGroup.rotation.x = basePitch + ptrPitch;
      coinGroup.rotation.y = baseYaw + ptrYaw + Math.sin(t * 0.55) * 0.045;
      coinGroup.rotation.z = idleRoll;

      camera.position.x = currentPtrX * 0.09;
      camera.position.y = 1.15 - currentPtrY * 0.06;
      camera.lookAt([0, -0.1, 0]);

      droplets.forEach(({ mesh, cfg }) => {
        mesh.position.y = cfg.base[1] + Math.sin(t * cfg.speed + cfg.phase) * 0.085;
        mesh.position.x = cfg.base[0] + Math.cos(t * cfg.speed * 0.7 + cfg.phase) * 0.035;
      });

      renderer.render({ scene, camera });
    },
    destroy() {
      canvas.removeEventListener('webglcontextlost', handleLost);
      backdropGeometry.remove();
      liquidGeometry.remove();
      coinBodyGeo.remove();
      coinRimGeo.remove();
      dropletGeo.remove();

      const programs = [
        backdropProgram,
        liquidProgram,
        coinBodyProg,
        coinRimProg,
        dropletProg,
      ];
      for (const prog of programs) {
        if (prog.program) gl.deleteProgram(prog.program);
        if (prog.vertexShader) gl.deleteShader(prog.vertexShader);
        if (prog.fragmentShader) gl.deleteShader(prog.fragmentShader);
      }
    },
  };
}

export default function HeroSceneCanvas({
  theme,
  mode,
  onFirstFrame,
  onContextLost,
}: HeroSceneCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const handleRef = useRef<HeroWebGLHandle | null>(null);
  const themeRef = useRef<{ theme: ClarTheme; mode: ResolvedClarMode }>({
    theme,
    mode,
  });

  useEffect(() => {
    themeRef.current = { theme, mode };
    handleRef.current?.updateTheme(theme, mode);
  }, [theme, mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === 'undefined') return;

    let isLost = false;
    let isVisible = true;
    let hasSignaledFirstFrame = false;
    let unsubFrame: (() => void) | null = null;

    const sceneHandle = mountHeroWebGLScene(canvas, {
      theme: themeRef.current.theme,
      mode: themeRef.current.mode,
      onContextLost: () => {
        isLost = true;
        unsubFrame?.();
        unsubFrame = null;
        onContextLost();
      },
    });

    if (!sceneHandle) {
      onContextLost();
      return;
    }

    handleRef.current = sceneHandle;

    const rectTracker = createCachedRectTracker();
    rectTracker.observe(canvas);

    const resizeToCanvas = () => {
      sceneHandle.resize(canvas.clientWidth, canvas.clientHeight);
      rectTracker.refresh(canvas);
    };

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => resizeToCanvas())
        : null;
    ro?.observe(canvas);
    resizeToCanvas();

    const unsubPointer = subscribePointer((ptr) => {
      if (!ptr.active || ptr.pointerType !== 'mouse') {
        sceneHandle.setPointer(0, 0);
        return;
      }
      const rect = rectTracker.getRect(canvas);
      if (!rect || rect.width <= 0 || rect.height <= 0) return;
      const nx = ((ptr.x - rect.left) / rect.width - 0.5) * 2;
      const ny = ((ptr.y - rect.top) / rect.height - 0.5) * 2;
      sceneHandle.setPointer(nx, ny);
    });

    const handlePointerDown = (e: PointerEvent) => {
      const rect = rectTracker.getRect(canvas);
      if (!rect || rect.width <= 0 || rect.height <= 0) return;
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      sceneHandle.triggerRipple(nx, ny);
    };
    canvas.addEventListener('pointerdown', handlePointerDown, { passive: true });

    const startScheduler = () => {
      if (unsubFrame || isLost) return;
      unsubFrame = subscribe((_now, dtMs) => {
        if (isLost) return;
        sceneHandle.renderFrame(dtMs);
        if (!hasSignaledFirstFrame) {
          hasSignaledFirstFrame = true;
          onFirstFrame();
        }
      });
    };

    const stopScheduler = () => {
      unsubFrame?.();
      unsubFrame = null;
    };

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                isVisible = entry.isIntersecting;
              }
              if (isVisible && !isLost) {
                startScheduler();
              } else {
                stopScheduler();
              }
            },
            { threshold: 0.02 }
          )
        : null;
    io?.observe(canvas);

    startScheduler();

    return () => {
      stopScheduler();
      unsubPointer();
      io?.disconnect();
      ro?.disconnect();
      rectTracker.disconnect();
      canvas.removeEventListener('pointerdown', handlePointerDown);
      sceneHandle.destroy();
      handleRef.current = null;
    };
  }, [onFirstFrame, onContextLost]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="block h-full w-full cursor-pointer"
    />
  );
}
