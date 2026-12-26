"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { MeshReflectorMaterial } from "@react-three/drei";
import * as THREE from "three";
import type { PhotoItem } from "@/types/photo";
import {
  createColumnTexture,
  createConcreteWallTexture,
  createExhibitionCardCanvas,
  createFloorRoughnessTexture,
  createGlowTexture,
} from "./HallTextureUtils";

interface GalleryHall3DProps {
  photos: PhotoItem[];
  scrollProgressRef: React.MutableRefObject<number>;
  onSelectPhoto: (photo: PhotoItem) => void;
  onHoverPhoto?: (photo: PhotoItem | null) => void;
  onReady?: () => void;
  activePhotoId?: string | null;
}

const CARD_SPACING = 6.8;
const START_CARD_Z = -4.2;
const HALL_HEIGHT = 5.5;
const COLUMN_X = 4.95;
const COLUMN_SPACING = 7.4;

function computeMonolithSize(aspectRatio: number, isMobile: boolean) {
  const safeRatio = Math.max(0.55, Math.min(2.35, aspectRatio || 1.4));
  const maxW = isMobile ? 2.15 : 3.25;
  const maxH = isMobile ? 2.2 : 2.65;
  let w = maxW;
  let h = w / safeRatio;
  if (h > maxH) {
    h = maxH;
    w = h * safeRatio;
  }
  return { w, h };
}

interface MonolithCardProps {
  photo: PhotoItem;
  index: number;
  position: [number, number, number];
  rotationY: number;
  isMobile: boolean;
  onSelect: (photo: PhotoItem, worldPos: THREE.Vector3) => void;
  onHover: (photo: PhotoItem | null) => void;
  isFocused: boolean;
}

