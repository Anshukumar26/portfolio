import { useEffect, useRef } from 'react';
import { director, type DirectorListener } from './director';

export function useRegisterSection(id: string) {
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    return director.registerSection(id, ref.current);
  }, [id]);
  return ref;
}

export function useDirectorSubscribe(fn: DirectorListener) {
  const fnRef = useRef(fn);
  fnRef.current = fn;
  useEffect(() => {
    return director.subscribe((transition, scenes, meta) => fnRef.current(transition, scenes, meta));
  }, []);
}

type PointerListener = (x: number, y: number, nx: number, ny: number) => void;

class PointerTracker {
  x = typeof window !== 'undefined' ? window.innerWidth / 2 : 0;
  y = typeof window !== 'undefined' ? window.innerHeight / 2 : 0;
  nx = 0;
  ny = 0;
  private listeners = new Set<PointerListener>();
  private attached = false;

  private attach() {
    if (this.attached || typeof window === 'undefined') return;
    this.attached = true;
    window.addEventListener(
      'pointermove',
      (e) => {
        this.x = e.clientX;
        this.y = e.clientY;
        this.nx = (e.clientX / window.innerWidth) * 2 - 1;
        this.ny = (e.clientY / window.innerHeight) * 2 - 1;
        this.listeners.forEach((fn) => fn(this.x, this.y, this.nx, this.ny));
      },
      { passive: true },
    );
  }

  subscribe(fn: PointerListener) {
    this.attach();
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }
}

export const pointer = new PointerTracker();

export function usePointerSubscribe(fn: PointerListener) {
  const fnRef = useRef(fn);
  fnRef.current = fn;
  useEffect(() => pointer.subscribe((x, y, nx, ny) => fnRef.current(x, y, nx, ny)), []);
}

export function useIsMobile(breakpoint = 820) {
  const ref = useRef(typeof window !== 'undefined' ? window.innerWidth < breakpoint : false);
  return ref.current;
}
