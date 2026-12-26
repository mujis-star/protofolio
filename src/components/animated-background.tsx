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

    // Restrained Graphite + Lime-Sage palette drift as user scrolls
    if (mat1.current) {
      targetColor1.set("#b7e34b");
      mat1.current.color.lerp(targetColor1, 0.05);
      mat1.current.emissive.lerp(new THREE.Color("#263018"), 0.05);
    }

    if (mat2.current) {
      targetColor2.set("#35c982");
      mat2.current.color.lerp(targetColor2, 0.05);
      mat2.current.emissive.lerp(new THREE.Color("#142820"), 0.05);
    }
  });

  return (
    <Float speed={2} rotationIntensity={0.45} floatIntensity={0.85}>
      <TorusKnot ref={mesh1} args={[9, 1.5, 256, 32]} position={[14, 0, -24]}>
        <MeshDistortMaterial
          ref={mat1}
          color="#b7e34b"
          emissive="#263018"
          emissiveIntensity={0.22}
          wireframe
          transparent
          opacity={0.11}
          distort={0.22}
          speed={1.2}
          roughness={0.35}
          metalness={0.85}
        />
      </TorusKnot>

      <TorusKnot ref={mesh2} args={[12, 0.5, 128, 32]} position={[-18, 12, -30]}>
        <MeshDistortMaterial
          ref={mat2}
          color="#35c982"
          emissive="#142820"
          emissiveIntensity={0.18}
          wireframe
          transparent
          opacity={0.09}
          distort={0.14}
          speed={1.0}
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
        style={{ background: "#101114" }}
      />
    );
  }

  return (
    <div
      className="fixed inset-0 z-[-2] pointer-events-none"
      style={{ background: "radial-gradient(ellipse 90% 65% at 50% 0%, #16181e 0%, #101114 68%)" }}
    >
      <Canvas camera={{ position: [0, 0, 10], fov: 60 }} dpr={[1, 2]}>
        <ScrollCamera />
        <ambientLight intensity={0.28} />
        <directionalLight position={[10, 10, 5]} intensity={1.1} color="#e5e8ef" />
        <directionalLight position={[-10, -10, -5]} intensity={0.8} color="#b7e34b" />
        
        <CyberCore />
        <Stars radius={100} depth={50} count={1100} factor={2.2} saturation={0} fade speed={0.8} />
      </Canvas>
      
      {/* Restrained editorial graphite top glow — crisp & zero neon wash */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_35%_at_75%_18%,rgba(183,227,75,0.035),transparent_70%)] pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_50%,rgba(10,11,14,0.55)_100%)] pointer-events-none" />
    </div>
  );
}