function MonolithCard({
  photo,
  index,
  position,
  rotationY,
  isMobile,
  onSelect,
  onHover,
  isFocused,
}: MonolithCardProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const [texture, setTexture] = useState<THREE.CanvasTexture | null>(null);
  const [naturalAspect, setNaturalAspect] = useState(photo.aspect_ratio || 1.45);

  useEffect(() => {
    let active = true;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (!active) return;
      setNaturalAspect(img.naturalWidth / Math.max(1, img.naturalHeight));
      const tex = createExhibitionCardCanvas(
        img,
        photo.title,
        photo.subtitle,
        photo.category,
        index
      );
      setTexture((prev) => {
        prev?.dispose();
        return tex;
      });
    };
    img.src = photo.image_url;
    return () => {
      active = false;
    };
  }, [photo.image_url, photo.title, photo.subtitle, photo.category, index]);

  useEffect(() => {
    return () => {
      texture?.dispose();
    };
  }, [texture]);

  const { w, h } = useMemo(
    () => computeMonolithSize(naturalAspect, isMobile),
    [naturalAspect, isMobile]
  );

  const baseY = h / 2 + 0.14;

  useFrame((state, delta) => {
    const grp = groupRef.current;
    if (!grp) return;
    const t = state.clock.getElapsedTime();
    const bob = Math.sin(t * 0.85 + index * 1.15) * 0.032;
    const targetY = baseY + bob + (hovered ? 0.12 : 0);
    const targetScale = hovered || isFocused ? 1.045 : 1.0;
    const dt = Math.min(delta, 0.05);
    grp.position.y = THREE.MathUtils.lerp(grp.position.y, targetY, dt * 6.5);
    const s = THREE.MathUtils.lerp(grp.scale.x, targetScale, dt * 7);
    grp.scale.set(s, s, s);
  });

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    if (!groupRef.current) return;
    const worldPos = new THREE.Vector3();
    groupRef.current.getWorldPosition(worldPos);
    onSelect(photo, worldPos);
  };

  return (
    <group
      ref={groupRef}
      position={[position[0], baseY, position[2]]}
      rotation={[0, rotationY, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
        onHover(photo);
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "auto";
        onHover(null);
      }}
      onClick={handleClick}
    >
      {/* Heavy dark architectural monolith casing */}
      <mesh position={[0, 0, -0.09]} castShadow={false}>
        <boxGeometry args={[w + 0.16, h + 0.16, 0.16]} />
        <meshStandardMaterial
          color="#171411"
          roughness={0.55}
          metalness={0.35}
        />
      </mesh>

      {/* Subtle warm bronze rim bevel on outer edge */}
      <mesh position={[0, 0, -0.005]}>
        <planeGeometry args={[w + 0.07, h + 0.07]} />
        <meshBasicMaterial
          color={hovered ? "#ffbe2e" : "#80612d"}
          transparent
          opacity={hovered ? 0.65 : 0.25}
        />
      </mesh>

      {/* Crisp exhibition photograph face */}
      <mesh position={[0, 0, 0.002]}>
        <planeGeometry args={[w, h]} />
        {texture ? (
          <meshBasicMaterial map={texture} toneMapped={false} />
        ) : (
          <meshStandardMaterial color="#211d18" roughness={0.6} />
        )}
      </mesh>

      {/* Signature warm-amber pedestal glow strip beneath every card (matching reference!) */}
      <mesh position={[0, -h / 2 - 0.11, 0.04]}>
        <boxGeometry args={[w + 0.26, 0.036, 0.18]} />
        <meshBasicMaterial
          color={hovered ? "#ffd25c" : "#f0a629"}
          toneMapped={false}
        />
      </mesh>

      {/* Soft grounded amber halo bouncing onto the reflective floor */}
      <mesh position={[0, -h / 2 - 0.135, 0.05]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[w + 0.7, 0.55]} />
        <meshBasicMaterial
          color="#ffaa22"
          transparent
          opacity={hovered ? 0.28 : 0.15}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

interface HallSceneProps {
  photos: PhotoItem[];
  scrollProgressRef: React.MutableRefObject<number>;
  onSelectPhoto: (photo: PhotoItem) => void;
  onHoverPhoto?: (photo: PhotoItem | null) => void;
  onReady?: () => void;
  activePhotoId?: string | null;
}

function HallScene({
  photos,
  scrollProgressRef,
  onSelectPhoto,
  onHoverPhoto,
  onReady,
  activePhotoId,
}: HallSceneProps) {
  const { camera, size, pointer } = useThree();
  const isMobile = size.width < 768;

  const currentZRef = useRef(5.6);
  const currentXRef = useRef(0);
  const currentYRef = useRef(1.95);
  const zoomTargetRef = useRef<{
    photo: PhotoItem;
    worldPos: THREE.Vector3;
    startedAt: number;
  } | null>(null);

  const wallTex = useMemo(() => createConcreteWallTexture(), []);
  const columnTex = useMemo(() => createColumnTexture(), []);
  const floorRoughTex = useMemo(() => createFloorRoughnessTexture(), []);
  const glowTex = useMemo(() => createGlowTexture(), []);

  useEffect(() => {
    onReady?.();
    return () => {
      wallTex.dispose();
      columnTex.dispose();
      floorRoughTex.dispose();
      glowTex.dispose();
    };
  }, [wallTex, columnTex, floorRoughTex, glowTex, onReady]);

  const cardPositions = useMemo(() => {
    return photos.map((_, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (isMobile ? 0.9 : 2.32);
      const z = START_CARD_Z - i * CARD_SPACING;
      const rotY = side * (isMobile ? -0.14 : -0.26);
      return { x, z, rotY, side };
    });
  }, [photos, isMobile]);

  const hallLength = useMemo(
    () => Math.max(76, photos.length * CARD_SPACING + 48),
    [photos.length]
  );

  const columnZList = useMemo(() => {
    const arr: number[] = [];
    for (let z = 3; z > -hallLength; z -= COLUMN_SPACING) {
      arr.push(z);
    }
    return arr;
  }, [hallLength]);

  const lightZList = useMemo(() => {
    const arr: number[] = [];
    for (let z = 2; z > -hallLength; z -= 6.2) {
      arr.push(z);
    }
    return arr;
  }, [hallLength]);

  const maxTravelZ = useMemo(() => {
    if (photos.length <= 1) return 2;
    return START_CARD_Z - (photos.length - 1) * CARD_SPACING + 5.8;
  }, [photos.length]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);

    // Camera fly-in transition when a card is clicked
    if (zoomTargetRef.current) {
      const { photo, worldPos, startedAt } = zoomTargetRef.current;
      const elapsed = state.clock.getElapsedTime() - startedAt;
      const targetPos = new THREE.Vector3(
        worldPos.x * 0.72,
        worldPos.y,
        worldPos.z + 2.5
      );
      camera.position.lerp(targetPos, dt * 5.2);
      camera.lookAt(worldPos.x, worldPos.y, worldPos.z - 0.5);
      if (elapsed > 0.52) {
        zoomTargetRef.current = null;
        onSelectPhoto(photo);
      }
      return;
    }

    const startZ = isMobile ? 6.4 : 4.2;
    const progress = THREE.MathUtils.clamp(scrollProgressRef.current, 0, 1);
    const desiredZ = THREE.MathUtils.lerp(startZ, maxTravelZ, progress);

    // Subtle mouse parallax & breathing camera motion matching reference cinema feel
    const t = state.clock.getElapsedTime();
    const swayX = pointer.x * (isMobile ? 0.16 : 0.42) + Math.sin(t * 0.35) * 0.04;
    const swayY =
      (isMobile ? 1.85 : 1.78) +
      pointer.y * 0.16 +
      Math.cos(t * 0.45) * 0.025;

    currentZRef.current = THREE.MathUtils.lerp(currentZRef.current, desiredZ, dt * 5.2);
    currentXRef.current = THREE.MathUtils.lerp(currentXRef.current, swayX, dt * 3.8);
    currentYRef.current = THREE.MathUtils.lerp(currentYRef.current, swayY, dt * 3.8);

    camera.position.set(currentXRef.current, currentYRef.current, currentZRef.current);
    camera.lookAt(
      currentXRef.current * 0.35,
      1.68 + pointer.y * 0.08,
      currentZRef.current - 16
    );
  });

  const handleSelectWithZoom = (photo: PhotoItem, worldPos: THREE.Vector3) => {
    zoomTargetRef.current = {
      photo,
      worldPos,
      startedAt: -1, // overwritten below with clock? Use performance fallback via ref flag:
    };
    // Trigger immediate smooth zoom then open modal after 460ms
    window.setTimeout(() => {
      zoomTargetRef.current = null;
      onSelectPhoto(photo);
    }, 460);
  };

  // Keep startedAt safe so zoom finishes cleanly inside useFrame OR timeout
  const handleSelectSafe = (photo: PhotoItem, worldPos: THREE.Vector3) => {
    handleSelectWithZoom(photo, worldPos);
    if (zoomTargetRef.current) {
      zoomTargetRef.current.startedAt = Number.MAX_SAFE_INTEGER;
    }
  };

  const colX = isMobile ? 3.45 : COLUMN_X;
  const wallX = isMobile ? 4.8 : 6.7;

  return (
    <>
      <color attach="background" args={["#120f0b"]} />
      <fog attach="fog" args={["#110e09", 14, 58]} />

      {/* Warm subterranean ambient + golden ceiling bounce matching reference video */}
      <ambientLight intensity={0.95} color="#bfa269" />
      <hemisphereLight args={["#ffca5c", "#2d261c", 1.15]} />
      <directionalLight position={[0, 5.2, 6]} intensity={0.95} color="#ffdc94" />

      {/* Reflective dark obsidian gallery floor mirroring lights, columns & cards */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -hallLength / 2 + 6]}>
        <planeGeometry args={[20, hallLength + 20]} />
        <MeshReflectorMaterial
          mirror={isMobile ? 0.65 : 0.78}
          blur={isMobile ? [140, 48] : [200, 64]}
          resolution={isMobile ? 256 : 512}
          mixBlur={0.75}
          mixStrength={2.9}
          roughness={0.22}
          roughnessMap={floorRoughTex}
          depthScale={0}
          color="#2c251b"
          metalness={0.35}
        />
      </mesh>

      {/* Coffered subterranean concrete ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, HALL_HEIGHT, -hallLength / 2 + 6]}>
        <planeGeometry args={[18, hallLength + 20]} />
        <meshStandardMaterial
          map={wallTex}
          color="#8f815d"
          emissive="#2d2414"
          emissiveIntensity={0.45}
          roughness={0.88}
          metalness={0.05}
        />
      </mesh>

      {/* Flanking textured subterranean walls */}
      <mesh rotation={[0, Math.PI / 2, 0]} position={[-wallX, HALL_HEIGHT / 2, -hallLength / 2 + 6]}>
        <planeGeometry args={[hallLength + 20, HALL_HEIGHT]} />
        <meshStandardMaterial
          map={wallTex}
          color="#786b4c"
          emissive="#1e180d"
          emissiveIntensity={0.4}
          roughness={0.92}
        />
      </mesh>
      <mesh rotation={[0, -Math.PI / 2, 0]} position={[wallX, HALL_HEIGHT / 2, -hallLength / 2 + 6]}>
        <planeGeometry args={[hallLength + 20, HALL_HEIGHT]} />
        <meshStandardMaterial
          map={wallTex}
          color="#786b4c"
          emissive="#1e180d"
          emissiveIntensity={0.4}
          roughness={0.92}
        />
      </mesh>

      {/* Continuous glowing warm amber longitudinal ceiling rails matching reference */}
      {[-colX + 0.85, colX - 0.85].map((rx, idx) => (
        <mesh key={idx} position={[rx, HALL_HEIGHT - 0.1, -hallLength / 2 + 6]}>
          <boxGeometry args={[0.055, 0.045, hallLength + 20]} />
          <meshBasicMaterial color="#ffbe33" toneMapped={false} fog={false} />
        </mesh>
      ))}

      {/* Classical architectural colonnade on both sides */}
      {columnZList.map((z) => (
        <React.Fragment key={`col-pair-${z}`}>
          {[-colX, colX].map((x, sideIdx) => (
            <group key={`col-${sideIdx}-${z}`} position={[x, 0, z]}>
              {/* Square plinth base */}
              <mesh position={[0, 0.18, 0]}>
                <boxGeometry args={[1.1, 0.36, 1.1]} />
                <meshStandardMaterial color="#6e6451" roughness={0.78} />
              </mesh>
              {/* Base torus ring */}
              <mesh position={[0, 0.41, 0]}>
                <cylinderGeometry args={[0.42, 0.48, 0.12, 16]} />
                <meshStandardMaterial color="#80755f" roughness={0.74} />
              </mesh>
              {/* Cylindrical classical shaft */}
              <mesh position={[0, HALL_HEIGHT / 2, 0]}>
                <cylinderGeometry args={[0.28, 0.33, HALL_HEIGHT - 0.9, 18]} />
                <meshStandardMaterial
                  map={columnTex}
                  color="#c2b59d"
                  emissive="#1f1a12"
                  emissiveIntensity={0.35}
                  roughness={0.72}
                  metalness={0.04}
                />
              </mesh>
              {/* Capital necking */}
              <mesh position={[0, HALL_HEIGHT - 0.4, 0]}>
                <cylinderGeometry args={[0.48, 0.32, 0.18, 16]} />
                <meshStandardMaterial color="#968973" roughness={0.74} />
              </mesh>
              {/* Square abacus capital */}
              <mesh position={[0, HALL_HEIGHT - 0.18, 0]}>
                <boxGeometry args={[1.08, 0.28, 1.08]} />
                <meshStandardMaterial color="#7d725d" roughness={0.78} />
              </mesh>
            </group>
          ))}
        </React.Fragment>
      ))}

      {/* Twin rows of glowing warm amber rectangular ceiling fixtures */}
      {lightZList.map((z) => (
        <React.Fragment key={`light-row-${z}`}>
          {[-1.55, 1.55].map((lx, idx) => (
            <group key={`light-${idx}-${z}`} position={[lx, HALL_HEIGHT - 0.1, z]}>
              {/* Dark recessed fixture bezel */}
              <mesh position={[0, 0.03, 0]}>
                <boxGeometry args={[0.88, 0.05, 1.9]} />
                <meshBasicMaterial color="#1f1a12" />
              </mesh>
              {/* Bright warm amber emissive panel (un-fogged so corridor depth glows!) */}
              <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.005, 0]}>
                <planeGeometry args={[0.68, 1.65]} />
                <meshBasicMaterial color="#ffca38" toneMapped={false} fog={false} />
              </mesh>
              {/* Soft additive amber glow halo beneath strip */}
              <mesh position={[0, -0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <planeGeometry args={[2.4, 3.4]} />
                <meshBasicMaterial
                  map={glowTex}
                  transparent
                  opacity={0.48}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                  fog={false}
                />
              </mesh>
            </group>
          ))}
        </React.Fragment>
      ))}

      {/* Warm golden point lights spaced down hall for rich column & floor illumination */}
      {lightZList
        .filter((_, idx) => idx % 2 === 0 && idx < 12)
        .map((z) => (
          <pointLight
            key={`pt-${z}`}
            position={[0, 4.1, z]}
            intensity={28}
            distance={22}
            decay={1.8}
            color="#ffc247"
          />
        ))}

      {/* Subtle distant backlit vanishing portal glow */}
      <mesh position={[0, 2.2, -hallLength + 12]}>
        <planeGeometry args={[6, 5]} />
        <meshBasicMaterial
          map={glowTex}
          transparent
          opacity={0.18}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Alternating Left & Right Illuminated Exhibition Photo Monoliths */}
      {photos.map((photo, i) => {
        const pos = cardPositions[i];
        return (
          <MonolithCard
            key={photo.id}
            photo={photo}
            index={i}
            position={[pos.x, 0, pos.z]}
            rotationY={pos.rotY}
            isMobile={isMobile}
            onSelect={handleSelectSafe}
            onHover={(p) => onHoverPhoto?.(p)}
            isFocused={activePhotoId === photo.id}
          />
        );
      })}
    </>
  );
}

