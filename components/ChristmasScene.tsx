'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js';
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js';
import fontJson from '@/fonts/helvetiker_bold.typeface.json';

const NOM_PAR_DEFAUT = 'yvandev'; // ou ouvrez /?nom=Marie
const MESSAGE = 'Joyeux Noël et Bonne Annee 2027';

export default function ChristmasScene() {
  const host = useRef<HTMLDivElement>(null);
  const [noGL, setNoGL] = useState(false);

  useEffect(() => {
    const el = host.current!;
    const nom = new URLSearchParams(window.location.search).get('nom') || NOM_PAR_DEFAUT;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      queueMicrotask(() => setNoGL(true));
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 500);

    scene.add(new THREE.AmbientLight(0x8899ff, 0.8));
    const key = new THREE.DirectionalLight(0xffffff, 2);
    key.position.set(5, 8, 8);
    scene.add(key);
    const warm = new THREE.PointLight(0xffb366, 60, 24);
    warm.position.set(0, 1, 5);
    scene.add(warm);

    const gold = new THREE.MeshStandardMaterial({
      color: 0xffc233, metalness: 1, roughness: 0.22, emissive: 0x5a3a00, emissiveIntensity: 0.5,
    });

    /* ---------- Étoiles scintillantes, dans toutes les directions ---------- */
    const N = 4000;
    const pos = new Float32Array(N * 3);
    const phase = new Float32Array(N);
    const size = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const r = 40 + Math.random() * 120;
      const t = Math.random() * Math.PI * 2;
      const p = Math.acos(2 * Math.random() - 1);
      pos.set([r * Math.sin(p) * Math.cos(t), r * Math.cos(p), r * Math.sin(p) * Math.sin(t)], i * 3);
      phase[i] = Math.random();
      size[i] = 1 + Math.random() * 3;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    const starMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uScale: { value: renderer.getPixelRatio() } },
      vertexShader: `attribute float aPhase; attribute float aSize; uniform float uTime; uniform float uScale; varying float vT;
        void main(){ vT = .55 + .45 * sin(uTime * 2. + aPhase * 6.283);
          vec4 mv = modelViewMatrix * vec4(position, 1.);
          gl_PointSize = aSize * vT * uScale * (220. / -mv.z);
          gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vT;
        void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard;
          gl_FragColor = vec4(1., .95, .8, (1. - d * 2.) * vT); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    /* ---------- Texte 3D ---------- */
    const font = new FontLoader().parse(fontJson as unknown as Parameters<FontLoader['parse']>[0]);
    const text = (s: string, sz: number, depth: number) =>
      new TextGeometry(s, {
        font, size: sz, depth, curveSegments: 8,
        bevelEnabled: true, bevelThickness: sz * 0.06, bevelSize: sz * 0.03, bevelSegments: 3,
      });

    /* ---------- Sapin (pivot = point de rotation au centre de l'arbre) ---------- */
    const pivot = new THREE.Group();
    const tree = new THREE.Group();
    tree.position.y = -3.2;
    pivot.add(tree);
    scene.add(pivot);

    const snow = new THREE.Mesh(
      new THREE.CylinderGeometry(4.3, 4.3, 0.1, 48),
      new THREE.MeshStandardMaterial({ color: 0xeaf2ff, roughness: 0.9 }),
    );
    snow.position.y = -0.05;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.45, 0.9, 16),
      new THREE.MeshStandardMaterial({ color: 0x5b3a1e, roughness: 0.9 }),
    );
    trunk.position.y = 0.45;
    tree.add(snow, trunk);

    const greens = [0x0b6b3a, 0x0e7a41, 0x128a4a, 0x17a055];
    const tiers = greens.map((c, i) => ({ bottom: 0.6 + i * 1.25, h: 2.2 - i * 0.2, r: 2.2 - i * 0.5, c }));
    tiers.forEach((t) => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(t.r, t.h, 28),
        new THREE.MeshStandardMaterial({ color: t.c, roughness: 0.7, flatShading: true }),
      );
      cone.position.y = t.bottom + t.h / 2;
      tree.add(cone);
    });

    // Étoile dorée au sommet
    const sh = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 ? 0.2 : 0.45;
      const a = (i * Math.PI) / 5 + Math.PI / 2;
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad;
      if (i) sh.lineTo(x, y); else sh.moveTo(x, y);
    }
    sh.closePath();
    const topStar = new THREE.Mesh(
      new THREE.ExtrudeGeometry(sh, { depth: 0.15, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03 }),
      gold,
    );
    topStar.position.set(0, 6.2, -0.07);
    tree.add(topStar);

    // Boules et guirlandes lumineuses
    const palette = [0xff3b4f, 0xffd166, 0x4cc9f0, 0xf72585, 0xffffff, 0x80ffdb];
    const bulbs: { m: THREE.MeshStandardMaterial; p: number }[] = [];
    for (let i = 0; i < 56; i++) {
      const t = tiers[Math.floor(Math.random() * tiers.length)];
      const y = t.bottom + 0.15 + Math.random() * t.h * 0.8;
      const rad = t.r * (1 - (y - t.bottom) / t.h) + 0.04;
      const a = Math.random() * Math.PI * 2;
      const col = palette[i % palette.length];
      const m = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.8, metalness: 0.6, roughness: 0.25 });
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.09 + Math.random() * 0.07, 16, 16), m);
      b.position.set(Math.sin(a) * rad, y, Math.cos(a) * rad);
      tree.add(b);
      bulbs.push({ m, p: Math.random() * 6.28 });
    }

    // Nom en or 3D (devant et derrière, visible sous tous les angles)
    const nameGeo = text(nom, 0.5, 0.18);
    nameGeo.center();
    nameGeo.computeBoundingBox();
    const nameW = nameGeo.boundingBox!.max.x - nameGeo.boundingBox!.min.x;
    const nameScale = Math.min(1, 3.4 / nameW);
    [0, Math.PI].forEach((ry) => {
      const m = new THREE.Mesh(nameGeo, gold);
      m.scale.setScalar(nameScale);
      m.position.set(Math.sin(ry) * 1.9, 2.1, Math.cos(ry) * 1.9);
      m.rotation.y = ry;
      tree.add(m);
    });

    // Cadeaux cubiques multicolores au pied de l'arbre
    const giftColors = [0xe63946, 0x2a9d8f, 0x4361ee, 0xf4a261, 0x9d4edd, 0x06d6a0, 0xff5da2, 0x00b4d8];
    giftColors.forEach((c, i) => {
      const s = 0.55 + Math.random() * 0.45;
      const a = (i / giftColors.length) * Math.PI * 2 + 0.3;
      const r = 3 + Math.random() * 0.5;
      const g = new THREE.Group();
      g.position.set(Math.sin(a) * r, s / 2, Math.cos(a) * r);
      g.rotation.y = Math.random() * 3;
      const box = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, metalness: 0.1 }));
      const r1 = new THREE.Mesh(new THREE.BoxGeometry(s * 1.02, s * 1.02, s * 0.16), gold);
      const r2 = new THREE.Mesh(new THREE.BoxGeometry(s * 0.16, s * 1.02, s * 1.02), gold);
      const bow = new THREE.Mesh(new THREE.SphereGeometry(s * 0.14, 12, 12), gold);
      bow.position.y = s / 2 + s * 0.06;
      g.add(box, r1, r2, bow);
      tree.add(g);
    });

    /* ---------- Lune en croissant + message courbé en or ---------- */
    const moon = new THREE.Group();
    moon.position.set(0, 5.4, -1.5);
    scene.add(moon);

    const R = 1.6, r = 1.35, c = 0.75;
    const ix = (R * R - r * r + c * c) / (2 * c);
    const iy = Math.sqrt(R * R - ix * ix);
    const tOut = Math.atan2(iy, ix);
    const tIn = Math.atan2(iy, ix - c);
    const crescent = new THREE.Shape();
    crescent.absarc(0, 0, R, tOut, 2 * Math.PI - tOut, false);
    crescent.absarc(c, 0, r, 2 * Math.PI - tIn, tIn, true);
    const moonMesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(crescent, { depth: 0.3, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, curveSegments: 48 }),
      new THREE.MeshStandardMaterial({ color: 0xfff1b0, emissive: 0xffd36b, emissiveIntensity: 0.7, roughness: 0.5 }),
    );
    moonMesh.position.set(0.3, -0.1, -0.15);
    const moonLight = new THREE.PointLight(0xffe29a, 30, 14);
    moonLight.position.set(0, 0, 2);
    moon.add(moonMesh, moonLight);

    const arcR = 2.7;
    const fs = 0.28;
    let cursor = 0;
    const letters = [...MESSAGE].map((ch) => {
      if (ch === ' ') { cursor += fs * 0.6; return null; }
      const g = text(ch, fs, 0.1);
      g.computeBoundingBox();
      const b = g.boundingBox!;
      const w = b.max.x - b.min.x;
      g.translate(-(b.max.x + b.min.x) / 2, 0, 0);
      const cx = cursor + w / 2;
      cursor += w + fs * 0.2;
      return { g, cx };
    });
    letters.forEach((l) => {
      if (!l) return;
      const a = (l.cx - cursor / 2) / arcR;
      const m = new THREE.Mesh(l.g, gold);
      m.position.set(Math.sin(a) * arcR, Math.cos(a) * arcR, 0);
      m.rotation.z = -a;
      moon.add(m);
    });

    /* ---------- Responsive ---------- */
    const resize = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.position.set(0, 2.5, Math.max(15, 7.5 / camera.aspect));
      camera.lookAt(0, 1.8, 0);
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();

    /* ---------- Survol / toucher : l'arbre tourne sous tous les angles ---------- */
    const ray = new THREE.Raycaster();
    const ptr = new THREE.Vector2();
    let hover = false;
    const onMove = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      ptr.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
      ray.setFromCamera(ptr, camera);
      hover = ray.intersectObject(pivot, true).length > 0;
    };
    const onLeave = () => { hover = false; };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerdown', onMove);
    el.addEventListener('pointerleave', onLeave);

    /* ---------- Animation ---------- */
    const clock = new THREE.Clock();
    let speed = 0.004;
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const t = clock.getElapsedTime();
      starMat.uniforms.uTime.value = t;
      stars.rotation.set(t * 0.01, t * 0.015, t * 0.006);

      speed += ((hover ? 0.05 : 0.004) - speed) * 0.05;
      pivot.rotation.y += speed;
      pivot.rotation.x += ((hover ? -ptr.y * 0.5 : 0) - pivot.rotation.x) * 0.06;
      pivot.rotation.z += ((hover ? ptr.x * 0.3 : 0) - pivot.rotation.z) * 0.06;

      topStar.rotation.y = t * 1.5;
      bulbs.forEach(({ m, p }) => { m.emissiveIntensity = 0.7 + 0.7 * Math.sin(t * 3 + p); });
      moon.position.y = 5.4 + Math.sin(t * 0.8) * 0.15;
      moon.rotation.y = Math.sin(t * 0.5) * 0.35;
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerdown', onMove);
      el.removeEventListener('pointerleave', onLeave);
      scene.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.Points) o.geometry.dispose(); });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div
      ref={host}
      className="absolute inset-0 touch-none bg-[radial-gradient(ellipse_at_50%_100%,#1b1f5e_0%,#070817_55%,#02020a_100%)]"
    >
      {noGL && (
        <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-amber-200">
          WebGL est désactivé dans ce navigateur. Activez l&apos;accélération matérielle ou essayez un autre navigateur ou un téléphone.
        </p>
      )}
    </div>
  );
}