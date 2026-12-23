import * as THREE from 'three';
let seed = 7; export const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
function tex(size, feet, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / feet, 1 / feet);
  t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
const grey = (v, a = 1) => `rgba(${v},${v},${v},${a})`;
const speck = (g, s, n, lo, hi, a, r = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = grey(lo + rnd() * (hi - lo) | 0, a); g.fillRect(rnd() * s, rnd() * s, 1 + rnd() * r, 1 + rnd() * r); } };

// Clay tiles: 5 x 4 tiles covering 4 ft
export const tileMap = () => tex(512, 4, (g, s) => {
  const nx = 5, ny = 4, w = s / nx, h = s / ny;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const v = 190 + rnd() * 60, x = i * w, y = j * h, gr = g.createLinearGradient(x, 0, x + w, 0);
    gr.addColorStop(0, grey(v * .45 | 0)); gr.addColorStop(.25, grey(v * .9 | 0)); gr.addColorStop(.5, grey(v | 0)); gr.addColorStop(.8, grey(v * .8 | 0)); gr.addColorStop(1, grey(v * .45 | 0));
    g.fillStyle = gr; g.fillRect(x, y, w + 1, h + 1);
    g.fillStyle = grey(20, .5); g.fillRect(x, y + h - 9, w + 1, 9);
  }
  speck(g, s, 2500, 60, 255, .08, 4);
});
export const tileBump = () => tex(512, 4, (g, s) => {
  const nx = 5, ny = 4, w = s / nx, h = s / ny;
  for (let i = 0; i < nx; i++) { const gr = g.createLinearGradient(i * w, 0, i * w + w, 0); gr.addColorStop(0, '#000'); gr.addColorStop(.5, '#fff'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(i * w, 0, w + 1, s); }
  for (let j = 0; j < ny; j++) { g.fillStyle = grey(0, .7); g.fillRect(0, j * h + h - 10, s, 10); }
}, false);
export const plaster = () => tex(256, 6, (g, s) => { g.fillStyle = '#fafafa'; g.fillRect(0, 0, s, s); speck(g, s, 5000, 215, 255, .35, 2); });
export const grass = () => tex(512, 9, (g, s) => {
  g.fillStyle = '#55773a'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 16000; i++) { g.strokeStyle = `hsla(${84 + rnd() * 26},${32 + rnd() * 22}%,${22 + rnd() * 22}%,.55)`; const x = rnd() * s, y = rnd() * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd() * 6 - 3, y - 2 - rnd() * 7); g.stroke(); }
});
export const asphalt = () => tex(512, 10, (g, s) => { g.fillStyle = '#46484b'; g.fillRect(0, 0, s, s); speck(g, s, 16000, 30, 130, .35, 2); });
const blocks = (size, feet, nx, ny, off, base, jit, gap, gapCol) => tex(size, feet, (g, s) => {
  g.fillStyle = gapCol; g.fillRect(0, 0, s, s); const w = s / nx, h = s / ny;
  for (let j = 0; j < ny; j++) for (let i = -1; i < nx; i++) {
    const d = (rnd() - .5) * jit, x = i * w + (j % 2 ? off * w : 0);
    if (i === -1 && !(j % 2 && off)) continue;
    g.fillStyle = `rgb(${base.map(b => b + d | 0).join()})`; g.fillRect(x + gap, j * h + gap, w - 2 * gap, h - 2 * gap);
  }
  speck(g, s, 6000, 60, 230, .1, 3);
});
export const paving = () => blocks(512, 4, 4, 8, .5, [139, 141, 144], 34, 1.5, '#66686a');
export const stone = () => blocks(512, 6, 4, 12, .5, [206, 186, 150], 44, 1.5, '#9a8763');
export const brick = () => blocks(512, 4, 6, 16, .5, [164, 84, 62], 44, 2, '#b9aea3');
export const floorTile = () => blocks(512, 8, 4, 4, 0, [224, 220, 212], 8, 1, '#bdb8ae');
export const bathTile = () => blocks(256, 4, 4, 4, 0, [168, 180, 182], 10, 1, '#8b9698');
const planks = (feet, n, base, jit, gap) => tex(512, feet, (g, s) => {
  const h = s / n;
  for (let j = 0; j < n; j++) {
    const d = (rnd() - .5) * jit; g.fillStyle = `rgb(${base.map(b => b + d | 0).join()})`; g.fillRect(0, j * h, s, h);
    for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(40,20,5,${rnd() * .13})`; g.fillRect(0, j * h + rnd() * h, s, 1 + rnd() * 2); }
    g.fillStyle = 'rgba(20,10,4,.75)'; g.fillRect(0, j * h, s, gap); const c = rnd() * s; if (feet > 3) g.fillRect(c, j * h, 2, h);
  }
});
export const woodFloor = () => planks(4, 8, [158, 112, 72], 26, 1.5);
export const timber = () => planks(2.4, 6, [150, 98, 58], 34, 7);
