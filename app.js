'use strict';
/* =====================================================================
   Carnet digestif : suivi quotidien du SII.
   Tout reste sur l'appareil. Les données sont stockées chiffrées
   (AES-GCM 256, clé dérivée du code PIN par PBKDF2). Aucun appel réseau.
   ===================================================================== */
{
/* ---------- 1. Références ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const icon = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

// Icônes maison, en complément de Lucide
const face = mouth => `<circle cx="12" cy="12" r="10"/><path d="M9 9.5h.01M15 9.5h.01"/><path d="${mouth}"/>`;
const ICONS = {
  ...LUCIDE,
  bloat: '<circle cx="12" cy="12" r="4.500"/><path d="M16 3h5v5M21 3l-4 4M8 3H3v5M3 3l4 4M16 21h5v-5M21 21l-4-4M8 21H3v-5M3 21l4-4"/>',
  nausea: face('M7.500 15.500c1-1.500 2-1.500 3 0s2 1.500 3 0 2-1.500 3 0'),
  p0: face('M8 14c1 1.800 7 1.800 8 0'),
  p1: face('M8.500 15h7'),
  p2: face('M8.500 16c1-1.200 6-1.200 7 0'),
  p3: face('M8 17c1-2.600 7-2.600 8 0'),
  p4: '<circle cx="12" cy="12" r="10"/><path d="m7.500 8 2.500 1.500L7.500 11M16.500 8 14 9.500l2.500 1.500"/><path d="M8 17.500c1-3.500 7-3.500 8 0z"/>',
};

// Échelle de Bristol : dessins 72 × 44. --cut est la couleur des fissures.
const cut = d => `<path d="${d}" fill="none" stroke="var(--cut,#fff)" stroke-width="2.200" stroke-linecap="round"/>`;
const BRISTOL = [null,
  ['Billes dures', '<circle cx="16" cy="15" r="7"/><circle cx="35" cy="11" r="6"/><circle cx="54" cy="16" r="7.500"/><circle cx="25" cy="32" r="7"/><circle cx="43" cy="31" r="6.500"/><circle cx="60" cy="35" r="5"/>'],
  ['Grumeleuse', '<circle cx="15" cy="23" r="9"/><circle cx="26" cy="18" r="9"/><circle cx="29" cy="28" r="9"/><circle cx="41" cy="18" r="9.500"/><circle cx="44" cy="28" r="9"/><circle cx="57" cy="22" r="9.500"/>' + cut('M21 25c2-1 3-3 3-5M34 25c2-1 3-3 3-5M49 25c2-1 2-3 2-5')],
  ['Craquelée', '<rect x="6" y="12" width="60" height="20" rx="10"/>' + cut('m18 13 3 5-2 4M32 31l-2-5 3-4M44 13l2 5-2 4M55 31l-2-6')],
  ['Lisse et moulée', '<path d="M12 30c10-16 20 2 30-8 5-5 11-8 18-5" fill="none" stroke="currentColor" stroke-width="15" stroke-linecap="round"/>'],
  ['Morceaux mous', '<path d="M8 17c0-7 14-9 17-3s-3 11-9 11-8-3-8-8ZM32 11c4-6 17-4 17 3s-8 8-13 6-6-6-4-9ZM21 33c1-6 14-8 18-3s-2 10-9 10-10-3-9-7ZM48 29c3-5 16-5 17 2s-8 9-13 7-6-6-4-9Z"/>'],
  ['Pâteuse', '<path d="M10 35c-6-2-5-9 0-10-3-6 4-10 9-8 1-8 13-10 17-4 5-5 14-2 14 4 6-2 11 3 9 8 6 0 8 8 2 10-4 4-9 1-12 2-4 4-10 3-13 0-4 4-10 3-13 0-5 2-10 1-13-2Z"/>' + cut('M24 25c3 2 6 1 8-1M42 27c2 1 5 1 7-1')],
  ['Liquide', '<ellipse cx="36" cy="32" rx="30" ry="8"/><path d="M24 5c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11ZM46 2c3 4 5 7 5 9.500a5 5 0 0 1-10 0C41 9 43 6 46 2Z"/>' + cut('M20 32c4 2 9 3 14 3')],
];
const bristol = n => `<svg viewBox="0 0 72 44" fill="currentColor" aria-hidden="true">${BRISTOL[n][1]}</svg>`;

const COLORS = {
  clair: ['Marron clair', '#b07a45'], fonce: ['Marron foncé', '#5e3517'], jaune: ['Jaune', '#d3a012'],
  vert: ['Vert', '#5f7a2e'], noir: ['Noir', '#1d1a19'], rouge: ['Rougeâtre', '#a8322a'],
};
const PAIN = ['Aucune', 'Légère', 'Modérée', 'Forte', 'Sévère'];
const SYMPTOMS = {
  ballonnements: ['Ballonnements', 'bloat'], gaz: ['Gaz', 'wind'], crampes: ['Crampes', 'zap'], urgence: ['Urgence', 'timer'],
  incomplete: ['Évacuation incomplète', 'half'], nausees: ['Nausées', 'nausea'], fatigue: ['Fatigue', 'battery'], stress: ['Stress', 'brain'],
};
const NOTE_MAX = 300, PIN_MIN = 4, PIN_MAX = 12;

/* ---------- 2. Dates (toujours en heure locale) ---------- */
const p2 = n => String(n).padStart(2, '0');
const keyOf = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const toDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => keyOf(new Date());
const shift = (k, n) => { const d = toDate(k); d.setDate(d.getDate() + n); return keyOf(d); };
const fmt = (d, o) => new Intl.DateTimeFormat('fr-FR', o).format(d);

/* ---------- 3. Chiffrement ---------- */
const VAULT = 'carnet.vault', TRIES = 'carnet.tries', ITER = 600000;
const b64 = buf => { let s = ''; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

// Code PIN + sel aléatoire -> clé AES non exportable
async function derive(pin, salt, iter) {
  const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(salt), iterations: iter }, raw,
    { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
// Un nouvel IV à chaque enregistrement (obligatoire avec AES-GCM)
async function seal(text, s) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, s.key, new TextEncoder().encode(text));
  return { v: 1, kdf: 'PBKDF2-SHA256', iter: s.iter, salt: s.salt, iv: b64(iv), data: b64(data) };
}
// Échoue si le code est faux ou si les données ont été altérées
async function open(vault, key) {
  const buf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(vault.iv) }, key, unb64(vault.data));
  return JSON.parse(new TextDecoder().decode(buf));
}
async function newSession(pin) {
  const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
  return { salt, iter: ITER, key: await derive(pin, salt, ITER) };
}
const validVault = v => !!v && typeof v === 'object' && [v.salt, v.iv, v.data].every(x => typeof x === 'string')
  && Number.isInteger(v.iter) && v.iter >= 1000 && v.iter <= 5000000;

