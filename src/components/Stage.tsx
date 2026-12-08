import { useEffect, useRef } from 'react';
import { useDirectorSubscribe, pointer } from '../engine/hooks';
import { frameLoader } from '../engine/frames';
import { bladeGeometry } from '../engine/blade';
import type { SceneConfig, TransitionState, DirectorMeta } from '../engine/director';

export default function Stage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const mixRef = useRef<CanvasRenderingContext2D | null>(null);
  const lastKeyRef = useRef('');
  const parallax = useRef({ x: 0, y: 0 });
  const settle = useRef({ target: -1, shown: 0, stillSince: 0 });

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext('2d')!;
    ctxRef.current = ctx;
    const mixCanvas = document.createElement('canvas');
    const mix = mixCanvas.getContext('2d')!;
    mixRef.current = mix;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      mixCanvas.width = canvas.width;
      mixCanvas.height = canvas.height;
      mix.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const c of [ctx, mix]) {
        c.imageSmoothingEnabled = true;
        c.imageSmoothingQuality = 'high';
      }
      lastKeyRef.current = '';
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  useDirectorSubscribe((transition: TransitionState, _scenes, meta: DirectorMeta) => {
    const ctx = ctxRef.current;
    const mix = mixRef.current;
    if (!ctx || !mix) return;

    const targetX = pointer.nx * 14;
    const targetY = pointer.ny * 14;
    const p = parallax.current;
    p.x += (targetX - p.x) * 0.06;
    p.y += (targetY - p.y) * 0.06;

    // Cross-fade frames while scrolling; at rest, ease onto the nearest real frame so no ghost lingers.
    const now = performance.now();
    const st = settle.current;
    if (Math.abs(transition.frame - st.target) > 1e-3) {
      st.target = transition.frame;
      st.shown = transition.frame;
      st.stillSince = now;
    } else if (now - st.stillSince > 90) {
      const nearest = Math.round(st.target);
      st.shown += (nearest - st.shown) * 0.2;
      if (Math.abs(nearest - st.shown) < 0.005) st.shown = nearest;
    }
    transition = { ...transition, frame: st.shown };

    const loaded = frameLoader.loadedCount;
    const key = [
      transition.active.id,
      transition.frame.toFixed(2),
      transition.prev?.id ?? '-',
      transition.t.toFixed(3),
      meta.vw,
      meta.vh,
      loaded,
      p.x.toFixed(1),
      p.y.toFixed(1),
    ].join('|');
    if (key === lastKeyRef.current) return;
    lastKeyRef.current = key;

    draw(ctx, mix, transition, meta, p);
  });

  return <canvas ref={canvasRef} className="stage-canvas" />;
}

function drawShot(
  ctx: CanvasRenderingContext2D,
  mix: CanvasRenderingContext2D,
  scene: SceneConfig,
  frameValue: number,
  vw: number,
  vh: number,
  parallax: { x: number; y: number },
  alpha: number,
  shiftX: number,
) {
  const box = frameLoader.getBox(frameValue);
  const cxNorm = frameLoader.getCx(frameValue);
  const W = frameLoader.manifest?.w ?? 1600;
  const H = frameLoader.manifest?.h ?? 900;
  const mobile = vw < 820;

  const scale = mobile
    ? Math.min((vh * 0.39 * scene.k) / H, (vw * 0.85) / frameLoader.getPersonWidth(frameValue))
    : (vh * scene.k) / H;

  const offY = vh - H * scale + parallax.y;
  const baseX = mobile ? 0.5 * vw : scene.x * vw;
  const offX = baseX - cxNorm * W * scale + parallax.x + shiftX;

  const f0 = Math.floor(frameValue);
  const frac = frameValue - f0;

  const destX = offX + box[0] * scale;
  const destY = offY + box[1] * scale;
  const destW = box[2] * scale;
  const destH = box[3] * scale;

  const img0 = frameLoader.getImage(f0);
  const img1 = frac > 0.01 && frac < 0.99 ? frameLoader.getImage(f0 + 1) : undefined;

  if (!img1 || img1 === img0) {
    const img = frac >= 0.99 ? frameLoader.getImage(f0 + 1) ?? img0 : img0;
    if (!img) return;
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, destX, destY, destW, destH);
    ctx.globalAlpha = 1;
    return;
  }

  // Additive premultiplied mix is an exact lerp, so silhouettes never stack into a double outline.
  const x0 = Math.floor(destX) - 1;
  const y0 = Math.floor(destY) - 1;
  const w0 = Math.ceil(destW) + 2;
  const h0 = Math.ceil(destH) + 2;
  mix.clearRect(x0, y0, w0, h0);
  mix.globalCompositeOperation = 'lighter';
  if (img0) {
    mix.globalAlpha = 1 - frac;
    mix.drawImage(img0, destX, destY, destW, destH);
  }
  mix.globalAlpha = frac;
  mix.drawImage(img1, destX, destY, destW, destH);
  mix.globalAlpha = 1;
  mix.globalCompositeOperation = 'source-over';

  const dpr = mix.canvas.width / vw;
  const sx = Math.max(0, Math.floor(x0 * dpr));
  const sy = Math.max(0, Math.floor(y0 * dpr));
  const sw = Math.min(mix.canvas.width, Math.ceil((x0 + w0) * dpr)) - sx;
  const sh = Math.min(mix.canvas.height, Math.ceil((y0 + h0) * dpr)) - sy;
  if (sw <= 0 || sh <= 0) return;
  ctx.globalAlpha = alpha;
  ctx.drawImage(mix.canvas, sx, sy, sw, sh, sx / dpr, sy / dpr, sw / dpr, sh / dpr);
  ctx.globalAlpha = 1;
}

