"use client";

import { ReactNode, useEffect, useRef } from "react";
import { ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

interface Targetable3DProps {
  label: string;
  meta?: string;
  status?: string;
  children: ReactNode;
}

const _box = new THREE.Box3();
const _corners = Array.from({ length: 8 }, () => new THREE.Vector3());

export function dispatch3DTarget(
  detail: { x: number; y: number; w: number; h: number; label: string; meta?: string; status?: string } | null
) {
  window.dispatchEvent(new CustomEvent("cursor:3d-target", { detail }));
}

export function Targetable3D({ label, meta, status, children }: Targetable3DProps) {
  const groupRef = useRef<THREE.Group>(null);
  const hoveredRef = useRef(false);
  const { camera, size, gl } = useThree();

  useEffect(() => {
    return () => {
      if (hoveredRef.current) {
        hoveredRef.current = false;
        dispatch3DTarget(null);
      }
    };
  }, []);

  useFrame(() => {
    if (!hoveredRef.current || !groupRef.current) return;

    _box.setFromObject(groupRef.current);
    if (_box.isEmpty()) return;

    const { min, max } = _box;
    _corners[0].set(min.x, min.y, min.z);
    _corners[1].set(min.x, min.y, max.z);
    _corners[2].set(min.x, max.y, min.z);
    _corners[3].set(min.x, max.y, max.z);
    _corners[4].set(max.x, min.y, min.z);
    _corners[5].set(max.x, min.y, max.z);
    _corners[6].set(max.x, max.y, min.z);
    _corners[7].set(max.x, max.y, max.z);

    const rect = gl.domElement.getBoundingClientRect();
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (let i = 0; i < 8; i++) {
      _corners[i].project(camera);
      const sx = rect.left + ((_corners[i].x + 1) * 0.5) * size.width;
      const sy = rect.top + ((-_corners[i].y + 1) * 0.5) * size.height;
      if (sx < minX) minX = sx;
      if (sy < minY) minY = sy;
      if (sx > maxX) maxX = sx;
      if (sy > maxY) maxY = sy;
    }

    const w = Math.max(24, maxX - minX);
    const h = Math.max(24, maxY - minY);
    if (w < size.width * 0.85 && h < size.height * 0.85) {
      dispatch3DTarget({ x: minX, y: minY, w, h, label, meta, status });
    }
  });

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    hoveredRef.current = true;
  };

  const handleOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    hoveredRef.current = false;
    dispatch3DTarget(null);
  };

  return (
    <group ref={groupRef} onPointerOver={handleOver} onPointerOut={handleOut}>
      {children}
    </group>
  );
}
