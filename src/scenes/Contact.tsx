import { useRef } from 'react';
import { useRegisterSection, useDirectorSubscribe } from '../engine/hooks';
import { director } from '../engine/director';
import { bladeGeometry, clipPathLeftOf } from '../engine/blade';
import { CONTACT, PROFILE } from '../data';

export function ContactBack() {
  const redRef = useRef<HTMLDivElement | null>(null);
  const headingRef = useRef<HTMLDivElement | null>(null);

  useDirectorSubscribe((transition, scenes, meta) => {
    const isContact = transition.active.id === 'contact';
    if (redRef.current) {
      if (!isContact) {
        redRef.current.style.clipPath = 'polygon(0 0, 0 0, 0 100%, 0 100%)';
      } else {
        const g = bladeGeometry(transition.t, meta.vw, meta.vh);
        redRef.current.style.clipPath = clipPathLeftOf(g, meta.vh);
      }
    }
    const s = scenes['contact'];
    if (headingRef.current && s) {
      headingRef.current.style.opacity = String(Math.max(0, Math.min(s.enter * 1.4, 1 - s.exit * 2.4)));
      headingRef.current.style.transform = `translate(-50%, ${(1 - s.enter) * 30}px)`;
    }
  });

  return (
    <>
      <div className="contact-back-red" ref={redRef} />
      <div className="contact-back-heading" ref={headingRef}>
        <h2>{CONTACT.heading[0]}</h2>
        <h2>{CONTACT.heading[1]}</h2>
      </div>
    </>
  );
}

export default function ContactSection() {
  const ref = useRegisterSection('contact');
  const frontRef = useRef<HTMLDivElement | null>(null);
  const footerRef = useRef<HTMLDivElement | null>(null);
  const linksRef = useRef<HTMLDivElement | null>(null);

  useDirectorSubscribe((transition, scenes) => {
    const s = scenes['contact'];
    const onRed = transition.active.id === 'contact' && transition.t > 0.6;
    frontRef.current?.classList.toggle('on-red', onRed);
    footerRef.current?.classList.toggle('on-red', onRed);
    linksRef.current?.classList.toggle('on-red', onRed);
    if (s && frontRef.current) {
      frontRef.current.style.opacity = String(Math.max(0, s.vis));
    }
  });

  return (
    <section id="contact-wrap" className="scene" ref={ref}>
      <div className="scene-sticky">
        <div className="scene-inner">
          <div className="contact-front" ref={frontRef}>
            <div className="mono" style={{ marginBottom: 14, opacity: 0.7 }}>
              <span className="num" style={{ color: 'var(--red)' }}>
                07
              </span>{' '}
              — Contact
            </div>
            <a className="contact-email-underline" href={`mailto:${CONTACT.email}`} data-cursor="Write">
              {CONTACT.emailLines[0]}
              <br />
              <span className="contact-email-line2">{CONTACT.emailLines[1]}</span>
            </a>
          </div>

          <div className="contact-links" ref={linksRef}>
            {CONTACT.links.map((link) => (
              <a key={link.label} href={link.href} target="_blank" rel="noreferrer" data-cursor="Open">
                {link.label}
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M7 17L17 7M17 7H8M17 7V16" />
                </svg>
              </a>
            ))}
          </div>

          <div className="contact-footer" ref={footerRef}>
            <span>
              © {new Date().getFullYear()} {PROFILE.fullName}
            </span>
            <button onClick={() => director.scrollToScene('hero')} data-cursor="Go">
              Back to top ↑
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
