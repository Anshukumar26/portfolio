import gsap from 'gsap';
import Lenis from 'lenis';

export interface SceneConfig {
  id: string;
  from: number;
  to: number;
  x: number;
  k: number;
  label: string;
  heightVh: number;
}

export interface SceneState {
  enter: number;
  p: number;
  exit: number;
  vis: number;
}

export interface DirectorMeta {
  scrollY: number;
  progressPct: number;
  vh: number;
  vw: number;
}

export interface TransitionState {
  active: SceneConfig;
  activeIdx: number;
  prev: SceneConfig | null;
  t: number; // 1 = fully settled on active; <1 = blading in from prev
  frame: number; // active scene's own progress-driven fractional frame
}

export type DirectorListener = (
  transition: TransitionState,
  scenes: Record<string, SceneState>,
  meta: DirectorMeta,
) => void;

export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;
const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);

// Shot mapping derived from the single continuous take:
// S1 [0,55] standing->turn, S2 [56,89] settle, S3 [90,196] typing, S4 [197,239] confident stand.
const S4_FROM = 197;
const S4_TO = 239;
const s4Span = S4_TO - S4_FROM;
const journeyTo = S4_FROM + Math.round(s4Span * 0.6);
const skillsTo = journeyTo + Math.round(s4Span * 0.25);

export const SCENES: SceneConfig[] = [
  { id: 'hero', from: 0, to: 55, x: 0.7, k: 0.95, label: 'Hello', heightVh: 230 },
  { id: 'about', from: 56, to: 89, x: 0.27, k: 0.95, label: 'About', heightVh: 280 },
  { id: 'work', from: 90, to: 196, x: 0.77, k: 0.86, label: 'Work', heightVh: 460 },
  { id: 'journey', from: S4_FROM, to: journeyTo, x: 0.26, k: 0.9, label: 'Journey', heightVh: 240 },
  { id: 'skills', from: journeyTo, to: skillsTo, x: 0.5, k: 0.9, label: 'Toolkit', heightVh: 280 },
  { id: 'awards', from: skillsTo, to: S4_TO, x: 0.75, k: 0.9, label: 'Awards', heightVh: 320 },
  { id: 'contact', from: 55, to: 0, x: 0.58, k: 0.9, label: 'Contact', heightVh: 240 },
];

interface SceneRect {
  top: number;
  height: number;
}

class Director {
  lenis: Lenis | null = null;
  private rects = new Map<string, SceneRect>();
  private elements = new Map<string, HTMLElement>();
  private listeners = new Set<DirectorListener>();
  private ro: ResizeObserver;
  private started = false;
  private sceneStateCache: Record<string, SceneState> = {};

  constructor() {
    this.ro = new ResizeObserver(() => this.measure());
    window.addEventListener('resize', () => this.measure());
  }

  registerSection(id: string, el: HTMLElement) {
    this.elements.set(id, el);
    this.ro.observe(el);
    this.measure();
    return () => {
      this.elements.delete(id);
      this.rects.delete(id);
      this.ro.unobserve(el);
    };
  }

  private measure() {
    for (const [id, el] of this.elements) {
      const rect = el.getBoundingClientRect();
      const top = rect.top + window.scrollY;
      this.rects.set(id, { top, height: rect.height });
    }
  }

  init() {
    if (this.lenis) return;
    this.lenis = new Lenis({
      lerp: 0.075,
      smoothWheel: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.4,
    });
    gsap.ticker.add(this.onTick);
    gsap.ticker.lagSmoothing(0);
    try {
      history.scrollRestoration = 'manual';
    } catch {
      /* noop */
    }
    this.lenis.stop();
  }

  private onTick = (time: number) => {
    this.lenis?.raf(time * 1000);
    this.update();
  };

  start() {
    this.started = true;
    this.lenis?.start();
  }

  stop() {
    this.started = false;
  }

  private update() {
    if (!this.started) return;
    const y = window.scrollY;
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const lead = 0.78 * vh;
    const span = 0.62 * vh;

    let activeIdx = 0;
    for (let i = 0; i < SCENES.length; i++) {
      const rect = this.rects.get(SCENES[i].id);
      if (!rect) continue;
      if (y >= rect.top - lead) activeIdx = i;
    }

    for (let i = 0; i < SCENES.length; i++) {
      const s = SCENES[i];
      const rect = this.rects.get(s.id);
      if (!rect) continue;
      const { top, height } = rect;
      const enter = clamp01((y - (top - vh)) / vh);
      const p = clamp01((y - top) / Math.max(1, height - vh));
      const exit = clamp01((y - (top + height - vh)) / vh);
      const vis = clamp01(Math.min(enter * 1.6, 1 - exit * 2.2));
      this.sceneStateCache[s.id] = { enter, p, exit, vis };
    }

    const active = SCENES[activeIdx];
    const activeRect = this.rects.get(active.id);
    let frame = active.from;
    let prev: SceneConfig | null = null;
    let t = 1;
    if (activeRect) {
      const p = clamp01((y - activeRect.top) / Math.max(1, activeRect.height - vh));
      frame = active.from + (active.to - active.from) * p;

      if (activeIdx > 0) {
        prev = SCENES[activeIdx - 1];
        const tRaw = clamp01((y - (activeRect.top - lead)) / span);
        t = easeInOutSine(tRaw);
      }
    }

    const docHeight = document.documentElement.scrollHeight - vh;
    const progressPct = docHeight > 0 ? clamp01(y / docHeight) : 0;

    const transition: TransitionState = { active, activeIdx, prev: t < 1 ? prev : null, t, frame };

    this.listeners.forEach((fn) => fn(transition, this.sceneStateCache, { scrollY: y, progressPct, vh, vw }));
  }

  subscribe(fn: DirectorListener) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  scrollToScene(id: string) {
    const rect = this.rects.get(id);
    if (rect && this.lenis) {
      this.lenis.scrollTo(rect.top, { duration: 2.2, easing: easeOutQuart });
    }
  }

  getSceneRect(id: string) {
    return this.rects.get(id);
  }
}

export const director = new Director();
