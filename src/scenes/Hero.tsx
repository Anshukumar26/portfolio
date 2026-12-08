import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useRegisterSection, useDirectorSubscribe } from '../engine/hooks';
import { PROFILE, HERO } from '../data';

export function HeroBack() {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const lettersRef = useRef<HTMLSpanElement[]>([]);

  useEffect(() => {
    const onIntro = () => {
      gsap.fromTo(
        lettersRef.current,
        { yPercent: 115, rotateX: -80 },
        { yPercent: 0, rotateX: 0, duration: 1.6, ease: 'expo.out', stagger: 0.07 },
      );
    };
    window.addEventListener('portfolio-intro-done', onIntro);
    return () => window.removeEventListener('portfolio-intro-done', onIntro);
  }, []);

  useDirectorSubscribe((_t, scenes) => {
    const s = scenes['hero'];
    if (!s || !wrapRef.current) return;
    const parallax = Math.sin(s.p * Math.PI * 3) * 10;
    wrapRef.current.style.transform = `translateY(${parallax}px)`;
    wrapRef.current.style.opacity = String(Math.max(0, 1 - s.exit * 2.4));
  });

  const letters = PROFILE.firstName.split('');

  return (
    <div className="hero-back-name" ref={wrapRef}>
      <div className="letter-row">
        {letters.map((ch, i) => (
          <span
            className="letter"
            key={i}
            ref={(el) => {
              if (el) lettersRef.current[i] = el;
            }}
            style={{ display: 'inline-block' }}
          >
            {ch}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function HeroSection() {
  const ref = useRegisterSection('hero');
  const greetRef = useRef<HTMLDivElement | null>(null);
  const titleLine1Ref = useRef<HTMLSpanElement | null>(null);
  const titleLine2Ref = useRef<HTMLSpanElement | null>(null);
  const descRef = useRef<HTMLDivElement | null>(null);
  const underlineRef = useRef<HTMLSpanElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const ctaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    gsap.set([titleLine1Ref.current, titleLine2Ref.current], { yPercent: 110 });

    const onIntro = () => {
      gsap.fromTo(greetRef.current, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', delay: 0.2 });
      gsap.to([titleLine1Ref.current, titleLine2Ref.current], {
        yPercent: 0,
        duration: 1.1,
        ease: 'power4.out',
        stagger: 0.08,
        delay: 0.3,
      });
      gsap.fromTo(descRef.current, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', delay: 0.7 });
      gsap.fromTo(ctaRef.current, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', delay: 0.85 });
    };
    window.addEventListener('portfolio-intro-done', onIntro);
    return () => window.removeEventListener('portfolio-intro-done', onIntro);
  }, []);

  useDirectorSubscribe((_t, scenes) => {
    const s = scenes['hero'];
    if (!s || !contentRef.current) return;
    contentRef.current.style.opacity = String(Math.max(0, 1 - s.exit * 2.4));
    contentRef.current.style.transform = `translateY(${s.exit * -30}px)`;
    if (underlineRef.current) {
      const w = Math.min(100, Math.max(0, s.p * 220));
      underlineRef.current.style.backgroundSize = `${w}% 0.3em`;
    }
  });

  return (
    <section id="hero-wrap" className="scene" ref={ref}>
      <div className="scene-sticky">
        <div className="scene-inner">
          <div className="hero-front" ref={contentRef}>
            <div className="hero-greet" ref={greetRef} style={{ opacity: 0 }}>
              Hi, I&apos;m <b>{PROFILE.fullName}</b> —
            </div>
            <h1 className="hero-title">
              <span className="mask">
                <span className="line" ref={titleLine1Ref}>
                  {HERO.titleLines[0]}
                </span>
              </span>
              <span className="mask">
                <span className="line red" ref={titleLine2Ref}>
                  {HERO.titleLines[1]}
                </span>
              </span>
            </h1>
            <div className="hero-desc" ref={descRef} style={{ opacity: 0 }}>
              <span className="underline" ref={underlineRef}>
                {HERO.description}
              </span>
            </div>
            <div className="hero-cta" ref={ctaRef} style={{ opacity: 0 }}>
              <a className="btn btn-primary" href="#work-wrap" data-cursor="Go">
                <span className="btn-fill" />
                <span className="btn-label">
                  <span className="btn-roll-wrap">
                    <span className="roll">{HERO.ctaPrimary}</span>
                    <span className="roll">{HERO.ctaPrimary}</span>
                  </span>
                </span>
              </a>
              <a className="btn btn-outline" href={PROFILE.links.resume} download data-cursor="PDF">
                <span className="btn-fill" />
                <span className="btn-label">
                  <span className="btn-roll-wrap">
                    <span className="roll">{HERO.ctaSecondary}</span>
                    <span className="roll">{HERO.ctaSecondary}</span>
                  </span>
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