function clipRight(ctx: CanvasRenderingContext2D, xTop: number, xBot: number, vw: number, vh: number) {
  const pad = vw + vh;
  ctx.beginPath();
  ctx.moveTo(xTop, 0);
  ctx.lineTo(xBot, vh);
  ctx.lineTo(xBot + pad, vh);
  ctx.lineTo(xTop + pad, 0);
  ctx.closePath();
  ctx.clip();
}

function clipLeft(ctx: CanvasRenderingContext2D, xTop: number, xBot: number, vw: number, vh: number) {
  const pad = vw + vh;
  ctx.beginPath();
  ctx.moveTo(xTop - pad, 0);
  ctx.lineTo(xBot - pad, vh);
  ctx.lineTo(xBot, vh);
  ctx.lineTo(xTop, 0);
  ctx.closePath();
  ctx.clip();
}

function hexToRgba(hex: string, a: number) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${a})`;
}

function drawBlade(
  ctx: CanvasRenderingContext2D,
  xTop: number,
  xBot: number,
  vw: number,
  vh: number,
  white: boolean,
) {
  const color = white ? '#ffffff' : '#ff1f1f';
  const midX = (xTop + xBot) / 2;
  const midY = vh / 2;
  const dx = xBot - xTop;
  const dy = vh;
  const len = Math.hypot(dx, dy) || 1;
  const perpX = -dy / len;
  const perpY = dx / len;
  const half = 45;

  ctx.save();
  const g = ctx.createLinearGradient(
    midX - perpX * half,
    midY - perpY * half,
    midX + perpX * half,
    midY + perpY * half,
  );
  g.addColorStop(0, hexToRgba(color, 0));
  g.addColorStop(0.5, hexToRgba(color, 0.35));
  g.addColorStop(1, hexToRgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(-600, 0, vw + 1200, vh);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.shadowColor = color;
  ctx.shadowBlur = 24;
  ctx.beginPath();
  ctx.moveTo(xTop, 0);
  ctx.lineTo(xBot, vh);
  ctx.stroke();
  ctx.restore();
}

function draw(
  ctx: CanvasRenderingContext2D,
  mix: CanvasRenderingContext2D,
  transition: TransitionState,
  meta: DirectorMeta,
  parallax: { x: number; y: number },
) {
  const { vw, vh } = meta;
  const { active, prev, t, frame } = transition;
  ctx.clearRect(0, 0, vw, vh);

  if (!prev || t >= 1) {
    drawShot(ctx, mix, active, frame, vw, vh, parallax, 1, 0);
    return;
  }

  const isContact = active.id === 'contact';
  // Sweep toward the outgoing person so the incoming one is uncovered first (Contact stays L→R to match its DOM reveal).
  const reverse = !isContact && vw >= 820 && active.x > prev.x + 0.15;
  const g = bladeGeometry(t, vw, vh);
  const xTop = reverse ? vw - g.xTop : g.xTop;
  const xBot = reverse ? vw - g.xBot : g.xBot;
  const dir = reverse ? -1 : 1;

  ctx.save();
  if (reverse) clipLeft(ctx, xTop, xBot, vw, vh);
  else clipRight(ctx, xTop, xBot, vw, vh);
  drawShot(ctx, mix, prev, prev.to, vw, vh, parallax, 1 - 0.35 * t, dir * 60 * t);
  ctx.restore();

  ctx.save();
  if (reverse) clipRight(ctx, xTop, xBot, vw, vh);
  else clipLeft(ctx, xTop, xBot, vw, vh);
  drawShot(ctx, mix, active, active.from, vw, vh, parallax, 1, -dir * 60 * (1 - t));
  ctx.restore();

  drawBlade(ctx, xTop, xBot, vw, vh, isContact && t > 0.6);
}
