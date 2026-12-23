import { WALLS, COLUMNS, ROOMS } from './plan.js';
// Draws the floor plan as SVG from the same data the 3D model uses.
export function planSVG(f) {
  const S = 10, out = [], R = (x0, z0, x1, z1, c, x = '') => `<rect x="${x0 * S}" y="${z0 * S}" width="${(x1 - x0) * S}" height="${(z1 - z0) * S}" class="${c}" ${x}/>`;
  for (const r of ROOMS.filter(r => r.f === f)) {
    const [a, b, c, d] = r.rect, lines = r.name.length > 10 ? r.name.split(' ') : [r.name], cx = (a + c) / 2 * S, cy = (r.id === 'bath1' || r.id === 'bath2' ? 3 : r.id === 'balcony' ? -1.7 : (b + d) / 2) * S, fs = c - a < 6 ? 8.5 : 12;
    const two = r.id === 'balcony' ? [r.name] : lines;
    out.push(`<g class="room" data-room="${r.id}" tabindex="0" role="button" aria-label="${r.name}, step inside">${R(a, b, c, d, 'fill')}<text x="${cx}" y="${cy - (two.length - 1) * fs * .6}" font-size="${fs}">${two.map((l, i) => `<tspan x="${cx}" dy="${i ? fs * 1.15 : 0}">${l}</tspan>`).join('')}</text></g>`);
  }
  for (let i = 0; i < 11; i++) { const z = (14.5 + i * .84) * S; out.push(`<path class="thin" d="M190 ${z}H250"/>`); }
  out.push(`<path class="thin" d="M220 145V229M190 115V229"/><path class="arrow" d="${f ? 'M235 222V130H205V210' : 'M205 236V130H235V210'}"/><text x="205" y="${f ? 246 : 248}" font-size="8.5">${f ? '' : 'Up'}</text>`);
  if (f) out.push(R(10, 43.1, 15.5, 43.6, 'low'), `<path class="thin" d="M253 275V614H157V530M0 -28H255"/>`);
  for (const w of WALLS.filter(w => w.f === f)) {
    const pt = (s, t) => w.ax === 'x' ? [s * S, t * S] : [t * S, s * S], seg = (a, b, c) => w.ax === 'x' ? R(a, w.p, b, w.p + .5, c) : R(w.p, a, w.p + .5, b, c);
    let at = w.a; const cls = w.low ? 'low' : 'wall';
    for (const o of w.open) {
      out.push(seg(at, o.s0, cls)); at = o.s1;
      if (o.kind === 'door') {
        const L = o.s1 - o.s0, h = o.hinge ? o.s1 : o.s0, e = o.hinge ? o.s0 : o.s1, t = o.swing > 0 ? w.p + .5 : w.p, H = pt(h, t), T = pt(h, t + o.swing * L), E = pt(e, t);
        const cr = (T[0] - H[0]) * (E[1] - H[1]) - (T[1] - H[1]) * (E[0] - H[0]);
        out.push(`<path class="swing" d="M${H}L${T}A${L * S} ${L * S} 0 0 ${cr > 0 ? 1 : 0} ${E}"/>`);
      } else { out.push(seg(o.s0, o.s1, 'win')); const m = pt(o.s0, w.p + .25), n = pt(o.s1, w.p + .25); out.push(`<path class="thin" d="M${m}L${n}"/>`); }
    }
    out.push(seg(at, w.b, cls));
  }
  for (const [x, z, y0] of COLUMNS) if ((y0 > 5 ? 1 : 0) === f) out.push(R(x, z, x + .75, z + .75, 'wall'));
  return `<svg viewBox="-62 -36 324 662" class="plan" role="group" aria-label="${f ? 'First' : 'Ground'} floor plan">${out.join('')}</svg>`;
}
