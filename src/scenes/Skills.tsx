import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useRegisterSection, useDirectorSubscribe, pointer } from '../engine/hooks';
import { fibonacciSphere, rotateX, rotateY } from '../engine/orbit';
import { SKILLS } from '../data';

const TILT = -0.28;
const SQUASH = 0.78;
const SPIN_AUTO_SPEED = 0.12; // rad/sec
const SPIN_SCROLL_MULT = 5;

const points = fibonacciSphere(SKILLS.length);

function useOrbitTick(
  chipRefs: React.MutableRefObject<(HTMLDivElement | null)[]>,
  variant: 'back' | 'front',
) {
  const autoAngle = useRef(0);
  const scrollP = useRef(0);
  const visRef = useRef(0);

  useDirectorSubscribe((_t, scenes) => {
    const s = scenes['skills'];
    scrollP.current = s ? s.p : 0;
    visRef.current = s ? Math.max(0, s.vis) : 0;
  });

  useEffect(() => {
    const getR = () => Math.min(window.innerWidth * 0.27, window.innerHeight * 0.46);

    const tick = (_time: number, deltaMs: number) => {
      autoAngle.current += (deltaMs / 1000) * SPIN_AUTO_SPEED;
      const R = getR();
      const scrollAngle = scrollP.current * SPIN_SCROLL_MULT;
      const mouseRotY = pointer.nx * 0.3;
      const mouseRotX = pointer.ny * 0.15;
      const totalY = autoAngle.current + scrollAngle + mouseRotY;

      points.forEach((base, i) => {
        const el = chipRefs.current[i];
        if (!el) return;
        let p = rotateX(base, TILT);
        p = rotateY(p, totalY);
        p = rotateX(p, mouseRotX);
        const py = p.y * SQUASH;
        const isFront = p.z >= 0;
        const show = variant === 'front' ? isFront : !isFront;
        if (!show) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          return;
        }
        const depth = (p.z + 1) / 2;
        const scale = 0.72 + 0.3 * depth;
        el.style.opacity = String(visRef.current * (0.55 + 0.45 * depth));
        el.style.pointerEvents = visRef.current > 0.3 ? 'auto' : 'none';
        el.style.transform = `translate3d(${p.x * R}px, ${py * R}px, ${p.z * R}px) scale(${scale})`;
        el.style.zIndex = String(Math.round(depth * 100));
      });
    };

    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant]);
}

export function SkillsBack() {
  const chipRefs = useRef<(HTMLDivElement | null)[]>([]);
  useOrbitTick(chipRefs, 'back');
  return (
    <div className="skills-orbit-layer">
      {SKILLS.map((skill, i) => (
        <div
          className="skills-chip back"
          key={skill}
          ref={(el) => {
            chipRefs.current[i] = el;
          }}
        >
          {skill}
        </div>
      ))}
    </div>
  );
}

export function SkillsFront() {
  const chipRefs = useRef<(HTMLDivElement | null)[]>([]);
  useOrbitTick(chipRefs, 'front');
  return (
    <div className="skills-orbit-layer">
      {SKILLS.map((skill, i) => (
        <div
          className="skills-chip front"
          key={skill}
          ref={(el) => {
            chipRefs.current[i] = el;
          }}
        >
          {skill}
        </div>
      ))}
    </div>
  );
}

export default function SkillsSection() {
  const ref = useRegisterSection('skills');
  const titleRef = useRef<HTMLDivElement | null>(null);
  const marqueeRef = useRef<HTMLDivElement | null>(null);
  const marqueeTrackRef = useRef<HTMLDivElement | null>(null);

  useDirectorSubscribe((_t, scenes) => {
    const s = scenes['skills'];
    if (!s) return;
    if (titleRef.current) {
      titleRef.current.style.opacity = String(Math.max(0, s.vis));
    }
    if (marqueeRef.current) {
      marqueeRef.current.style.opacity = String(Math.max(0, s.vis));
    }
    if (marqueeTrackRef.current) {
      marqueeTrackRef.current.style.transform = `translateX(${-(s.p * 50 + 5)}%)`;
    }
  });

  const tape = [...SKILLS, ...SKILLS];

  return (
    <section id="skills-wrap" className="scene" ref={ref}>
      <div className="scene-sticky">
        <div className="scene-inner">
          <div className="skills-title" ref={titleRef}>
            <span className="section-label mono">
              <span className="num">05</span> — Toolkit
            </span>
            <h2>
              EVERYTHING
              <br />
              <span className="red">IN ORBIT.</span>
            </h2>
          </div>
          <div className="skills-marquee" ref={marqueeRef}>
            <div className="skills-marquee-track" ref={marqueeTrackRef}>
              {tape.map((s, i) => (
                <span key={i}>
                  {s} ✦
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
