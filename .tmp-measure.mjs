import { chromium } from '@playwright/test';
import fs from 'node:fs';
const OUT = '/private/tmp/claude-501/s/124536145442/scratchpad/impl';
fs.mkdirSync(OUT, { recursive: true });
const VPS = (process.argv[2] || 'd1466,d1600,d1280,m390').split(',');
const SIZES = { d1466: [1466, 806], d1600: [1600, 900], d1280: [1280, 720], m390: [390, 844] };
const SCENES = ['hero', 'about', 'work', 'journey', 'skills', 'awards', 'contact'];
const shots = process.argv[3] !== 'noshots';
const b = await chromium.launch();
const report = {};
for (const vp of VPS) {
  const [w, h] = SIZES[vp];
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await p.goto('http://localhost:4317/');
  await p.waitForFunction(() => window.__introDone === true, null, { timeout: 25000 });
  await p.waitForTimeout(2500);
  report[vp] = {};
  for (const id of SCENES) {
    for (const pr of [0.1, 0.5, 0.9]) {
      await p.evaluate(([i, q]) => { const el = document.getElementById(i + '-wrap'); window.scrollTo(0, Math.round(el.offsetTop + (el.offsetHeight - innerHeight) * q)); }, [id, pr]);
      await p.waitForTimeout(800);
      const m = await p.evaluate((sceneId) => {
        const c = document.querySelector('.stage-canvas');
        const dpr = c.width / innerWidth;
        const ctx = c.getContext('2d');
        const cov = (r) => {
          const x = Math.max(0, Math.floor(r.left * dpr)), y = Math.max(0, Math.floor(r.top * dpr));
          const x2 = Math.min(c.width, Math.ceil(r.right * dpr)), y2 = Math.min(c.height, Math.ceil(r.bottom * dpr));
          if (x2 <= x || y2 <= y) return 0;
          const d = ctx.getImageData(x, y, x2 - x, y2 - y).data; let o = 0, t = 0;
          for (let i = 3; i < d.length; i += 4 * 3) { t++; if (d[i] > 127) o++; }
          return +(o / t).toFixed(3);
        };
        const eo = (el) => { let o = 1; for (let n = el; n && n instanceof HTMLElement; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= parseFloat(cs.opacity); } return o; };
        const R = (sel) => { const e = document.querySelector(sel); return e ? e.getBoundingClientRect() : null; };
        // topmost opaque canvas row
        const d = ctx.getImageData(0, 0, c.width, c.height).data; let top = -1;
        outer: for (let y = 0; y < c.height; y += 2) { for (let x = 0; x < c.width; x += 6) { if (d[(y * c.width + x) * 4 + 3] > 127) { top = y / dpr; break outer; } } }
        const nav = R('.hud-nav'), logo = R('.hud-logo');
        const hudBottom = Math.max(nav && nav.height ? nav.bottom : 0, logo.bottom);
        const out = { canvasTop: Math.round(top), hudBottom: Math.round(hudBottom), navCov: nav && nav.height ? cov(nav) : null, logoCov: cov(logo) };
        if (sceneId === 'journey') {
          const yr = R('.journey-back-year span'); const col = document.querySelector('.journey-column');
          if (yr && yr.height && eo(document.querySelector('.journey-back-year')) > 0.05) {
            let minGap = 1e9; col.querySelectorAll('.journey-title, .journey-item, .section-label').forEach((el) => {
              const r = el.getBoundingClientRect(); if (r.height === 0) return;
              const hOverlap = r.left < yr.right && r.right > yr.left;
              const gap = hOverlap ? yr.top - r.bottom : 1e9; minGap = Math.min(minGap, gap);
            });
            out.yearTop = Math.round(yr.top); out.yearGap = Math.round(minGap);
          } else out.year = 'hidden';
        }
        if (sceneId === 'awards') {
          const cards = [...document.querySelectorAll('.cert-card.front')].map((el) => ({ r: el.getBoundingClientRect(), o: eo(el) })).filter((x) => x.r.width > 40 && x.o > 0.2);
          out.cardCov = cards.map((x) => cov(x.r)); out.cardX = cards.map((x) => [Math.round(x.r.left), Math.round(x.r.right)]);
          const left = R('.awards-counters'); out.countersBottom = Math.round(left.bottom);
          const wrap = R('.awards-cylinder-wrap'); out.cylTop = Math.round(wrap.top);
        }
        if (sceneId === 'contact') {
          const hd = R('.contact-back-heading'); out.headTop = Math.round(hd.top);
          out.frontCov = cov(R('.contact-front')); out.linksCov = cov(R('.contact-links'));
          out.footerCov = cov(R('.contact-footer'));
        }
        if (sceneId === 'work') {
          const ctr = R('.work-counter'); let ov = 0;
          document.querySelectorAll('.work-card').forEach((el) => { if (eo(el) < 0.3) return; const r = el.getBoundingClientRect(); const ox = Math.min(r.right, ctr.right) - Math.max(r.left, ctr.left); const oy = Math.min(r.bottom, ctr.bottom) - Math.max(r.top, ctr.top); if (ox > 0 && oy > 0) ov = Math.max(ov, ox * oy); });
          out.counterCardOverlap = Math.round(ov);
        }
        if (sceneId === 'skills') {
          const chips = [...document.querySelectorAll('.skills-chip')].filter((el) => parseFloat(getComputedStyle(el).opacity) > 0.3).map((el) => el.getBoundingClientRect());
          let pairs = 0; for (let i = 0; i < chips.length; i++) for (let j = i + 1; j < chips.length; j++) { const a = chips[i], bb = chips[j]; const ox = Math.min(a.right, bb.right) - Math.max(a.left, bb.left), oy = Math.min(a.bottom, bb.bottom) - Math.max(a.top, bb.top); if (ox > 4 && oy > 4) pairs++; }
          out.visibleChips = chips.length; out.chipOverlapPairs = pairs;
        }
        if (sceneId === 'hero') { const bn = document.querySelector('.hero-back-name'); out.backNameOpacity = +eo(bn).toFixed(2); const g = R('.hero-greet'); const bnr = bn.getBoundingClientRect(); out.backNameVsGreet = bnr.bottom > g.top && bnr.top < g.bottom ? 'overlap' : 'clear'; }
        return out;
      }, id);
      report[vp][`${id}@${pr}`] = m;
      if (shots && pr === 0.5) await p.screenshot({ path: `${OUT}/${vp}-${id}.png` });
    }
  }
  await p.close();
}
await b.close();
fs.writeFileSync(`${OUT}/measure.json`, JSON.stringify(report, null, 1));
for (const [vp, r] of Object.entries(report)) { console.log('==', vp); for (const [k, v] of Object.entries(r)) console.log(k, JSON.stringify(v)); }
