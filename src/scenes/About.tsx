import { useMemo, useRef } from 'react';
import { useRegisterSection, useDirectorSubscribe } from '../engine/hooks';
import { ABOUT } from '../data';
import TiltCard from '../components/TiltCard';
import Odometer, { type OdometerHandle } from '../components/Odometer';

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

function parseManifesto(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  const words: { text: string; kw: boolean }[] = [];
  for (const part of parts) {
    const kw = part.startsWith('**') && part.endsWith('**');
    const clean = kw ? part.slice(2, -2) : part;
    for (const w of clean.split(' ')) {
      if (w.length) words.push({ text: w, kw });
    }
  }
  return words;
}

export function AboutBack() {
  const ref = useRef<HTMLDivElement | null>(null);
  useDirectorSubscribe((_t, scenes) => {
    const s = scenes['about'];
    if (!s || !ref.current) return;
    ref.current.style.opacity = String(Math.max(0, s.vis));
    ref.current.style.transform = `translateX(${(1 - s.enter) * -20}px)`;
  });
  return (
    <div
      className="about-back-shade"
      ref={ref}
      style={{
        backgroundImage:
          'radial-gradient(60vw 90vh at 22vw 70vh, rgba(255,31,31,.30), rgba(255,31,31,.10) 55%, transparent 80%), linear-gradient(90deg, rgba(255,31,31,.08), transparent 70%)',
      }}
    />
  );
}

export default function AboutSection() {
  const ref = useRegisterSection('about');
  const contentRef = useRef<HTMLDivElement | null>(null);
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const cardsRef = useRef<HTMLDivElement | null>(null);
  const odoRefs = useRef<(OdometerHandle | null)[]>([]);
  const countedRef = useRef(false);

  const words = useMemo(() => parseManifesto(ABOUT.manifesto), []);

  useDirectorSubscribe((_t, scenes) => {
    const s = scenes['about'];
    if (!s || !contentRef.current) return;
    contentRef.current.style.opacity = String(Math.max(0, s.vis));

    const revealP = clamp01(s.p / 0.6);
    const n = words.length;
    wordRefs.current.forEach((el, i) => {
      if (!el) return;
      const local = clamp01(revealP * n - i);
      el.style.opacity = String(0.1 + 0.9 * local);
      el.style.transform = `translateY(${(1 - local) * 0.25}em)`;
      el.style.filter = `blur(${(1 - local) * 4}px)`;
    });

    const cardP = clamp01((s.p - 0.45) / 0.4);
    if (cardsRef.current) {
      cardsRef.current.style.opacity = String(cardP);
      cardsRef.current.style.transform = `translateY(${(1 - cardP) * 24}px)`;
    }
    ABOUT.stats.forEach((stat, i) => {
      odoRefs.current[i]?.setValue(stat.value * cardP);
    });
    if (cardP > 0.98) countedRef.current = true;
  });

  return (
    <section id="about-wrap" className="scene" ref={ref}>
      <div className="scene-sticky">
        <div className="scene-inner">
          <div className="about-column" ref={contentRef}>
            <p className="about-manifesto">
              {words.map((w, i) => (
                <span key={i}>
                  <span
                    className={w.kw ? 'word kw' : 'word'}
                    ref={(el) => {
                      wordRefs.current[i] = el;
                    }}
                  >
                    {w.text}
                  </span>{' '}
                </span>
              ))}
            </p>
            <div className="about-stats" ref={cardsRef} style={{ opacity: 0 }}>
              {ABOUT.stats.map((stat, i) => (
                <TiltCard className="stat-card" key={stat.label}>
                  <Odometer
                    ref={(el) => {
                      odoRefs.current[i] = el;
                    }}
                    integerDigits={stat.value >= 100 ? 3 : stat.value >= 10 ? 2 : 1}
                    decimalDigits={stat.decimals}
                  />
                  {stat.suffix && <span className="stat-suffix">{stat.suffix}</span>}
                  <div className="stat-label">{stat.label}</div>
                </TiltCard>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
