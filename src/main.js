import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { buildHouse } from './house.js';
import { ROOMS, GF, FF, floorAt, blocked } from './plan.js';
import { IDEAS, STYLES, SWATCHES } from './ideas.js';
import { planSVG } from './planview.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (t, p = {}, ...k) => { const e = Object.assign(document.createElement(t), p); e.append(...k); return e; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- state ----------
const KEY = 'house-design';
const state = { ...STYLES['As designed'], hour: 8, season: 0, on: [], car: true, place: 'land', house: true };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) for (const k in state) if (typeof s[k] === typeof state[k]) state[k] = s[k]; } catch {}
state.on = (Array.isArray(state.on) ? state.on : []).filter(i => IDEAS.some(d => d.id === i));
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };

// ---------- plain page parts (work without 3D) ----------
$('#plan-g').innerHTML = planSVG(0); $('#plan-f').innerHTML = planSVG(1);
for (const f of [0, 1]) $('#rooms-' + f).append(...ROOMS.filter(r => r.f === f).map(r => { const b = el('button', { type: 'button' }, el('b', { textContent: r.name }), el('span', { textContent: r.size }), el('small', { textContent: r.note })); b.dataset.room = r.id; return el('li', {}, b); }));
$('#idea-list').append(...IDEAS.map(d => {
  const c = el('canvas', { width: 720, height: 450 }); c.dataset.shot = d.id; c.setAttribute('role', 'img'); c.setAttribute('aria-label', d.t + ', shown on the house');
  const b = el('button', { type: 'button', className: 'btn' }); b.dataset.idea = d.id;
  return el('li', {}, c, el('div', {}, el('h3', { textContent: d.t }), el('p', { textContent: d.why }), el('p', { textContent: d.what }), b));
}));
const rate = $('#rate'), money = n => 'Rs. ' + Math.round(n).toLocaleString('en-LK');
rate.addEventListener('input', () => { const r = parseFloat(rate.value); for (const [id, a] of [['#c-g', 1339.75], ['#c-f', 629.2], ['#c-t', 1968.95]]) $(id).textContent = r > 0 ? money(r * a) : '–'; });
const lb = $('#lightbox'), shots = $$('#photos button'); let li = 0;
const showShot = i => { li = (i + shots.length) % shots.length; const im = $('img', shots[li]); $('img', lb).src = im.src; $('img', lb).alt = im.alt; $('p', lb).textContent = im.alt; };
shots.forEach((b, i) => b.onclick = () => { showShot(i); lb.showModal(); });
$('#lb-prev').onclick = () => showShot(li - 1); $('#lb-next').onclick = () => showShot(li + 1); $('#lb-close').onclick = () => lb.close();
lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') showShot(li - 1); if (e.key === 'ArrowRight') showShot(li + 1); });
lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });

// ---------- 3D ----------
const stage = $('#stage'), canvas = $('#view');
let renderer; try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { document.body.classList.add('no3d'); }
if (renderer) start();

