import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { Angle } from '@/lib/kenzi';

// Box faces in three.js order: +x, -x, +y, -y, +z, -z.
const FACES: (Angle | null)[] = ['right', 'left', 'top', null, 'front', 'back'];
const BODY = '#2fa79b', GOLD = '#f2c14e', COINS = 6, DROP_SECONDS = 0.9, COIN_GAP = 0.13;

function useTextures(photos: Partial<Record<Angle, string>>) {
  const [textures, setTextures] = useState<Partial<Record<Angle, THREE.Texture>>>({});
  const { front, back, right, left, top } = photos;
  useEffect(() => {
    const loader = new THREE.TextureLoader(); loader.setCrossOrigin('anonymous');
    let alive = true; const made: THREE.Texture[] = [];
    const entries: [Angle, string | undefined][] = [['front', front], ['back', back], ['right', right], ['left', left], ['top', top]];
    for (const [angle, url] of entries) {
      if (!url) continue;
      loader.load(url, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (!alive) { t.dispose(); return; } made.push(t); setTextures(p => ({ ...p, [angle]: t })); });
    }
    return () => { alive = false; made.forEach(t => t.dispose()); setTextures({}); };
  }, [front, back, right, left, top]);
  return textures;
}

function Piggy({ photos, burst, onReady }: { photos: Partial<Record<Angle, string>>; burst: number; onReady: () => void }) {
  const textures = useTextures(photos);
  const gold = useMemo(() => new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.35, metalness: 0.5 }), []);
  const dark = useMemo(() => new THREE.MeshStandardMaterial({ color: '#12403c', roughness: 0.8 }), []);
  useEffect(() => () => { gold.dispose(); dark.dispose(); }, [gold, dark]);
  const coins = useRef<(THREE.Mesh | null)[]>([]);
  const dropStart = useRef(-1), lastBurst = useRef(burst), ready = useRef(false);
  const plain = !Object.values(photos).some(Boolean);
  useFrame(({ clock }) => {
    if (!ready.current) { ready.current = true; onReady(); }
    if (burst !== lastBurst.current) { lastBurst.current = burst; dropStart.current = clock.elapsedTime; }
    coins.current.forEach((coin, i) => {
      if (!coin) return;
      const t = dropStart.current < 0 ? -1 : (clock.elapsedTime - dropStart.current - i * COIN_GAP) / DROP_SECONDS;
      coin.visible = t >= 0 && t <= 1;
      if (!coin.visible) return;
      coin.position.set(Math.sin(i * 2.1) * 0.25 * (1 - t), 2.7 - t * t * 1.85, 0);
      coin.rotation.set(Math.PI / 2 + t * 6, i, 0);
    });
  });
  return <group>
    <mesh>
      <boxGeometry args={[1.7, 1.5, 1.3]} />
      {FACES.map((angle, i) => { const map = angle ? textures[angle] : undefined; return map
        ? <meshStandardMaterial key={`${i}-photo`} attach={`material-${i}`} map={map} roughness={0.7} />
        : <meshStandardMaterial key={`${i}-plain`} attach={`material-${i}`} color={BODY} roughness={0.55} />; })}
    </mesh>
    <mesh position={[0, 0.76, 0]} material={dark}><boxGeometry args={[0.62, 0.03, 0.12]} /></mesh>
    {plain && <>
      <mesh position={[0, 0.2, 0]} material={gold}><boxGeometry args={[1.74, 0.14, 1.34]} /></mesh>
      <mesh position={[0, 0.2, 0.69]} material={gold}><boxGeometry args={[0.3, 0.38, 0.06]} /></mesh>
    </>}
    {[[-0.6, -0.45], [0.6, -0.45], [-0.6, 0.45], [0.6, 0.45]].map(([x, z], i) => <mesh key={i} position={[x ?? 0, -0.83, z ?? 0]} material={gold}><cylinderGeometry args={[0.16, 0.12, 0.18, 20]} /></mesh>)}
    {Array.from({ length: COINS }, (_, i) => <mesh key={i} ref={m => { coins.current[i] = m; }} visible={false} material={gold}><cylinderGeometry args={[0.17, 0.17, 0.04, 24]} /></mesh>)}
    <mesh position={[0, -0.93, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[1.7, 40]} /><meshBasicMaterial color="#bfe3df" transparent opacity={0.7} /></mesh>
  </group>;
}

/** Rotatable first-draft model: the child's photos sit on the sides of a piggy-bank shape. */
export default function PiggyViewer({ photos, burst }: { photos: Partial<Record<Angle, string>>; burst: number }) {
  const [ready, setReady] = useState(false);
  const still = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  return <div className="piggy-canvas" data-scene-ready={ready ? '' : undefined}>
    <Canvas dpr={[1, 1.5]} camera={{ position: [2.7, 1.7, 4.1], fov: 36, near: 0.5, far: 40 }} gl={{ alpha: true }} aria-label="مجسّم الحصّالة: اسحب للتدوير">
      <ambientLight intensity={1.5} />
      <directionalLight position={[3, 5, 4]} intensity={2.2} />
      <directionalLight position={[-4, 2, -3]} intensity={0.8} />
      <Piggy photos={photos} burst={burst} onReady={() => setReady(true)} />
      <OrbitControls enablePan={false} minDistance={3.2} maxDistance={7} maxPolarAngle={Math.PI * 0.6} autoRotate={!still} autoRotateSpeed={1.4} target={[0, 0.1, 0]} />
    </Canvas>
  </div>;
}
