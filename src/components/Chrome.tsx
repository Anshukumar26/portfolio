import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { director, SCENES } from '../engine/director';
import { frameLoader } from '../engine/frames';
import { pointer } from '../engine/hooks';
import { PROFILE, SCENE_LABELS } from '../data';

export default function Chrome() {
  const topHalfRef = useRef<HTMLDivElement | null>(null);
  const bottomHalfRef = useRef<HTMLDivElement | null>(null);
  const lineTopRef = useRef<HTMLDivElement | null>(null);
  const lineBottomRef = useRef<HTMLDivElement | null>(null);
  const counterRef = useRef<HTMLDivElement | null>(null);
  const preloaderRef = useRef<HTMLDivElement | null>(null);

  const hudRef = useRef<HTMLDivElement | null>(null);
  const navButtonsRef = useRef<Record<string, HTMLButtonElement | null>>({});
  const progressTextRef = useRef<HTMLSpanElement | null>(null);
  const progressRailFillRef = useRef<HTMLDivElement | null>(null);

  const cursorDotRef = useRef<HTMLDivElement | null>(null);
  const cursorRingRef = useRef<HTMLDivElement | null>(null);
  const cursorLabelRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    director.init();
    let mounted = true;
    const progressObj = { v: 0 };

    const updateCounter = () => {
      if (counterRef.current) counterRef.current.textContent = String(Math.round(progressObj.v)).padStart(3, '0');
    };

    const unsub = frameLoader.onProgress((loaded, total) => {
      const pct = (loaded / total) * 100;
      gsap.to(progressObj, { v: pct, duration: 0.4, ease: 'power1.out', overwrite: true, onUpdate: updateCounter });
    });

    (async () => {
      await frameLoader.init();
      await frameLoader.start();
      if (!mounted) return;
      unsub();
      gsap.to(progressObj, { v: 100, duration: 0.3, overwrite: true, onUpdate: updateCounter, onComplete: runIntro });
    })();

    return () => {
      mounted = false;
      unsub();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function runIntro() {
    if (counterRef.current) counterRef.current.textContent = '100';
    const tl = gsap.timeline();
    tl.to(counterRef.current, { opacity: 0, duration: 0.35, ease: 'power2.in' }, 0);
    tl.to(
      [lineTopRef.current, lineBottomRef.current],
      {
        opacity: 0,
        y: (i: number) => (i === 0 ? -20 : 20),
        duration: 0.35,
        ease: 'power2.in',
      },
      0,
    );
    tl.to(
      topHalfRef.current,
      { yPercent: -100, duration: 1.2, ease: 'expo.inOut' },
      '-=0.05',
    );
    tl.to(
      bottomHalfRef.current,
      {
        yPercent: 100,
        duration: 1.2,
        ease: 'expo.inOut',
        onComplete: () => {
          (window as unknown as { __introDone?: boolean }).__introDone = true;
          window.dispatchEvent(new CustomEvent('portfolio-intro-done'));
          director.start();
          if (preloaderRef.current) preloaderRef.current.style.display = 'none';
        },
      },
      '<',
    );
  }

  useEffect(() => {
    return director.subscribe((transition, _scenes, meta) => {
      for (const s of SCENES) {
        const btn = navButtonsRef.current[s.id];
        if (btn) btn.classList.toggle('active', s.id === transition.active.id);
      }
      if (progressTextRef.current) {
        progressTextRef.current.textContent = `${Math.round(meta.progressPct * 100)}%`;
      }
      if (progressRailFillRef.current) {
        progressRailFillRef.current.style.height = `${meta.progressPct * 100}%`;
      }
      const isContactWhite = transition.active.id === 'contact' && transition.t > 0.6;
      hudRef.current?.classList.toggle('hud-contact', isContactWhite);
    });
  }, []);

  useEffect(() => {
    if (window.innerWidth < 820) return;
    const dot = cursorDotRef.current;
    const ring = cursorRingRef.current;
    if (!dot || !ring) return;
    let ringX = pointer.x;
    let ringY = pointer.y;

    const onMove = () => {
      dot.style.transform = `translate(${pointer.x}px, ${pointer.y}px)`;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    let raf = 0;
    const tick = () => {
      ringX += (pointer.x - ringX) * 0.16;
      ringY += (pointer.y - ringY) * 0.16;
      ring.style.transform = `translate(${ringX}px, ${ringY}px)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const onOver = (e: Event) => {
      const target = (e.target as HTMLElement).closest?.('[data-cursor]');
      if (target) {
        ring.classList.add('active');
        if (cursorLabelRef.current) cursorLabelRef.current.textContent = target.getAttribute('data-cursor') || '';
      }
    };
    const onOut = (e: Event) => {
      const target = (e.target as HTMLElement).closest?.('[data-cursor]');
      if (target) {
        ring.classList.remove('active');
        if (cursorLabelRef.current) cursorLabelRef.current.textContent = '';
      }
    };
    document.addEventListener('pointerover', onOver);
    document.addEventListener('pointerout', onOut);

    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('pointerout', onOut);
    };
  }, []);

  return (
    <>
      <div className="preloader" ref={preloaderRef}>
        <div className="preloader-half top" ref={topHalfRef}>
          <div className="preloader-line" ref={lineTopRef}>
            {PROFILE.fullName}
          </div>
        </div>
        <div className="preloader-half bottom" ref={bottomHalfRef}>
          <div className="preloader-line" ref={lineBottomRef}>
            {PROFILE.role}
          </div>
        </div>
        <div className="preloader-counter" ref={counterRef}>
          000
        </div>
      </div>

      <div className="hud" ref={hudRef}>
        <div className="hud-logo">
          {PROFILE.firstName}
          <span className="reg">®</span>
        </div>
        <nav className="hud-nav">
          {SCENE_LABELS.map((s) => (
            <button
              key={s.id}
              ref={(el) => {
                navButtonsRef.current[s.id] = el;
              }}
              onClick={() => director.scrollToScene(s.id)}
              data-cursor="Go"
            >
              {s.label}
            </button>
          ))}
        </nav>
        <div className="hud-progress">
          <span ref={progressTextRef}>0%</span>
          <div className="hud-rail">
            <i ref={progressRailFillRef} style={{ height: 0 }} />
          </div>
        </div>
      </div>

      <div className="cursor-layer">
        <div className="cursor-dot" ref={cursorDotRef} />
        <div className="cursor-ring" ref={cursorRingRef}>
          <span ref={cursorLabelRef} />
        </div>
      </div>
    </>
  );
}
