import { useEffect, useRef, type ReactNode } from 'react';
import { usePointerSubscribe } from '../engine/hooks';

interface TiltCardProps {
  className?: string;
  maxTilt?: number;
  children: ReactNode;
}

export default function TiltCard({ className, maxTilt = 14, children }: TiltCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const current = useRef({ rx: 0, ry: 0 });

  usePointerSubscribe((x, y) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (x < rect.left - 40 || x > rect.right + 40 || y < rect.top - 40 || y > rect.bottom + 40) {
      current.current.rx += (0 - current.current.rx) * 0.12;
      current.current.ry += (0 - current.current.ry) * 0.12;
    } else {
      const px = (x - rect.left) / rect.width;
      const py = (y - rect.top) / rect.height;
      const targetRy = (px - 0.5) * 2 * maxTilt;
      const targetRx = -(py - 0.5) * 2 * maxTilt;
      current.current.rx += (targetRx - current.current.rx) * 0.12;
      current.current.ry += (targetRy - current.current.ry) * 0.12;
      el.style.setProperty('--gx', `${px * 100}%`);
      el.style.setProperty('--gy', `${py * 100}%`);
    }
    el.style.transform = `perspective(900px) rotateX(${current.current.rx}deg) rotateY(${current.current.ry}deg)`;
  });

  useEffect(() => {
    return () => {
      current.current = { rx: 0, ry: 0 };
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      <div className="stat-glare" />
      {children}
    </div>
  );
}
