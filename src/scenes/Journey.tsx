import { useRef } from 'react';
import { useRegisterSection, useDirectorSubscribe } from '../engine/hooks';
import { JOURNEY, JOURNEY_YEARS } from '../data';
import Odometer, { type OdometerHandle } from '../components/Odometer';

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export function JourneyBack() {
  const ref = useRef<HTMLDivElement | null>(null);
  const odoRef = useRef<OdometerHandle | null>(null);
  useDirectorSubscribe((_t, scenes) => {
    const s = scenes['journey'];
    if (!s || !ref.current) return;
    ref.current.style.opacity = String(Math.max(0, s.vis));
    const year = JOURNEY_YEARS.start + (JOURNEY_YEARS.end - JOURNEY_YEARS.start) * s.p;
    odoRef.current?.setValue(year);
  });
  return (
    <div className="journey-back-year" ref={ref}>
      <span>
        <Odometer ref={odoRef} integerDigits={4} />
      </span>
    </div>
  );
}

export default function JourneySection() {
  const ref = useRegisterSection('journey');
  const contentRef = useRef<HTMLDivElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const n = JOURNEY.length;

  useDirectorSubscribe((_t, scenes) => {
    const s = scenes['journey'];
    if (!s) return;
    if (contentRef.current) {
      contentRef.current.style.opacity = String(Math.max(0, s.vis));
    }
    if (pathRef.current) {
      const len = pathRef.current.getTotalLength();
      pathRef.current.style.strokeDasharray = `${len}`;
      pathRef.current.style.strokeDashoffset = `${len * (1 - clamp01(s.p))}`;
    }
    itemRefs.current.forEach((el, i) => {
      if (!el) return;
      const threshold = ((n - 1 - i) / n) * 0.75;
      const localP = clamp01((s.p - threshold) / 0.22);
      el.style.opacity = String(localP);
      el.style.transform = `rotateY(${(1 - localP) * -55}deg)`;
      el.classList.toggle('active', localP > 0.5);
    });
  });

  return (
    <section id="journey-wrap" className="scene" ref={ref}>
      <div className="scene-sticky">
        <div className="scene-inner">
          <div className="journey-column" ref={contentRef}>
            <div>
              <span className="section-label mono">
                <span className="num">04</span> — Journey
              </span>
              <h2 className="journey-title">
                LEARNING
                <br />
                <span className="red">OUT LOUD.</span>
              </h2>
            </div>
            <div className="journey-timeline">
              <div className="journey-track">
                <svg width="2" height="100%" preserveAspectRatio="none">
                  <path ref={pathRef} d="M1,0 L1,1000" stroke="var(--red)" strokeWidth="2" fill="none" />
                </svg>
              </div>
              {JOURNEY.map((item, i) => (
                <div
                  className="journey-item"
                  key={item.title}
                  ref={(el) => {
                    itemRefs.current[i] = el;
                  }}
                >
                  <span className="journey-node" />
                  <div className="journey-year">{item.year}</div>
                  <div className="journey-item-title">{item.title}</div>
                  <div className="journey-org">{item.org}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