class CanvasErrorBoundary extends React.Component<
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
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

export function GalleryHall3D(props: GalleryHall3DProps) {
  const [webglSupported, setWebglSupported] = useState(true);

  useEffect(() => {
    try {
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl2") || c.getContext("webgl");
      if (!gl) setWebglSupported(false);
    } catch {
      setWebglSupported(false);
    }
  }, []);

  const fallback = (
    <div className="relative flex h-full w-full items-center justify-center bg-[#121113] overflow-hidden px-6">
      <div className="grid max-w-4xl grid-cols-1 sm:grid-cols-2 gap-6">
        {props.photos.slice(0, 4).map((photo) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => props.onSelectPhoto(photo)}
            className="group text-left bg-[#191714] border border-[#f2eee7]/15 overflow-hidden cursor-pointer"
          >
            <img
              src={photo.image_url}
              alt={photo.title}
              className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="monolith-amber-trim" />
            <div className="p-4">
              <p className="text-[10px] tracking-[0.2em] uppercase text-[#be6854]">
                {photo.category}
              </p>
              <p className="mt-1 font-editorial text-xl text-[#f2eee7]">
                {photo.title}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );

  if (!webglSupported) return fallback;

  return (
    <CanvasErrorBoundary fallback={fallback}>
      <Canvas
        camera={{ fov: 56, near: 0.1, far: 120, position: [0, 1.82, 4.4] }}
        dpr={[1, 1.75]}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        className="h-full w-full"
      >
        <HallScene {...props} />
      </Canvas>
    </CanvasErrorBoundary>
  );
}
