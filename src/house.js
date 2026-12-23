import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from './textures.js';
import { WALLS, COLUMNS, GF, FF, kitchenRoof, rearLeftRoof, rearRightRoof, mainRoof, terraceRoof } from './plan.js';

const rnd = T.rnd;
export function buildHouse(scene) {
  const cut = new THREE.Plane(new THREE.Vector3(0, -1, 0), 60);
  const M = {}, S = o => new THREE.MeshStandardMaterial({ roughness: .85, ...o });
  const house = (n, o, cap) => {
    const m = M[n] = S({ ...o, clippingPlanes: [cut], clipShadows: true });
    if (cap) { // cut-through walls read as solid: back faces are painted flat
      m.side = THREE.DoubleSide; m.shadowSide = THREE.FrontSide;
      m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif(!gl_FrontFacing) gl_FragColor=vec4(.13,.15,.16,1.);'); };
    }
    return m;
  };
  house('wall', { color: '#f3f1ec', map: T.plaster(), roughness: .95 }, true);
  house('inner', { color: '#f3f0ea', roughness: .95 }, true);
  house('feature', { color: '#ffffff', map: T.stone() }, true);
  house('slab', { color: '#dcdad5' }, true);
  house('plinth', { color: '#8b8d8e', map: T.stone() });
  house('tile', { color: '#b4472f', map: T.tileMap(), bumpMap: T.tileBump(), bumpScale: 5, roughness: .8 });
  house('trim', { color: '#8e2a24', roughness: .5 }); house('soffit', { color: '#9a7048', map: T.timber() });
  house('accent', { color: '#35383b', roughness: .55 }); house('frame', { color: '#4b2c1b', roughness: .5 });
  house('door', { color: '#7a4224', roughness: .5 }); house('floor', { map: T.floorTile(), roughness: .35 });
  house('wood', { map: T.woodFloor(), roughness: .5 }); house('bath', { map: T.bathTile(), roughness: .4 });
  house('deck', { color: '#b9b6b0', map: T.floorTile() }); house('oak', { color: '#8b603f', roughness: .6 }); house('timber', { map: T.timber() });
  house('sofa', { color: '#c9c2b6' }); house('linen', { color: '#f4f2ee' }); house('blue', { color: '#51707a' });
  house('white', { color: '#fbfbfa', roughness: .3 }); house('steel', { color: '#a9adb0', metalness: .7, roughness: .35 });
  house('black', { color: '#17191b', roughness: .25 }); house('rug', { color: '#a6a39a' }); house('leafIn', { color: '#48703b', side: THREE.DoubleSide });
  house('lamp', { color: '#fff3dc', emissive: '#ffc37a', emissiveIntensity: 0 });
  const glass = house('glass', { color: '#9db7bd', transparent: true, opacity: .3, roughness: .06, metalness: .1, envMapIntensity: 1.6, emissive: '#ffb763', emissiveIntensity: 0, depthWrite: false });
  M.solar = S({ color: '#152238', roughness: .2, metalness: .5, clippingPlanes: [cut], clipShadows: true });
  Object.assign(M, {
    grass: S({ map: T.grass(), roughness: 1 }), paving: S({ map: T.paving() }), road: S({ map: T.asphalt(), roughness: .95 }), line: S({ color: '#e4e4e0' }),
    bound: S({ color: '#c9c8c2', map: T.plaster() }), bark: S({ color: '#6d5c4a' }), pot: S({ color: '#55595b' }), soil: S({ color: '#4d3b2c' }),
    accentS: S({ color: '#35383b' }), earth: S({ color: '#b98058', map: T.plaster(), roughness: 1 }), bank: S({ color: '#8f5c3d', roughness: 1 }), mark: S({ color: '#f4f4f0' }), nbWall: S({ color: '#d6d0c4' }), nbWin: S({ color: '#3a3f42', roughness: .4 }), nbRoof: S({ color: '#77706b' }), nbRed: S({ color: '#9c4a36' }), nbPale: S({ color: '#bdb7ac' }), water: S({ color: '#4b7f86', roughness: .08, metalness: .2 }), tank: S({ color: '#2f5a4a', roughness: .5 }), car: S({ color: '#7d8b90', metalness: .55, roughness: .3, clippingPlanes: [cut] }),
    sitelamp: S({ color: '#fff3dc', emissive: '#ffc37a', emissiveIntensity: 0 }),
  });

  // ---- merged geometry buckets -------------------------------------------------
  let bucket;
  const put = (mat, geo, keepUV) => {
    if (geo.index) geo = geo.toNonIndexed();
    if (!keepUV) { // planar world-space UVs, 1 unit = 1 ft
      geo.computeVertexNormals(); const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) {
        const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        uv.set(ay > ax && ay > az ? [x, z] : ax > az ? [z, y] : [x, y], i * 2);
      }
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    geo.clearGroups(); (bucket[mat] ||= []).push(geo);
  };
  const group = (name, fn) => {
    const G = new THREE.Group(); G.name = name; bucket = {}; fn(G);
    for (const [m, list] of Object.entries(bucket)) {
      const me = new THREE.Mesh(mergeGeometries(list), M[m]); me.castShadow = m !== 'glass' && m !== 'grass'; me.receiveShadow = m !== 'glass';
      if (m === 'glass') me.renderOrder = 2; G.add(me);
    }
    scene.add(G); return G;
  };
  const box = (mat, x0, y0, z0, x1, y1, z1, mx) => { const b = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); b.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); if (mx) b.applyMatrix4(mx); put(mat, b); };
  const cyl = (mat, x, y0, y1, z, r, r2 = r, n = 20) => { const c = new THREE.CylinderGeometry(r2, r, y1 - y0, n); c.translate(x, (y0 + y1) / 2, z); put(mat, c); };
  const poly = (mat, pts, y0, y1, holes = []) => {
    const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1])));
    for (const h of holes) sh.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], -p[1]))));
    const e = new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false }); e.rotateX(-Math.PI / 2); e.translate(0, y0, 0); put(mat, e);
  };
  const rect = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];

  // ---- walls, windows, doors ----------------------------------------------------
  const leaves = []; // glazed leaves that open in walk mode
  const wallMx = w => new THREE.Matrix4().makeRotationY(w.ax === 'x' ? 0 : -Math.PI / 2).setPosition(w.ax === 'x' ? 0 : w.p + .5, 0, w.ax === 'x' ? w.p : 0);
  const panel = (mx, a, b, y0, y1, target) => {
    const f = .22, d0 = .16, d1 = .34;
    const bb = target || ((m, ...r) => box(m, ...r, mx));
    bb('frame', a, y0, d0, a + f, y1, d1); bb('frame', b - f, y0, d0, b, y1, d1);
    bb('frame', a + f, y0, d0, b - f, y0 + f, d1); bb('frame', a + f, y1 - f, d0, b - f, y1, d1);
    bb('glass', a + f, y0 + f, .24, b - f, y1 - f, .26);
  };
  const buildWall = (w, G) => {
    const mx = wallMx(w), base = w.f ? FF : GF, [t0, t1] = Array.isArray(w.top) ? w.top : [w.top, w.top];
    const sh = new THREE.Shape([[w.a, w.y0], [w.b, w.y0], [w.b, t1], [w.a, t0]].map(p => new THREE.Vector2(...p)));
    for (const o of w.open) {
      const y0 = base + o.y0, y1 = base + o.y1;
      sh.holes.push(new THREE.Path([[o.s0, y0], [o.s1, y0], [o.s1, y1], [o.s0, y1]].map(p => new THREE.Vector2(...p))));
      const j = .12; // jamb lining
      box('frame', o.s0, y0, -.04, o.s0 + j, y1, .54, mx); box('frame', o.s1 - j, y0, -.04, o.s1, y1, .54, mx); box('frame', o.s0, y1 - j, -.04, o.s1, y1, .54, mx);
      if (o.kind === 'win') box('frame', o.s0 - .1, y0 - .1, -.12, o.s1 + .1, y0 + .06, .62, mx);
      if (o.kind === 'door') {
        const wd = o.s1 - o.s0 - .3, hm = new THREE.Matrix4().makeTranslation(o.hinge ? o.s1 - j : o.s0 + j, 0, o.swing * (w.ax === 'x' ? 1 : -1) > 0 ? .5 : 0);
        const sgn = (o.swing * (w.ax === 'x' ? 1 : -1)) * (o.hinge ? 1 : -1), rot = new THREE.Matrix4().makeRotationY((o.hinge ? 1 : -1) * Math.PI * 0 + sgn * 1.45), full = mx.clone().multiply(hm).multiply(rot);
        const a = o.hinge ? -wd : 0, b = o.hinge ? 0 : wd;
        box('door', a, y0 + .05, -.07, b, y1 - .15, .07, full); if (o.main) box('frame', a + .7, y0 + 1, -.1, b - .7, y1 - 1.2, .1, full);
        box('steel', o.hinge ? a + .12 : b - .4, y0 + 3.2, -.16, o.hinge ? a + .4 : b - .12, y0 + 3.3, .16, full);
      } else {
        const a = o.s0 + j, W = (o.s1 - o.s0 - 2 * j) / o.n;
        for (let i = 0; i < o.n; i++) {
          if (o.kind === 'dw' && (i === 1 || i === 2)) {
            const L = new THREE.Group(), saved = bucket; bucket = {}; const off = i === 1 ? 0 : -W;
            panel(null, off, off + W, y0, y1 - j, (m, ...r) => box(m, r[0], r[1], r[2] - .25, r[3], r[4], r[5] - .25));
            for (const [m, l] of Object.entries(bucket)) { const me = new THREE.Mesh(mergeGeometries(l), M[m]); me.castShadow = m !== 'glass'; if (m === 'glass') me.renderOrder = 2; L.add(me); }
            bucket = saved; const P = new THREE.Group(); P.applyMatrix4(mx); L.position.set(i === 1 ? a + W : a + 3 * W, 0, .25); P.add(L); G.add(P);
            leaves.push({ L, dir: i === 1 ? -1 : 1 });
          } else panel(mx, a + i * W, a + (i + 1) * W, y0, y1 - (o.kind === 'dw' ? j : j));
        }
      }
    }
    const e = new THREE.ExtrudeGeometry(sh, { depth: .5, bevelEnabled: false }); e.applyMatrix4(mx); put(w.mat || 'wall', e);
  };

  // ---- sloping roof planes ------------------------------------------------------
  const roof = (pts, fn, flow, gutter) => {
    const th = .42, v = pts.map(p => new THREE.Vector2(p[0], -p[1])); if (THREE.ShapeUtils.area(v) < 0) { v.reverse(); pts = [...pts].reverse(); }
    const tri = THREE.ShapeUtils.triangulateShape(v, []), pos = [], uv = [], bot = [], side = [];
    const P = (i, h) => [pts[i][0], fn(pts[i][0], pts[i][1]) + h, pts[i][1]];
    for (const t of tri) { for (const i of t) { pos.push(...P(i, th)); uv.push(...(flow === 'x' ? [pts[i][1], pts[i][0]] : flow === '-z' ? [pts[i][0], pts[i][1]] : [pts[i][0], -pts[i][1]])); } for (const i of [t[2], t[1], t[0]]) bot.push(...P(i, 0)); }
    pts.forEach((_, i) => { const j = (i + 1) % pts.length, a = P(i, -.25), b = P(j, -.25), c = P(j, th + .04), d = P(i, th + .04); side.push(...a, ...b, ...c, ...a, ...c, ...d); });
    const mk = (a, u) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(u || new Array(a.length / 3 * 2).fill(0), 2)); q.computeVertexNormals(); return q; };
    put('tile', mk(pos, uv), true); put('soffit', mk(bot)); put('trim', mk(side));
    if (gutter) box('trim', ...gutter);
  };
  const rail = (ax, p, a, b, y = FF) => {
    for (let i = 0; i < 5; i++) { const h = y + .45 + i * .55, t = i === 4 ? .1 : .06; ax === 'x' ? box('accent', a, h - t, p - t, b, h + t, p + t) : box('accent', p - t, h - t, a, p + t, h + t, b); }
    const n = Math.max(1, Math.round((b - a) / 5)); for (let i = 0; i <= n; i++) { const s = a + (b - a) * i / n; ax === 'x' ? box('accent', s - .08, y, p - .08, s + .08, y + 2.7, p + .08) : box('accent', p - .08, y, s - .08, p + .08, y + 2.7, s + .08); }
  };

  group('shell', G => {
    WALLS.forEach(w => buildWall(w, G));
    COLUMNS.forEach(([x, z, a, b]) => box('accent', x, a, z, x + .75, b, z + .75));
    // floors
    const gfPoly = [[0, 0], [25.5, 0], [25.5, 43.6], [10, 43.6], [10, 38], [-5.6, 38], [-5.6, 27], [3, 27], [3, 15], [0, 15]];
    poly('slab', gfPoly, .02, .96); poly('floor', gfPoly, .96, 1);
    poly('plinth', gfPoly.map(([x, z]) => [x + (x < 3.1 ? -.06 : x > 20 ? .06 : x === 3 ? -.06 : -.06), z + (z < 15 ? -.06 : .06)]), 0, .94);
    box('wood', .5, 1, .5, 10, 1.03, 14.5); box('wood', 15.5, 1, .5, 25, 1.03, 11); box('bath', 10.5, 1, .5, 15, 1.03, 7.5); box('bath', -5.1, 1, 27.5, 0, 1.03, 37.5);
    poly('deck', [[5, 38], [10, 38], [10, 43.6], [25.5, 43.6], [25.5, 61.6], [15.5, 61.6], [15.5, 48.6], [5, 48.6]], 0, .5);
    const ffPoly = [[0, -3], [25.5, -3], [25.5, 61.6], [15.5, 61.6], [15.5, 43.6], [10, 43.6], [10, 27.5], [0, 27.5]];
    poly('slab', ffPoly, 10.95, 11.38, [rect(19, 11.5, 25, 22.9)]);
    box('wood', .5, 11.38, .5, 10, FF, 14.5); box('wood', 15.5, 11.38, .5, 25, FF, 11); box('bath', 10.5, 11.38, .5, 15, FF, 7.5);
    poly('floor', [[10.5, 8], [15, 8], [15, 11.5], [19, 11.5], [19, 22.9], [25, 22.9], [25, 27], [.5, 27], [.5, 15], [10.5, 15]], 11.38, FF);
    poly('deck', [[10.5, 27.5], [25.5, 27.5], [25.5, 61.6], [16, 61.6], [16, 43.1], [10.5, 43.1]], 11.38, FF); box('deck', .5, 11.38, -3, 25, FF, 0);
    box('slab', 10, 25.9, 0, 15.5, 26.35, 7.6);
    // beams under the porch slab
    for (const x of [15.5, 24.75]) box('slab', x, 10.3, 43.6, x + .75, 10.95, 61.6); box('slab', 15.5, 10.3, 60.85, 25.5, 10.95, 61.6); box('slab', 15.5, 10.3, 52.2, 25.5, 10.95, 52.95);
    // stairs
    for (let i = 0; i < 10; i++) { const y = 1 + (i + 1) * 4.58 / 11, z = 22.9 - .84 * i; box('slab', 19, y - .75, z - .9, 22, y - .06, z); box('wood', 19, y - .06, z - .92, 22, y, z + .06); }
    box('slab', 19, 5.16, 11.5, 25, 5.52, 14.5); box('wood', 19, 5.52, 11.5, 25, 5.58, 14.5);
    for (let i = 0; i < 10; i++) { const y = 5.58 + (i + 1) * .584, z = 14.5 + .84 * i; box('slab', 22, y - .85, z, 25, y - .06, z + .9); box('wood', 22, y - .06, z - .06, 25, y, z + .92); }
    rail('z', 19, 11.6, 22.9); rail('x', 22.9, 19, 22);
    // open railings
    rail('z', 25.3, 27.6, 61.4); rail('x', 61.4, 15.7, 25.3); rail('z', 15.75, 53, 61.4); rail('x', -2.85, .5, 25);
    // roofs
    roof([[-3, 11.6], [7, 11.6], [7, 8.1], [28.5, 8.1], [28.5, 30.5], [-3, 30.5]], (x, z) => mainRoof(z), 'z', [-3, 24.35, 30.4, 28.5, 24.85, 30.85]);
    roof(rect(7, 27.5, 28.5, 46.6), (x, z) => terraceRoof(z), 'z', [7, 18.95, 46.5, 28.5, 19.45, 46.95]);
    roof(rect(-3, -3, 10, 14.5), x => rearLeftRoof(x), 'x', [-3.35, 20.55, -3, -2.9, 21.05, 14.5]);
    roof(rect(15.5, -3, 28.5, 11), (x, z) => rearRightRoof(z), '-z', [15.5, 20.3, -3.35, 28.5, 20.8, -2.9]);
    roof([[-8.6, 24], [0, 24], [0, 27.5], [10, 27.5], [10, 41], [-8.6, 41]], x => kitchenRoof(x), 'x', [-8.95, 11.35, 24, -8.5, 11.85, 41]);
    roof([[10, 38], [2, 38], [2, 51.6], [10, 43.5]], x => 12.15 - (10 - x) * .344, 'x', [1.65, 9.15, 38, 2.1, 9.6, 51.9]);
    roof([[10, 43.5], [2, 51.6], [15.5, 51.6], [15.5, 43.5]], (x, z) => 12.15 - (z - 43.5) * .3395, 'z', [1.65, 9.15, 51.5, 15.5, 9.6, 51.95]);
    // downpipes
    for (const [x, y, z] of [[-.2, 20.5, 14], [-5.8, 11.6, 37.6], [25.7, 20.4, .3], [-.2, 24.4, 27.2]]) cyl('trim', x, z === 27.2 ? 14 : 0, y, z, .16);
    // wall lights
    for (const [x, y, z] of [[7, 7.2, 38.15], [12, 7.2, 43.75], [24, 7.2, 43.75], [11.6, 18.2, 27.65], [23, 18.2, 27.65], [-.1, 7, 5]]) box('lamp', x - .15, y, z - .1, x + .15, y + .75, z + .18);
    // furniture
    const bed = (x, z, y, w, flip) => { // headboard on the front wall side (z) or rear
      const L = 6.6, h = flip ? -1 : 1, zz = (a, b) => h > 0 ? [z + a, z + b] : [z - b, z - a];
      let [a, b] = zz(0, .25); box('oak', x - .1, y, a, x + w + .1, y + 3.3, b); [a, b] = zz(.25, L); box('oak', x, y + .3, a, x + w, y + .9, b); box('linen', x + .05, y + .9, a, x + w - .05, y + 1.7, b);
      [a, b] = zz(2.6, L + .05); box('blue', x, y + .95, a, x + w, y + 1.8, b); [a, b] = zz(.45, 1.7); box('white', x + .3, y + 1.7, a, x + w / 2 - .1, y + 2.1, b); box('white', x + w / 2 + .1, y + 1.7, a, x + w - .3, y + 2.1, b);
    };
    const robe = (x0, z0, x1, z1, y) => box('oak', x0, y, z0, x1, y + 7, z1);
    for (const y of [1.03, FF]) {
      bed(2.7, 14.45, y, 5, true); robe(.5, 1, 2.4, 6, y); box('oak', 8.2, y, 12.8, 9.6, y + 1.7, 14.3);
      bed(19.2, 10.95, y, 4.6, true); robe(15.6, 1, 17.4, 5.5, y);
      box('white', 13.6, y, .7, 14.9, y + 1.4, 2.6); box('white', 13.6, y + 1.4, .55, 14.9, y + 2.7, 1.2); box('white', 13.4, y + 2.2, 4, 14.95, y + 2.8, 6); box('oak', 13.5, y, 4.1, 14.95, y + 2.2, 5.9); box('glass', 10.55, y, 3.4, 13, y + 6.5, 3.46);
    }
    // living
    box('rug', 14, 1, 29, 22, 1.05, 38); box('sofa', 11, 1.2, 29, 14, 2.4, 37); box('sofa', 10.6, 1.2, 29, 11.5, 3.7, 37); box('sofa', 11, 1.2, 28.4, 14, 3, 29); box('sofa', 11, 1.2, 37, 14, 3, 37.6);
    box('blue', 11.6, 2.4, 29.3, 12.1, 3.7, 30.7); box('oak', 16.2, 1, 31, 18.8, 2.3, 35.3); box('oak', 23.6, 1, 29.5, 25, 2.6, 37); box('black', 24.75, 3.8, 30.5, 24.95, 7, 36);
    box('sofa', 16, 1.2, 25.4, 19, 2.4, 28); box('sofa', 16, 1.2, 24.9, 19, 3.6, 25.6);
    // dining
    box('oak', 8, 3.3, 18.6, 14.4, 3.5, 22.2); for (const x of [8.6, 13.4]) box('oak', x, 1, 19.6, x + .4, 3.3, 21.2);
    for (const x of [8.4, 10.4, 12.4]) for (const [z, b] of [[17.1, 17.1], [22.3, 23.6]]) { box('accent', x, 1, z, x + 1.5, 2.6, z + 1.4); box('accent', x, 2.6, b, x + 1.5, 4.2, b + .15); }
    // kitchens
    box('oak', .55, 1, 28, 2.6, 3.9, 34); box('white', .5, 3.9, 28, 2.7, 4.05, 34.1); box('oak', .55, 1, 35.4 + .1, 0.56, 1.1, 35.6); box('oak', 2.6, 1, 35.4, 9.95, 3.9, 37.45); box('white', 2.6, 3.9, 35.35, 9.95, 4.05, 37.5); box('oak', 2.6, 6, 36.4, 9.95, 8.4, 37.45); box('steel', 7.9, 1, 32, 9.95, 7, 34.6); box('black', 4.5, 4.05, 35.8, 6.6, 4.12, 37);
    box('oak', -5.05, 1, 28, -3.1, 3.9, 37.4); box('white', -5.1, 3.9, 28, -3, 4.05, 37.45); box('steel', -4.8, 4.03, 33, -3.4, 4.1, 35);
    // tv lobby + terrace seating
    box('sofa', 5, FF, 16, 12, FF + 1.3, 18.8); box('sofa', 5, FF, 15.3, 12, FF + 2.8, 16.2); box('rug', 4, FF, 18, 13, FF + .04, 25); box('oak', 6.5, FF, 20.2, 10.5, FF + 1.2, 22); box('oak', 2.5, FF, 25.7, 8, FF + 1.6, 26.9);
    box('oak', 13, FF, 34, 15.8, FF + 1.3, 36.8); box('sofa', 12.8, FF, 30.6, 16, FF + 1.4, 33); box('sofa', 12.8, FF, 30.2, 16, FF + 2.8, 30.9); box('sofa', 12.8, FF, 38, 16, FF + 1.4, 40.4); box('sofa', 12.8, FF, 40.1, 16, FF + 2.8, 40.7);
    cyl('lamp', 11.2, 7.4, 7.9, 20.4, .7, .4); cyl('black', 11.2, 7.9, 10.95, 20.4, .03);
  });

  // ---- add-on ideas -------------------------------------------------------------
  const plants = []; // [x,y,z,radius,count,kind,group]
  const add = {};
  add.shades = group('shades', () => { // rear, west side
    for (const [a, b] of [[.8, 9.8], [15.8, 24.8]]) { for (let x = a; x < b; x += .75) if (x < a + 2.7 || x > b - 2.7) box('timber', x, FF + 2.9, -2.95, x + .22, 20.2, -2.65); box('accent', a - .1, 20.1, -3, b + .1, 20.35, -2.6); box('accent', a - .1, FF + 2.75, -3, b + .1, FF + 2.95, -2.6); }
    for (const [a, b] of [[1.8, 8.7], [16.8, 23.7]]) { for (let i = 0; i < 5; i++) box('timber', a, 9.35, -.4 - i * .5, b, 9.5, -.15 - i * .5); for (const x of [a, b - .2]) box('accent', x, 9.15, -2.7, x + .2, 9.35, 0); }
  });
  add.solar = group('solar', () => {
    const tilt = new THREE.Matrix4().makeRotationX(Math.atan(.1875));
    for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) { const x = 1.2 + i * 3.6, z = 14 + r * 6.2 + 2.9, mx = new THREE.Matrix4().makeTranslation(x, mainRoof(z) + .75, z).multiply(tilt); box('steel', -.05, -.08, -2.9, 3.4, .04, 2.9, mx); for (let a = 0; a < 3; a++) for (let b = 0; b < 5; b++) box('solar', .04 + a * 1.12, .04, -2.8 + b * 1.12, 1.1 + a * 1.12, .07, -1.74 + b * 1.12, mx); }
  });
  add.pergola = group('pergola', () => {
    for (const x of [16.1, 24.6]) for (const z of [47.6, 60.6]) box('accent', x, FF, z, x + .4, 20, z + .4);
    for (const x of [16.1, 24.6]) box('accent', x, 19.5, 46.9, x + .4, 20.1, 61.4); for (let z = 47.2; z < 61.3; z += 1.05) box('timber', 15.5, 20.1, z, 25.6, 20.55, z + .22);
    box('timber', 17.4, FF, 53.3, 23.6, FF + 2.4, 53.5); box('timber', 17.4, FF + 2.4, 52, 23.6, FF + 2.6, 54.8); box('timber', 17.6, FF + 1.4, 50.3, 23.4, FF + 1.6, 51.4); box('timber', 17.6, FF + 1.4, 55.4, 23.4, FF + 1.6, 56.5);
    for (const z of [50.6, 55.7]) for (const x of [18, 22.7]) box('timber', x, FF, z, x + .3, FF + 1.4, z + .6); box('timber', 18, FF, 52.4, 18.3, FF + 2.4, 54.4); box('timber', 22.7, FF, 52.4, 23, FF + 2.4, 54.4);
  });
  add.planters = group('planters', G => {
    const run = (x0, z0, x1, z1) => { box('pot', x0, FF, z0, x1, FF + 1.6, z1); box('soil', x0 + .15, FF + 1.6, z0 + .15, x1 - .15, FF + 1.65, z1 - .15); const al = x1 - x0 > z1 - z0, n = Math.ceil((al ? x1 - x0 : z1 - z0) / 1.3); for (let i = 0; i < n; i++) { const t = (i + .5) / n; plants.push([al ? x0 + t * (x1 - x0) : (x0 + x1) / 2, FF + 2.5, al ? (z0 + z1) / 2 : z0 + t * (z1 - z0), 1 + rnd() * .3, 90, i % 3 ? 'bush' : 'flower', G]); } };
    run(16.3, 59.6, 24.8, 61); run(23.8, 44, 25, 58); run(16.2, 44, 17.4, 52); run(1, -2.6, 11, -1.7); run(15, -2.6, 24.5, -1.7);
  });
  add.court = group('court', G => {
    box('deck', -4.2, .02, 15.4, 2.9, .32, 26.8); box('water', -3.6, .33, 16.2, -.6, .36, 25.6); for (const r of [[-3.9, 15.9, -3.6, 25.9], [-.6, 15.9, -.3, 25.9], [-3.9, 15.9, -.3, 16.2], [-3.9, 25.6, -.3, 25.9]]) box('pot', r[0], .3, r[1], r[2], .75, r[3]);
    box('timber', .4, 1.6, 16.6, 1.8, 1.8, 16.8 + 7); box('timber', .5, .3, 17.2, 1.7, 1.6, 17.5); box('timber', .5, .3, 23, 1.7, 1.6, 23.3);
    plants.push([-4.6, 1.6, 15.6, 1.6, 200, 'bush', G], [-4.7, 1.4, 26, 1.4, 160, 'flower', G], [1.4, 1.2, 25.6, .9, 90, 'bush', G], [-5, 1.3, 20.6, 1.2, 120, 'bush', G]);
  });
  add.screen = group('screen', () => { // breeze-block screen on the verandah
    const s = 1.02; for (let i = 0; i < 9; i++) for (let j = 0; j < 8; j++) { const z = 38.3 + i * s, y = .5 + j * s, t = .13, a = 5.05, b = 5.5; box('white', a, y, z, b, y + t, z + s); box('white', a, y + s - t, z, b, y + s, z + s); box('white', a, y, z, b, y + s, z + t); box('white', a, y, z + s - t, b, y + s, z + s); const mx = new THREE.Matrix4().makeTranslation(0, y + s / 2, z + s / 2).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 4)); box('white', a + .08, -.24, -.24, b - .08, .24, .24, mx); }
  });
  add.stairlight = group('stairlight', () => {
    for (let i = 0; i < 3; i++) { const z = 12.1 + i * 3.4; box('frame', 24.92, 13, z, 25.6, 23, z + 1.5); box('lamp', 24.9, 13.2, z + .2, 25.63, 22.8, z + 1.3); }
  });
  add.raintank = group('raintank', G => {
    box('pot', -6, 0, 5, -.6, .5, 10.4); cyl('tank', -3.3, .5, 6.6, 7.7, 2.4, 2.4, 28); cyl('tank', -3.3, 6.6, 7.2, 7.7, 2.4, .8, 28); for (let i = 1; i < 6; i++) cyl('tank', -3.3, .5 + i, .7 + i, 7.7, 2.48, 2.48, 28); box('trim', -3.4, 7, 7.6, -.1, 7.2, 7.8);
  });

  // ---- site ---------------------------------------------------------------------
  let dest = null;
    const flat = (m, a, b, c, d, y, h = .04) => box(m, a, y - h, b, c, y, d);
    const pal = (x, z, h, lean) => { const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, 0, z), new THREE.Vector3(x + lean * .2, h * .55, z), new THREE.Vector3(x + lean, h, z + lean * .3)); put('bark', new THREE.TubeGeometry(c, 14, .5, 8)); plants.push([x + lean, h, z + lean * .3, 9, 0, 'palm', dest]); };
    const tree = (x, z, h, r, kind = 'tree') => { put('bark', new THREE.CylinderGeometry(.35, .6, h, 8).translate(x, h / 2, z)); plants.push([x, h + r * .45, z, r, 4800, kind, dest]); };
  group('base', () => flat('grass', -850, -850, 850, 850, 0));
  const garden = group('garden', G => { dest = G;
    flat('road', -400, 74.5, 400, 102.5, .03, .1); flat('line', -400, 75.2, 400, 75.5, .05); flat('line', -400, 101.5, 400, 101.8, .05); for (let x = -390; x < 400; x += 20) flat('line', x, 88.3, x + 10, 88.65, .05);
    flat('paving', -400, 73, 400, 74.5, .12, .2);
    pal(-27, 34, 32, 3); pal(-35, 18, 25, -3); pal(52, 50, 34, -3); pal(58, 4, 28, 3); pal(-30, -34, 29, 2);
    tree(-44, 40, 8, 8); tree(56, 30, 9, 9); tree(-8, -48, 9, 10); tree(74, -12, 9, 10); tree(-36, -14, 9, 9); tree(-30, 60, 4, 3.6, 'flowertree'); tree(36, 62, 6, 5, 'flowertree');
    for (let i = 0; i < 46; i++) { const t = i / 46 * Math.PI * 2; if (Math.sin(t) > .6 && 0) continue; const R = 120 + rnd() * 60, x = Math.cos(t) * R, z = Math.sin(t) * R + 30; if (z > 70 && z < 118) continue; plants.push([x, 11, z, 17 + rnd() * 9, 1000, 'far', G]); }
    for (let i = 0; i < 14; i++) for (const s of [-1, 1]) plants.push([s < 0 ? -18.5 - rnd() * 3 : 31.5 + rnd() * 3, 1, 14 + i * 4.2, 1.4 + rnd() * .8, 130, i % 2 ? 'bush' : 'flower', G]);
  });
  // Real surroundings, measured by eye from satellite pictures (x = north, z = east). Heights are guesses; the ground is drawn flat.
  const land = group('land', G => { dest = G;
    const far = (x, z, r, n = 620) => plants.push([x, r * .55, z, r, n, 'far', G]), scrub = (x, z, r = 1.6) => plants.push([x, r * .6, z, r, 110, 'bush', G]);
    flat('road', -480, 78, 480, 95.5, .14, .2); flat('road', -480, 290, 480, 306, .14, .2); flat('road', -103, -150, -88, 79, .13, .2); flat('road', -330, -152, -88, -138, .13, .2);
    flat('paving', -15, 73, 28.6, 78.3, .12, .2);
    // cleared, stepped plots across the road
    flat('earth', -285, 99, 420, 287, .09, .1);
    for (let x = -270; x < 420; x += 26) { const a = 100 + rnd() * 12, b = 278 + rnd() * 8; box('bank', x, 0, a, x + 1.6, 1, b); for (let k = 0; k < 3; k++) if (rnd() < .6) scrub(x + rnd() * 5, 104 + rnd() * 170, 1.2 + rnd() * 1.6); }
    for (const [x, z, w, d] of [[70, 110, 45, 60], [-20, 100, 60, 42], [-150, 120, 40, 50], [200, 190, 50, 60]]) flat('grass', x, z, x + w, z + d, .13, .05);
    flat('earth', 31, 20, 66, 72, .1, .1); flat('earth', -80, 28, -44, 66, .1, .1); flat('earth', -76, -120, 0, -100, .1, .1); flat('earth', -60, 312, 160, 395, .09, .1);
    // neighbouring houses: x0, z0, x1, z1, wall height, roof material
    const home = (x0, z0, x1, z1, h, roofMat, ridge = 'z') => {
      box('nbWall', x0, 0, z0, x1, h, z1);
      const al = ridge === 'z', a0 = (al ? x0 : z0) - 2, a1 = (al ? x1 : z1) + 2, len = (al ? z1 - z0 : x1 - x0) + 4, rise = (a1 - a0) * .2;
      const e = new THREE.ExtrudeGeometry(new THREE.Shape([[a0, h - .2], [a1, h - .2], [(a0 + a1) / 2, h + rise]].map(p => new THREE.Vector2(...p))), { depth: len, bevelEnabled: false });
      if (al) e.translate(0, 0, z0 - 2); else { e.rotateY(-Math.PI / 2); e.translate(x1 + 2, 0, 0); }
      put(roofMat, e);
      const n = Math.max(1, Math.round((z1 - z0) / 14)), m = Math.max(1, Math.round((x1 - x0) / 14));
      for (let i = 0; i < n; i++) { const z = z0 + (i + .5) * (z1 - z0) / n; box('nbWin', x0 - .1, 3.5, z - 2, x1 + .1, 7.5, z + 2); }
      for (let i = 0; i < m; i++) { const x = x0 + (i + .5) * (x1 - x0) / m; box('nbWin', x - 2, i ? 3.5 : .4, z0 - .1, x + 2, 7.5, z1 + .1); }
    };
    home(33, -2, 53, 16, 8.5, 'nbRed'); home(68, 14, 108, 68, 10.5, 'nbRoof'); home(114, 18, 150, 64, 10.5, 'nbRoof'); home(-78, -14, -45, 24, 10.5, 'nbRoof'); home(-162, -14, -116, 22, 10.5, 'nbRoof', 'x'); home(-160, -66, -110, -32, 10.5, 'nbRoof', 'x');
    home(-70, -176, -14, -126, 10.5, 'nbPale'); home(-185, -224, -120, -178, 10, 'nbRoof', 'x'); home(-300, -240, -240, -190, 10, 'nbRoof'); home(-390, -4, -345, 46, 10.5, 'nbRoof'); home(-52, 194, -30, 214, 8, 'nbRoof');
    home(55, 318, 92, 384, 11, 'nbPale'); home(-42, 318, -14, 382, 11, 'nbPale'); home(300, 316, 350, 370, 11, 'nbRed');
    // jungle behind the plot and beyond the second road
    for (let i = 0; i < 118; i++) { const x = -40 + rnd() * 470, z = -72 - rnd() * 260; if (x < 100 && x > -10 && z > -84) continue; far(x, z, 17 + rnd() * 9); }
    for (let i = 0; i < 34; i++) far(-430 + rnd() * 390, -262 - rnd() * 120, 18 + rnd() * 9);
    for (let i = 0; i < 16; i++) far(168 + rnd() * 250, -50 + rnd() * 90, 14 + rnd() * 8);
    for (let i = 0; i < 60; i++) far(-420 + rnd() * 850, 412 + rnd() * 120, 19 + rnd() * 9);
    for (let i = 0; i < 16; i++) far(-420 + rnd() * 110, 100 + rnd() * 190, 15 + rnd() * 8);
    for (let i = 0; i < 26; i++) scrub(-20 - rnd() * 20, -14 + rnd() * 82, 1 + rnd() * 1.4);
    for (let i = 0; i < 22; i++) scrub(-6 + rnd() * 70, -20 - rnd() * 30, 1.8 + rnd() * 2.4);
    tree(-34, -34, 8, 8); tree(4, -66, 9, 9); pal(-114, 70, 30, 3); pal(118, -8, 32, -3); pal(-60, -40, 28, 3); tree(-108, 60, 7, 6);
  });
  // the empty plot, shown when the house is switched off
  const plot = [[29, -12], [29, 73], [-16, 73], [-4, -12]];
  const bare = group('bare', G => {
    poly('earth', plot, .02, .11);
    plot.forEach((p, i) => { const q = plot[(i + 1) % 4], len = Math.hypot(q[0] - p[0], q[1] - p[1]), mx = new THREE.Matrix4().makeRotationY(-Math.atan2(q[1] - p[1], q[0] - p[0])).setPosition(p[0], 0, p[1]); box('mark', 0, .1, -.3, len, .3, .3, mx); box('mark', -.4, 0, -.4, .4, 5, .4, mx); });
    for (let i = 0; i < 26; i++) plants.push([-2 + rnd() * 28, .6, -8 + rnd() * 76, .7 + rnd() * .8, 70, 'bush', G]);
  });
  const siteG = group('site', G => {
    poly('paving', [[-11.5, 38], [10, 38], [10, 43], [28.6, 43], [28.6, 73], [-15, 73]], -.05, .06); poly('paving', [[-9.5, 27], [-5.6, 27], [-5.6, 38.2], [-11.5, 38.2]], -.05, .06); box('paving', 25.5, -.05, -3, 28.6, .05, 43.2);
    const wallTo = (x0, z0, x1, z1, h) => { const L = Math.hypot(x1 - x0, z1 - z0), mx = new THREE.Matrix4().makeRotationY(-Math.atan2(z1 - z0, x1 - x0)).setPosition(x0, 0, z0); box('bound', 0, 0, -.22, L, h, .22, mx); box('pot', -.05, h, -.32, L + .05, h + .18, .32, mx); const n = Math.max(1, Math.round(L / 13)); for (let i = 0; i <= n; i++) box('bound', L * i / n - .45, 0, -.45, L * i / n + .45, h + .5, .45, mx); };
    wallTo(29, -12, 29, 73, 4.6); wallTo(-4, -12, 29, -12, 5.5); wallTo(-4, -12, -16, 73, 4.6);
    // garden lights
    for (const [x, z] of [[-9, 45], [-11, 55], [-12.5, 66], [27.6, 50], [27.6, 66], [-3, -9], [14, -10], [27, -9]]) { box('accentS', x - .13, 0, z - .13, x + .13, 1.7, z + .13); box('sitelamp', x - .16, 1.7, z - .16, x + .16, 2.2, z + .16); }
    // pots by the entrance
    for (const [x, z, y] of [[6.2, 39.2, .5], [8.6, 39.2, .5], [14, 45, .5]]) { cyl('pot', x, y, y + 1.6, z, .5, .75); plants.push([x, y + 2.7, z, 1.1, 90, 'spike', null]); }
    for (let i = 0; i < 17; i++) { const z = 8 + i * 3.7, x = -4 - 12 * (z + 12) / 85 + 1.6; if (z > 26 && z < 39) continue; plants.push([x, .9, z, 1.1 + rnd() * .5, 130, i % 2 ? 'bush' : 'flower', null]); }
    for (let i = 0; i < 9; i++) plants.push([-2 + i * 3.6, 1, -10.2, 1.3 + rnd() * .5, 150, i % 3 ? 'bush' : 'flower', null]);
  });
  function mkCar() {
    const G = new THREE.Group(), sh = new THREE.Shape(); sh.moveTo(0, .9); sh.lineTo(.1, 2.3); sh.lineTo(3.2, 2.75); sh.lineTo(5, 4.5); sh.lineTo(10, 4.65); sh.lineTo(12.6, 3); sh.lineTo(13.6, 2.8); sh.lineTo(13.7, .9);
    const m = (g, mt) => { const q = new THREE.Mesh(g, mt); q.castShadow = q.receiveShadow = true; G.add(q); return q; };
    m(new THREE.ExtrudeGeometry(sh, { depth: 5.4, bevelEnabled: true, bevelSize: .15, bevelThickness: .15, bevelSegments: 3 }), M.car);
    const g2 = new THREE.Shape([[4, 3], [5.25, 4.25], [9.8, 4.38], [11.7, 3]].map(p => new THREE.Vector2(...p))); m(new THREE.ExtrudeGeometry(g2, { depth: 5.76, bevelEnabled: false }), M.black).position.z = -.18;
    for (const x of [2.6, 11.2]) for (const z of [.35, 5.05]) { const w = m(new THREE.CylinderGeometry(1.08, 1.08, .75, 24), M.black); w.rotation.x = Math.PI / 2; w.position.set(x, 1.08, z); const h = m(new THREE.CylinderGeometry(.6, .6, .8, 12), M.steel); h.rotation.x = Math.PI / 2; h.position.copy(w.position); }
    G.rotation.y = Math.PI / 2; G.position.set(17.8, .5, 59.8); return G;
  }
  add.car = mkCar(); scene.add(add.car);

  // ---- foliage: instanced leaves --------------------------------------------------
  const leafGeo = new THREE.BufferGeometry(); leafGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, -.5, 0, .28, 0, .06, 0, .5, 0, -.28, 0, .06], 3)); leafGeo.setIndex([0, 1, 2, 0, 2, 3]); leafGeo.computeVertexNormals();
  const leafMat = new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide }), batches = new Map();
  const d = new THREE.Object3D(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), q = new THREE.Quaternion();
  const push = (g, c) => { d.updateMatrix(); let b = batches.get(g); if (!b) batches.set(g, b = { m: [], c: [] }); b.m.push(d.matrix.clone()); b.c.push(c.clone()); };
  const blooms = ['#d94f86', '#f3f0ee', '#e6a93a', '#b34fb0', '#d8453f'];
  for (const [x, y, z, r, n, kind, g] of plants) {
    if (kind === 'palm') {
      for (let f = 0; f < 17; f++) {
        const a = f / 17 * 6.283 + rnd() * .3, lift = .15 + rnd() * .75, L = r * (.85 + rnd() * .25);
        for (let i = 2; i < 34; i++) for (const s of [-1, 1]) { const t = i / 34, px = t * L * Math.cos(lift * .5), py = lift * L * t * .75 - L * t * t * .95, len = 2.6 * Math.sin(Math.min(1, t * 1.4 + .15) * 2.6) + .5;
          v.set(Math.cos(a) * .55 - Math.sin(a) * s, -.45, Math.sin(a) * .55 + Math.cos(a) * s).normalize(); d.position.set(x + Math.cos(a) * px, y + py, z + Math.sin(a) * px).addScaledVector(v, len / 2); d.quaternion.setFromUnitVectors(up, v); d.scale.set(.75, len, 1); push(g, col.setHSL(.24 + rnd() * .04, .42, .2 + rnd() * .12)); }
      } continue;
    }
    if (kind === 'spike') { for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, l = .3 + rnd() * .9; v.set(Math.cos(a) * l, 1, Math.sin(a) * l).normalize(); d.position.set(x, y - 1.1, z).addScaledVector(v, 1.1); d.quaternion.setFromUnitVectors(up, v); d.scale.set(1, 2.4, 1); push(g, col.setHSL(.28, .4, .2 + rnd() * .15)); } continue; }
    const lobes = kind === 'tree' || kind === 'far' || kind === 'flowertree' ? 9 : 1, cs = [];
    for (let i = 0; i < lobes; i++) cs.push(lobes === 1 ? [0, 0, 0, 1] : [(rnd() - .5) * 1.3, (rnd() - .45) * .8, (rnd() - .5) * 1.3, .42 + rnd() * .2]);
    const bloom = blooms[rnd() * blooms.length | 0], hue = .23 + rnd() * .08, sc = kind === 'far' ? 2.6 : lobes > 1 ? .72 : .4;
    for (let i = 0; i < (lobes > 1 ? n : n * 2.2); i++) {
      const c = cs[i % lobes]; v.set(rnd() - .5, rnd() - .42, rnd() - .5).normalize(); const rr = c[3] * r * (.72 + rnd() * .34);
      d.position.set(x + c[0] * r + v.x * rr, Math.max(.1, y + c[1] * r + v.y * rr * .85), z + c[2] * r + v.z * rr); const hgt = v.y;
      v.x += (rnd() - .5) * .9; v.y += (rnd() - .5) * .9 + .25; v.z += (rnd() - .5) * .9; v.normalize(); q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), v); d.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), rnd() * 6.28)); d.scale.setScalar(sc * (.8 + rnd() * .7)); d.scale.x *= 1.5;
      const fl = (kind === 'flower' && rnd() < .3) || (kind === 'flowertree' && rnd() < .45);
      push(g, fl ? col.set(bloom).offsetHSL(0, 0, (rnd() - .5) * .1) : col.setHSL(hue, .38, (kind === 'far' ? .16 : .19) + rnd() * .1 + hgt * .05));
    }
  }
  for (const [g, b] of batches) { const im = new THREE.InstancedMesh(leafGeo, leafMat, b.m.length); b.m.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, b.c[i]); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; (g || siteG).add(im); }

  const features = { stone: M.feature.map, brick: T.brick(), timber: T.timber(), plain: T.plaster() };
  return { M, cut, add, leaves, glass, features, garden, land, bare, site: siteG, shell: scene.getObjectByName('shell') };
}
