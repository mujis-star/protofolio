"use client";

import { useEffect, useState, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Stars, Float, MeshDistortMaterial, TorusKnot } from "@react-three/drei";
import * as THREE from "three";

function ScrollCamera() {
  useFrame((state) => {
    const scrollY = window.scrollY;
    // Subtle zoom in and out, rather than flying infinitely forward
    state.camera.position.z = THREE.MathUtils.lerp(state.camera.position.z, 12 + Math.sin(scrollY * 0.001) * 5, 0.05);
    state.camera.rotation.z = THREE.MathUtils.lerp(state.camera.rotation.z, scrollY * 0.0002, 0.05);
  });
  return null;
}

function CyberCore() {
  const mesh1 = useRef<THREE.Mesh>(null);
  const mesh2 = useRef<THREE.Mesh>(null);
  const mat1 = useRef<any>(null);
  const mat2 = useRef<any>(null);
  
  const targetColor1 = new THREE.Color();
  const targetColor2 = new THREE.Color();

  useFrame((state) => {
    const scrollY = window.scrollY;
    const scrollFactor = scrollY * 0.002;

    if (mesh1.current) {
      mesh1.current.rotation.x = state.clock.getElapsedTime() * 0.05 + scrollFactor;
      mesh1.current.rotation.y = state.clock.getElapsedTime() * 0.1 + scrollFactor * 0.5;
      // Keep on screen: oscillate Y and X based on scroll instead of linear movement
      mesh1.current.position.y = THREE.MathUtils.lerp(mesh1.current.position.y, Math.sin(scrollY * 0.0015) * 8, 0.05);
      mesh1.current.position.x = THREE.MathUtils.lerp(mesh1.current.position.x, 10 + Math.cos(scrollY * 0.001) * 4, 0.05);
    }
    
    if (mesh2.current) {
      mesh2.current.rotation.x = -state.clock.getElapsedTime() * 0.08 - scrollFactor;
      mesh2.current.rotation.z = state.clock.getElapsedTime() * 0.12 + scrollFactor * 0.8;
      mesh2.current.position.y = THREE.MathUtils.lerp(mesh2.current.position.y, 5 + Math.cos(scrollY * 0.0015) * 8, 0.05);
      mesh2.current.position.x = THREE.MathUtils.lerp(mesh2.current.position.x, -15 + Math.sin(scrollY * 0.001) * 4, 0.05);
    }

    // Dynamic Color Shifting based on scroll depth
    if (mat1.current) {
      const hue1 = (0.6 + scrollY * 0.0001) % 1; // Starts blueish, shifts across spectrum
      targetColor1.setHSL(hue1, 0.9, 0.6);
      mat1.current.color.lerp(targetColor1, 0.05);
      mat1.current.emissive.lerp(targetColor1, 0.05);
    }

    if (mat2.current) {
      const hue2 = (0.5 + scrollY * 0.00015) % 1; // Starts cyan, shifts slightly faster
      targetColor2.setHSL(hue2, 0.9, 0.5);
      mat2.current.color.lerp(targetColor2, 0.05);
      mat2.current.emissive.lerp(targetColor2, 0.05);
    }
  });

  return (
    <Float speed={2} rotationIntensity={0.45} floatIntensity={0.85}>
      <TorusKnot ref={mesh1} args={[9, 1.5, 256, 32]} position={[14, 0, -22]}>
        <MeshDistortMaterial
          ref={mat1}
          color="#3b82f6"
          emissive="#6366f1"
          emissiveIntensity={0.35}
          wireframe
          transparent
          opacity={0.2}
          distort={0.28}
          speed={1.5}
          roughness={0.2}
          metalness={0.9}
        />
      </TorusKnot>

      <TorusKnot ref={mesh2} args={[12, 0.5, 128, 32]} position={[-18, 12, -28]}>
        <MeshDistortMaterial
          ref={mat2}
          color="#0ea5e9"
          emissive="#06b6d4"
          emissiveIntensity={0.32}
          wireframe
          transparent
          opacity={0.18}
          distort={0.16}
          speed={1.2}
        />
      </TorusKnot>
    </Float>
  );
}

export function AnimatedBackground() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div
        className="fixed inset-0 z-[-2]"
        style={{ background: "radial-gradient(ellipse 100% 80% at 50% 0%, #1a2438 0%, #0f172a 55%, #0c1220 100%)" }}
      />
    );
  }

  return (
    <div
      className="fixed inset-0 z-[-2] pointer-events-none"
      style={{ background: "radial-gradient(ellipse 100% 80% at 50% 0%, #1a2438 0%, #0f172a 55%, #0c1220 100%)" }}
    >
      <Canvas camera={{ position: [0, 0, 10], fov: 60 }} dpr={[1, 2]}>
        <ScrollCamera />
        <ambientLight intensity={0.32} />
        <directionalLight position={[10, 10, 5]} intensity={1.5} color="#93c5fd" />
        <directionalLight position={[-10, -10, -5]} intensity={1.2} color="#22d3ee" />
        
        <CyberCore />
        <Stars radius={100} depth={50} count={1800} factor={2.8} saturation={0.2} fade speed={1.1} />
      </Canvas>
      
      {/* Crisp subtle cobalt accent — zero milky haze */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_75%_20%,rgba(59,130,246,0.08),transparent_65%)] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(8,12,22,0.55)_100%)] pointer-events-none" />
    </div>
  );
}
