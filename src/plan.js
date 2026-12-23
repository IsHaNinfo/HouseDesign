// House geometry measured from the plan PDF. Units: feet.
// x: 0 = south outer wall of the main block, increases to the north boundary side
// z: 0 = rear outer wall, increases towards the road.  y: 0 = ground level.
export const GF = 1, FF = 11.42;

// Underside heights of each roof plane (from sections A-A, B-B, C-C)
export const kitchenRoof = x => 15.17 - 0.1934 * (10 - x);
export const rearLeftRoof = x => 21.33 + 0.208 * x;
export const rearRightRoof = z => 21.33 + 0.295 * z;
export const mainRoof = z => 28.25 - 0.1875 * (z - 11);
export const terraceRoof = z => 23.1 - 0.21 * (z - 27.5);

const win = (s0, s1, n, y0 = 3, y1 = 8, tag) => ({ kind: 'win', s0, s1, n, y0, y1, tag });
const dw = (s0, tag = 'DW1') => ({ kind: 'dw', s0, s1: s0 + 8, n: 4, y0: 0, y1: 8, tag });
// hinge: 0 = at s0, 1 = at s1.  swing: +1/-1 side of the wall the leaf opens to
const door = (s0, s1, y1, hinge, swing, tag, main) => ({ kind: 'door', s0, s1, y0: 0, y1, hinge, swing, tag, main });

// ax 'x': runs along x, occupying z = p .. p+0.5 ; ax 'z': runs along z, occupying x = p .. p+0.5
const g = (ax, p, a, b, top = 11, open = [], o = {}) => ({ f: 0, ax, p, a, b, y0: 0, top, open, ...o });
const u = (ax, p, a, b, top, open = [], o = {}) => ({ f: 1, ax, p, a, b, y0: 11, top, open, ...o });

export const WALLS = [
  g('x', 0, 0, 25.5, 11, [win(2.25, 8.25, 3, 3, 8, 'W1'), win(11.75, 13.75, 1, 5, 8, 'FL'), win(17.25, 23.25, 3, 3, 8, 'W1')]),
  g('x', 14.5, 0, 15),
  g('x', 7.5, 10, 15.5, 11, [door(10.9, 13.3, 7, 0, -1, 'D4')]),
  g('x', 11, 15, 25.5),
  g('x', 27, -5.6, 0, [kitchenRoof(-5.6), kitchenRoof(0)], [door(-3.05, -0.5, 8, 1, 1, 'D2')]),
  g('x', 27, 0, 3.5, 11, [win(0.75, 2.75, 1, 3, 8, 'W3')]),
  g('x', 27, 3.5, 7, 4, [], { low: true }),
  g('x', 37.5, -5.6, 10.5, [kitchenRoof(-5.6), kitchenRoof(10.5)], [win(-4.6, -0.6, 2, 3, 8, 'W2')]),
  g('x', 43.1, 10, 25.5, 11, [dw(14.8)]),
  g('z', 0, 0, 15),
  g('z', 10, 0, 15, 11, [door(11.5, 14, 7, 1, -1, 'D3')]),
  g('z', 15, 0, 11.5, 11, [door(8.2, 10.8, 7, 1, 1, 'D3')]),
  g('z', 25, 0, 43.6),
  g('z', 3, 15, 27.5, 11, [dw(17.3)]),
  g('z', -5.6, 27, 38, kitchenRoof(-5.6)),
  g('z', 0, 27, 38, kitchenRoof(0), [door(34.5, 37, 7, 1, -1, 'D3')]),
  g('z', 10, 27.5, 43.6, 11, [door(39.06, 42.6, 8, 1, 1, 'D1', true)]),

  u('x', 0, 0, 10, [rearLeftRoof(0), rearLeftRoof(10)], [dw(1.26)]),
  u('x', 0, 10, 15.5, 26.1, [win(11.75, 13.75, 1, 5, 8, 'FL')], { mat: 'feature' }),
  u('x', 0, 15.5, 25.5, 21.33, [dw(16.3)]),
  u('x', 14.5, 0, 15, mainRoof(14.75)),
  u('x', 7.5, 10, 15.5, 28.7, [door(10.9, 13.3, 7, 0, -1, 'D4')]),
  u('x', 11, 15, 25.5, 28.2),
  u('x', 27, 0, 25.5, mainRoof(27.2), [win(2.3, 8.3, 3, 4, 8, 'W1'), dw(13.5)]),
  u('z', 0, 0, 14.5, 21.33),
  u('z', 0, 14.5, 27.5, [mainRoof(14.5), mainRoof(27.5)]),
  u('z', 10, 0, 8, 26.1),
  u('z', 10, 8, 15, [mainRoof(8), mainRoof(15)], [door(11.5, 14, 7, 1, -1, 'D3')]),
  u('z', 15, 0, 8, 26.1),
  u('z', 15, 8, 11.5, [mainRoof(8), mainRoof(11.5)], [door(8.2, 10.8, 7, 1, 1, 'D3')]),
  u('z', 25, 0, 11, [rearRightRoof(0), rearRightRoof(11)]),
  u('z', 25, 11, 27.5, [mainRoof(11), mainRoof(27.5)]),
  u('z', 10, 27.5, 38, kitchenRoof(10)),
  u('z', 10, 38, 43.6, 13.9, [], { low: true }),
  u('x', 43.1, 10, 16, 13.9, [], { low: true, mat: 'feature' }),
  u('z', 15.5, 43.5, 53, 13.9, [], { low: true }),
  u('z', 0, -3, 0, 13.9, [], { low: true }),
  u('z', 25, -3, 0, 13.9, [], { low: true }),
];

