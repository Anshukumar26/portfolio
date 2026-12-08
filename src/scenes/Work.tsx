import { useRef } from 'react';
import { useRegisterSection, useDirectorSubscribe } from '../engine/hooks';
import { WORK } from '../data';

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function WorkBack() {
  const ref = useRef<HTMLDivElement | null>(null);
  const planeRef = useRef<HTMLDivElement | null>(null);
  useDirectorSubscribe((_t, scenes) => {
    const s = scenes['work'];
    if (!s || !ref.current) return;
    ref.current.style.opacity = String(Math.max(0, s.vis) * 0.9);
    if (planeRef.current) {
      planeRef.current.style.backgroundPosition = `0 ${s.p * -400}px`;
    }
  });
  return (
    <div className="work-grid-floor" ref={ref}>
      <div className="plane" ref={planeRef} />
    </div>
  );
}

function WorkVisual({ kind }: { kind: 'gauge' | 'heatmap' | 'chat' }) {
  if (kind === 'gauge') {
    return (
      <div className="work-visual work-visual-gauge">
        <svg width="70%" viewBox="0 0 200 120">
          <path d="M20 110 A80 80 0 0 1 180 110" fill="none" stroke="rgba(255,255,255,.3)" strokeWidth="14" />
          <path d="M20 110 A80 80 0 0 1 150 40" fill="none" stroke="#fff" strokeWidth="14" />
        </svg>
      </div>
    );
  }
  if (kind === 'heatmap') {
    return (
      <div className="work-visual work-visual-heatmap">
        {Array.from({ length: 24 }).map((_, i) => (
          <div
            key={i}
            style={{
              aspectRatio: '1',
              borderRadius: 4,
              background: `rgba(255,255,255,${0.15 + ((i * 37) % 10) / 12})`,
            }}
          />
        ))}
      </div>
    );
  }
  return (
    <div className="work-visual work-visual-chat">
      <div style={{ background: '#fff', color: 'var(--ink)', borderRadius: 14, padding: '10px 14px', width: '70%', fontSize: 13 }}>
        Looks good to ship
      </div>
      <div style={{ background: 'rgba(255,255,255,.25)', borderRadius: 14, padding: '10px 14px', width: '55%', alignSelf: 'flex-end', fontSize: 13 }}>
        Agreed ✓
      </div>
    </div>
  );
}

export default function WorkSection() {
  const ref = useRegisterSection('work');
  const deckRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const counterRef = useRef<HTMLDivElement | null>(null);
  const progressFillRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);

  useDirectorSubscribe((_t, scenes) => {
    const s = scenes['work'];
    if (!s) return;

    if (headerRef.current) {
      headerRef.current.style.opacity = String(Math.max(0, s.vis));
    }

    if (deckRef.current) {
      const enter = s.enter;
      deckRef.current.style.transform = `translateY(${(1 - enter) * 60}px) rotateY(${(1 - enter) * -25}deg)`;
      deckRef.current.style.opacity = String(Math.max(0, enter) * Math.max(0, 1 - s.exit * 2.4));
    }

    const n = WORK.length;
    const cardFloat = clamp01(s.p) * (n - 1);
    const i = Math.min(n - 1, Math.floor(cardFloat));
    const frac = cardFloat - i;
    const q = i + easeInOutCubic(frac);

    const activeIdx = Math.min(n - 1, Math.round(q));
    if (counterRef.current) counterRef.current.textContent = `0${activeIdx + 1} / 0${n}`;
    if (progressFillRef.current) progressFillRef.current.style.width = `${((activeIdx + 1) / n) * 100}%`;

    cardRefs.current.forEach((el, k) => {
      if (!el) return;
      const d = q - k;
      if (d >= 0) {
        const dd = Math.min(1.2, d);
        el.style.transform = `translateZ(${dd * 900}px) translateY(${-12 * dd}vh) rotateX(${28 * dd}deg)`;
        el.style.opacity = String(clamp01(1 - 1.8 * dd));
        el.style.zIndex = String(100 - k);
      } else {
        const dd = Math.max(-1.2, d);
        el.style.transform = `translateZ(${dd * 300}px) translateY(${dd * 3.2}vh)`;
        el.style.opacity = String(clamp01(1 + dd));
        el.style.zIndex = String(50 + k);
      }
    });
  });

  return (
    <section id="work-wrap" className="scene" ref={ref}>
      <div className="scene-sticky">
        <div className="scene-inner">
          <div className="work-header" ref={headerRef}>
            <span className="section-label mono">
              <span className="num">02</span> — Selected Work
            </span>
            <div className="work-counter" ref={counterRef}>
              01 / 03
            </div>
            <div className="work-progress">
              <i ref={progressFillRef} style={{ width: 0 }} />
            </div>
          </div>
          <div className="work-deck" ref={deckRef}>
            {WORK.map((proj, i) => (
              <div
                className="work-card"
                key={proj.name}
                ref={(el) => {
                  cardRefs.current[i] = el;
                }}
              >
                <div className="work-card-left">
                  <div className="work-card-meta mono">
                    <span className="num" style={{ color: 'var(--red)' }}>
                      {proj.index}
                    </span>
                    <span>{proj.category}</span>
                  </div>
                  <h3 className="work-card-name">{proj.name}</h3>
                  <p className="work-card-desc">{proj.description}</p>
                  <div className="work-chips">
                    {proj.chips.map((c) => (
                      <span className="work-chip" key={c}>
                        {c}
                      </span>
                    ))}
                  </div>
                  <a className="work-link" href={proj.link} target="_blank" rel="noreferrer" data-cursor="Open">
                    {proj.linkLabel}
                  </a>
                </div>
                <WorkVisual kind={proj.visual} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
