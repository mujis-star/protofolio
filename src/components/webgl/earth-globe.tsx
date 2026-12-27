"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export const EARTH_RADIUS = 3.6;

// Kannur, Kerala coordinates
const BEACON_LAT = 11.87;
const BEACON_LON = 75.37;

function latLonToVec3(lat: number, lon: number, r: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta)
  );
}

// Compute Y rotation that brings (lon) directly facing +Z
export function getBeaconFacingRotationY(): number {
  const p = latLonToVec3(0, BEACON_LON, 1);
  return Math.atan2(-p.x, p.z);
}

// Stylized world continent outlines (lon, lat)
const CONTINENTS: [number, number][][] = [
  // North America
  [[-168, 66], [-140, 70], [-95, 72], [-78, 63], [-55, 52], [-66, 44], [-75, 35], [-81, 25], [-90, 29], [-97, 26], [-95, 19], [-83, 9], [-78, 8], [-88, 16], [-105, 20], [-115, 31], [-125, 48], [-142, 60], [-162, 55]],
  // Greenland
  [[-52, 60], [-42, 60], [-20, 72], [-22, 81], [-55, 82], [-68, 76], [-56, 68]],
  // South America
  [[-78, 10], [-62, 10], [-50, 1], [-35, -6], [-39, -15], [-43, -23], [-53, -34], [-65, -43], [-68, -55], [-74, -49], [-71, -30], [-71, -18], [-81, -5], [-79, 2]],
  // Europe
  [[-9, 37], [-9, 43], [-2, 48], [3, 51], [8, 54], [10, 58], [5, 62], [18, 69], [30, 70], [42, 66], [42, 56], [30, 46], [26, 41], [19, 40], [14, 41], [7, 44], [0, 39], [-5, 36]],
  // UK & Ireland
  [[-6, 50], [2, 51], [1, 56], [-5, 58], [-7, 54]],
  // Africa
  [[-17, 15], [-16, 21], [-10, 31], [-5, 36], [10, 37], [20, 33], [32, 31], [42, 12], [51, 11], [41, -3], [40, -15], [35, -26], [27, -33], [18, -34], [14, -22], [12, -6], [8, 4], [-5, 5], [-12, 8]],
  // Madagascar
  [[44, -25], [47, -25], [50, -13], [46, -15]],
  // Asia (incl. India & SE Asia)
  [[27, 40], [36, 42], [44, 40], [50, 46], [56, 65], [70, 72], [105, 76], [140, 72], [175, 66], [160, 56], [142, 52], [134, 42], [129, 35], [121, 31], [118, 24], [109, 20], [104, 12], [103, 2], [99, 8], [94, 16], [88, 22], [80, 13], [77, 8], [73, 16], [68, 24], [60, 25], [56, 26], [50, 29], [48, 22], [54, 17], [43, 13], [35, 31], [35, 37]],
  // Sri Lanka
  [[79.5, 9.5], [81.8, 7.6], [80.5, 5.9], [79.6, 7.2]],
  // Japan
  [[130, 31], [134, 34], [140, 36], [144, 43], [141, 44], [138, 37], [131, 34]],
  // Indonesia / Philippines
  [[95, 5], [106, -6], [115, -8], [122, -4], [116, 4], [104, -1]],
  [[120, 14], [126, 7], [125, 13], [122, 18]],
  // Australia
  [[114, -22], [122, -18], [131, -12], [136, -12], [142, -11], [150, -21], [153, -28], [149, -37], [140, -38], [131, -32], [115, -34], [113, -26]],
  // New Zealand
  [[167, -46], [174, -41], [178, -37], [173, -35], [170, -42]],
];

