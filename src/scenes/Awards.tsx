import { useRef } from 'react';
import { useRegisterSection, useDirectorSubscribe } from '../engine/hooks';
import { AWARDS_COUNTERS, CERTIFICATIONS } from '../data';

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export default function AwardsSection() {
  const ref = useRegisterSection('awards');
  const counterRefs = useRef<(HTMLDivElement | null)[]>([]);
  const counterValueRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cylinderRef = useRef<HTMLDivElement | null>(null);
  const leftRef = useRef<HTMLDivElement | null>(null);

  const n = CERTIFICATIONS.length;
  const anglePerCard = 360 / n;

  useDirectorSubscribe((_t, scenes) => {
    const s = scenes['awards'];
    if (!s) return;

    if (leftRef.current) {
      leftRef.current.style.opacity = String(Math.max(0, s.vis));
    }

    counterRefs.current.forEach((el, i) => {
      if (!el) return;
      const localEnter = clamp01((s.enter - i * 0.08) / 0.4);
      el.style.transform = `rotateX(${(1 - localEnter) * -100}deg)`;
      el.style.opacity = String(localEnter);
    });

    counterValueRefs.current.forEach((el, i) => {
      if (!el) return;
      const localEnter = clamp01((s.enter - i * 0.08) / 0.4);
      const target = AWARDS_COUNTERS[i].value;
      el.textContent = `${Math.round(target * localEnter)}${AWARDS_COUNTERS[i].suffix}`;
    });

    if (cylinderRef.current) {
      const rot = -s.p * (360 - anglePerCard);
      cylinderRef.current.style.transform = `translateZ(-360px) rotateX(-14deg) rotateY(${rot}deg)`;
    }
  });

  return (
    <section id="awards-wrap" className="scene" ref={ref}>
      <div className="scene-sticky">
        <div className="scene-inner">
          <div className="awards-left" ref={leftRef}>
            <span className="section-label mono">
              <span className="num">06</span> — Awards
            </span>
            <div className="awards-counters" style={{ marginTop: 20 }}>
              {AWARDS_COUNTERS.map((c, i) => (
                <div
                  className={`awards-counter ${i % 2 === 0 ? 'red' : 'black'}`}
                  key={c.label}
                  ref={(el) => {
                    counterRefs.current[i] = el;
                  }}
                >
                  <div
                    className="awards-counter-value"
                    ref={(el) => {
                      counterValueRefs.current[i] = el;
                    }}
                  >
                    0{c.suffix}
                  </div>
                  <div className="awards-counter-label">{c.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="awards-cylinder-wrap">
            <div className="awards-cylinder" ref={cylinderRef}>
              {CERTIFICATIONS.map((cert, i) => (
                <div
                  key={cert.title}
                  className="cert-card"
                  style={{ transform: `rotateY(${anglePerCard * i}deg) translateZ(360px)` }}
                >
                  <div className={`cert-card front ${i % 3 === 0 ? 'red-variant' : ''}`}>
                    <div>
                      <div className="mono" style={{ opacity: 0.7 }}>
                        {cert.kind} · {cert.year}
                      </div>
                      <div className="cert-title">{cert.title}</div>
                      <div className="cert-issuer">{cert.issuer}</div>
                    </div>
                    <div className="cert-seal">✓ VERIFIED</div>
                  </div>
                  <div className="cert-card back-face">
                    <div className="cert-title">{cert.title}</div>
                    <div className="cert-issuer">{cert.issuer}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
