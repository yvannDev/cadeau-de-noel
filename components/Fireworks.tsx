'use client';

import { useEffect, useRef } from 'react';

type Spark = { x: number; y: number; vx: number; vy: number; life: number; hue: number };
type Rocket = { x: number; y: number; vy: number; hue: number };

/** Feux d'artifice automatiques. `intensity` règle la fréquence des tirs. */
export default function Fireworks({ intensity = 1 }: { intensity?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const power = useRef(intensity);

  useEffect(() => {
    power.current = intensity;
  }, [intensity]);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d')!;
    let w = 0;
    let h = 0;
    let raf = 0;
    const sparks: Spark[] = [];
    const rockets: Rocket[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const explode = (r: Rocket) => {
      const count = w < 640 ? 55 : 90;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const s = 1.5 + Math.random() * (w < 640 ? 2.6 : 3.6);
        sparks.push({
          x: r.x, y: r.y,
          vx: Math.cos(a) * s, vy: Math.sin(a) * s,
          life: 1, hue: r.hue + Math.random() * 30,
        });
      }
    };

    const loop = () => {
      raf = requestAnimationFrame(loop);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(3,4,18,0.22)';
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';

      if (Math.random() < 0.05 * power.current) {
        rockets.push({ x: w * (0.1 + Math.random() * 0.8), y: h, vy: -(h / 70 + Math.random() * 3), hue: Math.random() * 360 });
      }
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.y += r.vy;
        r.vy += 0.12;
        ctx.fillStyle = `hsl(${r.hue} 100% 80%)`;
        ctx.fillRect(r.x - 1.5, r.y - 1.5, 3, 3);
        if (r.vy > -1.2) {
          explode(r);
          rockets.splice(i, 1);
        }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.985;
        p.vy = p.vy * 0.985 + 0.04;
        p.life -= 0.013;
        if (p.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `hsl(${p.hue} 100% 62% / ${p.life})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2 * p.life + 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={ref} className="pointer-events-none absolute inset-0 h-full w-full bg-[#030412]" />;
}