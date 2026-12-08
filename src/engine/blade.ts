export interface BladeGeometry {
  skew: number;
  e: number;
  xTop: number;
  xBot: number;
}

export function bladeGeometry(t: number, vw: number, vh: number): BladeGeometry {
  const skew = 0.2 * vh;
  const e = -skew + (vw + 2 * skew) * t;
  return { skew, e, xTop: e + skew, xBot: e - skew };
}

export function clipPathLeftOf(g: BladeGeometry, vh: number): string {
  return `polygon(0px 0px, ${g.xTop}px 0px, ${g.xBot}px ${vh}px, 0px ${vh}px)`;
}

export function clipPathRightOf(g: BladeGeometry, vw: number, vh: number): string {
  return `polygon(${g.xTop}px 0px, ${vw}px 0px, ${vw}px ${vh}px, ${g.xBot}px ${vh}px)`;
}
