'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import Fireworks from '@/components/Fireworks';

// Three.js a besoin du navigateur : pas de rendu serveur
const ChristmasScene = dynamic(() => import('@/components/ChristmasScene'), { ssr: false });

type Phase = 'intro' | 'count' | 'scene';

export default function Page() {
  const [phase, setPhase] = useState<Phase>('intro');
  const [n, setN] = useState(5);

  useEffect(() => {
    if (phase !== 'count') return;
    const t = setTimeout(() => (n === 0 ? setPhase('scene') : setN(n - 1)), n === 0 ? 2400 : 1000);
    return () => clearTimeout(t);
  }, [phase, n]);

  return (
    <main className="relative h-dvh w-full overflow-hidden bg-[#030412] text-white">
      <style>{`
        @keyframes pop { 0% { transform: scale(.3); opacity: 0 } 25% { transform: scale(1.15); opacity: 1 } 100% { transform: scale(1); opacity: .9 } }
        @keyframes fade { from { opacity: 0 } to { opacity: 1 } }
        @media (prefers-reduced-motion: reduce) { * { animation-duration: .01ms !important } }
      `}</style>

      {phase === 'intro' && (
        <section className="absolute inset-0 flex flex-col items-center justify-center gap-8 bg-[radial-gradient(ellipse_at_50%_100%,#1b1f5e_0%,#070817_60%,#02020a_100%)] px-6 text-center">
          <p className="text-3xl font-semibold tracking-wide text-amber-300 sm:text-5xl md:text-6xl">
            Une surprise de Noël vous attend
          </p>
          <button
            onClick={() => { setN(5); setPhase('count'); }}
            className="rounded-full bg-gradient-to-b from-amber-300 to-amber-500 px-8 py-4 text-lg font-bold text-[#1a1033] shadow-[0_0_40px_rgba(251,191,36,.55)] transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-200 active:scale-95 sm:px-12 sm:py-5 sm:text-2xl"
          >
            Ouvrir la surprise
          </button>
        </section>
      )}

      {phase === 'count' && (
        <section className="absolute inset-0">
          <Fireworks intensity={n === 0 ? 4 : 1} />
          <div className="absolute inset-0 flex items-center justify-center">
            <span
              key={n}
              style={{ animation: 'pop 1s ease-out both' }}
              className="bg-gradient-to-b from-amber-100 to-amber-500 bg-clip-text text-[34vmin] font-black leading-none text-transparent drop-shadow-[0_0_40px_rgba(251,191,36,.7)]"
            >
              {n}
            </span>
          </div>
        </section>
      )}

      {phase === 'scene' && (
        <section className="absolute inset-0" style={{ animation: 'fade 1.6s ease-out both' }}>
          <ChristmasScene />
          <p className="pointer-events-none absolute inset-x-0 bottom-4 px-4 text-center text-sm text-amber-100/70 sm:text-base">
            Survolez ou touchez le sapin pour le faire tourner
          </p>
        </section>
      )}
    </main>
  );
}