export const COLUMNS = [ // x, z, y0, y1
  [5, 47.8, 0, 10.1], [14.75, 47.8, 0, 10.1],
  [15.5, 52.2, 0, 11], [24.75, 52.2, 0, 11], [15.5, 60.85, 0, 11], [24.75, 60.85, 0, 11],
  [10, 42.8, 11, terraceRoof(43)], [24.75, 42.8, 11, terraceRoof(43)],
];

// rect: [x0,z0,x1,z1] ; eye: standing spot + look target for "step inside"
export const ROOMS = [
  { id: 'living', f: 0, name: 'Living area', size: "14'-6\" × 20'-2\"", rect: [10.5, 23, 25, 43], eye: [12.2, 24.5, 21, 40], note: 'Opens to the car porch through 8 ft glazed doors.' },
  { id: 'dining', f: 0, name: 'Dining area', size: "15'-6\" × 12'-0\"", rect: [3.5, 15, 19, 27], eye: [17.5, 26, 6, 18], note: 'Glazed doors on the south side, under the upper floor overhang.' },
  { id: 'wetk', f: 0, name: 'Wet kitchen', size: "9'-6\" × 10'-0\"", rect: [0.5, 27.5, 10, 37.5], eye: [8.8, 28.6, 3, 36], note: 'Open to the dining area over a 3 ft wall.' },
  { id: 'dryk', f: 0, name: 'Dry kitchen', size: "5'-1\" × 10'-0\"", rect: [-5.1, 27.5, 0, 37.5], eye: [-1, 28.4, -3.4, 37], note: 'Has its own door to the outside.' },
  { id: 'bed1', f: 0, name: 'Bedroom 1', size: "9'-6\" × 14'-0\"", rect: [0.5, 0.5, 10, 14.5], eye: [8.8, 13.2, 2, 2], note: 'Window faces the rear garden.' },
  { id: 'bed2', f: 0, name: 'Bedroom 2', size: "9'-6\" × 10'-6\"", rect: [15.5, 0.5, 25, 11], eye: [16.6, 9.8, 23, 1], note: 'Window faces the rear garden.' },
  { id: 'bath1', f: 0, name: 'Bathroom', size: "4'-6\" × 7'-0\"", rect: [10.5, 0.5, 15, 7.5], eye: [12.2, 6.9, 13, 0], note: 'Shared by both ground floor bedrooms.' },
  { id: 'verandah', f: 0, name: 'Verandah', size: "10'-6\" × 10'-6\"", rect: [5, 38, 15.5, 48.5], eye: [6, 47, 11, 40], note: 'Covered entrance with a tiled hip roof.' },
  { id: 'porch', f: 0, name: 'Car porch', size: "10'-0\" × 18'-0\"", rect: [15.5, 43.6, 25.5, 61.6], eye: [14, 58, 21, 46], note: 'One car, with the front terrace above.' },
  { id: 'tv', f: 1, name: 'TV lobby', size: "18'-6\" × 12'-0\"", rect: [0.5, 15, 19, 27], eye: [2, 24.6, 17, 19], note: 'Tall sloping ceiling, opens to the front terrace.' },
  { id: 'bed3', f: 1, name: 'Bedroom 3', size: "9'-6\" × 14'-0\"", rect: [0.5, 0.5, 10, 14.5], eye: [8.8, 13.2, 2, 2], note: 'Glazed doors to the rear balcony.' },
  { id: 'bed4', f: 1, name: 'Bedroom 4', size: "9'-6\" × 10'-6\"", rect: [15.5, 0.5, 25, 11], eye: [16.6, 9.8, 23, 1], note: 'Glazed doors to the rear balcony.' },
  { id: 'bath2', f: 1, name: 'Bathroom', size: "4'-6\" × 7'-0\"", rect: [10.5, 0.5, 15, 7.5], eye: [12.2, 6.9, 13, 0], note: 'Sits directly above the lower bathroom, under the water tank.' },
  { id: 'terrace', f: 1, name: 'Covered terrace', size: "15'-6\" × 16'-0\"", rect: [10.5, 27.5, 25.5, 43.1], eye: [12.5, 29.5, 22, 45], note: 'Roofed outdoor room facing the road.' },
  { id: 'open', f: 1, name: 'Open terrace', size: "10'-0\" × 18'-0\"", rect: [16, 43.6, 25.5, 61.5], eye: [20.5, 60, 18, 40], note: 'Slab over the car porch, open to the sky.' },
  { id: 'balcony', f: 1, name: 'Rear balcony', size: "25'-6\" × 3'-0\"", rect: [0.5, -3, 25, 0], eye: [23.8, -1.4, 4, -1.8], note: 'Shared by both upper bedrooms.' },
];

