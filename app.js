/* La violetterie – appli web, un seul fichier de logique, aucun serveur. */
'use strict';
(() => {
const VERSION = '1.4.0';
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const C = {bg:'#f7f0ff',ink:'#2d1650',vio:'#7c3aed',viod:'#5b21b6',viol:'#e9ddff',pinkt:'#e0287f',pink:'#ff4fa3',pinkl:'#ffd3e8',cyan:'#38d6ec',cyanl:'#c9f4fa',mint:'#2ed3a0',mintl:'#c8f5e6',sun:'#ffd75e',orange:'#ff9f43'};
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;

/* ---------- stockage ---------- */
const LS = {
  get(k, d) { try { const v = localStorage.getItem('fdp-' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('fdp-' + k, JSON.stringify(v)); } catch (e) { toast('Mémoire du téléphone pleine : impossible d’enregistrer'); } },
  del(k) { try { localStorage.removeItem('fdp-' + k); } catch (e) {} }
};
const S = Object.assign({thr:35, inv:false, sound:true, vib:true, tap:false, adult:false, banned:[]}, LS.get('settings', {}));
let MY = LS.get('themes', []);
const SETUP = Object.assign({mode:'solo', players:[], level:2, consMode:'card', final:true, gold:true, streak:true, photos:false, teams:[{name:'Les Fêtards', players:[]}, {name:'Les Mimosas', players:[]}], dur:60, tours:1, penalty:false,
  sel:['animaux','metiers','quotidien','personnages','objets','expressions'], mix:50, mixCons:false}, LS.get('setup', {}));
if (SETUP.mixCons && !LS.get('setup', {}).consMode) SETUP.consMode = 'mix';
let SEEN = LS.get('seen', []);
let G = LS.get('game', null);
const saveS = () => LS.set('settings', S), saveMY = () => LS.set('themes', MY), saveSetup = () => LS.set('setup', SETUP), saveG = () => G ? LS.set('game', G) : LS.del('game');

/* ---------- cartes ---------- */
const CONS_LIST = ['Mimer','Chanter','Imiter','Décrire','Compléter'];
const CONS = {
  'Mimer': [C.pinkl, `<path d="M12 20c-3.5 0-5.5-2.5-5.5-5.5V10a1.3 1.3 0 012.6 0v2.5V6.5a1.3 1.3 0 012.6 0v5V5.5a1.3 1.3 0 012.6 0v6V7.5a1.3 1.3 0 012.6 0v7c0 3-2 5.5-4.9 5.5z" fill="none" stroke="${C.ink}" stroke-width="1.8" stroke-linejoin="round"/>`, 'Gestes uniquement, aucun son'],
  'Chanter': [C.mintl, `<path d="M9 17V6l10-2v11" fill="none" stroke="${C.ink}" stroke-width="2" stroke-linejoin="round"/><circle cx="7" cy="17" r="2.6" fill="${C.ink}"/><circle cx="17" cy="15" r="2.6" fill="${C.ink}"/>`, 'Fredonner ou chanter, sans dire les mots'],
  'Imiter': [C.sun, `<circle cx="12" cy="12" r="8" fill="none" stroke="${C.ink}" stroke-width="2"/><path d="M8.5 10.5h2M13.5 10.5h2" stroke="${C.ink}" stroke-width="2" stroke-linecap="round"/><path d="M8.5 14q3.5 3 7 0" fill="none" stroke="${C.ink}" stroke-width="2" stroke-linecap="round"/><path d="M5 6l3 2M19 6l-3 2" stroke="${C.ink}" stroke-width="2" stroke-linecap="round"/>`, 'Prendre la voix et l’attitude'],
  'Décrire': [C.cyanl, `<path d="M5 6h14a1.5 1.5 0 011.5 1.5v7A1.5 1.5 0 0119 16h-8l-4 3v-3H5a1.5 1.5 0 01-1.5-1.5v-7A1.5 1.5 0 015 6z" fill="none" stroke="${C.ink}" stroke-width="2" stroke-linejoin="round"/>`, 'Parler, sans dire les mots de la carte'],
  'Compléter': [C.viol, `<circle cx="6.5" cy="12" r="2" fill="${C.ink}"/><circle cx="12" cy="12" r="2" fill="${C.ink}"/><circle cx="17.5" cy="12" r="2" fill="${C.ink}"/>`, 'Dire le début, le devineur trouve la suite']
};
const consIco = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${CONS[n][1]}</svg>`;
const consChip = (n, attrs = '') => `<${attrs ? 'button' : 'span'} class="cons" style="background:${CONS[n][0]}" ${attrs}>${consIco(n)}${n}</${attrs ? 'button' : 'span'}>`;
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[«»"'’.,!?…:;()-]/g, ' ').replace(/\s+/g, ' ').trim();
const CLASSICS = (window.CLASSIC || []).map(t => {
  const d2 = new Set((t.d2 || '').split(';')), d3 = new Set((t.d3 || '').split(';'));
  return {...t, cards: t.cards.split(';').map(s => s.trim()).filter(Boolean).map(s => { const [tx, c] = s.split('|'), x = tx.trim(); return {t: x, c: c || t.cons, fixed: !!c, lvl: d3.has(x) ? 3 : d2.has(x) ? 2 : 1}; })};
});
const LEVELS = [['Facile', 'Les cartes les plus simples : idéal avec des enfants ou en fin de soirée'], ['Normal', 'Cartes faciles et moyennes'], ['Expert', 'Toutes les cartes, même les plus tordues']];
const CMODES = [['card', 'Par carte', 'Chaque carte garde la contrainte qui lui va le mieux'], ['mix', 'Mélangées', 'Les cartes classiques tombent au hasard en mime, description ou imitation'], ['round', 'Une par manche', 'Chaque manche a sa contrainte : « tout en mime », « tout en imitation »…']];
const lvlOk = c => c.lvl <= (SETUP.level || 2) && !S.banned.includes(norm(c.t));
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const uid = () => Math.random().toString(36).slice(2, 10);
const plural = (n, w, ws) => n + ' ' + (n > 1 ? (ws || w + 's') : w);

/* ---------- personnages ---------- */
const TEAMC = [[C.pink,'#e23d8c'],[C.cyan,'#1fb3c8'],[C.sun,'#e8b52c'],[C.mint,'#1fb184'],[C.vio,C.viod],[C.orange,'#e07f22']];
const THEMEC = ['#ff4fa3','#7c3aed','#38d6ec','#2ed3a0','#ffd75e','#ff9f43'];
const darkOf = col => (TEAMC.find(t => t[0] === col) || [0, C.viod])[1];
function blob(col, dark, face = 'happy', arms = 'none', phone = null, crown = false) {
  const I = C.ink;
  const eyesHappy = `<path d="M31 50q6-8 12 0M57 50q6-8 12 0" stroke="${I}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`;
  const eyes = {happy: eyesHappy, laugh: eyesHappy,
    wow: `<ellipse cx="37" cy="49" rx="5.5" ry="7" fill="${I}"/><ellipse cx="63" cy="49" rx="5.5" ry="7" fill="${I}"/><circle cx="39" cy="46" r="2" fill="#fff"/><circle cx="65" cy="46" r="2" fill="#fff"/>`,
    smile: `<ellipse cx="37" cy="50" rx="5" ry="6" fill="${I}"/><ellipse cx="63" cy="50" rx="5" ry="6" fill="${I}"/><circle cx="38.5" cy="47.5" r="1.8" fill="#fff"/><circle cx="64.5" cy="47.5" r="1.8" fill="#fff"/>`,
    wink: `<ellipse cx="37" cy="50" rx="5" ry="6" fill="${I}"/><circle cx="38.5" cy="47.5" r="1.8" fill="#fff"/><path d="M57 51q6-7 12 0" stroke="${I}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`,
    sad: `<path d="M31 47q6 6 12 0M57 47q6 6 12 0" stroke="${I}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`}[face];
  const mouth = {happy: `<path d="M40 64q10 11 20 0" stroke="${I}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`,
    wow: `<ellipse cx="50" cy="69" rx="6" ry="7.5" fill="${I}"/>`,
    smile: `<path d="M41 65q9 8 18 0" stroke="${I}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`,
    laugh: `<path d="M37 62q13 20 26 0z" fill="${I}" stroke="${I}" stroke-width="3" stroke-linejoin="round"/><path d="M44 70q6 5 12 0" fill="${C.pink}"/>`,
    wink: `<path d="M40 64q10 10 20 0" stroke="${I}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`,
    sad: `<path d="M41 71q9-8 18 0" stroke="${I}" stroke-width="4.5" fill="none" stroke-linecap="round"/>`}[face];
  const hand = (x, y) => `<circle cx="${x}" cy="${y}" r="7.5" fill="${col}" stroke="${dark}" stroke-width="3"/>`;
  const A = {up: `<path d="M14 60Q2 44 8 26M86 60Q98 44 92 26" stroke="${dark}" stroke-width="8" fill="none" stroke-linecap="round"/>${hand(8,24)}${hand(92,24)}`,
    mime: `<path d="M14 64Q-4 58 2 40M86 64Q104 76 100 92" stroke="${dark}" stroke-width="8" fill="none" stroke-linecap="round"/>${hand(2,38)}${hand(100,94)}`,
    sing: `<path d="M86 62Q100 56 98 42" stroke="${dark}" stroke-width="8" fill="none" stroke-linecap="round"/>${hand(98,40)}`,
    none: ''}[arms];
  const ph = phone ? `<g transform="rotate(-6 50 6)"><rect x="12" y="-14" width="76" height="40" rx="10" fill="${I}"/><rect x="16" y="-10" width="68" height="32" rx="7" fill="#fff"/><text x="50" y="11" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-weight="700" font-size="13" fill="${I}">${esc(phone)}</text></g>` : '';
  const cr = crown ? `<path d="M30 16L27 -6L40 5L50 -10L60 5L73 -6L70 16Z" fill="${C.sun}" stroke="#e8b52c" stroke-width="3" stroke-linejoin="round"/>` : '';
  return `<ellipse cx="50" cy="107" rx="34" ry="6" fill="${I}" opacity="0.10"/><ellipse cx="37" cy="101" rx="10" ry="6" fill="${dark}"/><ellipse cx="63" cy="101" rx="10" ry="6" fill="${dark}"/>`
    + `<path d="M50 10C78 10 92 32 92 60C92 88 74 102 50 102C26 102 8 88 8 60C8 32 22 10 50 10Z" fill="${col}"/>`
    + `<ellipse cx="33" cy="30" rx="13" ry="7" fill="#fff" opacity="0.5" transform="rotate(-28 33 30)"/>`
    + `<ellipse cx="25" cy="64" rx="7" ry="4.5" fill="${C.pink}" opacity="0.45"/><ellipse cx="75" cy="64" rx="7" ry="4.5" fill="${C.pink}" opacity="0.45"/>`
    + eyes + mouth + A + cr + ph;
}
const blobSvg = (col, o = {}, cls = '', style = '') => `<svg viewBox="-14 -22 134 134" class="${cls}" style="${style}" aria-hidden="true">${blob(col, o.dark || darkOf(col), o.face, o.arms, o.phone, o.crown)}</svg>`;
const g = (x, y, s, inner) => `<g transform="translate(${x} ${y}) scale(${s})">${inner}</g>`;
function confetti(items) {
  return items.map(([k, x, y, c, r]) => k === 'o' ? `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
    : k === 's' ? `<path d="M${x} ${y - r}l${r * .3} ${r * .7} ${r * .7} ${r * .3}-${r * .7} ${r * .3}-${r * .3} ${r * .7}-${r * .3}-${r * .7}-${r * .7}-${r * .3} ${r * .7}-${r * .3}z" fill="${c}"/>`
    : `<rect x="${x}" y="${y}" width="${r * 2}" height="${r * .9}" rx="${r * .45}" fill="${c}" transform="rotate(30 ${x} ${y})"/>`).join('');
}
const ICON = {
  cam: `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 016.5 6H8l1.5-2h5L16 6h1.5A2.5 2.5 0 0120 8.5v8a2.5 2.5 0 01-2.5 2.5h-11A2.5 2.5 0 014 16.5z" fill="none" stroke="${C.ink}" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="12.5" r="3.5" fill="none" stroke="${C.ink}" stroke-width="2"/></svg>`,
  back: `<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4l-6 6 6 6" stroke="${C.vio}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  share: `<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.5 7.5L12 3l4.5 4.5M5 12v6.5A1.5 1.5 0 006.5 20h11a1.5 1.5 0 001.5-1.5V12" fill="none" stroke="${C.vio}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  check: `<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="${C.vio}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  lock: `<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><rect x="4" y="10" width="14" height="10" rx="3" fill="none" stroke="${C.vio}" stroke-width="2.2"/><path d="M7.5 10V7.5a3.5 3.5 0 017 0V10" fill="none" stroke="${C.vio}" stroke-width="2.2"/></svg>`,
  bang: `<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="10" fill="${C.pink}"/><path d="M11 6v6m0 3.5v.5" stroke="${C.ink}" stroke-width="2.6" stroke-linecap="round"/></svg>`,
  search: `<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" style="flex:none"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="${C.vio}" stroke-width="2.4"/><path d="M13 13l4 4" stroke="${C.vio}" stroke-width="2.4" stroke-linecap="round"/></svg>`
};
const backBtn = to => `<button class="round" data-a="go" data-s="${to}" aria-label="Retour">${ICON.back}</button>`;
const head = (title, to, size = 34) => `<div class="head"><h1 style="font-size:${size}px">${title}</h1>${backBtn(to)}</div>`;
const sw = (key, on, label) => `<label class="sw"><input type="checkbox" data-in="${key}" ${on ? 'checked' : ''} aria-label="${esc(label)}"><i></i></label>`;

/* ---------- petits outils d'interface ---------- */
let toastT = 0;
function toast(msg) {
  let el = document.querySelector('.toast');
  if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = msg; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => el.hidden = true, 2800);
}
function modal(html, onClick) {
  const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div role="dialog" aria-modal="true">${html}</div>`;
  m.addEventListener('click', e => { if (e.target === m) close(); });
  const close = () => m.remove();
  m.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) onClick(b.dataset.m, m, close, b); });
  document.body.appendChild(m); const f = m.querySelector('input,textarea'); if (f) setTimeout(() => f.focus(), 50);
  return m;
}
function confirmBox(text, yes, cb) {
  modal(`<h2>${text}</h2><div class="row"><button class="btn ghost small" data-m="no">Annuler</button><button class="btn pink small" data-m="yes">${yes}</button></div>`,
    (k, m, close) => { close(); if (k === 'yes') cb(); });
}

/* ---------- navigation ---------- */
let cur = 'home';
const R = {};
function show(id, push = true) {
  if (cur === 'game' && id !== 'game') unorient();
  cur = id;
  document.querySelectorAll('section').forEach(s => s.hidden = s.id !== id);
  if (R[id]) R[id]();
  $(id).scrollTop = 0;
  if (push) history.pushState({s: id}, '');
}
addEventListener('popstate', e => {
  if (cur === 'game') { history.pushState({s: 'game'}, ''); return; }
  const to = e.state && e.state.s;
  if (to === 'game' || !to) show(cur === 'home' ? 'home' : 'home', false); else show(to, false);
});
const rerender = () => { const y = $(cur).scrollTop; R[cur] && R[cur](); $(cur).scrollTop = y; };

/* ---------- son, vibration, veille ---------- */
let ac = null;
const unlock = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch (e) {} };
function tone(f1, f2, d, type = 'sine', vol = .22, delay = 0) {
  if (!S.sound || !ac) return;
  try {
    const t = ac.currentTime + delay, o = ac.createOscillator(), gn = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + d);
    gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(gn).connect(ac.destination); o.start(t); o.stop(t + d + .02);
  } catch (e) {}
}
const SFX = {
  ok() { tone(660, 880, .1, 'triangle'); tone(990, 1320, .16, 'triangle', .22, .09); },
  streak() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, .1, 'square', .12, i * .06)); },
  gold() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, .12, 'triangle', .18, i * .07)); },
  skip() { tone(420, 240, .22, 'sine', .25); },
  tick() { tone(1250, 1250, .05, 'square', .07); },
  go() { tone(700, 1400, .2, 'triangle', .25); },
  count() { tone(600, 600, .09, 'triangle', .2); },
  end() { tone(523, 523, .14, 'triangle', .25); tone(392, 392, .14, 'triangle', .25, .16); tone(262, 200, .45, 'triangle', .28, .32); }
};
const buzz = p => { if (S.vib) try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
let lock = null;
async function wake() { try { if ('wakeLock' in navigator) { lock = await navigator.wakeLock.request('screen'); return true; } } catch (e) {} return false; }
const sleep = () => { try { lock && lock.release(); } catch (e) {} lock = null; };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && RD && RD.phase !== 'over') wake(); });

/* ---------- capteurs ---------- */
const st = {ref: null, raw: 0, ang: 0, armed: true, last: 0, events: 0, gx: 0, gz: 0, nOk: 0, nSkip: 0, on: false};
let RD = null; // manche en cours
async function sensors() {
  try {
    if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
      const r = await DeviceMotionEvent.requestPermission();
      if (r !== 'granted' && isIOS) return 'denied';
    }
  } catch (e) { if (isIOS) return 'denied'; }
  if (!st.on) { addEventListener('devicemotion', onMotion); st.on = true; }
  return 'ok';
}
function onMotion(e) {
  const a = e.accelerationIncludingGravity; if (!a || a.x == null) return;
  st.events++;
  const s = isIOS ? -1 : 1; // iOS renvoie les signes inversés
  const x = a.x * s, y = a.y * s, z = a.z * s, n = Math.hypot(x, y, z) || 1;
  st.gx = x / n; st.gz = z / n;
  st.raw = Math.asin(Math.max(-1, Math.min(1, z / n))) * 180 / Math.PI;
  if (st.ref == null) st.ref = st.raw;
  let d = st.raw - st.ref; if (S.inv) d = -d; st.ang = d;
  if (RD) { orient(); if (RD.phase === 'wait') waitCheck(); }
  detect(d);
}
function detect(d) {
  const now = performance.now();
  if (!st.armed) { if (Math.abs(d) < S.thr * .45 && now - st.last > 250) { st.armed = true; onNeutral(); } return; }
  if (d <= -S.thr) fire('ok'); else if (d >= S.thr) fire('skip');
}
function fire(kind) {
  st.armed = false; st.last = performance.now();
  if (cur === 'test') { kind === 'ok' ? st.nOk++ : st.nSkip++; kind === 'ok' ? SFX.ok() : SFX.skip(); return; }
  if (RD && RD.phase === 'play') answer(kind);
}
const manual = kind => { if (st.armed) fire(kind); setTimeout(() => { if (!st.armed) { st.armed = true; onNeutral(); } }, 350); };
addEventListener('keydown', e => {
  if (e.target.matches && e.target.matches('input,textarea')) return;
  if (e.key === 'ArrowDown') { e.preventDefault(); manual('ok'); }
  if (e.key === 'ArrowUp') { e.preventDefault(); manual('skip'); }
  if (e.key === ' ' && RD && RD.phase === 'wait') { e.preventDefault(); countdown(); }
});

/* ---------- photos surprises : caméra avant, photos gardées sur le téléphone (IndexedDB) ---------- */
const DB = (() => {
  let op;
  const open = () => op || (op = new Promise((res, rej) => { const r = indexedDB.open('violetterie', 1); r.onupgradeneeded = () => r.result.createObjectStore('photos', {keyPath: 'id'}); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction('photos', mode), out = fn(t.objectStore('photos')); t.oncomplete = () => res(out && out.result); t.onerror = () => rej(t.error); }); };
  return {put: o => tx('readwrite', st => st.put(o)).catch(() => {}), all: () => tx('readonly', st => st.getAll()).catch(() => []), del: id => tx('readwrite', st => st.delete(id)).catch(() => {}), clear: () => tx('readwrite', st => st.clear()).catch(() => {})};
})();
let CAM = null, PH = [];
async function camOn() {
  if (CAM) return true;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return false;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: 'user', width: {ideal: 960}, height: {ideal: 720}}, audio: false});
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.srcObject = stream;
    v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none';
    document.body.appendChild(v); await v.play().catch(() => {});
    CAM = {stream, v}; return true;
  } catch (e) { return false; }
}
function camOff() { if (!CAM) return; CAM.stream.getTracks().forEach(t => t.stop()); CAM.v.remove(); CAM = null; }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') camOff(); });
function snap(card) {
  const v = CAM && CAM.v; if (!v || !v.videoWidth || !card) return false;
  // le téléphone est couché pendant la manche : une image en portrait doit tourner comme l'affichage
  const rot = v.videoHeight > v.videoWidth ? (curRot || (side < 0 ? -90 : 90)) : 0, swp = Math.abs(rot) === 90, k = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight));
  const w = Math.round(v.videoWidth * k), h = Math.round(v.videoHeight * k), c = document.createElement('canvas');
  c.width = swp ? h : w; c.height = swp ? w : h;
  const x = c.getContext('2d'); x.translate(c.width / 2, c.height / 2); x.rotate(rot * Math.PI / 180); x.drawImage(v, -w / 2, -h / 2, w, h);
  const r = curRound(), ph = {id: uid(), g: G.id, at: Date.now(), ri: G.ri, n: G.ri + 1, who: guesser(r), t: card.t, src: c.toDataURL('image/jpeg', .72)};
  PH.push(ph); DB.put(ph); return true;
}
function planShots(dur) {
  const n = dur >= 60 ? 4 : 3, out = [];
  for (let i = 0; i < n; i++) { const a = 3 + (dur - 6) * i / n, b = 3 + (dur - 6) * (i + 1) / n; out.push(a + Math.random() * (b - a - 1)); }
  return out;
}
const phThumb = ph => `<button class="ph" data-a="photo" data-id="${ph.id}"><img src="${ph.src}" alt="Photo surprise pendant « ${esc(ph.t)} »"><span>${esc(ph.t)}</span></button>`;
const fileOf = async (src, name) => new File([await (await fetch(src)).blob()], name, {type: 'image/jpeg'});
async function shareFiles(files, title) {
  if (navigator.canShare && navigator.share && navigator.canShare({files})) { try { await navigator.share({files, title}); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(files[0]); a.download = files[0].name; document.body.appendChild(a); a.click(); a.remove();
  toast('Image enregistrée dans vos téléchargements');
}
function photoBox(id) {
  const ph = PH.find(x => x.id === id); if (!ph) return;
  modal(`<img src="${ph.src}" alt="Photo surprise pendant « ${esc(ph.t)} »" style="display:block;width:100%;border-radius:18px">
    <p style="font-weight:800">Pendant « ${esc(ph.t)} » · manche de ${esc(ph.who)}</p>
    <div class="row"><button class="btn ghost small" data-m="del">Supprimer</button><button class="btn small" data-m="share">Partager</button></div>
    <button class="link" data-m="x">Fermer</button>`, async (k, m, close) => {
    if (k === 'x') return close();
    if (k === 'del') { PH = PH.filter(x => x !== ph); DB.del(ph.id); close(); rerender(); return; }
    if (k === 'share') shareFiles([await fileOf(ph.src, 'violetterie-' + norm(ph.t).replace(/ /g, '-').slice(0, 30) + '.jpg')], 'La violetterie');
  });
}
async function planche() {
  const ps = PH.length > 12 ? Array.from({length: 12}, (_, i) => PH[Math.round(i * (PH.length - 1) / 11)]) : PH;
  const W = 1080, pad = 40, gap = 28, cw = (W - pad * 2 - gap) / 2, ch = Math.round(cw * .75), cap = 70, top = 230, rows = Math.ceil(ps.length / 2);
  const ranked = G ? [...G.teams].sort((a, b) => b.score - a.score) : [], foot = ranked.length && G.done ? 90 : 30;
  const H = top + rows * (ch + cap + gap) + foot, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, C.bg); gr.addColorStop(1, C.pinkl); x.fillStyle = gr; x.fillRect(0, 0, W, H);
  try { await Promise.all([document.fonts.load("700 80px Fredoka"), document.fonts.load("800 30px Nunito")]); } catch (e) {}
  const rr = (X, Y, w, h, r) => { x.beginPath(); if (x.roundRect) x.roundRect(X, Y, w, h, r); else x.rect(X, Y, w, h); };
  x.fillStyle = C.pinkt; x.font = "700 92px Fredoka, Nunito, sans-serif"; x.fillText('La violetterie', pad, 120);
  x.fillStyle = C.vio; x.font = "800 34px Nunito, sans-serif"; x.fillText(`Soirée du ${new Date().toLocaleDateString('fr-FR', {day: 'numeric', month: 'long'})} · les photos surprises`, pad, 180);
  for (let i = 0; i < ps.length; i++) {
    const X = pad + (i % 2) * (cw + gap), Y = top + Math.floor(i / 2) * (ch + cap + gap), img = new Image(); img.src = ps[i].src;
    try { await img.decode(); } catch (e) { continue; }
    x.save(); x.fillStyle = '#fff'; x.shadowColor = 'rgba(91,33,182,.18)'; x.shadowOffsetY = 8; rr(X, Y, cw, ch + cap, 34); x.fill(); x.restore();
    x.save(); rr(X, Y, cw, ch, 34); x.clip(); const s = Math.max(cw / img.width, ch / img.height); x.drawImage(img, X + (cw - img.width * s) / 2, Y + (ch - img.height * s) / 2, img.width * s, img.height * s); x.restore();
    x.fillStyle = C.ink; x.font = "800 30px Nunito, sans-serif"; let t = ps[i].t; while (x.measureText(t).width > cw - 40 && t.length > 4) t = t.slice(0, -2) + '…'; x.fillText(t, X + 22, Y + ch + 46);
  }
  if (foot > 30) { x.fillStyle = C.vio; x.font = "700 44px Fredoka, Nunito, sans-serif"; x.fillText(`${ranked[0].name} gagne avec ${plural(ranked[0].score, 'point')} !`, pad, H - 40); }
  return new Promise(res => c.toBlob(b => res(new File([b], 'violetterie-album.jpg', {type: 'image/jpeg'})), 'image/jpeg', .86));
}

/* ---------- orientation : le jeu tourne lui-même l'affichage (verrouillage d'orientation activé) ---------- */
let side = 0, sideT = 0, lastRot = null, curRot = 0;
function viewAngle() {
  if (isIOS && window.orientation != null) return window.orientation;
  const a = screen.orientation && typeof screen.orientation.angle === 'number' ? screen.orientation.angle : (window.orientation || 0);
  return a > 180 ? a - 360 : a;
}
function orient(force) {
  const now = performance.now(), want = st.gx > .6 ? 1 : st.gx < -.6 ? -1 : 0;
  if (force && want) side = want;
  else if (want && want !== side) { if (!side) side = want; else if (!sideT) sideT = now; else if (now - sideT > 600) { side = want; sideT = 0; } }
  else sideT = 0;
  if (!side) return;
  let rot = (side > 0 ? 90 : -90) - viewAngle(); rot = ((rot + 540) % 360) - 180;
  curRot = rot;
  const W = innerWidth, H = innerHeight, key = rot + '|' + W + '|' + H; if (key === lastRot) return; lastRot = key;
  const swp = Math.abs(rot) === 90, gm = $('game');
  Object.assign(gm.style, {width: (swp ? H : W) + 'px', height: (swp ? W : H) + 'px', left: (swp ? (W - H) / 2 : 0) + 'px', top: (swp ? (H - W) / 2 : 0) + 'px', right: 'auto', transform: rot ? `rotate(${rot}deg)` : 'none'});
  fit();
}
function unorient() { lastRot = null; side = 0; sideT = 0; curRot = 0; $('game').removeAttribute('style'); }
addEventListener('resize', () => { lastRot = null; if (RD) orient(); fit(); });

/* ---------- taille du mot : une ligne la plus grande possible, sinon deux lignes coupées entre les mots ---------- */
function fit() {
  const el = $('gWord'), box = $('game'); if (box.hidden || !el.textContent) return;
  const H = box.clientHeight * .56; let s = Math.min(170, H);
  el.style.whiteSpace = 'nowrap'; el.style.fontSize = s + 'px';
  while (el.scrollWidth > el.clientWidth && s > 30) { s -= 2; el.style.fontSize = s + 'px'; }
  if (s >= 72 && el.scrollWidth <= el.clientWidth) return;
  const one = el.scrollWidth <= el.clientWidth ? s : 0; let t = Math.min(130, H / 2.1);
  el.style.whiteSpace = 'normal'; el.style.fontSize = t + 'px';
  while ((el.scrollHeight > H || el.scrollWidth > el.clientWidth) && t > 16) { t -= 2; el.style.fontSize = t + 'px'; }
  if (one >= t) { el.style.whiteSpace = 'nowrap'; el.style.fontSize = one + 'px'; }
}
const setWord = t => { $('gWord').textContent = t; fit(); };

/* =====================================================================
   ÉCRANS
   ===================================================================== */
let installEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (cur === 'home') rerender(); });

R.home = () => {
  const extra = (G && !G.done ? 1 : 0) + (SETUP.played ? 1 : 0) + (isIOS && !standalone && Date.now() - LS.get('nudge', 0) > 6 * 864e5 ? 1.3 : 0);
  const ill = `<svg viewBox="0 0 346 320" style="width:100%;max-width:346px;max-height:min(320px,${38 - extra * 8}vh)" role="img" aria-label="Trois petits personnages ronds : celui du milieu a le téléphone sur le front, les deux autres miment et rigolent">`
    + `<circle cx="173" cy="168" r="140" fill="${C.viol}"/>`
    + confetti([['s',40,60,C.sun,12],['o',300,70,C.cyan,7],['r',280,250,C.pink,9],['o',62,250,C.pink,6],['s',318,160,C.pink,9],['r',30,150,C.cyan,8],['o',250,30,C.sun,5]])
    + g(10, 150, 1.05, blob(C.pink, '#e23d8c', 'wow', 'mime')) + g(232, 158, 1, blob(C.cyan, '#1fb3c8', 'laugh', 'up'))
    + `<g class="bob" style="transform-origin:175px 170px">${g(103, 86, 1.45, blob(C.vio, C.viod, 'happy', 'none', 'Pingouin'))}</g></svg>`;
  const resume = G && !G.done ? `<button class="btn pink" data-a="resume">Reprendre la partie <small style="font-weight:600;font-size:14px">(manche ${G.ri + 1} sur ${G.order.length})</small></button>` : '';
  const names = solo() ? SETUP.players : SETUP.teams.map(t => t.name);
  const replay = !resume && SETUP.played && setupOk() === true ? `<button class="btn pink" data-a="replay" style="flex-direction:column;gap:0;line-height:1.15">Rejouer <small style="font-weight:600;font-size:14px;display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(names.length > 3 ? names.slice(0, 2).join(', ') + ' et ' + (names.length - 2) + ' autres' : names.join(', ').replace(/, ([^,]*)$/, ' et $1'))}</small></button>` : '';
  const nudge = isIOS && !standalone && Date.now() - (LS.get('nudge', 0)) > 6 * 864e5 ? `<div class="note pink">${ICON.bang}<span style="flex:1">Installez le jeu : <b>Partager › Sur l’écran d’accueil</b>. Dans Safari, l’iPhone peut effacer vos private jokes après 7 jours sans visite.</span><button class="x" data-a="nudgeOff" aria-label="Masquer ce conseil" style="flex:none">×</button></div>` : '';
  $('home').innerHTML = `<div class="scr">
    ${nudge}<div class="chips" style="margin-top:8px"><span class="chip" style="background:#fff;color:${C.vio}">Jeu de soirée</span><span class="chip" style="background:${C.pinkl}">Seul ou en équipes</span></div>
    <h1 style="font-size:clamp(44px,14vw,58px);line-height:.95;color:${C.vio}"><span style="color:${C.pinkt}">La</span><br>violetterie</h1>
    <p>Le téléphone sur le front, vos private jokes à l’écran, ${SETUP.dur} secondes pour tout faire deviner.</p>
    <div class="grow" style="display:grid;place-items:center">${ill}</div>
    <div class="foot">${resume}${replay}
      <button class="btn${resume || replay ? ' ghost' : ''}" data-a="go" data-s="teams">Nouvelle partie</button>
      <button class="btn soft" data-a="quickAdd">+ Ajouter une private joke</button>
      <div class="row"><button class="btn ghost small" data-a="go" data-s="my">Private jokes</button><button class="btn ghost small" data-a="go" data-s="settings">Réglages</button></div>
      ${installEvt ? '<button class="btn soft" data-a="install">Installer le jeu sur ce téléphone</button>' : ''}
      <button class="link" data-a="go" data-s="help">Comment jouer et installer le jeu</button>
    </div></div>`;
};

/* --- Équipes --- */
const solo = () => SETUP.mode !== 'teams';
function setupOk() {
  if (solo()) return SETUP.players.length >= 2 || 'Inscrivez au moins 2 joueurs';
  if (SETUP.teams.some(t => !t.name.trim())) return 'Donnez un nom à chaque équipe';
  const bad = SETUP.teams.find(t => !t.players.length);
  return bad ? `Ajoutez au moins un joueur dans « ${bad.name} »` : true;
}
const roundsPerTeam = () => SETUP.tours * Math.max(1, ...SETUP.teams.map(t => t.players.length));
const totalRounds = () => solo() ? SETUP.players.length * SETUP.tours : roundsPerTeam() * SETUP.teams.length;
R.teams = () => {
  const nf = SETUP.final ? (solo() ? SETUP.players.length : SETUP.teams.length) : 0, tot = totalRounds() + nf, mins = Math.round((totalRounds() * (SETUP.dur + 40) + nf * (Math.min(30, SETUP.dur) + 40)) / 60);
  const modeSeg = `<div class="seg" role="group" aria-label="Façon de jouer">${[['solo', 'Chacun pour soi'], ['teams', 'En équipes']].map(([v, l]) => `<button data-a="mode" data-v="${v}" aria-pressed="${SETUP.mode === v || (v === 'solo' && solo())}" style="flex:1">${l}</button>`).join('')}</div>`;
  const soloCard = `<div class="card team"><div class="tn">${blobSvg(C.pink, {face: 'smile'}, '', 'width:38px;height:38px;flex:none')}<b class="ft" style="font-size:21px;flex:1">Les joueurs</b><span class="tag">${plural(SETUP.players.length, 'joueur')}</span></div>
      <div class="chips">${SETUP.players.map((p, j) => `<span class="pl" style="background:${[C.pinkl, C.cyanl, C.mintl, C.viol][j % 4]}">${esc(p)}<button data-a="delp" data-i="solo" data-j="${j}" aria-label="Retirer ${esc(p)}">×</button></span>`).join('')}</div>
      <form class="addp" data-f="addp" data-i="solo"><input type="text" placeholder="Prénom d’un joueur" maxlength="20" aria-label="Ajouter un joueur" enterkeyhint="done"><button class="btn soft small" type="submit">Ajouter</button></form>
      <p class="muted">Chacun devine à son tour, tous les autres font deviner. Le devineur marque les points.</p></div>`;
  const teams = solo() ? soloCard : SETUP.teams.map((t, i) => {
    const [col] = TEAMC[i % TEAMC.length];
    return `<div class="card team"><div class="tn">${blobSvg(col, {face: 'smile'}, '', 'width:38px;height:38px;flex:none')}
      <input type="text" value="${esc(t.name)}" maxlength="24" data-in="tname" data-i="${i}" aria-label="Nom de l’équipe ${i + 1}">
      <span class="tag" style="flex:none">${plural(t.players.length, 'joueur')}</span>
      ${SETUP.teams.length > 2 ? `<button class="x" data-a="delteam" data-i="${i}" aria-label="Supprimer l’équipe ${esc(t.name)}">×</button>` : ''}</div>
      <div class="chips">${t.players.map((p, j) => `<span class="pl" style="background:${i % 2 ? C.cyanl : C.pinkl}">${esc(p)}<button data-a="delp" data-i="${i}" data-j="${j}" aria-label="Retirer ${esc(p)}">×</button></span>`).join('')}</div>
      <form class="addp" data-f="addp" data-i="${i}"><input type="text" placeholder="Prénom d’un joueur" maxlength="20" aria-label="Ajouter un joueur à ${esc(t.name)}" enterkeyhint="done"><button class="btn soft small" type="submit">Ajouter</button></form></div>`;
  }).join('');
  $('teams').innerHTML = `<div class="scr">${head(solo() ? 'Joueurs' : 'Équipes', 'home')}${modeSeg}${teams}
    ${!solo() && SETUP.teams.length < 6 ? '<button class="dash" data-a="addteam">+ Ajouter une équipe</button>' : ''}
    <div class="card" style="display:flex;flex-direction:column;gap:12px">
      <div><b>Durée d’une manche</b><div class="seg" style="margin-top:8px">${[30, 45, 60, 90].map(d => `<button data-a="dur" data-v="${d}" aria-pressed="${SETUP.dur === d}">${d} s</button>`).join('')}</div></div>
      <div class="row" style="justify-content:space-between"><b>Tours de table</b><div class="step"><button data-a="tours" data-v="-1" aria-label="Un tour de moins">–</button><b>${SETUP.tours}</b><button data-a="tours" data-v="1" aria-label="Un tour de plus">+</button></div></div>
      <p class="muted">Chaque joueur devine au moins ${plural(SETUP.tours, 'fois', 'fois')} : ${plural(tot, 'manche')} en tout, environ ${mins} minutes.</p>
      <div class="opt" style="padding:4px 0"><div><b>Manche finale ×2</b><span>Un dernier tour de 30 s où chaque carte vaut double. Le dernier du classement commence.</span></div>${sw('final', SETUP.final, 'Manche finale à points doublés')}</div>
      <div class="opt" style="padding:4px 0"><div><b>Cartes dorées</b><span>De temps en temps, une carte bonus vaut 3 points</span></div>${sw('gold', SETUP.gold, 'Cartes dorées')}</div>
      <div class="opt" style="padding:4px 0"><div><b>Bonus de série</b><span>3 cartes trouvées d’affilée : +1 point bonus</span></div>${sw('streak', SETUP.streak, 'Bonus de série')}</div>
      <div class="opt" style="padding:4px 0"><div><b>Photos surprises</b><span>La caméra avant photographie 3 ou 4 fois par manche ceux qui font deviner. Les photos restent sur ce téléphone.</span></div>${sw('photos', SETUP.photos, 'Photos surprises')}</div>
      <div class="opt" style="padding:4px 0"><div><b>Passer une carte coûte 1 point</b><span>Sinon, passer est gratuit</span></div>${sw('penalty', SETUP.penalty, 'Passer une carte coûte 1 point')}</div>
    </div>
    <div class="grow"></div>
    <div class="foot"><button class="btn" data-a="toThemes">Choisir les thèmes</button></div></div>`;
};

/* --- Thèmes --- */
function poolCounts() {
  let cl = 0, my = 0;
  for (const t of CLASSICS) if (SETUP.sel.includes(t.id) && (!t.adult || S.adult)) cl += t.cards.filter(lvlOk).length;
  for (const t of MY) if (SETUP.sel.includes('my:' + t.id)) my += t.cards.length;
  return {cl, my};
}
R.themes = () => {
  const {cl, my} = poolCounts();
  const mine = MY.length ? `<p class="tag" style="font-size:15px;color:${C.ink}">Vos private jokes</p><div class="tgrid">${MY.map(t => {
      const on = SETUP.sel.includes('my:' + t.id);
      return `<button class="tile big" style="--c1:${t.color};--c2:${C.viod}" data-a="sel" data-v="my:${t.id}" aria-pressed="${on}"><span class="chk">${on ? ICON.check : ''}</span><b style="font-size:19px">${esc(t.name)}</b><small>${plural(t.cards.length, 'carte')}</small></button>`;
    }).join('')}</div>`
    : `<div class="note"><span>Pas encore de private jokes. <button class="link" style="padding:0" data-a="newtheme" data-ret="themes">Créer un thème</button> avec vos phrases cultes, ou jouez avec les thèmes classiques.</span></div>`;
  const classics = CLASSICS.map(t => {
    if (t.adult && !S.adult) return `<button class="tile locked" data-a="go" data-s="settings"><span class="chip" style="background:${C.ink};color:#fff">18+</span><span style="flex:1"><b>${esc(t.name)}</b><small>Masqué : à activer dans les réglages</small></span></button>`;
    const on = SETUP.sel.includes(t.id);
    return `<button class="tile" data-a="sel" data-v="${t.id}" aria-pressed="${on}"><span class="ico" style="background:${CONS[t.cons][0]}">${consIco(t.cons)}</span><span><b>${t.adult ? '18+ ' : ''}${esc(t.name)}</b><small>${t.cons} · ${t.cards.filter(lvlOk).length}</small></span></button>`;
  }).join('');
  $('themes').innerHTML = `<div class="scr">${head('Thèmes', 'teams')}${mine}
    <p class="tag" style="font-size:15px;color:${C.ink}">Thèmes classiques</p><div class="tgrid">${classics}</div>
    <div class="card" style="display:flex;flex-direction:column;gap:8px"><b>Difficulté</b>
      <div class="seg">${LEVELS.map(([l], i) => `<button data-a="level" data-v="${i + 1}" aria-pressed="${SETUP.level === i + 1}" style="flex:1">${l}</button>`).join('')}</div>
      <p class="muted">${LEVELS[SETUP.level - 1][1]}. Vos private jokes sont toujours dans la pioche.</p></div>
    <div class="card" style="display:flex;flex-direction:column;gap:8px"><b>Contraintes</b>
      <div class="seg">${CMODES.map(([v, l]) => `<button data-a="cmode" data-v="${v}" aria-pressed="${SETUP.consMode === v}" style="flex:1;padding:0 8px">${l}</button>`).join('')}</div>
      <p class="muted">${CMODES.find(m => m[0] === SETUP.consMode)[2]}.</p></div>
    ${my && cl ? `<div class="card"><div class="row" style="justify-content:space-between;font-weight:800"><span>Part de private jokes</span><span style="color:${C.pinkt}" id="mixV">${SETUP.mix} %</span></div>
      <input type="range" min="10" max="90" step="10" value="${SETUP.mix}" data-in="mix" aria-label="Part de private jokes">
      <p class="muted">Pioche : ${plural(my, 'private joke')} + ${plural(cl, 'classique')}</p></div>` : `<p class="muted" style="text-align:center">Pioche : ${plural(my + cl, 'carte')}</p>`}
    <div class="grow"></div>
    <div class="foot"><button class="btn" data-a="startGame" ${my + cl ? '' : 'disabled'}>C’est parti</button></div></div>`;
};

/* --- Partie --- */
function buildPiles() {
  const rank = new Map(SEEN.map((k, i) => [k, i])), keys = new Set(), cl = [], my = [], banned = new Set(S.banned);
  const mixFor = t => t.id === 'personnages' ? ['Imiter', 'Mimer', 'Décrire'] : ['Mimer', 'Décrire', 'Imiter'];
  for (const t of CLASSICS) if (SETUP.sel.includes(t.id) && (!t.adult || S.adult)) for (const c of t.cards) {
    const k = norm(c.t); if (keys.has(k) || banned.has(k) || !lvlOk(c)) continue; keys.add(k);
    cl.push({t: c.t, c: SETUP.consMode === 'mix' && t.id !== 'expressions' && !c.fixed ? pick(mixFor(t)) : c.c, th: t.name, s: 'cl', f: c.fixed ? 1 : 0});
  }
  for (const t of MY) if (SETUP.sel.includes('my:' + t.id)) for (const c of t.cards) {
    const k = norm(c.t); if (keys.has(k) || banned.has(k)) continue; keys.add(k); my.push({t: c.t, c: c.c, th: t.name, s: 'my'});
  }
  const order = a => shuffle(a).map((c, i) => [c, rank.has(norm(c.t)) ? rank.get(norm(c.t)) : -1, i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(x => x[0]);
  return {cl: order(cl), my: order(my)};
}
function startGame() {
  const order = [], base = solo() ? SETUP.players.map(p => ({name: p, players: [p]})) : SETUP.teams;
  const k0 = Math.floor(Math.random() * base.length), src = [...base.slice(k0), ...base.slice(0, k0)]; // tirage au sort de qui commence
  if (!SETUP.played) { SETUP.played = 1; saveSetup(); }
  const n = solo() ? SETUP.tours : roundsPerTeam();
  for (let r = 0; r < n; r++) src.forEach((t, ti) => order.push({ti, pi: r % Math.max(1, t.players.length)}));
  if (SETUP.final) src.forEach((t, ti) => order.push({ti, pi: n % Math.max(1, t.players.length), fin: 1}));
  G = {id: uid(), photos: !!SETUP.photos, solo: solo(), consMode: SETUP.consMode, gold: SETUP.gold, streak: SETUP.streak !== false, draw: 1, teams: src.map((t, i) => ({name: t.name, players: [...t.players], score: 0, ci: i % TEAMC.length})), dur: SETUP.dur, penalty: SETUP.penalty, mix: SETUP.mix,
    order, ri: 0, piles: buildPiles(), rounds: [], passed: {}, done: false, cur: null};
  PH = []; DB.clear(); saveG(); show('pass');
}
const curRound = () => G.order[G.ri];
const guesser = r => G.teams[r.ti].players[r.pi] || 'Quelqu’un';

R.pass = () => {
  if (!G) return show('home');
  if (curRound().fin && !G.finSorted) { const rest = G.order.slice(G.ri).sort((a, b) => G.teams[a.ti].score - G.teams[b.ti].score); G.order.splice(G.ri, rest.length, ...rest); G.finSorted = true; saveG(); }
  if (G.consMode === 'round' && !curRound().rc) { const x = Math.random(); curRound().rc = x < .5 ? 'Mimer' : x < .8 ? 'Décrire' : 'Imiter'; saveG(); }
  const r = curRound(), tm = G.teams[r.ti], who = guesser(r), [col] = TEAMC[tm.ci];
  const RC = {Mimer: 'Manche tout en mime : gestes uniquement, aucun son', 'Décrire': 'Manche tout en description : parler sans dire les mots', Imiter: 'Manche tout en imitation : voix et attitude'};
  const banner = (r.fin ? `<div class="note" style="background:${C.sun}"><span class="ft" style="font-size:20px">★</span><span><b>Manche finale !</b> ${roundDur(r)} secondes, chaque carte vaut 2 points${G.gold ? ' (6 pour une carte dorée)' : ''}. Le dernier du classement commence.</span></div>` : '')
    + (r.rc ? `<div class="note" style="background:${CONS[r.rc][0]}">${consIco(r.rc).replace('<svg', '<svg width="24" height="24"')}<span><b>${RC[r.rc]}.</b> Les cartes qui ne s’y prêtent pas gardent leur propre contrainte.</span></div>` : '');
  const others = tm.players.filter((p, i) => i !== r.pi);
  const helpers = G.solo ? 'Tous les autres font' : others.length ? others.map(esc).join(', ').replace(/, ([^,]*)$/, ' et $1') + (others.length > 1 ? ' font' : ' fait') : 'Les autres font';
  $('pass').innerHTML = `<div class="scr">
    <div class="row" style="justify-content:space-between"><span class="chip" style="background:${r.fin ? C.sun : '#fff'};color:${r.fin ? C.ink : C.vio}">${r.fin ? 'Manche finale ×2' : `Manche ${G.ri + 1} sur ${G.order.length}`}</span><button class="link" data-a="go" data-s="home">Quitter</button></div>${banner}
    <div class="score${G.teams.length > 4 ? ' sm' : ''}">${G.teams.map((t, i) => `<div class="${i === r.ti ? 'on' : ''}"><span>${esc(t.name)}</span><b>${t.score}</b></div>`).join('')}</div>
    <div class="card grow" style="background:linear-gradient(180deg,#fff,${C.pinkl});box-shadow:0 6px 0 #ffc2dd;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:6px;padding:22px 18px">
      <p class="tag" style="font-size:16px" id="pLead">${G.draw ? 'Tirage au sort…' : 'Le téléphone passe à'}</p>
      <p class="ft" id="pWho" style="font-size:clamp(40px,14vw,64px);color:${C.pinkt};overflow-wrap:anywhere">${esc(who)}</p>
      ${G.solo ? '' : `<p style="font-weight:800">${esc(tm.name)}</p>`}
      ${blobSvg(col, {face: 'smile', phone: 'Prêt ?'}, 'bob', 'width:150px;height:150px;margin:4px 0')}
      <p style="font-size:15px">${helpers} deviner. ${esc(who)} pose le téléphone sur son front, en paysage, écran vers les autres.</p>
    </div>
    ${G.photos ? `<div class="note" style="background:${C.mintl}">${ICON.cam}<span><b>Photos surprises activées :</b> la caméra avant photographie ceux qui font deviner, à des moments au hasard. Souriez !</span></div>` : ''}
    <div class="note">${ICON.lock}<span>Activez le verrouillage d’orientation : l’écran ne pivotera pas quand vous penchez la tête.${isIOS && G.ri === 0 ? ' En mode silencieux, l’iPhone coupe les sons du jeu.' : ''}</span></div>
    <div class="foot"><button class="btn pink" data-a="startRound" id="pGo">Démarrer la manche</button></div></div>`;
  if (G.draw) drawAnim(who);
};
function drawAnim(who) {
  const all = G.teams.flatMap(t => G.solo ? [t.name] : t.players).filter(Boolean), el = $('pWho'), go = $('pGo');
  G.draw = 0; saveG();
  if (all.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) { $('pLead').textContent = 'Le sort a choisi'; return; }
  go.disabled = true; let n = 0, i = Math.floor(Math.random() * all.length);
  const step = () => {
    if (cur !== 'pass' || !el.isConnected) return;
    if (n++ < 14) { el.textContent = all[i++ % all.length]; tone(500 + (n % 2) * 120, 500 + (n % 2) * 120, .05, 'square', .06); return setTimeout(step, 60 + n * 9); }
    el.textContent = who; $('pLead').textContent = 'Le sort a choisi'; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    SFX.go(); buzz(60); go.disabled = false;
  };
  step();
}

/* --- Manche --- */
const roundDur = r => r.fin ? Math.min(30, G.dur) : G.dur;
const shownCons = c => { const rc = curRound().rc; return rc && c.s === 'cl' && !c.f && c.c !== 'Compléter' ? rc : c.c; };
async function startRound() {
  unlock();
  const perm = await sensors();
  const rr = curRound();
  if (G.photos && !(await camOn())) { G.photos = false; saveG(); toast('Caméra indisponible ou refusée : pas de photos surprises pour cette partie'); }
  RD = {dur: roundDur(rr), mult: rr.fin ? 2 : 1, streak: 0, shots: G.photos ? planShots(roundDur(rr)) : [], res: [], card: null, phase: 'wait', t0: 0, left: roundDur(rr), flashT: 0, perm, waitT: performance.now(), posT: 0, quitT: 0};
  st.armed = true; st.ref = null;
  show('game'); lastRot = null; orient(true);
  const tap = S.tap || perm !== 'ok';
  $('tapL').hidden = $('tapR').hidden = $('gTapHint').hidden = !tap;
  $('gQuit').textContent = 'Arrêter'; $('gTimer').textContent = RD.dur; $('gTimer').classList.remove('hurry'); $('gTimer').classList.toggle('x2', RD.mult > 1); $('gProg').firstElementChild.style.transform = 'scaleX(1)';
  wake();
  waitScreen();
}
function waitScreen() {
  const r = curRound(), [col] = TEAMC[G.teams[r.ti].ci];
  const noSensor = RD.perm !== 'ok' || (performance.now() - RD.waitT > 1500 && !st.events);
  $('game').className = 'wait';
  $('gWait').innerHTML = `${blobSvg(col, {face: 'smile', phone: '?'}, 'bob', 'width:110px;height:110px')}
    <b>${noSensor ? 'Capteur de mouvement indisponible' : 'Posez le téléphone sur votre front'}</b>
    <p style="font-weight:600;max-width:420px">${noSensor ? (RD.perm === 'denied' ? 'L’accès aux mouvements a été refusé : jouez au toucher (gauche = passer, droite = trouvé). Pour le réactiver : fermez l’appli et rouvrez-la, puis touchez « Autoriser ».' : 'Jouez au toucher : moitié gauche = passer, moitié droite = trouvé.') : 'En paysage, écran vers les autres. Le compte à rebours part tout seul.'}</p>
    <button class="btn soft" data-a="countdown">${noSensor ? 'Démarrer' : 'Démarrer sans attendre'}</button>`;
  if (!noSensor && !st.events) setTimeout(() => { if (RD && RD.phase === 'wait' && !st.events) { $('tapL').hidden = $('tapR').hidden = $('gTapHint').hidden = false; waitScreen(); } }, 1600);
}
function waitCheck() {
  const inPos = Math.abs(st.gx) > .75 && Math.abs(st.gz) < .5, now = performance.now();
  if (!inPos) { RD.posT = 0; return; }
  if (!RD.posT) RD.posT = now; else if (now - RD.posT > 500) countdown();
}
function countdown() {
  if (!RD || RD.phase !== 'wait') return;
  RD.phase = 'count'; $('game').className = 'count';
  $('gCons').style.visibility = $('gTheme').style.visibility = 'hidden';
  let n = 3; setWord(n); SFX.count();
  const c = setInterval(() => {
    if (!RD) return clearInterval(c);
    n--; if (n > 0) { setWord(n); SFX.count(); return; }
    clearInterval(c); st.ref = st.raw; st.armed = true; RD.phase = 'play'; RD.t0 = performance.now();
    $('gCons').style.visibility = $('gTheme').style.visibility = ''; SFX.go(); buzz(80); nextCard(); RD.tick = setInterval(tick, 100);
  }, 900);
}
function drawCard() {
  const P = G.piles, useMy = P.my.length && (!P.cl.length || Math.random() < G.mix / 100);
  return (useMy ? P.my : P.cl).shift() || null;
}
function nextCard() {
  const c = drawCard(); RD.card = c;
  if (!c) { $('game').className = 'play'; setWord('Plus de cartes !'); return setTimeout(() => timeUp(true), 1200); }
  c.show = shownCons(c); c.gold = G.gold && Math.random() < .08 ? 1 : 0;
  RD.phase = 'play'; $('game').className = c.gold ? 'play gold' : 'play';
  $('gCons').outerHTML = `<span class="cons" id="gCons" style="background:${CONS[c.show][0]}">${consIco(c.show)}${c.show}</span>`;
  $('gTheme').textContent = c.gold ? `★ Carte dorée +${3 * RD.mult}` : (RD.mult > 1 ? '×2 · ' : '') + c.th;
  $('gTheme').classList.toggle('goldc', !!c.gold);
  if (c.gold) SFX.gold();
  setWord(c.t); $('gWord').classList.remove('pop'); void $('gWord').offsetWidth; $('gWord').classList.add('pop');
  const k = norm(c.t), i = SEEN.indexOf(k); if (i >= 0) SEEN.splice(i, 1); SEEN.push(k); if (SEEN.length > 900) SEEN.splice(0, SEEN.length - 900);
}
let lastSec = 0;
function tick() {
  if (!RD || RD.phase === 'over') return;
  RD.left = RD.dur - (performance.now() - RD.t0) / 1000;
  const s = Math.max(0, Math.ceil(RD.left));
  $('gTimer').textContent = s; $('gTimer').classList.toggle('hurry', s <= 5);
  $('gProg').firstElementChild.style.transform = `scaleX(${Math.max(0, RD.left / RD.dur)})`;
  if (s <= 5 && s > 0 && s !== lastSec) SFX.tick();
  lastSec = s;
  if (RD.shots.length && RD.dur - RD.left >= RD.shots[0] && RD.phase === 'play' && RD.card && snap(RD.card)) RD.shots.shift();
  if (RD.left <= 0) timeUp();
}
function flash(kind) {
  const r = curRound(), [col, dark] = TEAMC[G.teams[r.ti].ci];
  const found = RD.res.filter(x => x.k === 'ok').length, lastR = RD.res[RD.res.length - 1] || {};
  $('gFlash').innerHTML = kind === 'ok'
    ? `${blobSvg(col === C.mint ? C.vio : col, {dark: col === C.mint ? C.viod : dark, face: 'laugh', arms: 'up', crown: !!lastR.gold})}<div><b>${lastR.ser ? 'Série de ' + RD.streak + ' !' : lastR.gold ? 'En or !' : 'Trouvé !'}</b><p style="font-weight:800;font-size:min(5vmin,24px)">+${(lastR.v || 1) + (lastR.ser ? RD.mult : 0)}${lastR.ser ? ' avec le bonus' : ''} · ${plural(found, 'carte trouvée', 'cartes trouvées')}</p></div>`
    : kind === 'skip' ? `${blobSvg(C.vio, {face: 'wink', arms: 'mime'})}<div><b>Passé</b><p style="font-weight:800;font-size:min(5vmin,24px)">${G.penalty ? '−1 · ' : ''}la carte repart dans la pioche</p></div>`
    : `${blobSvg(col, {dark, face: 'wow', arms: 'up'})}<div><b>Temps écoulé !</b><p style="font-weight:800;font-size:min(5vmin,24px)">${plural(found, 'carte trouvée', 'cartes trouvées')} · rendez le téléphone</p></div>`;
  $('game').className = kind;
}
function answer(kind) {
  const c = RD.card; if (!c) return;
  RD.streak = kind === 'ok' ? RD.streak + 1 : 0;
  RD.res.push({t: c.t, c: c.show || c.c, th: c.th, s: c.s, k: kind, v: (c.gold ? 3 : 1) * RD.mult, gold: c.gold, ser: G.streak && kind === 'ok' && RD.streak % 3 === 0 ? 1 : 0});
  if (kind === 'skip') { delete c.gold; delete c.show; G.piles[c.s].push(c); }
  RD.card = null; RD.phase = 'flash'; RD.flashT = performance.now();
  const ser = RD.res[RD.res.length - 1].ser;
  kind === 'ok' ? (ser ? (SFX.streak(), buzz([60, 40, 60, 40, 60])) : (SFX.ok(), buzz(60))) : (SFX.skip(), buzz([30, 40, 30]));
  flash(kind);
}
function onNeutral() {
  if (!RD || RD.phase !== 'flash') return;
  const wait = 380 - (performance.now() - RD.flashT);
  if (wait > 0) setTimeout(() => { if (RD && RD.phase === 'flash' && st.armed) nextCard(); }, wait); else nextCard();
}
function timeUp(early) {
  if (!RD || RD.phase === 'over') return;
  clearInterval(RD.tick);
  if (RD.card) { delete RD.card.gold; delete RD.card.show; G.piles[RD.card.s].unshift(RD.card); } // la carte affichée à la fin ne compte pas
  RD.card = null; RD.phase = 'over'; SFX.end(); buzz([200, 80, 200]);
  if (!early) flash('end');
  setTimeout(endRound, early ? 300 : 1600);
}
function endRound() {
  if (!RD) return;
  sleep(); G.cur = {res: RD.res, mult: RD.mult}; RD = null; saveG(); LS.set('seen', SEEN);
  unorient(); show('recap');
}
$('tapL').onclick = () => manual('skip');
$('tapR').onclick = () => manual('ok');
$('gQuit').onclick = e => {
  e.stopPropagation(); if (!RD) return;
  const now = performance.now();
  if (now - RD.quitT < 2500) { if (RD.phase === 'wait' || RD.phase === 'count') { RD = null; sleep(); unorient(); show('pass'); } else timeUp(true); return; }
  RD.quitT = now; $('gQuit').textContent = 'Touchez encore pour arrêter';
  setTimeout(() => { if (RD) $('gQuit').textContent = 'Arrêter'; }, 2500);
};

/* --- Récap --- */
const serIdx = res => { const out = []; if (!G.streak) return out; let n = 0; res.forEach((x, i) => { if (x.k === 'ok') { if (++n % 3 === 0) out.push(i); } else n = 0; }); return out; };
const pts = res => res.filter(x => x.k === 'ok').reduce((a, x) => a + (x.v || 1), 0) - (G.penalty ? res.filter(x => x.k === 'skip').length : 0) + serIdx(res).length * ((G.cur && G.cur.mult) || 1);
R.recap = () => {
  if (!G || !G.cur) return show(G ? 'pass' : 'home');
  const r = curRound(), tm = G.teams[r.ti], res = G.cur.res, found = res.filter(x => x.k === 'ok').length, p = pts(res);
  const last = G.ri + 1 >= G.order.length, ser = new Set(serIdx(res)), sb = (G.cur.mult || 1);
  $('recap').innerHTML = `<div class="scr">
    <div class="row" style="justify-content:space-between;align-items:flex-start"><div><p class="tag" style="font-size:15px">${r.fin ? 'Finale ×2 · ' : ''}Manche de ${esc(guesser(r))}${G.solo ? '' : ' · ' + esc(tm.name)}</p><h1>${plural(found, 'trouvée')}</h1></div>
      <span class="ft" style="flex:none;display:grid;place-items:center;width:64px;height:64px;border-radius:99px;background:${p > 0 ? C.mint : C.viol};box-shadow:0 5px 0 ${p > 0 ? '#1fb184' : '#c9b3f5'};font-size:26px">${p > 0 ? '+' : ''}${p}</span></div>
    ${PH.some(x => x.ri === G.ri) ? `<div><b style="display:block;margin-bottom:6px">Photos surprises</b><div class="phs">${PH.filter(x => x.ri === G.ri).map(phThumb).join('')}</div></div>` : ''}
    ${res.length ? `<p>Le capteur s’est trompé ? Touchez l’étiquette pour corriger. Une carte nulle ? <b>×</b> la retire du jeu pour de bon.</p>
    <div class="list">${res.map((x, i) => `<div class="li" style="${x.ban ? 'opacity:.55' : ''}"><button class="x" data-a="ban" data-i="${i}" aria-label="${x.ban ? 'Remettre' : 'Retirer du jeu'} ${esc(x.t)}">${x.ban ? '↺' : '×'}</button><div class="tx"><b style="${x.ban ? 'text-decoration:line-through' : ''}">${esc(x.t)}</b><small>${x.ban ? 'Retirée du jeu' : esc(x.th)}</small>${(x.v || 1) > 1 && !x.ban ? ` <span class="chip" style="background:${x.gold ? C.sun : C.viol};padding:2px 8px;font-size:12px;margin-top:2px">${x.gold ? '★ dorée ' : ''}${x.k === 'ok' ? '+' + x.v : x.v + ' pts'}</span>` : ''}${ser.has(i) ? ` <span class="chip" style="background:${C.orange};padding:2px 8px;font-size:12px;margin-top:2px">Série ! +${sb}</span>` : ''}</div><button class="res ${x.k}" data-a="flip" data-i="${i}" aria-label="${esc(x.t)} : ${x.k === 'ok' ? 'trouvé' : 'passé'}, toucher pour corriger">${x.k === 'ok' ? 'Trouvé' : 'Passé'}</button></div>`).join('')}</div>`
    : `<div class="card" style="text-align:center">Aucune carte jouée pendant cette manche.</div>`}
    <div class="bar" style="flex-wrap:wrap;gap:4px 16px">${G.teams.map((t, i) => `<span>${esc(t.name)} <b>${t.score + (i === r.ti ? p : 0)}</b></span>`).join('')}</div>
    <div class="grow"></div>
    <div class="foot"><button class="btn${last ? ' pink' : ''}" data-a="commit">${last ? 'Voir le classement' : 'Manche suivante'}</button></div></div>`;
};
function commit() {
  const r = curRound(), res = G.cur.res, p = pts(res);
  G.teams[r.ti].score += p;
  G.rounds.push({ti: r.ti, who: guesser(r), n: G.ri + 1, found: res.filter(x => x.k === 'ok').length, pts: p});
  for (const x of res) {
    const k = norm(x.t);
    if (x.k === 'skip') G.passed[x.t] = (G.passed[x.t] || 0) + 1;
    else for (const s of ['cl', 'my']) G.piles[s] = G.piles[s].filter(c => norm(c.t) !== k);
  }
  const ban = res.filter(x => x.ban).map(x => norm(x.t));
  if (ban.length) { S.banned = [...new Set([...S.banned, ...ban])]; saveS(); for (const s of ['cl', 'my']) G.piles[s] = G.piles[s].filter(c => !ban.includes(norm(c.t))); }
  G.cur = null; G.ri++;
  if (G.ri >= G.order.length) { G.done = true; camOff(); }
  saveG(); show(G.done ? 'end' : 'pass');
}

/* --- Fin --- */
R.end = () => {
  if (!G) return show('home');
  const ranked = G.teams.map((t, i) => ({...t, i})).sort((a, b) => b.score - a.score);
  const top = ranked.filter(t => t.score === ranked[0].score), tie = top.length > 1;
  const byPlayer = {};
  for (const r of G.rounds) { const k = r.ti + '|' + r.who; byPlayer[k] = byPlayer[k] || {who: r.who, found: 0, best: 0}; byPlayer[k].found += r.found; byPlayer[k].best = Math.max(byPlayer[k].best, r.found); }
  const best = Object.values(byPlayer).sort((a, b) => b.found - a.found)[0];
  const bestR = [...G.rounds].sort((a, b) => b.pts - a.pts)[0];
  const mostPassed = Object.entries(G.passed).sort((a, b) => b[1] - a[1])[0];
  const [wc, wd] = TEAMC[ranked[0].ci];
  const ill = `<svg viewBox="0 0 346 190" style="width:100%;max-height:30vh" aria-hidden="true">${confetti([['s',60,50,C.sun,12],['o',300,40,C.cyan,7],['r',270,150,C.pink,9],['o',40,140,C.pink,6],['s',310,110,C.pink,8],['o',90,170,C.mint,6]])}
    ${tie ? top.slice(0, 3).map((t, k) => g(173 - top.slice(0, 3).length * 55 + k * 110, 40, 1.15, blob(TEAMC[t.ci][0], TEAMC[t.ci][1], 'laugh', 'up', null, true))).join('')
      : g(118, 30, 1.3, blob(wc, wd, 'laugh', 'up', null, true))}</svg>`;
  $('end').innerHTML = `<div class="scr">
    <p class="tag" style="font-size:15px;margin-top:6px">Fin de partie · ${plural(G.rounds.length, 'manche')}</p>
    <h1 style="font-size:40px;color:${C.pinkt}">${tie ? 'Égalité !' : esc(ranked[0].name) + ' gagne' + (!G.solo && /^les /i.test(ranked[0].name) ? 'nt' : '') + ' !'}</h1>
    <div style="display:grid;place-items:center">${ill}</div>
    <div class="list">${ranked.map((t, k) => `<div class="li" style="${k === 0 || (tie && t.score === ranked[0].score) ? `background:${C.pinkl};box-shadow:0 4px 0 #ffb3d6` : ''}"><span class="ft" style="width:28px;font-size:22px;color:${C.vio}">${ranked.findIndex(x => x.score === t.score) + 1}</span>${blobSvg(TEAMC[t.ci][0], {face: 'smile'}, '', 'width:40px;height:40px;flex:none')}<div class="tx"><b style="font-family:var(--ft);font-size:19px;font-weight:600">${esc(t.name)}</b></div><span class="ft" style="font-size:30px">${t.score}</span></div>`).join('')}</div>
    <div class="tgrid">
      ${best && !G.solo ? `<div class="stat"><span class="tag">Meilleur devineur</span><b>${esc(best.who)}</b><span class="muted">${plural(best.found, 'carte trouvée', 'cartes trouvées')}</span></div>` : ''}
      ${bestR ? `<div class="stat"><span class="tag">Meilleure manche</span><b>${bestR.pts > 0 ? '+' : ''}${bestR.pts}</b><span class="muted">${esc(bestR.who)}, manche ${bestR.n}</span></div>` : ''}
    </div>
    ${PH.length ? `<div class="card" style="display:flex;flex-direction:column;gap:10px"><div class="row" style="justify-content:space-between"><b class="ft" style="font-size:22px">L’album de la soirée</b><span class="tag">${plural(PH.length, 'photo')}</span></div>
      <div class="album">${PH.map(phThumb).join('')}</div>
      <button class="btn pink" data-a="album">Partager l’album</button><button class="link" data-a="clearPh">Effacer toutes les photos</button></div>` : ''}
    ${mostPassed ? `<div class="card" style="background:linear-gradient(180deg,#9a62ff,${C.vio});box-shadow:0 6px 0 ${C.viod};color:#fff"><span style="font-weight:800;font-size:14px;opacity:.9">Carte la plus passée</span><b class="ft" style="display:block;font-size:24px">${esc(mostPassed[0])}</b><span style="font-size:14px">passée ${plural(mostPassed[1], 'fois', 'fois')}</span></div>` : ''}
    <div class="grow"></div>
    <div class="foot"><div class="row"><button class="btn ghost" data-a="home">Accueil</button><button class="btn pink" data-a="startGame">Revanche</button></div></div></div>`;
};

/* --- Mes thèmes --- */
R.my = () => {
  const list = MY.length ? `<div class="list">${MY.map(t => `<div class="li" style="padding:12px 12px 12px 14px">
      ${blobSvg(t.color, {face: 'smile', dark: C.viod}, '', 'width:44px;height:44px;flex:none')}
      <button class="tx" data-a="edit" data-id="${t.id}" style="border:0;background:none;text-align:left;padding:0;cursor:pointer"><b class="ft" style="font-weight:600;font-size:20px">${esc(t.name)}</b><small>${plural(t.cards.length, 'carte')}${t.from ? ' · reçu' : ''}</small></button>
      <button class="round" style="background:${C.viol};box-shadow:none" data-a="share" data-id="${t.id}" aria-label="Partager ${esc(t.name)}">${ICON.share}</button></div>`).join('')}</div>`
    : `<div class="card" style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px">${blobSvg(C.sun, {face: 'wink', arms: 'sing'}, '', 'width:110px;height:110px')}<b class="ft" style="font-size:22px">Aucun thème pour l’instant</b><p>Créez le premier avec vos phrases cultes, vos souvenirs de vacances, les manies de vos potes…</p></div>`;
  $('my').innerHTML = `<div class="scr">${head('Private jokes', 'home')}
    <p>Vos private jokes restent sur ce téléphone. Partagez un thème pour que vos amis le complètent.</p>${list}
    <div class="grow"></div>
    ${bkNote()}
    <div class="foot"><button class="btn" data-a="newtheme" data-ret="my">Créer un thème</button><div class="row"><button class="btn ghost small" data-a="backup">Sauvegarder tout</button><button class="btn ghost small" data-a="import">Coller un lien reçu</button></div></div></div>`;
};

const nCards = () => MY.reduce((a, t) => a + t.cards.length, 0);
function bkNote() {
  const bk = LS.get('bk', null), n = nCards();
  if (!n || (bk && n - bk.n < 10 && Date.now() - bk.at < 30 * 864e5)) return '';
  return `<div class="note pink">${ICON.bang}<span>${bk ? `${plural(n - bk.n > 0 ? n - bk.n : n, 'carte')} depuis la dernière sauvegarde.` : 'Vos private jokes ne sont pas encore sauvegardées.'} Touchez « Sauvegarder tout » et envoyez-vous le lien : il suffira de l’ouvrir pour tout retrouver sur un autre téléphone.</span></div>`;
}
const packTheme = t => ({n: t.name, co: t.color, c: t.cards.map(c => c.n ? [c.t, CONS_LIST.indexOf(c.c), c.n] : [c.t, CONS_LIST.indexOf(c.c)])});
async function backup() {
  if (!nCards()) return toast('Rien à sauvegarder : vous n’avez pas encore de private joke sur ce téléphone');
  const code = await pack({v: 2, all: MY.map(packTheme)}), url = appUrl() + '#t=' + code, n = nCards();
  const d = new Date().toLocaleDateString('fr-FR', {day: 'numeric', month: 'long'});
  const text = `Sauvegarde La violetterie du ${d} : ${plural(MY.length, 'thème')}, ${plural(n, 'carte')}. Ouvrez le lien (ou collez-le dans Private jokes › Coller un lien reçu) pour tout retrouver.`;
  const done = () => { LS.set('bk', {at: Date.now(), n}); rerender(); };
  if (url.length > 30000) { downloadTheme({name: 'Sauvegarde violetterie ' + d}, code); return done(); }
  if (navigator.share) { try { await navigator.share({title: 'Sauvegarde La violetterie', text, url}); return done(); } catch (e) { if (e && e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text + '\n' + url); toast('Lien de sauvegarde copié : envoyez-le-vous par message'); return done(); } catch (e) {}
  modal(`<h2>Lien de sauvegarde</h2><p class="muted">Copiez ce lien et gardez-le dans vos notes ou vos messages.</p><textarea readonly style="min-height:120px;font-size:13px">${esc(url)}</textarea><button class="btn small" data-m="x">Fermer</button>`, (k, m, close) => close());
  done();
}

/* --- Édition d'un thème --- */
let editId = null, editRet = 'my', editQ = '', editCons = 'Mimer';
function themeById(id) { return MY.find(t => t.id === id); }
R.edit = () => {
  const t = themeById(editId); if (!t) return show('my');
  const q = norm(editQ), counts = {};
  t.cards.forEach(c => counts[norm(c.t)] = (counts[norm(c.t)] || 0) + 1);
  const shown = t.cards.map((c, i) => [c, i]).filter(([c]) => !q || norm(c.t + ' ' + (c.n || '')).includes(q)).reverse();
  $('edit').innerHTML = `<div class="scr">
    <div class="head"><input type="text" class="ft" value="${esc(t.name)}" maxlength="30" data-in="tname2" aria-label="Nom du thème" style="font-family:var(--ft);font-weight:700;font-size:30px;background:transparent;padding:4px 6px;flex:1"><button class="btn ghost small" data-a="editDone" style="flex:none">Terminé</button></div>
    <div class="row" style="gap:8px">${THEMEC.map(c => `<button data-a="tcolor" data-v="${c}" aria-label="Couleur" aria-pressed="${t.color === c}" style="width:36px;height:36px;border-radius:99px;border:0;background:${c};cursor:pointer;box-shadow:${t.color === c ? `0 0 0 3px #fff,0 0 0 6px ${C.vio}` : 'none'}"></button>`).join('')}</div>
    <div class="card" style="display:flex;flex-direction:column;gap:10px">
      <b>Ajouter des cartes, une par ligne</b>
      <textarea id="eAdd" placeholder="La tente qui s’envole&#10;Le GPS dans le champ&#10;Quand Lisa a raté le ferry" aria-label="Nouvelles cartes, une par ligne"></textarea>
      <div class="row" style="flex-wrap:wrap">${consChip(editCons, 'data-a="addCons" aria-label="Contrainte des nouvelles cartes : ' + editCons + ', toucher pour changer"')}<span class="muted" style="flex:1">pour ces cartes</span><button class="btn small" data-a="addCards" id="eAddBtn" style="flex:none">Ajouter</button></div>
    </div>
    ${t.cards.length > 6 ? `<label class="li" style="padding:6px 16px">${ICON.search}<input type="text" id="eQ" value="${esc(editQ)}" data-in="q" placeholder="Chercher dans ${plural(t.cards.length, 'carte')}" style="background:transparent;padding:8px 4px"></label>` : ''}
    <div class="list">${shown.map(([c, i]) => `<div class="li"><button class="tx" data-a="editCard" data-i="${i}" style="border:0;background:none;text-align:left;padding:0;cursor:pointer"><b>${esc(c.t)}</b>${counts[norm(c.t)] > 1 ? '<small class="dup">Doublon</small>' : c.n ? `<small>Note : ${esc(c.n)}</small>` : ''}</button>${consChip(c.c, `data-a="cycle" data-i="${i}" aria-label="Contrainte : ${c.c}, toucher pour changer"`)}</div>`).join('')}</div>
    ${!t.cards.length ? '<p class="muted" style="text-align:center">Pas encore de carte. Une carte = 60 caractères au plus.</p>' : ''}
    <div class="grow"></div>
    <div class="foot">${t.cards.length ? `<button class="btn" data-a="share" data-id="${t.id}">Partager ce thème</button>` : ''}<button class="link" data-a="delTheme">Supprimer le thème</button></div></div>`;
};
const cut60 = l => { if (l.length <= 60) return l; const c = l.slice(0, 60), i = c.lastIndexOf(' '); return (i > 35 ? c.slice(0, i) : l.slice(0, 59)).replace(/[\s,;:–-]+$/, '') + '…'; };
function addCards() {
  const t = themeById(editId), ta = $('eAdd'), lines = ta.value.split('\n').map(s => s.trim()).filter(Boolean);
  if (!lines.length) return toast('Écrivez au moins une carte');
  const have = new Set(t.cards.map(c => norm(c.t))); let added = 0, dup = 0, cut = 0;
  for (let l of lines) {
    if (l.length > 60) { l = cut60(l); cut++; }
    const k = norm(l); if (!k || have.has(k)) { dup++; continue; }
    have.add(k); t.cards.push({t: l, c: editCons}); added++;
  }
  t.upd = Date.now(); saveMY(); ta.value = '';
  toast(plural(added, 'carte ajoutée', 'cartes ajoutées') + (dup ? ` · ${plural(dup, 'doublon ignoré', 'doublons ignorés')}` : '') + (cut ? ` · ${cut} raccourcie${cut > 1 ? 's' : ''} à 60 caractères` : ''));
  rerender();
}
function editCard(i) {
  const t = themeById(editId), c = t.cards[i]; let cons = c.c;
  const m = modal(`<h2>Modifier la carte</h2>
    <input type="text" id="mT" value="${esc(c.t)}" maxlength="60" aria-label="Texte de la carte">
    <input type="text" id="mN" value="${esc(c.n || '')}" maxlength="80" placeholder="Note pour vous (facultatif) : le camping de 2019" aria-label="Note">
    <div class="seg" id="mC">${CONS_LIST.map(n => `<button data-m="c" data-v="${n}" aria-pressed="${n === cons}">${n}</button>`).join('')}</div>
    <p class="muted" id="mCd">${CONS[cons][2]}</p>
    <div class="row"><button class="btn ghost small" data-m="del">Supprimer</button><button class="btn small" data-m="ok">Enregistrer</button></div>`,
    (k, m, close, b) => {
      if (k === 'c') { cons = b.dataset.v; m.querySelectorAll('#mC button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === cons)); m.querySelector('#mCd').textContent = CONS[cons][2]; return; }
      if (k === 'del') { t.cards.splice(i, 1); }
      if (k === 'ok') { const v = m.querySelector('#mT').value.trim(); if (!v) return toast('Le texte est vide'); c.t = cut60(v); c.n = m.querySelector('#mN').value.trim() || undefined; c.c = cons; }
      t.upd = Date.now(); saveMY(); close(); rerender();
    });
}

/* --- Ajout rapide d'une private joke --- */
function quickAdd() {
  let cons = 'Mimer';
  const opts = MY.map(t => `<option value="${t.id}">${esc(t.name)} (${plural(t.cards.length, 'carte')})</option>`).join('');
  modal(`<h2>Ajouter une private joke</h2>
    <textarea id="qT" placeholder="La tente qui s’envole&#10;(une par ligne pour en ajouter plusieurs)" aria-label="Private joke, une par ligne" style="min-height:96px"></textarea>
    <div class="seg" id="qC">${CONS_LIST.map(n => `<button data-m="c" data-v="${n}" aria-pressed="${n === cons}">${n}</button>`).join('')}</div>
    <p class="muted" id="qCd">${CONS.Mimer[2]}</p>
    <select id="qS" aria-label="Thème où la ranger">${opts}<option value="">Nouveau thème…</option></select>
    <input type="text" id="qN" maxlength="30" placeholder="Nom du nouveau thème" value="Nos private jokes" aria-label="Nom du nouveau thème" ${MY.length ? 'hidden' : ''}>
    <div class="row"><button class="btn ghost small" data-m="x">Fermer</button><button class="btn small" data-m="ok">Ajouter</button></div>`,
    (k, m, close, b) => {
      if (k === 'x') return close();
      if (k === 'c') { cons = b.dataset.v; m.querySelectorAll('#qC button').forEach(x => x.setAttribute('aria-pressed', x.dataset.v === cons)); m.querySelector('#qCd').textContent = CONS[cons][2]; return; }
      const lines = m.querySelector('#qT').value.split('\n').map(x => x.trim()).filter(Boolean);
      if (!lines.length) return toast('Écrivez votre private joke');
      let t = themeById(m.querySelector('#qS').value);
      if (!t) { t = {id: uid(), name: (m.querySelector('#qN').value.trim() || 'Nos private jokes').slice(0, 30), color: THEMEC[MY.length % THEMEC.length], cards: [], upd: Date.now()}; MY.unshift(t); SETUP.sel.push('my:' + t.id); saveSetup(); }
      const have = new Set(t.cards.map(c => norm(c.t))); let n = 0;
      for (const l of lines) { const v = cut60(l), kk = norm(v); if (kk && !have.has(kk)) { have.add(kk); t.cards.push({t: v, c: cons}); n++; } }
      t.upd = Date.now(); saveMY();
      m.querySelector('#qT').value = ''; m.querySelector('#qT').focus();
      toast(n ? `${plural(n, 'ajoutée', 'ajoutées')} à « ${t.name} » · vous pouvez continuer` : 'Déjà dans ce thème');
      const sel = m.querySelector('#qS'); if (!sel.querySelector(`option[value="${t.id}"]`)) { sel.insertAdjacentHTML('afterbegin', `<option value="${t.id}">${esc(t.name)}</option>`); } sel.value = t.id; m.querySelector('#qN').hidden = true;
    }).querySelector('#qS').addEventListener('change', e => { document.getElementById('qN').hidden = e.target.value !== ''; });
  if (!MY.length) document.getElementById('qS').value = '';
}

/* --- Partage par lien --- */
const b64u = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = s => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/')); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
async function pack(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  if ('CompressionStream' in window) {
    try { const buf = await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer(); return 'z' + b64u(new Uint8Array(buf)); } catch (e) {}
  }
  return 'j' + b64u(bytes);
}
async function unpack(s) {
  let bytes = unb64u(s.slice(1));
  if (s[0] === 'z') bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  const o = JSON.parse(new TextDecoder().decode(bytes));
  if (o && Array.isArray(o.all)) { const themes = o.all.slice(0, 200).map(unTheme).filter(t => t.cards.length); if (!themes.length) throw new Error('vide'); return {backup: 1, themes}; }
  return unTheme(o);
}
function unTheme(o) {
  if (!o || typeof o.n !== 'string' || !Array.isArray(o.c)) throw new Error('format');
  return {name: o.n.slice(0, 30), color: THEMEC.includes(o.co) ? o.co : THEMEC[0],
    cards: o.c.filter(x => Array.isArray(x) && typeof x[0] === 'string' && x[0].trim()).slice(0, 2000).map(x => ({t: x[0].trim().slice(0, 60), c: CONS_LIST[x[1]] || 'Mimer', n: typeof x[2] === 'string' && x[2] ? x[2].slice(0, 80) : undefined}))};
}
const appUrl = () => location.origin + location.pathname;
async function share(id) {
  const t = themeById(id); if (!t || !t.cards.length) return toast('Ce thème n’a pas encore de carte');
  const code = await pack({v: 1, ...packTheme(t)});
  const url = appUrl() + '#t=' + code;
  const text = `Mon thème « ${t.name} » pour La violetterie (${plural(t.cards.length, 'carte')}). Ouvrez le lien, ou collez-le dans l’appli : Private jokes › Coller un lien reçu.`;
  if (url.length > 30000) { downloadTheme(t, code); return; }
  if (navigator.share) { try { await navigator.share({title: 'La violetterie – ' + t.name, text, url}); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text + '\n' + url); toast('Lien copié : collez-le dans un message'); return; } catch (e) {}
  modal(`<h2>Lien du thème</h2><p class="muted">Copiez ce lien et envoyez-le à vos amis.</p><textarea readonly style="min-height:120px;font-size:13px">${esc(url)}</textarea><button class="btn small" data-m="x">Fermer</button>`, (k, m, close) => close());
}
function downloadTheme(t, code) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify({frontDePotes: 1, code})], {type: 'application/json'}));
  a.download = t.name.replace(/[^\w\- àâäéèêëîïôöùûüç]/gi, '') + '.frontdepotes.json'; a.click();
  toast('Thème trop gros pour un lien : il est enregistré dans un fichier à envoyer');
}
let incoming = null;
async function receive(code) {
  try { incoming = await unpack(code); show('receive'); }
  catch (e) { toast('Ce lien de thème est abîmé ou incomplet'); }
}
function importBox() {
  modal(`<h2>Coller un lien reçu</h2><p class="muted">Collez ici le lien d’un thème envoyé par un ami.</p>
    <textarea id="mL" placeholder="https://…#t=…" aria-label="Lien du thème" style="min-height:90px;font-size:14px"></textarea>
    <label class="link" style="text-decoration:none;text-align:center">ou choisir un fichier .json<input type="file" id="mF" accept=".json,application/json" hidden></label>
    <div class="row"><button class="btn ghost small" data-m="x">Annuler</button><button class="btn small" data-m="ok">Ouvrir</button></div>`,
    (k, m, close) => {
      if (k === 'x') return close();
      const v = m.querySelector('#mL').value, i = v.indexOf('#t=');
      if (i < 0) return toast('Ce texte ne contient pas de lien de thème');
      close(); receive(v.slice(i + 3).trim().split(/\s/)[0]);
    }).querySelector('#mF').addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      try { const o = JSON.parse(await f.text()); document.querySelector('.modal').remove(); receive(o.code); } catch (er) { toast('Fichier illisible'); }
    });
}
R.receive = () => {
  if (!incoming) return show('home');
  if (incoming.backup) return rcvBackup();
  const t = incoming, by = {}; t.cards.forEach(c => by[c.c] = (by[c.c] || 0) + 1);
  const same = MY.find(x => norm(x.name) === norm(t.name));
  const common = same ? t.cards.filter(c => same.cards.some(d => norm(d.t) === norm(c.t))).length : 0;
  const notInApp = isIOS && !standalone;
  $('receive').innerHTML = `<div class="scr">
    <p class="tag" style="font-size:15px;margin-top:8px">Thème reçu par lien</p>
    <div class="card" style="position:relative;padding:22px 20px;display:flex;flex-direction:column;gap:10px">
      ${blobSvg(t.color, {face: 'wink', dark: C.viod}, '', 'position:absolute;right:10px;top:-24px;width:84px;height:84px')}
      <h1 style="padding-right:80px">${esc(t.name)}</h1><p>${plural(t.cards.length, 'carte')}</p>
      <div class="chips">${CONS_LIST.filter(n => by[n]).map(n => `<span class="chip" style="background:${CONS[n][0]}">${n} ${by[n]}</span>`).join('')}</div>
      <div style="border-top:3px dashed ${C.viol};padding-top:10px;display:flex;flex-direction:column;gap:4px">${t.cards.slice(0, 4).map(c => `<span>${esc(c.t)}</span>`).join('')}${t.cards.length > 4 ? `<b style="color:${C.vio}">+ ${t.cards.length - 4} autres</b>` : ''}</div>
    </div>
    ${same ? `<div class="note">Vous avez déjà « ${esc(same.name)} » : ${plural(common, 'carte')} en commun. Les doublons seront ignorés.</div>` : ''}
    ${notInApp ? `<div class="note pink">${ICON.bang}<span>Vous avez installé La violetterie sur l’écran d’accueil ? Safari et l’appli ne partagent pas leurs thèmes : copiez ce lien, ouvrez l’appli, puis Private jokes › Coller un lien reçu.</span></div>` : ''}
    <div class="grow"></div>
    <div class="foot"><button class="btn" data-a="rcvNew">Ajouter comme nouveau thème</button>
      ${same ? `<button class="btn ghost" data-a="rcvMerge" data-id="${same.id}">Fusionner avec « ${esc(same.name)} »</button>`
        : MY.length ? `<div class="row"><select id="rSel" aria-label="Thème avec lequel fusionner" style="flex:1">${MY.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select><button class="btn ghost small" data-a="rcvMerge" style="flex:none">Fusionner</button></div>` : ''}
      <button class="link" data-a="rcvSkip">Ignorer</button></div></div>`;
};

function rcvBackup() {
  const th = incoming.themes, n = th.reduce((a, t) => a + t.cards.length, 0);
  $('receive').innerHTML = `<div class="scr">
    <p class="tag" style="font-size:15px;margin-top:8px">Sauvegarde reçue par lien</p>
    <div class="card" style="display:flex;flex-direction:column;gap:10px"><h1>${plural(th.length, 'thème')}</h1><p>${plural(n, 'carte')} en tout</p>
      <div class="list">${th.slice(0, 8).map(t => `<div class="li" style="padding:8px 12px">${blobSvg(t.color, {face: 'smile', dark: C.viod}, '', 'width:34px;height:34px;flex:none')}<div class="tx"><b>${esc(t.name)}</b><small>${plural(t.cards.length, 'carte')}${MY.some(x => norm(x.name) === norm(t.name)) ? ' · déjà présent, sera complété' : ''}</small></div></div>`).join('')}${th.length > 8 ? `<b style="color:${C.vio}">+ ${th.length - 8} autres</b>` : ''}</div></div>
    <div class="note">Rien n’est effacé : les thèmes que vous avez déjà sont complétés, sans doublons.</div>
    ${isIOS && !standalone ? `<div class="note pink">${ICON.bang}<span>Pour restaurer dans l’appli installée, copiez ce lien, ouvrez l’appli, puis Private jokes › Coller un lien reçu.</span></div>` : ''}
    <div class="grow"></div>
    <div class="foot"><button class="btn" data-a="rcvAll">Restaurer ${plural(th.length, 'thème')}</button><button class="link" data-a="rcvSkip">Ignorer</button></div></div>`;
}

/* --- Réglages --- */
R.settings = () => {
  $('settings').innerHTML = `<div class="scr">${head('Réglages', 'home')}
    <div class="card" style="display:flex;flex-direction:column;gap:8px">
      <div class="row" style="justify-content:space-between;font-weight:800"><span>Sensibilité de l’inclinaison</span><span style="color:${C.pinkt}" id="thrV">${S.thr}°</span></div>
      <input type="range" min="15" max="60" value="${S.thr}" data-in="thr" aria-label="Angle à atteindre pour valider ou passer">
      <div class="row muted" style="justify-content:space-between"><span>Très sensible</span><span>Geste appuyé</span></div>
      <button class="btn soft" data-a="go" data-s="test">Tester le geste</button>
    </div>
    <div class="card" style="padding:4px 16px">
      <div class="opt"><div><b>Son</b><span>Bips à chaque carte et en fin de manche</span></div>${sw('sound', S.sound, 'Son')}</div>
      <div class="opt"><div><b>Vibrations</b><span>Android seulement</span></div>${sw('vib', S.vib, 'Vibrations')}</div>
      <div class="opt"><div><b>Inverser haut et bas</b><span>Si « trouvé » et « passer » sont à l’envers</span></div>${sw('inv', S.inv, 'Inverser haut et bas')}</div>
      <div class="opt"><div><b>Secours tactile</b><span>Toucher à gauche pour passer, à droite pour valider</span></div>${sw('tap', S.tap, 'Secours tactile')}</div>
      <div class="opt"><div><b>Thèmes adultes</b><span>Affiche « Soirée adultes » dans les thèmes</span></div>${sw('adult', S.adult, 'Thèmes adultes')}</div>
    </div>
    <div class="note pink">${ICON.bang}<span>En mode silencieux, l’iPhone peut couper les sons du jeu. Activez la sonnerie avant de jouer.</span></div>
    ${S.banned.length ? `<button class="btn ghost small" data-a="unban">${S.banned.length > 1 ? 'Remettre les ' + S.banned.length + ' cartes retirées' : 'Remettre la carte retirée'}</button>` : ''}
    <button class="btn ghost small" data-a="backup">Sauvegarder mes private jokes</button>
    <button class="btn ghost small" data-a="forget">Oublier les cartes déjà vues (${SEEN.length})</button>
    <div class="grow"></div>
    <p class="muted" style="text-align:center">La violetterie · version ${VERSION}</p></div>`;
};
R.test = () => {
  $('test').innerHTML = `<div class="scr">${head('Tester le geste', 'settings', 28)}
    <p>Posez le téléphone sur le front en paysage, écran vers les autres, touchez « Calibrer », puis inclinez la tête.</p>
    <div class="gauge" id="gauge"><span style="left:14px">Trouvé</span><span style="right:14px">Passer</span><i id="needle"></i></div>
    <p class="ft" id="tState" style="font-size:30px;text-align:center">Neutre</p>
    <div class="score"><div><span>Angle</span><b id="tAng">0°</b></div><div><span>Trouvés</span><b id="tOk">0</b></div><div><span>Passés</span><b id="tSkip">0</b></div></div>
    <p class="muted" id="tDiag"></p>
    <div class="grow"></div>
    <div class="foot"><div class="row"><button class="btn ghost" data-a="sensors">Activer les capteurs</button><button class="btn" data-a="calib">Calibrer</button></div></div></div>`;
  st.nOk = st.nSkip = 0; requestAnimationFrame(drawTest);
};
function drawTest() {
  if (cur !== 'test') return;
  const p = Math.max(-90, Math.min(90, st.ang)), gg = $('gauge');
  $('needle').style.left = (50 + p / 90 * 50) + '%';
  gg.style.setProperty('--l', (50 - S.thr / 90 * 50) + '%'); gg.style.setProperty('--r', (50 + S.thr / 90 * 50) + '%');
  $('tAng').textContent = Math.round(st.ang) + '°'; $('tOk').textContent = st.nOk; $('tSkip').textContent = st.nSkip;
  $('tState').textContent = !st.armed ? (st.ang < 0 ? 'Trouvé !' : 'Passé') : 'Neutre';
  $('tDiag').textContent = st.events ? 'Capteur actif.' : 'Aucune donnée du capteur pour l’instant : touchez « Activer les capteurs ». Sur ordinateur : flèche bas = trouvé, flèche haut = passer.';
  requestAnimationFrame(drawTest);
}

/* --- Aide --- */
R.help = () => {
  const step = (n, t, d) => `<div class="li" style="align-items:flex-start;padding:14px"><span class="ft" style="flex:none;width:34px;height:34px;border-radius:99px;display:grid;place-items:center;background:${C.viol};color:${C.vio};font-size:18px">${n}</span><div class="tx"><b>${t}</b><span style="font-size:14px">${d}</span></div></div>`;
  $('help').innerHTML = `<div class="scr">${head('Comment jouer', 'home', 30)}
    <div class="list">
      ${step(1, 'Inscrivez les joueurs', 'Chacun pour soi, ou en équipes (2 à 6). L’appli désigne qui devine, chacun son tour.')}
      ${step(2, 'Le téléphone sur le front', 'Le devineur pose le téléphone sur son front, en paysage, écran vers les autres. Le compte à rebours part tout seul.')}
      ${step(3, 'Faites deviner', 'Respectez la contrainte de la carte : mimer, chanter, imiter, décrire ou compléter.')}
      ${step(4, 'Inclinez', 'Tête vers le bas : trouvé (+1). Tête vers le haut : passer. Revenez droit pour la carte suivante.')}
      ${step(5, 'Corrigez et comptez', 'À la fin de la manche, touchez une carte pour corriger une erreur du capteur, ou × pour retirer une carte nulle. 3 cartes trouvées d’affilée donnent 1 point bonus. Le plus de points gagne.')}
      ${step(6, 'Vos private jokes', 'Accueil › « + Ajouter une private joke » : tapez-la, choisissez mimer, chanter, imiter, décrire ou compléter, c’est tout.')}
    </div>
    <h2 style="margin-top:8px">Installer le jeu</h2>
    <div class="card" style="display:flex;flex-direction:column;gap:8px">
      <p><b>iPhone</b> : ouvrez cette page dans Safari, touchez le bouton Partager, puis « Sur l’écran d’accueil ». Lancez ensuite le jeu depuis son icône : plein écran, et il marche sans réseau.</p>
      <p><b>Android</b> : dans Chrome, menu ⋮ puis « Installer l’application » (ou « Ajouter à l’écran d’accueil »).</p>
    </div>
    <h2 style="margin-top:8px">Avant de jouer</h2>
    <div class="card" style="display:flex;flex-direction:column;gap:8px">
      <p><b>Verrouillez l’orientation</b> (Centre de contrôle, icône cadenas) : le jeu tourne l’affichage tout seul.</p>
      <p><b>Autorisez les mouvements</b> quand l’iPhone le demande, au premier « Démarrer la manche ».</p>
      <p><b>Montez le son</b> et désactivez le mode silencieux pour entendre les bips.</p>
      <p><b>Le geste ne marche pas bien ?</b> Réglages › Tester le geste, et ajustez la sensibilité.</p>
    </div>
    <div class="foot"><button class="btn" data-a="go" data-s="home">C’est compris</button></div></div>`;
};

/* =====================================================================
   ACTIONS
   ===================================================================== */
const A = {
  go: el => show(el.dataset.s),
  home: () => { G = null; saveG(); camOff(); PH = []; DB.clear(); show('home'); },
  install: async () => { if (!installEvt) return; installEvt.prompt(); try { await installEvt.userChoice; } catch (e) {} installEvt = null; rerender(); },
  resume: () => show(G.cur ? 'recap' : G.done ? 'end' : 'pass'),
  addteam: () => { const names = ['Les Zinzins', 'Les Pépites', 'Les Ninjas', 'Les Cactus']; SETUP.teams.push({name: names.find(n => !SETUP.teams.some(t => t.name === n)) || 'Équipe ' + (SETUP.teams.length + 1), players: []}); saveSetup(); rerender(); },
  delteam: el => { SETUP.teams.splice(+el.dataset.i, 1); saveSetup(); rerender(); },
  delp: el => { (el.dataset.i === 'solo' ? SETUP.players : SETUP.teams[+el.dataset.i].players).splice(+el.dataset.j, 1); saveSetup(); rerender(); },
  dur: el => { SETUP.dur = +el.dataset.v; saveSetup(); rerender(); },
  tours: el => { SETUP.tours = Math.max(1, Math.min(5, SETUP.tours + +el.dataset.v)); saveSetup(); rerender(); },
  level: el => { SETUP.level = +el.dataset.v; saveSetup(); rerender(); },
  cmode: el => { SETUP.consMode = el.dataset.v; saveSetup(); rerender(); },
  mode: el => { SETUP.mode = el.dataset.v; saveSetup(); rerender(); },
  ban: el => { const x = G.cur.res[+el.dataset.i]; x.ban = !x.ban; saveG(); rerender(); },
  unban: () => { S.banned = []; saveS(); toast('Toutes les cartes retirées reviennent dans le jeu'); rerender(); },
  quickAdd: () => quickAdd(),
  photo: el => photoBox(el.dataset.id),
  album: async () => { toast('Préparation de l’album…'); shareFiles([await planche()], 'La violetterie – album'); },
  clearPh: () => confirmBox(`Effacer les ${plural(PH.length, 'photo')} de la partie ?`, 'Effacer', () => { PH = []; DB.clear(); rerender(); }),
  nudgeOff: () => { LS.set('nudge', Date.now()); rerender(); },
  replay: () => { const ok = setupOk(); if (ok !== true) { toast(ok); return show('teams'); } if (!poolCounts().cl && !poolCounts().my) return show('themes'); startGame(); },
  backup: () => backup(),
  rcvAll: () => {
    let nt = 0, nc = 0;
    for (const t of incoming.themes) {
      let d = MY.find(x => norm(x.name) === norm(t.name));
      if (!d) { d = {id: uid(), name: t.name, color: t.color, cards: [], upd: Date.now()}; MY.push(d); nt++; }
      const have = new Set(d.cards.map(c => norm(c.t)));
      for (const c of t.cards) { const k = norm(c.t); if (!have.has(k)) { have.add(k); d.cards.push(c); nc++; } }
    }
    saveMY(); LS.set('bk', {at: Date.now(), n: nCards()}); toast(`Sauvegarde restaurée : ${plural(nt, 'thème ajouté', 'thèmes ajoutés')}, ${plural(nc, 'carte')}`); incoming = null; show('my');
  },
  toThemes: () => { const ok = setupOk(); if (ok !== true) return toast(ok); show('themes'); },
  sel: el => { const v = el.dataset.v, i = SETUP.sel.indexOf(v); i >= 0 ? SETUP.sel.splice(i, 1) : SETUP.sel.push(v); saveSetup(); rerender(); },
  startGame: () => { if (!G || G.done) { if (!poolCounts().cl && !poolCounts().my) return show('themes'); } startGame(); },
  startRound: () => startRound(),
  countdown: () => { unlock(); countdown(); },
  flip: el => { const x = G.cur.res[+el.dataset.i]; x.k = x.k === 'ok' ? 'skip' : 'ok'; saveG(); rerender(); },
  commit: () => commit(),
  newtheme: el => { const t = {id: uid(), name: 'Nouveau thème', color: THEMEC[MY.length % THEMEC.length], cards: [], upd: Date.now()}; MY.unshift(t); saveMY(); editId = t.id; editRet = el.dataset.ret || 'my'; editQ = ''; show('edit'); },
  edit: el => { editId = el.dataset.id; editRet = 'my'; editQ = ''; show('edit'); },
  editDone: () => {
    const t = themeById(editId);
    if (t && !t.cards.length && t.name === 'Nouveau thème') { MY = MY.filter(x => x !== t); saveMY(); }
    else if (t && !SETUP.sel.includes('my:' + t.id) && editRet === 'themes') { SETUP.sel.push('my:' + t.id); saveSetup(); }
    show(editRet);
  },
  tcolor: el => { themeById(editId).color = el.dataset.v; saveMY(); rerender(); },
  addCons: () => { editCons = CONS_LIST[(CONS_LIST.indexOf(editCons) + 1) % CONS_LIST.length]; const v = $('eAdd').value; rerender(); $('eAdd').value = v; },
  addCards: () => addCards(),
  cycle: el => { const c = themeById(editId).cards[+el.dataset.i]; c.c = CONS_LIST[(CONS_LIST.indexOf(c.c) + 1) % CONS_LIST.length]; saveMY(); rerender(); },
  editCard: el => editCard(+el.dataset.i),
  delTheme: () => { const t = themeById(editId); confirmBox(`Supprimer « ${esc(t.name)} » et ses ${plural(t.cards.length, 'carte')} ?`, 'Supprimer', () => { MY = MY.filter(x => x !== t); SETUP.sel = SETUP.sel.filter(v => v !== 'my:' + t.id); saveMY(); saveSetup(); show('my'); }); },
  share: el => share(el.dataset.id),
  import: () => importBox(),
  rcvNew: () => { const t = {id: uid(), name: incoming.name, color: incoming.color, cards: [], upd: Date.now(), from: 1}; const seen = new Set(); for (const c of incoming.cards) { const k = norm(c.t); if (!seen.has(k)) { seen.add(k); t.cards.push(c); } } MY.unshift(t); saveMY(); toast(`« ${t.name} » ajouté : ${plural(t.cards.length, 'carte')}`); incoming = null; show('my'); },
  rcvMerge: el => {
    const t = themeById(el.dataset.id || ($('rSel') && $('rSel').value)); if (!t) return;
    const have = new Set(t.cards.map(c => norm(c.t))); let n = 0;
    for (const c of incoming.cards) { const k = norm(c.t); if (!have.has(k)) { have.add(k); t.cards.push(c); n++; } }
    t.upd = Date.now(); saveMY(); toast(`${plural(n, 'carte ajoutée', 'cartes ajoutées')} à « ${t.name} »`); incoming = null; show('my');
  },
  rcvSkip: () => { incoming = null; show('home'); },
  forget: () => { SEEN = []; LS.set('seen', SEEN); toast('Historique effacé : toutes les cartes redeviennent nouvelles'); rerender(); },
  sensors: async () => { unlock(); const r = await sensors(); toast(r === 'ok' ? 'Capteurs activés' : 'Accès aux mouvements refusé'); },
  calib: () => { unlock(); st.ref = st.raw; st.armed = true; SFX.count(); }
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
  if (A[el.dataset.a]) { e.preventDefault(); A[el.dataset.a](el, e); }
});
document.addEventListener('submit', e => {
  const f = e.target; if (f.dataset.f !== 'addp') return; e.preventDefault();
  const inp = f.querySelector('input'), name = inp.value.trim(); if (!name) return;
  const list = f.dataset.i === 'solo' ? SETUP.players : SETUP.teams[+f.dataset.i].players;
  if ((f.dataset.i === 'solo' ? [SETUP.players] : SETUP.teams.map(x => x.players)).some(l => l.some(p => norm(p) === norm(name)))) return toast(`${name} est déjà inscrit`);
  list.push(name.slice(0, 20)); saveSetup(); rerender();
  const again = document.querySelector(`form[data-i="${f.dataset.i}"] input`); if (again) again.focus();
});
document.addEventListener('input', e => {
  const el = e.target, k = el.dataset && el.dataset.in; if (!k) return;
  if (k === 'tname') { SETUP.teams[+el.dataset.i].name = el.value; saveSetup(); }
  else if (['penalty', 'final', 'gold', 'streak', 'photos'].includes(k)) { SETUP[k] = el.checked; saveSetup(); if (k === 'final') rerender(); }
  else if (k === 'mix') { SETUP.mix = +el.value; $('mixV').textContent = SETUP.mix + ' %'; saveSetup(); }
  else if (k === 'thr') { S.thr = +el.value; $('thrV').textContent = S.thr + '°'; saveS(); }
  else if (['sound', 'vib', 'inv', 'tap', 'adult'].includes(k)) { S[k] = el.checked; saveS(); if (k === 'sound' && el.checked) { unlock(); SFX.ok(); } }
  else if (k === 'tname2') { const t = themeById(editId); t.name = el.value.trim() || 'Sans nom'; saveMY(); }
  else if (k === 'q') { editQ = el.value; const pos = el.selectionStart; rerender(); const q = $('eQ'); if (q) { q.focus(); q.setSelectionRange(pos, pos); } }
});

/* ---------- démarrage ---------- */
history.replaceState({s: 'home'}, '');
const h = location.hash;
if (h.startsWith('#t=')) { history.replaceState({s: 'home'}, '', location.pathname); show('home', false); receive(h.slice(3)); }
else show('home', false);
addEventListener('hashchange', () => { const x = location.hash; if (x.startsWith('#t=')) { history.replaceState({s: cur}, '', location.pathname); if (!RD) receive(x.slice(3)); } });
if (G && G.photos !== undefined) DB.all().then(a => { PH = a.filter(x => x.g === G.id).sort((x, y) => x.at - y.at); if (PH.length && ['recap', 'end'].includes(cur)) rerender(); });
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
window.__fdp = {st, get PH() { return PH; }, get G() { return G; }, get RD() { return RD; }, fire, onMotion, A}; // pour les tests
})();
