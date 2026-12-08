export interface ManifestShot {
  from: number;
  to: number;
  box: [number, number, number, number];
  cx: number;
  pw?: number;
}

export interface Manifest {
  w: number;
  h: number;
  count: number;
  shots: ManifestShot[];
}

type ProgressListener = (loaded: number, total: number) => void;

class FrameLoader {
  manifest: Manifest | null = null;
  dir: 'lg' | 'sm' = 'lg';
  private images = new Map<number, HTMLImageElement>();
  private loadedSet = new Set<number>();
  private listeners = new Set<ProgressListener>();
  private base = import.meta.env.BASE_URL;

  async init(): Promise<Manifest> {
    const res = await fetch(`${this.base}frames/manifest.json`);
    const manifest = (await res.json()) as Manifest;
    this.manifest = manifest;
    this.dir = window.innerWidth < 820 ? 'sm' : 'lg';
    return manifest;
  }

  private urlFor(idx: number) {
    return `${this.base}frames/${this.dir}/f${String(idx).padStart(3, '0')}.webp`;
  }

  private buildOrder(): number[] {
    const m = this.manifest!;
    const seen = new Set<number>();
    const order: number[] = [];
    const push = (i: number) => {
      if (i >= 0 && i < m.count && !seen.has(i)) {
        seen.add(i);
        order.push(i);
      }
    };
    for (const shot of m.shots) {
      push(shot.from);
      push(shot.to);
    }
    for (const stride of [8, 4, 2, 1]) {
      for (let i = 0; i < m.count; i += stride) push(i);
    }
    return order;
  }

  private async loadIndex(idx: number) {
    if (this.images.has(idx)) return;
    const img = new Image();
    const fallbackP = new Promise<void>((resolve) => {
      img.onload = () => resolve();
      img.onerror = () => resolve();
    });
    img.src = this.urlFor(idx);
    this.images.set(idx, img);
    try {
      if ('decode' in img) await img.decode();
      else await fallbackP;
    } catch {
      await fallbackP;
    }
    this.loadedSet.add(idx);
    this.listeners.forEach((fn) => fn(this.loadedSet.size, this.manifest!.count));
  }

  onProgress(fn: ProgressListener) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  async start(): Promise<void> {
    const order = this.buildOrder();
    const quarter = Math.ceil(this.manifest!.count / 4);
    const concurrency = 6;
    let cursor = 0;
    let resolvedFirstQuarter = false;
    let resolveQuarter: () => void = () => {};
    const quarterPromise = new Promise<void>((res) => {
      resolveQuarter = res;
    });

    const checkQuarter = () => {
      if (!resolvedFirstQuarter && this.loadedSet.size >= quarter) {
        resolvedFirstQuarter = true;
        resolveQuarter();
      }
    };

    const worker = async () => {
      while (cursor < order.length) {
        const idx = order[cursor++];
        await this.loadIndex(idx);
        checkQuarter();
      }
    };

    const workers = Array.from({ length: concurrency }, () => worker());
    Promise.all(workers).catch(() => {});
    if (order.length === 0) return;
    await quarterPromise;
  }

  private shotFor(idx: number): ManifestShot | undefined {
    return this.manifest?.shots.find((s) => {
      const lo = Math.min(s.from, s.to);
      const hi = Math.max(s.from, s.to);
      return idx >= lo && idx <= hi;
    });
  }

  getImage(idx: number): HTMLImageElement | undefined {
    const rounded = Math.round(idx);
    const direct = this.images.get(rounded);
    if (direct && direct.complete && direct.naturalWidth > 0) return direct;

    const shot = this.shotFor(rounded);
    if (!shot) return direct;
    const lo = Math.min(shot.from, shot.to);
    const hi = Math.max(shot.from, shot.to);
    let best: HTMLImageElement | undefined;
    let bestDist = Infinity;
    for (let i = lo; i <= hi; i++) {
      const img = this.images.get(i);
      if (img && img.complete && img.naturalWidth > 0) {
        const d = Math.abs(i - rounded);
        if (d < bestDist) {
          bestDist = d;
          best = img;
        }
      }
    }
    return best;
  }

  getBox(idx: number): [number, number, number, number] {
    const shot = this.shotFor(Math.round(idx));
    return shot ? shot.box : [0, 0, this.manifest?.w ?? 1600, this.manifest?.h ?? 900];
  }

  getPersonWidth(idx: number): number {
    const shot = this.shotFor(Math.round(idx));
    return shot?.pw ?? shot?.box[2] ?? this.manifest?.w ?? 1600;
  }

  getCx(idx: number): number {
    const shot = this.shotFor(Math.round(idx));
    return shot ? shot.cx : 0.5;
  }

  get loadedCount() {
    return this.loadedSet.size;
  }
}

export const frameLoader = new FrameLoader();