const CITY_CLUSTERS: [number, number, number][] = [
  [75.37, 11.87, 12], // Kannur (hero beacon)
  [76.27, 9.93, 6],   // Kochi
  [77.59, 12.97, 8],  // Bengaluru
  [72.87, 19.07, 9],  // Mumbai
  [77.21, 28.61, 9],  // Delhi
  [80.27, 13.08, 7],  // Chennai
  [88.36, 22.57, 7],  // Kolkata
  [55.27, 25.2, 8],   // Dubai
  [46.67, 24.71, 6],  // Riyadh
  [103.82, 1.35, 7],  // Singapore
  [139.69, 35.68, 9], // Tokyo
  [121.47, 31.23, 8], // Shanghai
  [114.17, 22.32, 7], // Hong Kong
  [116.4, 39.9, 8],   // Beijing
  [100.5, 13.75, 6],  // Bangkok
  [151.21, -33.87, 7], // Sydney
  [-0.12, 51.5, 9],   // London
  [2.35, 48.85, 8],   // Paris
  [13.4, 52.52, 7],   // Berlin
  [37.62, 55.75, 7],  // Moscow
  [31.23, 30.04, 6],  // Cairo
  [28.04, -26.2, 6],  // Johannesburg
  [-74.0, 40.71, 10], // NYC
  [-87.63, 41.88, 7], // Chicago
  [-118.24, 34.05, 8], // LA
  [-122.42, 37.77, 7], // SF
  [-46.63, -23.55, 8], // Sao Paulo
  [-58.38, -34.6, 6], // Buenos Aires
];

const HUB_TARGETS: [number, number][] = [
  [55.27, 25.2],
  [103.82, 1.35],
  [139.69, 35.68],
  [-0.12, 51.5],
  [77.21, 28.61],
  [151.21, -33.87],
  [-74.0, 40.71],
];