const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { localStorage.setItem(k, JSON.stringify(v)); },
  del(k) { try { localStorage.removeItem(k); } catch { /* stockage indisponible */ } },
};

/* ---------- 4. État et sauvegarde automatique ---------- */
let db = null;        // { v, days: { 'AAAA-MM-JJ': jour }, backup: 'AAAA-MM-JJ' | null }
let session = null;   // { key, salt, iter } ; effacé au verrouillage
let view = 'cal', date = today(), month = today().slice(0, 7), stoolId = null;
let queue = Promise.resolve(), noteTimer = 0, hiddenAt = 0;

const emptyDay = () => ({ stools: [], during: null, outside: null, sym: [], note: '' });
const dayOf = k => db.days[k] || emptyDay();
const isEmpty = d => !d.stools.length && d.during === null && d.outside === null && !d.sym.length && !d.note;
const hasBlood = d => d.stools.some(s => s.blood);
const hasPain = d => d.during > 0 || d.outside > 0 || d.sym.length > 0;

// Les enregistrements se suivent dans une file : le dernier état gagne toujours
function save(message = 'Enregistré', undo) {
  clearTimeout(noteTimer); noteTimer = 0;
  const text = JSON.stringify(db), s = session;
  queue = queue.then(async () => {
    store.set(VAULT, await seal(text, s));
    if (message) toast(message, undo);
  }).catch(() => toast('Échec de l’enregistrement'));
  return queue;
}
// Modifie un jour, puis enregistre. Une journée vidée disparaît du calendrier.
function edit(change, message, undo) {
  const d = db.days[date] || (db.days[date] = emptyDay());
  change(d);
  if (isEmpty(d)) delete db.days[date];
  return save(message, undo);
}

