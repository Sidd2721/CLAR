'use client';

import React, { Component, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float, PerformanceMonitor, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { HeroPoster } from './hero-poster';

class SceneErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    // Graceful fallback to static poster without polluting console
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function Slabs({ hours }: { hours: number }) {
  const days = Math.min(5, Math.max(1, Math.ceil(hours / 8)));
  const groupRef = useRef<THREE.Group>(null);
  const { pointer, invalidate } = useThree();

  useFrame(() => {
    if (!groupRef.current) return;
    const targetY = -0.55 + pointer.x * 0.14;
    const targetX = 0.45 - pointer.y * 0.1;
    groupRef.current.rotation.y += (targetY - groupRef.current.rotation.y) * 0.08;
    groupRef.current.rotation.x += (targetX - groupRef.current.rotation.x) * 0.08;
    if (
      Math.abs(targetY - groupRef.current.rotation.y) > 0.002 ||
      Math.abs(targetX - groupRef.current.rotation.x) > 0.002
    ) {
      invalidate();
    }
  });

  return (
    <group ref={groupRef} rotation={[0.45, -0.55, 0]} position={[-0.45, -0.1, 0]}>
      {Array.from({ length: 5 }, (_, i) => {
        const fill = Math.min(1, Math.max(0, (hours - i * 8) / 8));
        const active = i < days && fill > 0;
        return (
          <group key={i} position={[0, i * 0.56 - 1.0, 0]}>
            <RoundedBox args={[3.0, 0.42, 1.45]} radius={0.11} smoothness={4}>
              <meshStandardMaterial color="#18224A" roughness={0.55} />
            </RoundedBox>
            {active && (
              <RoundedBox
                args={[Math.max(0.24, 3.0 * fill), 0.44, 1.47]}
                position={[-(3.0 * (1 - fill)) / 2, 0, 0]}
                radius={0.11}
                smoothness={4}
              >
                <meshStandardMaterial
                  color="#6366F1"
                  emissive="#4F46E5"
                  emissiveIntensity={0.65}
                  roughness={0.3}
                />
              </RoundedBox>
            )}
          </group>
        );
      })}
    </group>
  );
}

function RupeeCoin({ floatEnabled }: { floatEnabled: boolean }) {
  const texture = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const grad = ctx.createRadialGradient(100, 90, 20, 128, 128, 128);
    grad.addColorStop(0, '#FFE9A8');
    grad.addColorStop(0.55, '#F5C451');
    grad.addColorStop(1, '#D99A1E');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#0C1226';
    ctx.font = 'bold 132px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('₹', 128, 134);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  const mesh = (
    <group position={[2.0, 0.9, 0.55]} rotation={[0.15, -0.35, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.66, 0.66, 0.12, 64]} />
        <meshStandardMaterial color="#F5C451" metalness={0.78} roughness={0.25} />
      </mesh>
      {texture && (
        <mesh position={[0, 0, 0.065]}>
          <circleGeometry args={[0.58, 48]} />
          <meshBasicMaterial map={texture} />
        </mesh>
      )}
    </group>
  );

  if (!floatEnabled) return mesh;
  return (
    <Float speed={1.2} rotationIntensity={0.25} floatIntensity={0.55}>
      {mesh}
    </Float>
  );
}

function DemandInvalidator({ hours }: { hours: number }) {
  const { invalidate } = useThree();
  useEffect(() => {
    invalidate();
  }, [hours, invalidate]);
  return null;
}

export default function Hero3D({ hours = 16 }: { hours?: number }) {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(true);
  const [dpr, setDpr] = useState<number>(1.5);
  const [floatEnabled, setFloatEnabled] = useState(true);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const update = (isIntersecting: boolean) => {
      setVisible(isIntersecting && !document.hidden);
    };
    const io = new IntersectionObserver(([entry]) => update(entry.isIntersecting));
    io.observe(el);
    const onVis = () => update(true);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  if (contextLost) {
    return <HeroPoster hours={hours} />;
  }

  return (
    <SceneErrorBoundary fallback={<HeroPoster hours={hours} />}>
      <div
        ref={boxRef}
        className="relative h-[280px] sm:h-[340px] w-full overflow-hidden rounded-[24px] glass gborder"
      >
        <Canvas
          dpr={[1, dpr]}
          frameloop={visible && floatEnabled ? 'always' : 'demand'}
          camera={{ position: [0, 1.1, 6.2], fov: 35 }}
          gl={{ powerPreference: 'low-power', antialias: true, alpha: true }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setContextLost(true);
            });
          }}
        >
          <PerformanceMonitor
            onDecline={() => {
              if (dpr > 1) {
                setDpr(1);
              } else {
                setFloatEnabled(false);
              }
            }}
          />
          <DemandInvalidator hours={hours} />
          <hemisphereLight args={['#c7d2fe', '#0b1020', 0.95]} />
          <directionalLight position={[3, 5, 4]} intensity={1.35} />
          <directionalLight position={[-4, 2, -3]} intensity={0.8} color="#2dd4bf" />
          <Slabs hours={hours} />
          <RupeeCoin floatEnabled={floatEnabled} />
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
}