// High-res 2048x1024 dark land/ocean base texture (crisp coastlines & arcs are rendered in true 3D vector geometry)
function createEarthBaseTexture() {
  const W = 2048;
  const H = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  const toX = (lon: number) => ((lon + 180) / 360) * W;
  const toY = (lat: number) => ((90 - lat) / 180) * H;

  const oceanGrad = ctx.createLinearGradient(0, 0, 0, H);
  oceanGrad.addColorStop(0, "#081416");
  oceanGrad.addColorStop(0.5, "#040b0e");
  oceanGrad.addColorStop(1, "#071215");
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle filled continents only — crisp vector borders are drawn in 3D on top!
  CONTINENTS.forEach((poly) => {
    ctx.beginPath();
    poly.forEach(([lon, lat], i) => {
      const x = toX(lon);
      const y = toY(lat);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = "#0c1d18";
    ctx.fill();
  });

  // Subtle fine tactical dot matrix on ocean/land for depth
  ctx.fillStyle = "rgba(53, 201, 130, 0.08)";
  for (let lon = -180; lon <= 180; lon += 10) {
    for (let lat = -70; lat <= 70; lat += 10) {
      const x = toX(lon);
      const y = toY(lat);
      ctx.fillRect(x - 1, y - 1, 2, 2);
    }
  }

  const colorMap = new THREE.CanvasTexture(canvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 8;
  colorMap.generateMipmaps = true;
  colorMap.minFilter = THREE.LinearMipmapLinearFilter;
  colorMap.magFilter = THREE.LinearFilter;
  return colorMap;
}

// Build crisp 3D line segments following spherical surface edges
function buildVectorCoastlinesGeometry(radius: number): THREE.BufferGeometry {
  const vertices: number[] = [];
  const stepDeg = 1.6;

  CONTINENTS.forEach((poly) => {
    for (let i = 0; i < poly.length; i++) {
      const [lon1, lat1] = poly[i];
      const [lon2, lat2] = poly[(i + 1) % poly.length];
      const dLon = lon2 - lon1;
      const dLat = lat2 - lat1;
      const dist = Math.hypot(dLon, dLat);
      const segs = Math.max(1, Math.ceil(dist / stepDeg));

      for (let s = 0; s < segs; s++) {
        const t0 = s / segs;
        const t1 = (s + 1) / segs;
        const p0 = latLonToVec3(lat1 + dLat * t0, lon1 + dLon * t0, radius);
        const p1 = latLonToVec3(lat1 + dLat * t1, lon1 + dLon * t1, radius);
        vertices.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
      }
    }
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  return geo;
}

// Build crisp 3D elevated network arcs from Kannur to global hubs
function buildVectorArcsGeometry(radius: number): THREE.BufferGeometry {
  const vertices: number[] = [];
  const origin = latLonToVec3(BEACON_LAT, BEACON_LON, radius);

  HUB_TARGETS.forEach(([lon, lat]) => {
    const dest = latLonToVec3(lat, lon, radius);
    const angularDist = origin.angleTo(dest);
    const peakH = radius + 0.18 + angularDist * 0.42;
    const mid = origin.clone().add(dest).normalize().multiplyScalar(peakH);
    const curve = new THREE.QuadraticBezierCurve3(origin, mid, dest);
    const pts = curve.getPoints(40);
    for (let i = 0; i < pts.length - 1; i++) {
      vertices.push(
        pts[i].x, pts[i].y, pts[i].z,
        pts[i + 1].x, pts[i + 1].y, pts[i + 1].z
      );
    }
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  return geo;
}

// Build crisp anti-aliased 3D city light points directly on sphere surface
function buildCityPointsGeometry(radius: number): {
  geo: THREE.BufferGeometry;
} {
  const positions: number[] = [];
  const colors: number[] = [];
  const emerald = new THREE.Color("#35c982");
  const lime = new THREE.Color("#d9ff66");

  CITY_CLUSTERS.forEach(([lon, lat, count], idx) => {
    const isKannur = idx === 0;
    // Main hub point
    const mainPos = latLonToVec3(lat, lon, radius);
    positions.push(mainPos.x, mainPos.y, mainPos.z);
    const c = isKannur ? lime : emerald;
    colors.push(c.r, c.g, c.b);

    // Subtle crisp cluster satellites around each hub
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + idx * 0.7;
      const spread = (isKannur ? 0.65 : 0.45) + ((i * 5) % 9) * 0.22;
      const p = latLonToVec3(
        lat + Math.sin(ang) * spread * 0.7,
        lon + Math.cos(ang) * spread,
        radius
      );
      positions.push(p.x, p.y, p.z);
      const col = i % 3 === 0 || isKannur ? lime : emerald;
      colors.push(col.r, col.g, col.b);
    }
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  return { geo };
}

// Soft circular sprite texture for crisp round GL points (never blocky squares)
function createPointSprite(): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.28, "rgba(255,255,255,0.9)");
  grad.addColorStop(0.6, "rgba(255,255,255,0.18)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

interface EarthGlobeProps {
  visibilityRef: React.MutableRefObject<number>;
  scrollProgressRef: React.MutableRefObject<number>;
}

export function EarthGlobe({ visibilityRef, scrollProgressRef }: EarthGlobeProps) {
  const rootRef = useRef<THREE.Group>(null);
  const planetRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const beaconRingRef = useRef<THREE.Mesh>(null);
  const beaconOuterRef = useRef<THREE.Mesh>(null);

  const sphereMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const coastMatRef = useRef<THREE.LineBasicMaterial>(null);
  const arcsMatRef = useRef<THREE.LineBasicMaterial>(null);
  const cityMatRef = useRef<THREE.PointsMaterial>(null);
  const wireMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const ring1MatRef = useRef<THREE.MeshBasicMaterial>(null);
  const ring2MatRef = useRef<THREE.MeshBasicMaterial>(null);

  const colorMap = useMemo(() => createEarthBaseTexture(), []);
  const coastGeo = useMemo(() => buildVectorCoastlinesGeometry(EARTH_RADIUS + 0.012), []);
  const arcsGeo = useMemo(() => buildVectorArcsGeometry(EARTH_RADIUS + 0.016), []);
  const { geo: cityGeo } = useMemo(() => buildCityPointsGeometry(EARTH_RADIUS + 0.024), []);
  const pointSprite = useMemo(() => createPointSprite(), []);

  const atmosphereMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color("#35c982") },
          uAccent: { value: new THREE.Color("#b7e34b") },
          uOpacity: { value: 1.0 },
        },
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vViewPos;
          void main() {
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mvPosition.xyz;
            vNormal = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform vec3 uAccent;
          uniform float uOpacity;
          varying vec3 vNormal;
          varying vec3 vViewPos;
          void main() {
            vec3 viewDir = normalize(vViewPos);
            float fresnel = pow(1.0 - abs(dot(vNormal, viewDir)), 3.6);
            vec3 col = mix(uColor, uAccent, smoothstep(0.45, 0.96, fresnel) * 0.42);
            gl_FragColor = vec4(col, fresnel * 0.65 * uOpacity);
          }
        `,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    []
  );

  const beaconPos = useMemo(
    () => latLonToVec3(BEACON_LAT, BEACON_LON, EARTH_RADIUS + 0.032),
    []
  );
  const beaconQuat = useMemo(() => {
    const q = new THREE.Quaternion();
    const normal = beaconPos.clone().normalize();
    q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    return q;
  }, [beaconPos]);

  const baseRotY = useMemo(() => getBeaconFacingRotationY(), []);

  useEffect(() => {
    return () => {
      colorMap.dispose();
      coastGeo.dispose();
      arcsGeo.dispose();
      cityGeo.dispose();
      pointSprite.dispose();
      atmosphereMaterial.dispose();
    };
  }, [colorMap, coastGeo, arcsGeo, cityGeo, pointSprite, atmosphereMaterial]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const vis = visibilityRef.current;
    const prog = scrollProgressRef.current;

    if (!rootRef.current) return;
    rootRef.current.visible = vis > 0.01;
    if (vis <= 0.01) return;

    if (planetRef.current) {
      const alignMix = THREE.MathUtils.smoothstep(prog, 0.08, 0.42);
      const idleSpin = baseRotY - 0.18 + Math.sin(t * 0.18) * 0.22;
      planetRef.current.rotation.y = THREE.MathUtils.lerp(idleSpin, baseRotY, alignMix);
      planetRef.current.rotation.x = THREE.MathUtils.lerp(0.18, 0.21, alignMix);
    }

    if (ring1Ref.current) ring1Ref.current.rotation.z = t * 0.08;
    if (ring2Ref.current) ring2Ref.current.rotation.z = -t * 0.06;

    if (beaconRingRef.current) {
      beaconRingRef.current.scale.setScalar(1 + 0.3 * Math.sin(t * 3.8));
    }
    if (beaconOuterRef.current) {
      const wave = (t * 0.9) % 1;
      beaconOuterRef.current.scale.setScalar(0.8 + wave * 2.4);
      const mat = beaconOuterRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - wave) * 0.8 * vis;
    }

    if (sphereMatRef.current) sphereMatRef.current.opacity = vis;
    if (coastMatRef.current) coastMatRef.current.opacity = 0.88 * vis;
    if (arcsMatRef.current) arcsMatRef.current.opacity = 0.52 * vis;
    if (cityMatRef.current) cityMatRef.current.opacity = 0.95 * vis;
    if (wireMatRef.current) wireMatRef.current.opacity = 0.09 * vis;
    if (ring1MatRef.current) ring1MatRef.current.opacity = 0.28 * vis;
    if (ring2MatRef.current) ring2MatRef.current.opacity = 0.18 * vis;
    atmosphereMaterial.uniforms.uOpacity.value = vis;
  });

  return (
    <group ref={rootRef}>
      <group ref={planetRef} rotation={[0.18, baseRotY, 0]}>
        {/* Core Digital Earth Sphere (crisp 2K land/ocean fill) */}
        <mesh>
          <sphereGeometry args={[EARTH_RADIUS, 96, 96]} />
          <meshStandardMaterial
            ref={sphereMatRef}
            map={colorMap}
            roughness={0.58}
            metalness={0.35}
            transparent
          />
        </mesh>

        {/* TRUE 3D VECTOR COASTLINES — infinitely crisp at any zoom */}
        <lineSegments geometry={coastGeo}>
          <lineBasicMaterial
            ref={coastMatRef}
            color="#35c982"
            transparent
            opacity={0.88}
            depthWrite={false}
          />
        </lineSegments>

        {/* TRUE 3D ELEVATED NETWORK ARCS FROM KANNUR */}
        <lineSegments geometry={arcsGeo}>
          <lineBasicMaterial
            ref={arcsMatRef}
            color="#b7e34b"
            transparent
            opacity={0.52}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </lineSegments>

        {/* CRISP ROUND 3D CITY LIGHT NODES */}
        <points geometry={cityGeo}>
          <pointsMaterial
            ref={cityMatRef}
            map={pointSprite}
            size={0.14}
            sizeAttenuation
            vertexColors
            transparent
            opacity={0.95}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </points>

        {/* Subtle Geodesic Wireframe Shell */}
        <mesh>
          <sphereGeometry args={[EARTH_RADIUS * 1.006, 36, 20]} />
          <meshBasicMaterial
            ref={wireMatRef}
            color="#35c982"
            wireframe
            transparent
            opacity={0.09}
            depthWrite={false}
          />
        </mesh>

        {/* Pulsing Kannur, Kerala Entry Beacon */}
        <group position={beaconPos} quaternion={beaconQuat}>
          <mesh>
            <circleGeometry args={[0.068, 32]} />
            <meshBasicMaterial color="#d9ff66" toneMapped={false} />
          </mesh>
          <mesh ref={beaconRingRef}>
            <ringGeometry args={[0.115, 0.145, 48]} />
            <meshBasicMaterial color="#b7e34b" transparent opacity={0.92} side={THREE.DoubleSide} />
          </mesh>
          <mesh ref={beaconOuterRef}>
            <ringGeometry args={[0.15, 0.18, 48]} />
            <meshBasicMaterial color="#35c982" transparent opacity={0.65} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0, 0.55]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.007, 0.028, 1.1, 12]} />
            <meshBasicMaterial color="#b7e34b" transparent opacity={0.55} />
          </mesh>
        </group>

        {/* Sleek Fresnel Atmosphere Rim Glow */}
        <mesh scale={1.09}>
          <sphereGeometry args={[EARTH_RADIUS, 64, 64]} />
          <primitive object={atmosphereMaterial} attach="material" />
        </mesh>
      </group>

      {/* Tilted Orbital Ring 1 + Satellite Node */}
      <mesh ref={ring1Ref} rotation={[Math.PI / 2.25, 0.35, 0]}>
        <torusGeometry args={[EARTH_RADIUS * 1.48, 0.011, 12, 160]} />
        <meshBasicMaterial ref={ring1MatRef} color="#35c982" transparent opacity={0.28} />
        <mesh position={[EARTH_RADIUS * 1.48, 0, 0]}>
          <sphereGeometry args={[0.062, 16, 16]} />
          <meshBasicMaterial color="#b7e34b" />
        </mesh>
      </mesh>

      {/* Tilted Orbital Ring 2 + Counter Satellite Node */}
      <mesh ref={ring2Ref} rotation={[Math.PI / 1.75, -0.45, 0]}>
        <torusGeometry args={[EARTH_RADIUS * 1.72, 0.008, 12, 160]} />
        <meshBasicMaterial ref={ring2MatRef} color="#b7e34b" transparent opacity={0.18} />
        <mesh position={[-EARTH_RADIUS * 1.72, 0, 0]}>
          <sphereGeometry args={[0.048, 12, 12]} />
          <meshBasicMaterial color="#35c982" />
        </mesh>
      </mesh>
    </group>
  );
}