// N'accepte d'un fichier importé que des valeurs connues
function clean(raw) {
  const out = { v: 1, days: {}, backup: null };
  const level = x => Number.isInteger(x) && x >= 0 && x <= 4 ? x : null;
  for (const [k, d] of Object.entries(raw && raw.days || {})) {
    if (!/^\d{4}-\d\d-\d\d$/.test(k) || keyOf(toDate(k)) !== k || !d || typeof d !== 'object') continue;
    const day = {
      stools: (Array.isArray(d.stools) ? d.stools : []).filter(s => s && typeof s === 'object').map(s => ({
        id: /^[\w-]{1,40}$/.test(s.id) ? s.id : newId(),
        time: /^([01]\d|2[0-3]):[0-5]\d$/.test(s.time) ? s.time : '',
        type: Number.isInteger(s.type) && s.type >= 1 && s.type <= 7 ? s.type : null,
        color: Object.hasOwn(COLORS, s.color) ? s.color : null,
        blood: s.blood === true, mucus: s.mucus === true, strain: s.strain === true,
      })),
      during: level(d.during), outside: level(d.outside),
      sym: Object.keys(SYMPTOMS).filter(x => Array.isArray(d.sym) && d.sym.includes(x)),
      note: typeof d.note === 'string' ? d.note.slice(0, NOTE_MAX) : '',
    };
    if (!isEmpty(day)) out.days[k] = day;
  }
  if (raw && /^\d{4}-\d\d-\d\d$/.test(raw.backup)) out.backup = raw.backup;
  return out;
}
const newId = () => b64(crypto.getRandomValues(new Uint8Array(9))).replace(/\+/g, '-').replace(/\//g, '_');

/* ---------- 5. Notification et boîte de dialogue ---------- */
let toastTimer = 0;
function toast(text, undo) {
  const t = $('toast');
  t.innerHTML = undo ? `${esc(text)}<button>Annuler</button>` : `${/^(Échec|Import imp)/.test(text) ? icon('alert') : icon('check')}${esc(text)}`;
  if (undo) t.querySelector('button').onclick = () => { hideToast(); undo(); };
  hideToast();                       // repasse au premier plan, même sur une fenêtre
  if (t.showPopover) t.showPopover();
  toastTimer = setTimeout(hideToast, undo ? 6000 : 1400);
}
function hideToast() { clearTimeout(toastTimer); const t = $('toast'); if (t.matches(':popover-open')) t.hidePopover(); }

// buttons : [libellé, valeur, classe]. Fermer la fenêtre renvoie null.
function ask(title, text, buttons, extra = '') {
  const d = $('ask');
  d.innerHTML = `<h2>${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ''}${extra}<div class="foot">${
    buttons.map(([l, v, c = ''], i) => `<button class="btn ${c}" data-i="${i}">${esc(l)}</button>`).join('')}</div>`;
  d.setAttribute('aria-label', title);
  return new Promise(done => {
    let value = null;
    d.onclick = e => {
      if (e.target === d) return d.close();
      const b = e.target.closest('[data-i]');
      if (b) { value = buttons[b.dataset.i][1]; d.close(); }
    };
    d.onclose = () => done(value);
    d.showModal();
  });
}

/* ---------- 6. Écran du code PIN ---------- */
let pin = '', pinReq = null;
$('pad').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-k="${n}">${n}</button>`).join('')
  + `<button class="del" data-k="del" aria-label="Effacer">${icon('back')}</button><button data-k="0">0</button>`
  + `<button class="ok" data-k="ok" aria-label="Valider">${icon('check')}</button>`;

// Demande un code. check(code) renvoie un message d'erreur, ou rien si le code convient.
function askPin({ title, sub = '', check, cancel = false, forgot = false }) {
  $('pinTitle').textContent = title; $('pinSub').textContent = sub; $('pinErr').textContent = '';
  $('pinCancel').hidden = !cancel; $('pinForgot').hidden = !forgot;
  $('lock').hidden = false; $('app').inert = true;
  pin = ''; drawPin();
  return new Promise(done => { pinReq = { check, done, busy: false }; });
}
function endPin(value) { const r = pinReq; pinReq = null; pin = ''; drawPin(); if (r) r.done(value); }
function closeLock() { $('lock').hidden = true; $('app').inert = false; $('app').hidden = false; }
function drawPin() {
  $('pinDots').innerHTML = Array.from({ length: Math.max(PIN_MIN, pin.length) }, (_, i) => `<i class="${i < pin.length ? 'on' : ''}"></i>`).join('');
  $('pinDots').setAttribute('aria-label', `${pin.length} chiffre(s) saisi(s)`);
  $('pad').querySelector('.ok').disabled = pin.length < PIN_MIN;
}
async function pinKey(k) {
  if (!pinReq || pinReq.busy) return;
  if (k === 'del') pin = pin.slice(0, -1);
  else if (k === 'ok') {
    if (pin.length < PIN_MIN) return;
    const req = pinReq, code = pin;
    req.busy = true; $('lock').classList.add('busy');
    let err;
    try { err = req.check && await req.check(code); } catch { err = 'Erreur, réessayez'; }
    $('lock').classList.remove('busy'); req.busy = false;
    if (pinReq !== req) return;
    if (!err) return endPin(code);
    pin = ''; $('pinErr').textContent = err;
    $('lock').classList.add('no'); setTimeout(() => $('lock').classList.remove('no'), 350);
  } else if (pin.length < PIN_MAX) { pin += k; $('pinErr').textContent = ''; }
  drawPin();
}
$('pad').onclick = e => { const b = e.target.closest('[data-k]'); if (b) pinKey(b.dataset.k); };
$('pinCancel').onclick = () => { if (pinReq && !pinReq.busy) endPin(null); };
addEventListener('keydown', e => {
  if ($('lock').hidden || $('ask').open || e.ctrlKey || e.metaKey) return;
  if (/^\d$/.test(e.key)) pinKey(e.key);
  else if (e.key === 'Backspace') pinKey('del');
  else if (e.key === 'Enter' && !e.target.closest('button')) pinKey('ok');
});

// Choix d'un nouveau code, saisi deux fois
async function choosePin(title, sub, cancel) {
  for (;;) {
    const a = await askPin({ title, sub, cancel });
    if (a === null) return null;
    const b = await askPin({ title: 'Confirmez le code', sub: 'Saisissez-le à nouveau', cancel: true, check: c => c === a ? '' : 'Codes différents' });
    if (b !== null) return b;        // « Annuler » ramène à la première saisie
  }
}
// Ouvre le coffre avec un code. Après 5 erreurs, l'attente double à chaque essai.
async function tryUnlock(code) {
  const t = store.get(TRIES) || { n: 0, until: 0 };
  const wait = Math.ceil((t.until - Date.now()) / 1000);
  if (wait > 0) return `Réessayez dans ${wait} s`;
  const vault = store.get(VAULT);
  if (!validVault(vault)) return 'Données illisibles';
  const key = await derive(code, vault.salt, vault.iter);
  try {
    const data = await open(vault, key);
    db = clean(data); session = { key, salt: vault.salt, iter: vault.iter };
    store.del(TRIES);
  } catch {
    t.n++; if (t.n >= 5) t.until = Date.now() + Math.min(3600, 30 * 2 ** (t.n - 5)) * 1000;
    try { store.set(TRIES, t); } catch { /* sans gravité */ }
    return 'Code incorrect';
  }
}
$('pinForgot').onclick = async () => {
  if (await confirmWipe('Code oublié ?', 'Sans le code, vos données sont illisibles. Seule solution : tout effacer, puis importer une sauvegarde.')) location.reload();
};
async function confirmWipe(title, text) {
  if (!await ask(title, text, [['Tout effacer', true, 'line bad'], ['Garder mes données', null]])) return false;
  if (!await ask('Effacer définitivement ?', 'Cette action est irréversible.', [['Garder mes données', null], ['Oui, effacer', true, 'bad']])) return false;
  await queue; store.del(VAULT); store.del(TRIES);
  return true;
}

// Verrouille : les données en clair quittent la mémoire et l'écran
async function lock() {
  if (!db) return;
  if (noteTimer) save('');
  db = session = null;
  for (const d of [$('sheet'), $('ask')]) if (d.open) d.close();
  hideToast(); $('view').innerHTML = ''; $('app').hidden = true;
  await queue; start();
}

/* ---------- 7. Vues ---------- */
const NAV = [['cal', 'Calendrier', 'cal'], ['day', 'Saisie du jour', 'pen'], ['set', 'Réglages', 'gear']];
function backupDue() {
  const keys = Object.keys(db.days).sort();
  return keys.length > 0 && shift(db.backup || keys[0], 14) <= today();
}
function render(top = true) {
  if (!db) return;
  $('nav').innerHTML = NAV.map(([v, l, i]) => `<button data-nav="${v}" class="${v === 'set' && backupDue() ? 'due' : ''}" ${
    v === view && (v !== 'day' || date === today()) ? 'aria-current="page"' : ''}>${icon(i)}${l}</button>`).join('');
  $('view').innerHTML = { cal: calView, day: dayView, set: setView }[view]();
  if (top) $('view').scrollTop = 0;
}
function go(v) {
  if (noteTimer) save('');
  if (v !== 'cal') guard();
  view = v; render();
}

function calView() {
  const [y, m] = month.split('-').map(Number), first = new Date(y, m - 1, 1), now = today();
  const count = new Date(y, m, 0).getDate(), lead = (first.getDay() + 6) % 7;   // semaine du lundi au dimanche
  const sum = { stools: 0, pain: 0, blood: 0, note: 0 };
  let cells = '<span></span>'.repeat(lead);
  for (let n = 1; n <= count; n++) {
    const k = `${month}-${p2(n)}`, d = db.days[k];
    let dots = '', label = fmt(toDate(k), { weekday: 'long', day: 'numeric', month: 'long' });
    if (d) {
      const s = d.stools.length;
      if (s) { sum.stools += s; dots += '<span class="dot stool"></span>'; label += `, ${s} selle${s > 1 ? 's' : ''}`; }
      if (hasPain(d)) { sum.pain++; dots += '<span class="dot pain"></span>'; label += ', symptômes'; }
      if (d.note) { sum.note++; dots += '<span class="dot note"></span>'; label += ', note'; }
      if (hasBlood(d)) { sum.blood++; label += ', sang'; }
    }
    cells += `<button class="day ${d ? 'has' : ''} ${k === now ? 'now' : ''}" data-day="${k}" aria-label="${label}" ${k > now ? 'disabled' : ''}><b>${n}</b><i>${dots}</i>${d && hasBlood(d) ? icon('drop') : ''}</button>`;
  }
  const tile = (c, n, l, i) => `<div class="${c}"><strong>${i || '<span class="dot"></span>'}${n}</strong>${l}</div>`;
  return `<header class="top"><div class="bar">
      <button class="round" data-month="-1" aria-label="Mois précédent">${icon('left')}</button>
      <div class="month"><h1>${fmt(first, { month: 'long' })}</h1><p>${y}</p></div>
      <button class="round" data-month="1" aria-label="Mois suivant" ${month >= now.slice(0, 7) ? 'disabled' : ''}>${icon('right')}</button></div>
      <div class="week" aria-hidden="true">${['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map(x => `<span>${x}</span>`).join('')}</div></header>
    <div class="days">${cells}</div>
    <div class="sum">${tile('stool', sum.stools, sum.stools > 1 ? 'Selles' : 'Selle')}${tile('pain', sum.pain, 'Jours avec symptômes')}${
      tile('note', sum.note, sum.note > 1 ? 'Notes' : 'Note')}${tile('blood', sum.blood, 'Jours avec sang', icon('drop'))}</div>
    <div class="pad"><button class="btn" data-today>${month === now.slice(0, 7) ? icon('plus') + 'Saisir aujourd’hui' : icon('cal') + 'Aujourd’hui'}</button></div>`;
}

function dayView() {
  const d = dayOf(date), now = today();
  const rel = date === now ? 'Aujourd’hui' : date === shift(now, -1) ? 'Hier' : toDate(date).getFullYear();
  const scale = (f, title) => `<h3 id="h-${f}">${title}</h3><div class="scale" role="group" aria-labelledby="h-${f}">${
    PAIN.map((l, n) => `<button class="pick" data-pain="${f}" data-n="${n}" aria-pressed="${d[f] === n}"><span class="disc" style="--k:${n}">${icon('p' + n)}</span>${l}</button>`).join('')}</div>`;
  return `<header class="top"><div class="bar">
      <button class="round" data-shift="-1" aria-label="Jour précédent">${icon('left')}</button>
      <div class="month"><h1>${fmt(toDate(date), { weekday: 'long', day: 'numeric', month: 'long' })}</h1><p>${rel}</p></div>
      <button class="round" data-shift="1" aria-label="Jour suivant" ${date >= now ? 'disabled' : ''}>${icon('right')}</button></div></header>
    <section class="sec stool" id="stools">${stoolSection(d)}</section>
    <section class="sec pain"><div class="head">${icon('pulse')}<h2>Douleur au ventre</h2></div>${scale('during', 'Pendant les selles')}${scale('outside', 'Hors selles')}</section>
    <section class="sec symp"><div class="head">${icon('steth')}<h2>Symptômes</h2></div><div class="tiles">${
      Object.entries(SYMPTOMS).map(([k, [l, i]]) => `<button class="pick" data-sym="${k}" aria-pressed="${d.sym.includes(k)}"><span class="disc">${icon(i)}</span>${l}</button>`).join('')}</div></section>
    <section class="sec note"><div class="head">${icon('meal')}<h2><label for="noteText">Repas et notes</label></h2><span class="n" id="noteCount">${d.note.length} / ${NOTE_MAX}</span></div>
      <textarea id="noteText" maxlength="${NOTE_MAX}" placeholder="Café, lactose, repas épicé…">${esc(d.note)}</textarea></section>
    <div class="pad"><button class="btn line bad" data-wipe-day ${isEmpty(d) ? 'hidden' : ''}>${icon('trash')}Effacer la journée</button></div>`;
}
function stoolSection(d) {
  const n = d.stools.length;
  const rows = [...d.stools].sort((a, b) => (a.time || '99').localeCompare(b.time || '99')).map(s => {
    const name = s.type ? BRISTOL[s.type][0] : 'Sans type', c = s.color && COLORS[s.color];
    return `<li><span class="pic" ${c ? `style="color:${c[1]};--cut:#f1e4d6"` : 'style="--cut:#f1e4d6"'}>${s.type ? bristol(s.type) : '?'}</span>
      <span class="txt"><b>${s.type ? s.type + ' · ' : ''}${name}</b><span>${s.time ? s.time.replace(':', ' h ') : ''}${c ? `<em style="font-style:normal">${c[0]}</em>` : ''}${
        s.blood ? `<span aria-label="Sang">${icon('drop', 'red')}</span>` : ''}${s.mucus ? `<span aria-label="Glaires">${icon('drops')}</span>` : ''}${s.strain ? `<span aria-label="Effort">${icon('arm')}</span>` : ''}</span></span>
      <button class="act" data-edit="${s.id}" aria-label="Modifier : ${name}">${icon('edit')}</button><button class="act" data-del="${s.id}" aria-label="Supprimer : ${name}">${icon('trash')}</button></li>`;
  }).join('');
  return `<div class="head">${bristol(4)}<h2>Selles</h2><span class="n">${n ? n + ' fois' : 'Aucune'}</span></div>${
    rows ? `<ul class="list">${rows}</ul>` : ''}<button class="btn" data-add>${icon('plus')}Ajouter une selle</button>`;
}
// Après un choix : rafraîchit le strict nécessaire, sans perdre le focus
function refreshDay() {
  if (view !== 'day') return render(false);
  const d = dayOf(date);
  $('stools').innerHTML = stoolSection(d);
  $('view').querySelector('[data-wipe-day]').hidden = isEmpty(d);
}

function setView() {
  const n = Object.keys(db.days).length;
  const last = db.backup ? 'Dernière : ' + fmt(toDate(db.backup), { day: 'numeric', month: 'long', year: 'numeric' }) : 'Aucune sauvegarde';
  const item = (a, i, t, s, c = '') => `<button class="item ${c}" data-set="${a}">${icon(i)}<span>${t}<small>${s}</small></span></button>`;
  return `<header class="top"><h1>Réglages</h1><p style="margin-top:6px">${n} jour${n > 1 ? 's' : ''} enregistré${n > 1 ? 's' : ''} sur cet appareil</p></header>
    <div class="set">${item('export', 'down', 'Exporter', last)}${item('import', 'up', 'Importer', 'Fichier JSON')}${
      item('pin', 'key', 'Changer le code', '4 à 12 chiffres')}${item('lock', 'lock', 'Verrouiller', 'Automatique après 2 min en arrière-plan')}${
      item('reset', 'trash', 'Tout effacer', 'Données et code', 'bad')}</div>`;
}

/* ---------- 8. Fiche d'une selle ---------- */
const blank = () => ({ id: null, time: '', type: null, color: null, blood: false, mucus: false, strain: false });
const current = () => dayOf(date).stools.find(s => s.id === stoolId) || blank();

function openStool(id) {
  stoolId = id; guard();
  const s = current(), press = (a, v, on, html, c = '') => `<button class="${c}" data-f="${a}" data-v="${v}" aria-pressed="${on}">${html}</button>`;
  $('sheet').innerHTML = `<div class="bar"><h2 tabindex="-1" autofocus>${id ? 'Modifier' : 'Nouvelle selle'}</h2>
      <label>${icon('clock')}<input type="time" id="stoolTime" aria-label="Heure" value="${s.time}"></label></div>
    <div class="in">
      <h3>Consistance</h3><div class="bristol" role="group" aria-label="Échelle de Bristol">${[1, 2, 3, 4, 5, 6, 7].map(n => press('type', n, s.type === n, `${bristol(n)}<b>${n}</b>${BRISTOL[n][0]}`)).join('')}</div>
      <h3>Couleur</h3><div class="cols" role="group" aria-label="Couleur">${Object.entries(COLORS).map(([k, [l, c]]) => press('color', k, s.color === k, `<i style="background:${c}">${icon('check')}</i>${l}`)).join('')}</div>
      <h3>Sang</h3><div class="two" role="group" aria-label="Présence de sang">${press('blood', 'no', !s.blood, 'Non')}${press('blood', 'yes', s.blood, icon('drop') + 'Oui', 'yes')}</div>
      <div class="warn" id="stoolWarn" role="status"></div>
      <h3>Détails</h3><div class="two">${press('mucus', '', s.mucus, icon('drops') + 'Glaires')}${press('strain', '', s.strain, icon('arm') + 'Effort')}</div>
      <div class="foot"><button class="btn" data-close>Terminé</button><button class="btn line bad" data-remove>${icon('trash')}Supprimer</button></div>
    </div>`;
  drawStool();
  $('sheet').showModal(); $('sheet').scrollTop = 0;
}
// Le premier choix crée l'entrée, les suivants la complètent : tout est enregistré aussitôt
function patchStool(patch) {
  edit(d => {
    let s = d.stools.find(x => x.id === stoolId);
    if (!s) {
      const n = new Date();
      s = { ...blank(), id: newId(), time: date === today() ? `${p2(n.getHours())}:${p2(n.getMinutes())}` : '' };
      stoolId = s.id; d.stools.push(s);
    }
    Object.assign(s, patch);
  });
  drawStool(); refreshDay();
}
function drawStool() {
  const s = current();
  for (const b of $('sheet').querySelectorAll('[data-f]')) {
    const { f, v } = b.dataset;
    b.setAttribute('aria-pressed', f === 'type' ? s.type === +v : f === 'color' ? s.color === v : f === 'blood' ? s.blood === (v === 'yes') : s[f]);
  }
  if (document.activeElement !== $('stoolTime')) $('stoolTime').value = s.time;
  const w = $('stoolWarn'), text = s.blood ? 'Sang : parlez-en à votre médecin. Abondant ou malaise : appelez le 15.'
    : s.color === 'noir' || s.color === 'rouge' ? 'Couleur inhabituelle sans aliment ni fer en cause : avis médical rapide.' : '';
  w.hidden = !text; w.innerHTML = text && icon('alert') + `<span>${text}</span>`;
  $('sheet').querySelector('[data-remove]').hidden = !s.id;
}
function removeStool(id) {
  const k = date, s = dayOf(k).stools.find(x => x.id === id);
  if (!s) return;
  edit(d => { d.stools = d.stools.filter(x => x.id !== id); }, 'Supprimée', () => {
    if (!db) return;
    (db.days[k] || (db.days[k] = emptyDay())).stools.push(s);
    save('Rétablie'); if (view === 'day' && date === k) refreshDay(); else render(false);
  });
  refreshDay();
}
$('sheet').onclick = e => {
  if (e.target === $('sheet') || e.target.closest('[data-close]')) return $('sheet').close();
  if (e.target.closest('[data-remove]')) { $('sheet').close(); return removeStool(stoolId); }
  const b = e.target.closest('[data-f]'); if (!b) return;
  const { f, v } = b.dataset, s = current();
  if (f === 'type') patchStool({ type: s.type === +v ? null : +v });
  else if (f === 'color') patchStool({ color: s.color === v ? null : v });
  else if (f === 'blood') { if (s.blood !== (v === 'yes')) patchStool({ blood: v === 'yes' }); }
  else patchStool({ [f]: !s[f] });
};
$('sheet').addEventListener('change', e => { if (e.target.id === 'stoolTime') patchStool({ time: e.target.value }); });

/* ---------- 9. Actions ---------- */
$('nav').onclick = e => {
  const b = e.target.closest('[data-nav]'); if (!b) return;
  if (b.dataset.nav === 'day') date = today();
  go(b.dataset.nav);
};
function moveMonth(n) {
  const [y, m] = month.split('-').map(Number), k = keyOf(new Date(y, m - 1 + n, 1)).slice(0, 7);
  if (k <= today().slice(0, 7)) { month = k; render(); }
}
$('view').onclick = async e => {
  const b = e.target.closest('button'); if (!b) return;
  const a = b.dataset;
  if (a.month) moveMonth(+a.month);
  else if (a.day) { date = a.day; go('day'); }
  else if ('today' in a) { const now = today(); if (month === now.slice(0, 7)) { date = now; go('day'); } else { month = now.slice(0, 7); render(); } }
  else if (a.shift) { if (noteTimer) save(''); date = shift(date, +a.shift); month = date.slice(0, 7); render(); }
  else if ('add' in a) openStool(null);
  else if (a.edit) openStool(a.edit);
  else if (a.del) removeStool(a.del);
  else if (a.pain) {
    const n = +a.n, on = dayOf(date)[a.pain] !== n;      // un second appui retire la valeur
    edit(d => { d[a.pain] = on ? n : null; });
    for (const x of $('view').querySelectorAll(`[data-pain=${a.pain}]`)) x.setAttribute('aria-pressed', on && +x.dataset.n === n);
    refreshDay();
  } else if (a.sym) {
    const on = !dayOf(date).sym.includes(a.sym);
    edit(d => { d.sym = on ? [...d.sym, a.sym] : d.sym.filter(x => x !== a.sym); });
    b.setAttribute('aria-pressed', on); refreshDay();
  } else if ('wipeDay' in a) {
    const k = date;
    if (await ask('Effacer la journée ?', 'Selles, douleurs, symptômes et note.', [['Effacer', true, 'bad'], ['Garder', null, 'line']]) && db) {
      clearTimeout(noteTimer); noteTimer = 0;
      delete db.days[k]; save('Journée effacée'); render();
    }
  } else if (a.set) settings[a.set]();
};
// Note : la donnée suit chaque frappe, l'écriture attend une courte pause
$('view').addEventListener('input', e => {
  if (e.target.id !== 'noteText') return;
  const v = e.target.value.slice(0, NOTE_MAX), d = db.days[date] || (db.days[date] = emptyDay());
  d.note = v; if (isEmpty(d)) delete db.days[date];
  $('noteCount').textContent = `${v.length} / ${NOTE_MAX}`;
  $('view').querySelector('[data-wipe-day]').hidden = !db.days[date];
  clearTimeout(noteTimer); noteTimer = setTimeout(save, 500);
});
// Balayer le calendrier change de mois
let touch = null;
$('view').addEventListener('touchstart', e => { touch = view === 'cal' && e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
$('view').addEventListener('touchend', e => {
  if (!touch) return;
  const dx = e.changedTouches[0].clientX - touch[0], dy = e.changedTouches[0].clientY - touch[1]; touch = null;
  if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) moveMonth(dx < 0 ? 1 : -1);
}, { passive: true });

/* ---------- 10. Réglages : export, import, code, effacement ---------- */
// Dans l'aperçu Claude, l'enregistrement de fichier passe par la plateforme
let downloads = null;
if (window.claude && window.claude.use) window.claude.use('downloads').then(d => { downloads = d; }, () => {});

async function saveFile(name, text) {
  if (downloads) { await downloads.save({ filename: name, data: text }); return true; }
  if (window.top !== window) return false;       // cadre sans téléchargement : proposer la copie
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
  return true;
}
const settings = {
  async export() {
    const kind = await ask('Exporter', 'Le fichier chiffré s’ouvre avec votre code actuel. Le fichier lisible n’est pas protégé.',
      [['Fichier chiffré', 'enc'], ['Fichier lisible', 'raw', 'line'], ['Annuler', null, 'line']]);
    if (!kind || !db) return;
    if (noteTimer) save(''); await queue;
    const head = { app: 'carnet-digestif', format: 1, date: today() };
    const text = JSON.stringify(kind === 'enc' ? { ...head, vault: store.get(VAULT) } : { ...head, days: db.days }, null, 2);
    const name = `carnet-${today()}${kind === 'enc' ? '-chiffre' : ''}.json`;
    let ok = false;
    try { ok = await saveFile(name, text); } catch { /* refusé : on propose la copie */ }
    if (!ok) {
      const copy = await ask('Fichier non enregistré', 'Copiez la sauvegarde, puis collez-la dans un endroit sûr.', [['Copier', true], ['Annuler', null, 'line']]);
      if (!copy) return;
      try { await navigator.clipboard.writeText(text); } catch { return toast('Échec de la copie'); }
    }
    if (!db) return;
    db.backup = today(); save(ok ? 'Sauvegarde prête' : 'Sauvegarde copiée'); render(false);
  },

  async import() {
    const wait = ask('Importer', '', [['Annuler', null, 'line']],
      `<div class="foot"><button class="btn" id="pickFile">${icon('up')}Choisir un fichier</button></div>
       <input type="file" id="file" accept=".json,application/json,text/plain" hidden>
       <textarea id="paste" aria-label="Coller une sauvegarde" placeholder="Ou collez la sauvegarde ici" style="background:var(--note-t)"></textarea>`);
    $('pickFile').onclick = () => $('file').click();
    let text = '';
    $('file').onchange = async () => { const f = $('file').files[0]; if (f) { text = await f.text(); $('ask').close(); } };
    $('paste').oninput = e => { const v = e.target.value.trim(); if (v.endsWith('}')) { try { JSON.parse(v); text = v; $('ask').close(); } catch { /* incomplet */ } } };
    await wait;
    if (!text || !db) return;
    let data;
    try {
      data = JSON.parse(text);
      if (data.vault) {
        if (!validVault(data.vault)) throw 0;
        let plain = null;
        const code = await askPin({
          title: 'Code du fichier', sub: 'Celui utilisé lors de l’export', cancel: true,
          check: async c => { try { plain = await open(data.vault, await derive(c, data.vault.salt, data.vault.iter)); } catch { return 'Code incorrect'; } },
        });
        closeLock();
        if (code === null) return;
        data = plain;
      }
      if (!data.days || typeof data.days !== 'object') throw 0;
      data = clean(data);
    } catch { return toast('Import impossible : fichier non reconnu'); }
    const n = Object.keys(data.days).length;
    if (!n) return toast('Import impossible : fichier vide');
    const mode = !Object.keys(db.days).length ? 'all' : await ask(`${n} jour${n > 1 ? 's' : ''} trouvé${n > 1 ? 's' : ''}`,
      'Fusionner complète vos données. Remplacer les efface d’abord.', [['Fusionner', 'merge'], ['Remplacer tout', 'all', 'line bad'], ['Annuler', null, 'line']]);
    if (!mode || !db) return;
    if (mode === 'all') db.days = data.days;
    else for (const [k, d] of Object.entries(data.days)) {      // fusion : vos saisies actuelles restent prioritaires
      const cur = db.days[k]; if (!cur) { db.days[k] = d; continue; }
      const ids = new Set(cur.stools.map(s => s.id));
      cur.stools.push(...d.stools.filter(s => !ids.has(s.id)));
      cur.during ??= d.during; cur.outside ??= d.outside; cur.note ||= d.note;
      cur.sym = [...new Set([...cur.sym, ...d.sym])];
    }
    await save('Importé'); view = 'cal'; render();
  },

  async pin() {
    await queue;
    const vault = store.get(VAULT);
    const old = await askPin({
      title: 'Code actuel', cancel: true,
      check: async c => { try { await open(vault, await derive(c, vault.salt, vault.iter)); } catch { return 'Code incorrect'; } },
    });
    const next = old === null ? null : await choosePin('Nouveau code', '4 à 12 chiffres, 6 ou plus conseillés', true);
    if (next !== null && db) { session = await newSession(next); await save('Code changé'); }
    closeLock();
  },
  lock,
  async reset() {
    if (await confirmWipe('Tout effacer ?', 'Toutes vos saisies et votre code seront supprimés de cet appareil.')) { db = session = null; location.reload(); }
  },
};

/* ---------- 11. Cycle de vie ---------- */
// Bouton « retour » d'Android dans l'app installée : ferme la fenêtre, puis revient au calendrier
let guarded = false;
function guard() { if (!guarded && window.top === window) { try { history.pushState({ g: 1 }, ''); guarded = true; } catch { /* sans effet */ } } }
addEventListener('popstate', () => {
  guarded = false;
  if ($('sheet').open) { $('sheet').close(); if (view !== 'cal') guard(); }
  else if ($('ask').open) { $('ask').close(); if (view !== 'cal') guard(); }
  else if (db && view !== 'cal') { if (noteTimer) save(''); view = 'cal'; render(); }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); if (noteTimer) save(''); }
  else if (hiddenAt && Date.now() - hiddenAt > 120000) lock();
  else if (view === 'cal') render(false);        // minuit a pu passer
});
// Autre onglet ouvert : reprendre sa version plutôt que l'écraser
addEventListener('storage', async e => {
  if (e.key !== VAULT || !db) return;
  const v = store.get(VAULT);
  if (!v || v.salt !== session.salt) { db = session = null; return location.reload(); }
  try { db = clean(await open(v, session.key)); if (!$('sheet').open) render(false); } catch { /* ignoré */ }
});

async function start() {
  let storage = true;
  try { localStorage.setItem('carnet.test', '1'); localStorage.removeItem('carnet.test'); } catch { storage = false; }
  if (!window.crypto || !crypto.subtle || !storage) {
    $('pinSub').textContent = storage ? 'Le chiffrement exige une adresse https.\nOuvrez l’app depuis son lien.' : 'Stockage bloqué par le navigateur.\nQuittez la navigation privée.';
    $('pad').hidden = $('pinDots').hidden = true; return;
  }
  if (store.get(VAULT)) await askPin({ title: 'Carnet digestif', sub: 'Saisissez votre code', check: tryUnlock, forgot: true });
  else {
    const code = await choosePin('Créez votre code', '4 à 12 chiffres, 6 ou plus conseillés.\nCode oublié = données perdues.', false);
    session = await newSession(code); db = { v: 1, days: {}, backup: null };
    await save('');
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});   // évite le nettoyage automatique
  }
  view = 'cal'; date = today(); month = date.slice(0, 7);
  closeLock(); render();
}
start();

// Hors ligne : seulement si l'app est hébergée à sa propre adresse
if (window.top === window && 'serviceWorker' in navigator && /^http/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
}