const inR = (x, z, a, b, c, d) => x >= a && x <= c && z >= b && z <= d;
// Floor height under a walking person; stairs are treated as ramps.
export function floorAt(x, z, y) {
  if (inR(x, z, 19, 11.5, 25, 22.9)) {
    if (z < 14.5) return 5.58;
    return x < 22 ? 1 + 4.58 * (22.9 - z) / 8.4 : 5.58 + 5.84 * (z - 14.5) / 8.4;
  }
  if (y > 8.5) {
    return inR(x, z, 0.3, -2.7, 25.2, 27.5) || inR(x, z, 10.3, 27.5, 25.2, 43.4) || inR(x, z, 15.8, 43.4, 25.2, 61.2) ? FF : -99;
  }
  if (inR(x, z, 0, 0, 25.5, 15) || inR(x, z, 3, 15, 25.5, 27.5) || inR(x, z, -5.6, 27, 25.5, 38) || inR(x, z, 10, 38, 25.5, 43.6)) return GF;
  if (inR(x, z, 5, 38, 15.5, 48.6) || inR(x, z, 15.5, 43.6, 25.5, 61.6)) return 0.5;
  return inR(x, z, -14, -11, 28.4, 100) ? 0 : -99;
}
export function blocked(x, z, y) {
  const r = 0.55, top = y + 5;
  for (const w of WALLS) {
    const f = w.f ? FF : GF, h = Array.isArray(w.top) ? w.top[0] : w.top;
    if (h < y + 1.3 || w.y0 > top) continue;
    const s = w.ax === 'x' ? x : z, t = w.ax === 'x' ? z : x;
    if (t < w.p - r || t > w.p + 0.5 + r || s < w.a - r || s > w.b + r) continue;
    if (w.open.some(o => o.kind !== 'win' && s > o.s0 + 0.35 && s < o.s1 - 0.35 && Math.abs(y - f) < 1.6)) continue;
    return true;
  }
  return COLUMNS.some(c => c[2] < top && c[3] > y + 1 && x > c[0] - r && x < c[0] + 0.75 + r && z > c[1] - r && z < c[1] + 0.75 + r);
}