function start() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.localClippingEnabled = true; renderer.shadowMap.autoUpdate = false; const shade = () => { renderer.shadowMap.needsUpdate = true; };
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, .25, 1200); scene.fog = new THREE.Fog('#cfe0ea', 160, 420);
  const H = buildHouse(scene);

  // sky
  const skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, glow: { value: new THREE.Color() } };
  const mkSky = () => new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;uniform vec3 top,hor,sun,glow;void main(){vec3 n=normalize(d);float h=max(n.y,0.);vec3 c=mix(hor,top,pow(h,.55));float s=max(dot(n,sun),0.);c+=glow*(pow(s,350.)*3.+pow(s,8.)*.35);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));
  scene.add(mkSky()); const envScene = new THREE.Scene(); envScene.add(mkSky()); const ground = new THREE.Mesh(new THREE.CircleGeometry(800, 24).rotateX(-Math.PI / 2).translate(0, -4, 0), new THREE.MeshBasicMaterial({ color: '#6d7360' })); envScene.add(ground);
  const fill = new THREE.HemisphereLight('#fff8ee', '#c9bda8', 1); scene.add(fill); const pm = new THREE.PMREMGenerator(renderer); let env;
  const sun = new THREE.DirectionalLight('#fff', 3); sun.castShadow = true; sun.shadow.mapSize.set(3072, 3072); Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 10, far: 320 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .12; sun.target.position.set(10, 0, 28); scene.add(sun, sun.target);
  const lamps = [[17, 9, 32, 20], [11, 7, 20, 18], [10, FF + 8, 21, 20], [9, 7.5, 42, 14], [20, 9, 47, 16], [18, FF + 8, 34, 18]].map(([x, y, z, r]) => { const p = new THREE.PointLight('#ffb873', 0, r, 1.4); p.position.set(x, y, z); scene.add(p); return p; });

  // room labels in cutaway views
  const labels = new CSS2DRenderer({ element: $('#labels') });
  const tags = ROOMS.map(r => { const b = el('button', { type: 'button', className: 'tag', textContent: r.name }); b.dataset.room = r.id; const o = new CSS2DObject(b); o.position.set((r.rect[0] + r.rect[2]) / 2, (r.f ? FF : GF) + 1.5, (r.rect[1] + r.rect[3]) / 2); o.visible = false; scene.add(o); return { r, o }; });

  const ctl = new OrbitControls(cam, canvas); Object.assign(ctl, { enableDamping: !calm, dampingFactor: .08, maxPolarAngle: 1.53, minDistance: 14, maxDistance: 170, enableZoom: false, zoomSpeed: .8 });
  canvas.style.touchAction = 'pan-y';

  let dirty = true, tween = null, view = 'front', walk = null, cutNow = 60;
  const draw = () => { dirty = true; }; ctl.addEventListener('change', draw);

  // ---- sun, from the site plan orientation (Walipanna is about 6.4 deg north) ----
  function applySun() {
    const lat = 6.4 * Math.PI / 180, dec = state.season * 23.4 * Math.PI / 180, h = (state.hour - 12.2) * Math.PI / 12, yaw = 10 * Math.PI / 180;
    const E = -Math.cos(dec) * Math.sin(h), N = Math.cos(lat) * Math.sin(dec) - Math.sin(lat) * Math.cos(dec) * Math.cos(h), U = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(h);
    const dir = new THREE.Vector3(N * Math.cos(yaw) + E * Math.sin(yaw), U, E * Math.cos(yaw) - N * Math.sin(yaw)), day = THREE.MathUtils.smoothstep(U, -.12, .3), night = 1 - THREE.MathUtils.smoothstep(U, -.08, .16), warm = 1 - THREE.MathUtils.smoothstep(U, .02, .45);
    const C = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
    skyU.top.value.copy(C('#0d1a35', '#4a8cc6', day)); skyU.hor.value.copy(C('#3a4766', '#e3ecee', day)).lerp(new THREE.Color('#f0a878'), warm * (1 - Math.abs(night - .5) * 1.1) * .7); skyU.sun.value.copy(dir); skyU.glow.value.copy(C('#fff4dd', '#ff9a50', warm)).multiplyScalar(U > -.1 ? 1 : 0);
    scene.fog.color.copy(skyU.hor.value);
    sun.position.copy(sun.target.position).addScaledVector(U > .02 ? dir : new THREE.Vector3(-.5, .7, .5), 160); sun.color.copy(U > .02 ? C('#fff6e8', '#ffb070', warm) : new THREE.Color('#8fa8d8')); sun.intensity = U > .02 ? 3.3 * THREE.MathUtils.smoothstep(U, .0, .3) + .15 : .25;
    ground.material.color.set('#6d7360').multiplyScalar(.15 + .85 * day);
    env?.dispose(); env = pm.fromScene(envScene, 0, 1, 1000); scene.environment = env.texture; scene.environmentIntensity = .4 + .2 * day; fill.intensity = .12 + .75 * day; shade();
    lampLevel = night; stage.classList.toggle('night', night > .5); applyLamps(); renderer.toneMappingExposure = 1 + night * .25; draw();
    const hh = Math.floor(state.hour), mm = Math.round((state.hour % 1) * 60); $('#clock').textContent = `${(hh + 11) % 12 + 1}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'am' : 'pm'}`;
  }
  let lampLevel = 0;
  function applyLamps() { const n = Math.max(lampLevel, walk ? .25 : 0); lamps.forEach(l => l.intensity = n * 90); H.M.lamp.emissiveIntensity = .2 + n * 3; H.M.sitelamp.emissiveIntensity = lampLevel * 3; H.glass.emissiveIntensity = walk ? 0 : lampLevel * .85; }
  function applyDesign() {
    const M = H.M; M.wall.color.set(state.wall); M.tile.color.set(state.roof); M.trim.color.set(state.trim); M.accent.color.set(state.accent); M.frame.color.set(state.frame);
    M.feature.map = H.features[state.feature] || H.features.stone; M.feature.color.set(state.feature === 'plain' ? state.wall : '#ffffff'); M.feature.needsUpdate = true;
    IDEAS.forEach(d => H.add[d.id].visible = state.on.includes(d.id)); H.add.car.visible = state.car; H.land.visible = state.place === 'land'; H.garden.visible = !H.land.visible; H.bare.visible = !state.house; for (const g of [H.shell, H.site]) g.visible = state.house; if (!state.house) Object.values(H.add).forEach(g => g.visible = false); shade(); draw();
  }

  // ---- camera ----
  const VIEWS = { area: [-150, 210, 235, 15, 0, 60], front: [2, 13, 122, 10, 11, 30], corner: [-46, 30, 98, 9, 9, 30], south: [-82, 24, 34, 9, 11, 26], rear: [54, 28, -56, 12, 10, 14], top: [10, 118, 62, 10, 0, 28], ground: [-14, 64, 72, 10, 0, 27], first: [-14, 76, 76, 11, 8, 26] };
  const cutFor = v => v === 'ground' ? 7 : v === 'first' ? 17.6 : 60;
  const fit = () => Math.max(1, 1.35 / cam.aspect);
  function fly(a, cut = 60, ms = 1100) {
    const t = new THREE.Vector3(a[3], a[4], a[5]), p = new THREE.Vector3(a[0], a[1], a[2]).sub(t).multiplyScalar(fit()).add(t); const wide = Math.hypot(a[0] - a[3], a[1] - a[4], a[2] - a[5]) > 200 ? 2 : 1; ctl.maxDistance = 190 * wide * fit(); scene.fog.near = 190 * wide * fit(); scene.fog.far = 520 * wide * fit();
    if (calm) ms = 1;
    // travel around the house rather than through it
    const s0 = new THREE.Spherical().setFromVector3(cam.position.clone().sub(ctl.target)), s1 = new THREE.Spherical().setFromVector3(p.sub(t)); let dt = s1.theta - s0.theta; if (dt > Math.PI) dt -= 2 * Math.PI; if (dt < -Math.PI) dt += 2 * Math.PI;
    tween = { at: performance.now(), ms, t0: ctl.target.clone(), t1: t, s0, s1, dt, c0: Math.min(cutNow, 34), c1: Math.min(cut, 34) };
  }
  const setCut = c => { cutNow = c >= 33.9 ? 60 : c; H.cut.constant = cutNow; shade(); };
  function setView(v, instant) { leaveWalk(); view = v; fly(VIEWS[v], cutFor(v), instant ? 1 : 1100); markView(); }
  function markView() { $$('[data-view]').forEach(b => b.setAttribute('aria-pressed', !walk && b.dataset.view === view)); $$('[data-room]').forEach(b => b.classList.toggle('here', !!walk && b.dataset.room === walk.id)); tags.forEach(({ r, o }) => o.visible = !walk && ((view === 'ground' && r.f === 0) || (view === 'first' && r.f === 1))); stage.classList.toggle('walking', !!walk); stage.classList.toggle('inside', view === 'ground' || view === 'first' || view === 'top' || view === 'area'); draw(); }

  const showHouse = () => { if (!state.house) { state.house = true; $('#house').checked = true; change(); } };
  // ---- walking ----
  const keys = new Set();
  function enter(id) {
    const r = ROOMS.find(r => r.id === id); if (!r) return; showHouse(); tween = null; const [x, z, tx, tz] = r.eye, f = r.id === 'verandah' || r.id === 'porch' ? .5 : r.f ? FF : GF;
    walk = { id, x, z, y: f, yaw: Math.atan2(-(tx - x), -(tz - z)), pitch: -.08 }; view = null; ctl.enabled = false; setCut(60); cam.fov = cam.aspect < 1 ? 82 : 68; cam.updateProjectionMatrix(); H.leaves.forEach(l => l.L.rotation.y = l.dir * -1.35 * -1);
    applyLamps(); shade(); $('#where').textContent = r.name; $('#where-size').textContent = r.size; markView(); toStage(); canvas.focus({ preventScroll: true });
  }
  function leaveWalk() { if (!walk) return; shade(); walk = null; keys.clear(); ctl.enabled = true; cam.fov = 42; cam.updateProjectionMatrix(); H.leaves.forEach(l => l.L.rotation.y = 0); applyLamps(); cam.position.set(...VIEWS.corner.slice(0, 3)); ctl.target.set(...VIEWS.corner.slice(3)); }
  function step(dt) {
    const w = walk, k = c => keys.has(c) ? 1 : 0; w.yaw += (k('ArrowLeft') - k('ArrowRight')) * 1.7 * dt; const f = k('w') + k('ArrowUp') - k('s') - k('ArrowDown'), s = k('d') - k('a');
    if (f || s) {
      const n = 7.5 * dt / Math.hypot(f, s), dx = (-Math.sin(w.yaw) * f + Math.cos(w.yaw) * s) * n, dz = (-Math.cos(w.yaw) * f - Math.sin(w.yaw) * s) * n;
      const go = (x, z) => { const h = floorAt(x, z, w.y); if (Math.abs(h - w.y) > 1.2 || blocked(x, z, h)) return false; w.x = x; w.z = z; w.y = h; return true; };
      go(w.x + dx, w.z + dz) || go(w.x + dx, w.z) || go(w.x, w.z + dz);
      const r = ROOMS.find(r => (r.f === 1) === (w.y > 8.5) && w.x > r.rect[0] && w.x < r.rect[2] && w.z > r.rect[1] && w.z < r.rect[3]) || (w.y > 11 && w.z > 14.5 && w.z < 27.5 && ROOMS.find(r => r.id === 'tv')); if (r && r.id !== w.id) { w.id = r.id; $('#where').textContent = r.name; $('#where-size').textContent = r.size; markView(); }
    }
    const ey = w.y + 5.2; w.ey = w.ey === undefined || Math.abs(w.ey - ey) > 3 ? ey : w.ey + (ey - w.ey) * Math.min(1, dt * 12);
    cam.position.set(w.x, w.ey, w.z); cam.rotation.set(w.pitch, w.yaw, 0, 'YXZ'); return f || s || k('ArrowLeft') || k('ArrowRight') || Math.abs(w.ey - ey) > .01;
  }
  const norm = e => e.key.length === 1 ? e.key.toLowerCase() : e.key, moves = ['w', 'a', 's', 'd', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
  canvas.addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (walk && moves.includes(norm(e))) { keys.add(norm(e)); e.preventDefault(); draw(); } if (e.key === 'Escape' && walk) setView('corner'); });
  addEventListener('keyup', e => keys.delete(norm(e))); addEventListener('blur', () => keys.clear());
  $$('#pad button').forEach(b => { const k = b.dataset.key; b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); keys.add(k); draw(); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => keys.delete(k)); b.addEventListener('contextmenu', e => e.preventDefault()); });
  let drag = null;
  canvas.addEventListener('pointerdown', e => { ctl.enableZoom = true; tween = null; if (walk) { drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); } });
  canvas.addEventListener('pointermove', e => { if (!drag || !walk) return; walk.yaw += (e.clientX - drag[0]) * .0042; walk.pitch = THREE.MathUtils.clamp(walk.pitch + (e.clientY - drag[1]) * .0042, -1.2, 1.2); drag = [e.clientX, e.clientY]; draw(); });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => drag = null);
  stage.addEventListener('mouseleave', () => ctl.enableZoom = false); // so the page scrolls normally
  const zoom = k => { if (walk) return; tween = null; const v = cam.position.clone().sub(ctl.target); v.setLength(THREE.MathUtils.clamp(v.length() * k, ctl.minDistance, ctl.maxDistance)); cam.position.copy(ctl.target).add(v); draw(); };
  $('#zin').onclick = () => zoom(.8); $('#zout').onclick = () => zoom(1.25);

  // ---- controls ----
  const toStage = () => { const r = stage.getBoundingClientRect(); if (r.top < -80 || r.bottom > innerHeight + 200) stage.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-place],[data-view],[data-room],[data-idea],[data-style],[data-sw],[data-feature]'); if (!b) return; const d = b.dataset;
    if (d.place) { state.place = d.place; change(); } else if (d.view) { if (d.view === 'ground' || d.view === 'first') showHouse(); if (d.view === 'area' && state.place !== 'land') { state.place = 'land'; change(); } setView(d.view); } else if (d.room) enter(d.room);
    else if (d.style) { Object.assign(state, STYLES[d.style]); change(); }
    else if (d.sw) { state[d.sw] = d.c; if (d.sw === 'roof') state.trim = '#' + new THREE.Color(d.c).multiplyScalar(.55).getHexString(); change(); }
    else if (d.feature) { state.feature = d.feature; change(); if (!walk) fly(VIEWS.rear); view = 'rear'; markView(); }
    else if (d.idea) { const on = !state.on.includes(d.idea); state.on = on ? [...state.on, d.idea] : state.on.filter(i => i !== d.idea); if (on) state.house = $('#house').checked = true; change(); if (on) { const i = IDEAS.find(i => i.id === d.idea); leaveWalk(); view = null; state.hour = i.hour; $('#hour').value = i.hour; applySun(); fly(i.cam); markView(); toStage(); } }
  });
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('svg .room')) { e.preventDefault(); enter(e.target.dataset.room); } });
  $('#leave').onclick = () => setView('corner'); $('#walkin').onclick = () => enter('living');
  $('#hour').value = state.hour; $('#hour').addEventListener('input', e => { state.hour = +e.target.value; applySun(); save(); });
  $('#season').value = state.season; $('#season').addEventListener('change', e => { state.season = +e.target.value; applySun(); save(); });
  $('#car').checked = state.car; $('#car').addEventListener('change', e => { state.car = e.target.checked; change(); });
  $('#house').checked = state.house; $('#house').addEventListener('change', e => { if (!e.target.checked && walk) setView('corner'); state.house = e.target.checked; change(); });
  $('#reset').onclick = () => { Object.assign(state, STYLES['As designed'], { on: [], car: true, hour: 8, season: 0, place: 'land', house: true }); $('#house').checked = true; $('#hour').value = 8; $('#season').value = 0; $('#car').checked = true; applySun(); change(); setView('corner'); };
  $('#shot').onclick = () => { renderer.render(scene, cam); canvas.toBlob(b => { const a = el('a', { href: URL.createObjectURL(b), download: 'my-house-design.png' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); }); };

  $('#styles').append(...Object.entries(STYLES).map(([n, s]) => { const b = el('button', { type: 'button' }, el('i'), n); b.dataset.style = n; $('i', b).style.background = `linear-gradient(${s.roof} 0 38%, ${s.wall} 38% 78%, ${s.accent} 78%)`; return b; }));
  for (const [k, list] of Object.entries(SWATCHES)) $('#sw-' + k).append(...list.map(([n, c]) => { const b = el('button', { type: 'button', title: n }); b.setAttribute('aria-label', n); b.style.background = c; b.dataset.sw = k; b.dataset.c = c; return b; }));
  $('#idea-toggles').append(...IDEAS.map(d => { const b = el('button', { type: 'button', textContent: { shades: 'Sunshades', solar: 'Solar panels', pergola: 'Pergola', court: 'Water garden', screen: 'Breeze-block screen', stairlight: 'Stair windows', planters: 'Planters', raintank: 'Rainwater tank' }[d.id] }); b.dataset.idea = d.id; return b; }));
  function change() {
    applyDesign(); save();
    $$('[data-idea]').forEach(b => { const on = state.on.includes(b.dataset.idea); b.setAttribute('aria-pressed', on); if (b.classList.contains('btn')) b.textContent = on ? 'Remove from the house' : 'Add to the house'; });
    $$('[data-place]').forEach(b => b.setAttribute('aria-pressed', b.dataset.place === state.place));
    $$('[data-style]').forEach(b => b.setAttribute('aria-pressed', Object.entries(STYLES[b.dataset.style]).every(([k, v]) => state[k] === v))); $$('[data-sw]').forEach(b => b.setAttribute('aria-pressed', state[b.dataset.sw] === b.dataset.c)); $$('[data-feature]').forEach(b => b.setAttribute('aria-pressed', state.feature === b.dataset.feature));
  }

  function size() { const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); labels.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); draw(); }
  new ResizeObserver(size).observe(stage); size();

  // ---- pictures for the idea cards, taken from the model itself ----
  const queue = IDEAS.slice(); let nearIdeas = false;
  new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { nearIdeas = true; o.disconnect(); draw(); } }, { rootMargin: '900px' }).observe($('#ideas'));
  const shotCam = new THREE.PerspectiveCamera(42, 1.6, .25, 1200);
  function takeShot(d) {
    const pr = renderer.getPixelRatio(), keepHour = state.hour, vis = IDEAS.map(i => H.add[i.id].visible), cutWas = H.cut.constant, hs = state.house, tv = tags.map(t => t.o.visible), rot = H.leaves.map(l => l.L.rotation.y);
    H.shell.visible = H.site.visible = true; H.bare.visible = false; IDEAS.forEach(i => H.add[i.id].visible = i.id === d.id); H.leaves.forEach(l => l.L.rotation.y = 0); H.cut.constant = 60; state.hour = d.hour; applySun(); const w = walk; walk = null; applyLamps();
    shotCam.position.set(...d.cam.slice(0, 3)); shotCam.lookAt(...d.cam.slice(3)); shade(); renderer.setPixelRatio(1); renderer.setSize(720, 450, false); renderer.render(scene, shotCam);
    $(`[data-shot=${d.id}]`).getContext('2d').drawImage(canvas, 0, 0, 720, 450);
    walk = w; H.shell.visible = H.site.visible = hs; H.bare.visible = !hs; IDEAS.forEach((i, n) => H.add[i.id].visible = vis[n]); H.leaves.forEach((l, i) => l.L.rotation.y = rot[i]); H.cut.constant = cutWas; tags.forEach((t, i) => t.o.visible = tv[i]); state.hour = keepHour; renderer.setPixelRatio(pr); applySun(); size();
  }

  let last = performance.now(), visible = true; new IntersectionObserver(e => { visible = e[0].isIntersecting; draw(); }).observe(stage);
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (nearIdeas && queue.length && !tween && !keys.size) takeShot(queue.shift());
    if (tween) {
      const k = Math.min(1, (now - tween.at) / tween.ms), e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2, { s0, s1 } = tween, L = THREE.MathUtils.lerp; ctl.target.lerpVectors(tween.t0, tween.t1, e);
      cam.position.setFromSpherical(new THREE.Spherical(L(s0.radius, s1.radius, e), L(s0.phi, s1.phi, e), s0.theta + tween.dt * e)).add(ctl.target); setCut(L(tween.c0, tween.c1, e)); if (k === 1) tween = null; dirty = true;
    }
    if (walk) { if (dirty || keys.size) dirty = step(dt) || dirty; } else { if (ctl.target.y < 0) ctl.target.y = 0; ctl.update(); }
    if (dirty && visible) { dirty = false; renderer.render(scene, cam); labels.render(scene, cam); if (walk && keys.size) dirty = true; }
    requestAnimationFrame(frame);
  }
  cam.position.set(...VIEWS.corner.slice(0, 3)); ctl.target.set(...VIEWS.corner.slice(3)); applySun(); change(); setView('corner', true); requestAnimationFrame(frame); stage.classList.add('ready');
  if (location.hash === '#debug') window.__d = { enter, setView, cam, H, walk: () => walk, step: (k, t) => { keys.add(k); for (let i = 0; i < t * 60; i++) step(1 / 60); keys.delete(k); draw(); }, info: renderer.info, state };
}
