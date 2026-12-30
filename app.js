'use strict';
/* =====================================================================
   Carnet digestif : suivi quotidien de l'estomac, des intestins et du cycle.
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
  sun: '<circle cx="12" cy="12" r="4" /> <path d="M12 2v2" /> <path d="M12 20v2" /> <path d="m4.93 4.93 1.41 1.41" /> <path d="m17.66 17.66 1.41 1.41" /> <path d="M2 12h2" /> <path d="M20 12h2" /> <path d="m6.34 17.66-1.41 1.41" /> <path d="m19.07 4.93-1.41 1.41" />',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />',
  phone: '<rect width="14" height="20" x="5" y="2" rx="2" ry="2" /> <path d="M12 18h.01" />',
  pill: '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" /> <path d="m8.5 8.5 7 7" />',
  report: '<rect width="8" height="4" x="8" y="2" rx="1" ry="1" /> <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /> <path d="M12 11h4" /> <path d="M12 16h4" /> <path d="M8 11h.01" /> <path d="M8 16h.01" />',
  print: '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /> <path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6" /> <rect x="6" y="14" width="12" height="8" rx="1" />',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2" /> <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />',
  list: '<path d="M11 12H3" /> <path d="M16 6H3" /> <path d="M16 18H3" /> <path d="M18 9v6" /> <path d="M21 12h-6" />',
  flame: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />',
  reflux: '<path d="m18 9-6-6-6 6" /> <path d="M12 3v14" /> <path d="M5 21h14" />',
  weight: '<circle cx="12" cy="5" r="3" /> <path d="M6.5 8a2 2 0 0 0-1.905 1.46L2.1 18.5A2 2 0 0 0 4 21h16a2 2 0 0 0 1.925-2.54L19.4 9.5A2 2 0 0 0 17.48 8Z" />',
  full: '<path d="m16 2-2.3 2.3a3 3 0 0 0 0 4.2l1.8 1.8a3 3 0 0 0 4.2 0L22 8" /> <path d="M15 15 3.3 3.3a4.2 4.2 0 0 0 0 6l7.3 7.3c.7.7 2 .7 2.8 0L15 15Zm0 0 7 7" /> <path d="m2.1 21.8 6.4-6.3" /> <path d="m19 5-7 7" />',
  burp: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />',
  swell: '<circle cx="12" cy="12" r="10" /> <circle cx="12" cy="12" r="1" />',
  stop: '<path d="m15 9-6 6" /> <path d="M2.586 16.726A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2h6.624a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586z" /> <path d="m9 9 6 6" />',
  wave: '<path d="M2 13a2 2 0 0 0 2-2V7a2 2 0 0 1 4 0v13a2 2 0 0 0 4 0V4a2 2 0 0 1 4 0v13a2 2 0 0 0 4 0v-4a2 2 0 0 1 2-2" />',
  bone: '<path d="M17 10c.7-.7 1.69 0 2.5 0a2.5 2.5 0 1 0 0-5 .5.5 0 0 1-.5-.5 2.5 2.5 0 1 0-5 0c0 .81.7 1.8 0 2.5l-7 7c-.7.7-1.69 0-2.5 0a2.5 2.5 0 0 0 0 5c.28 0 .5.22.5.5a2.5 2.5 0 1 0 5 0c0-.81-.7-1.8 0-2.5Z" />',
  swap: '<path d="M8 3 4 7l4 4" /> <path d="M4 7h16" /> <path d="m16 21 4-4-4-4" /> <path d="M20 17H4" />',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />',
  thermo: '<path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z" />',
  apple: '<path d="M12 20.94c1.5 0 2.75 1.06 4 1.06 3 0 6-8 6-12.22A4.91 4.91 0 0 0 17 5c-2.22 0-4 1.44-5 2-1-.56-2.78-2-5-2a4.9 4.9 0 0 0-5 4.78C2 14 5 22 8 22c1.25 0 2.5-1.06 4-1.06Z" /> <path d="M10 2c1 .5 2 2 2 5" />',
  cycle: '<path d="M3 10h18V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7" /> <path d="M8 2v4" /> <path d="M16 2v4" /> <path d="M21.29 14.7a2.43 2.43 0 0 0-2.65-.52c-.3.12-.57.3-.8.53l-.34.34-.35-.34a2.43 2.43 0 0 0-2.65-.53c-.3.12-.56.3-.79.53-.95.94-1 2.53.2 3.74L17.5 22l3.6-3.55c1.2-1.21 1.14-2.8.19-3.74Z" />',
  sunrise: '<path d="M12 2v8" /> <path d="m4.93 10.93 1.41 1.41" /> <path d="M2 18h2" /> <path d="M20 18h2" /> <path d="m19.07 10.93-1.41 1.41" /> <path d="M22 22H2" /> <path d="m8 6 4-4 4 4" /> <path d="M16 18a4 4 0 0 0-8 0" />',
  noteb: '<path d="M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4" /> <path d="M2 6h4" /> <path d="M2 10h4" /> <path d="M2 14h4" /> <path d="M2 18h4" /> <path d="M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z" />',
  folder: '<path d="M11 20H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H20a2 2 0 0 1 2 2v1.5" /> <path d="M13.9 17.45c-1.2-1.2-1.14-2.8-.2-3.73a2.43 2.43 0 0 1 3.44 0l.36.34.34-.34a2.43 2.43 0 0 1 3.45-.01c.95.95 1 2.53-.2 3.74L17.5 21Z" />',
  file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" /> <path d="M14 2v4a2 2 0 0 0 2 2h4" /> <path d="M10 9H8" /> <path d="M16 13H8" /> <path d="M16 17H8" />',
  photo: '<rect width="18" height="18" x="3" y="3" rx="2" ry="2" /> <circle cx="9" cy="9" r="2" /> <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />',
  clip: '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />',
  lab: '<path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2" /> <path d="M8.5 2h7" /> <path d="M7 16h10" />',
  book: '<path d="M12 7v14" /> <path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z" />',
  ext: '<path d="M15 3h6v6" /> <path d="M10 14 21 3" /> <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />',
  chev: '<path d="m6 9 6 6 6-6" />',
  grid: '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17" /> <polyline points="16 7 22 7 22 13" />',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  aim: '<line x1="2" x2="5" y1="12" y2="12" /> <line x1="19" x2="22" y1="12" y2="12" /> <line x1="12" x2="12" y1="2" y2="5" /> <line x1="12" x2="12" y1="19" y2="22" /> <circle cx="12" cy="12" r="7" /> <circle cx="12" cy="12" r="3" />',
  user: '<circle cx="12" cy="8" r="5" /> <path d="M20 21a8 8 0 0 0-16 0" />',
  ask: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" /> <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" /> <path d="M12 17h.01" />',
  stomach: '<path d="M10 2v4c0 2-1.200 3.200-3 4.500C4.500 12.300 3 14.300 3 17c0 3 2 5 4.500 5 2 0 3-1 5-1 5 0 8.500-3.500 8.500-8 0-3.500-2.200-6-5-6-1.500 0-2-1-2-2.500V2"/>',
  gut: '<path d="M3 5h13.500a3.500 3.500 0 0 1 0 7h-9a3.500 3.500 0 0 0 0 7H21"/>',
  vomit: face('M8.500 15.500a3.500 2.500 0 0 1 7 0zM11 18v2M13.500 18v3'),
  tete: face('M8.500 16c1-1.200 6-1.200 7 0') + '<path d="M12 2l-1.500 2.500h3L12 7"/>',
  f1: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.900-3-5.500S12.500 5.500 12 3c-.5 2.500-2 4.900-4 6.500C6 11.100 5 13 5 15a7 7 0 0 0 7 7z"/><circle cx="12" cy="17" r="1" fill="currentColor"/>',
  f2: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.900-3-5.500S12.500 5.500 12 3c-.5 2.500-2 4.900-4 6.500C6 11.100 5 13 5 15a7 7 0 0 0 7 7z"/><path fill="currentColor" stroke="none" d="M6 18.500h12A7 7 0 0 1 6 18.500z"/>',
  f3: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.900-3-5.500S12.500 5.500 12 3c-.5 2.500-2 4.900-4 6.500C6 11.100 5 13 5 15a7 7 0 0 0 7 7z"/><path fill="currentColor" stroke="none" d="M5 14h14v1a7 7 0 0 1-14 0z"/>',
  f4: '<path fill="currentColor" d="M12 22a7 7 0 0 0 7-7c0-2-1-3.900-3-5.500S12.500 5.500 12 3c-.5 2.500-2 4.900-4 6.500C6 11.100 5 13 5 15a7 7 0 0 0 7 7z"/>',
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
  vert: ['Vert', '#5f7a2e'], pale: ['Pâle', '#dccfae'], noir: ['Noir', '#1d1a19'], rouge: ['Rougeâtre', '#a8322a'], autre: ['Autre', '#7f8794'],
};
const PAIN = ['Aucune', 'Légère', 'Modérée', 'Forte', 'Sévère'];
// [libellé, icône, zone] : s estomac, i intestins, g état général, r règles.
// Un symptôme n'existe qu'une fois : coché dans « Règles », il l'est aussi dans sa zone.
const SYMPTOMS = {
  brulures: ['Brûlures', 'flame', 's'], remontees: ['Remontées acides', 'reflux', 's'], nausees: ['Nausées', 'nausea', 's'], vomissements: ['Vomisse\u00adments', 'vomit', 's'],
  lourdeur: ['Digestion lourde', 'weight', 's'], satiete: ['Satiété rapide', 'full', 's'], rots: ['Rots', 'burp', 's'], gonfle: ['Estomac gonflé', 'swell', 's'],
  ballonnements: ['Ballonne\u00adments', 'bloat', 'i'], gaz: ['Gaz', 'wind', 'i'], crampes: ['Crampes', 'zap', 'i'], urgence: ['Urgence', 'timer', 'i'],
  incomplete: ['Évacuation incomplète', 'half', 'i'], constipation: ['Constipa\u00adtion', 'stop', 'i'], gargouillis: ['Gargouillis', 'wave', 'i'], brulbas: ['Brûlures', 'flame', 'i'],
  fatigue: ['Fatigue', 'battery', 'g'], stress: ['Stress', 'brain', 'g'], fievre: ['Fièvre', 'thermo', 'g'], appetit: ['Perte d’appétit', 'apple', 'g'], reveil: ['Réveil la nuit', 'moon', 'g'],
  pelvien: ['Crampes pelviennes', 'zap', 'r'], lombaire: ['Douleurs lombaires', 'bone', 'r'], transit: ['Transit perturbé', 'swap', 'r'], tete: ['Maux de tête', 'tete', 'r'], seins: ['Seins sensibles', 'heart', 'r'],
};
const zone = z => Object.keys(SYMPTOMS).filter(k => SYMPTOMS[k][2] === z);
const CYCLE = ['pelvien', 'lombaire', 'ballonnements', 'fatigue', 'transit', 'nausees', 'tete', 'seins'];
const FLOW = ['', 'Traces', 'Légères', 'Moyennes', 'Abondantes'];
const SLOTS = { matin: ['Matin', 'sunrise', 'Petit-déjeuner, réveil…'], midi: ['Midi', 'sun', 'Repas, après-midi…'], soir: ['Soir', 'moon', 'Dîner, nuit…'], plus: ['Notes complémentaires', 'noteb', 'Déclencheurs, contexte, questions…'] };
// Carte du ventre, vue de face : la droite de la personne est à gauche du dessin, comme chez le médecin
const SPOTS = { hd: 'Haut droit', hc: 'Creux de l’estomac', hg: 'Haut gauche', fd: 'Flanc droit', nb: 'Nombril', fg: 'Flanc gauche', bd: 'Bas droit', bc: 'Bas-ventre', bg: 'Bas gauche' };
const WHEN = { jeun: 'À jeun', repas: 'Après le repas', mange: 'Calmée en mangeant', selles: 'Calmée par les selles', crises: 'Par crises', continue: 'Toute la journée' };
const PRN = { ains: 'Anti-inflammatoire (ibuprofène…)', aspirine: 'Aspirine', paracetamol: 'Paracétamol', spasme: 'Contre les spasmes', acide: 'Contre l’acidité', diarrhee: 'Contre la diarrhée', laxatif: 'Laxatif', antibio: 'Antibiotique' };
const PROFILE = { sante: ['Maladies et antécédents', 'Asthme, thyroïde…'], operations: ['Opérations', 'Appendicite en 2015…'], allergies: ['Allergies et intolérances', 'Médicaments, aliments…'], famille: ['Précisions sur la famille', 'Qui, à quel âge…'] };
const FAMILY = { cancer: 'Cancer colorectal', polypes: 'Polypes du côlon', mici: 'Crohn ou rectocolite', coeliaque: 'Maladie cœliaque', estomac: 'Ulcère ou cancer de l’estomac', aucun: 'Rien de connu' };
const EXAMS = { sang: 'Prise de sang', selles: 'Analyse de selles', urines: 'Analyse d’urines', souffle: 'Test respiratoire', gastro: 'Gastroscopie', colo: 'Coloscopie', echo: 'Échographie', scanner: 'Scanner', irm: 'IRM', autre: 'Autre examen' };
const MARKERS = ['CRP', 'Hémoglobine', 'Leucocytes', 'Plaquettes', 'Ferritine', 'Vitamine B12', 'Folates', 'Albumine', 'TSH', 'ASAT', 'ALAT', 'Gamma-GT', 'Lipase', 'IgA totales', 'IgA anti-transglutaminase', 'Calprotectine fécale', 'Helicobacter pylori'];
const SKINS = { prune: 'Violet', lagon: 'Lagon', sauge: 'Jade', sable: 'Orange', gris: 'Gris' };
const MODES = { auto: ['Auto', 'phone'], light: ['Clair', 'sun'], dark: ['Sombre', 'moon'] };
const NOTE_MAX = 300, MED_MAX = 40, PIN_MIN = 4, PIN_MAX = 12;

/* ---------- 2. Dates (toujours en heure locale) ---------- */
const p2 = n => String(n).padStart(2, '0');
const keyOf = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const toDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => keyOf(new Date());
const shift = (k, n) => { const d = toDate(k); d.setDate(d.getDate() + n); return keyOf(d); };
const fmt = (d, o) => new Intl.DateTimeFormat('fr-FR', o).format(d);

/* ---------- 3. Chiffrement ---------- */
const VAULT = 'carnet.vault', TRIES = 'carnet.tries', ITER = 600000;
const b64 = buf => { const a = new Uint8Array(buf); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s); };
const unb64 = s => { const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a; };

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

// Apparence : simples préférences d'affichage, gardées hors du coffre pour habiller aussi l'écran du code
const SKIN = 'carnet.skin', MODE = 'carnet.mode';
const look = { skin: store.get(SKIN), mode: store.get(MODE) };
function paint() {
  if (!Object.hasOwn(SKINS, look.skin)) look.skin = 'prune';
  if (!Object.hasOwn(MODES, look.mode)) look.mode = 'auto';
  const root = document.documentElement;
  root.dataset.skin = look.skin;
  if (look.mode === 'auto') delete root.dataset.mode; else root.dataset.mode = look.mode;   // auto : suit le téléphone
  try {                                    // barre d'état du téléphone dans la couleur du bandeau
    const x = document.createElement('canvas').getContext('2d'), e = document.createElement('i');
    e.style.color = 'var(--band)'; document.body.append(e); x.fillStyle = getComputedStyle(e).color; e.remove(); x.fillRect(0, 0, 1, 1);
    const rgb = `rgb(${[...x.getImageData(0, 0, 1, 1).data].slice(0, 3).join(',')})`;
    for (const m of document.querySelectorAll('meta[name=theme-color]')) m.content = rgb;
  } catch { /* sans gravité */ }
}
function setLook(k, v) {
  look[k] = v; paint();
  try { store.set(k === 'skin' ? SKIN : MODE, v); } catch { /* valable jusqu'à la fermeture */ }
  render(false); $('view').querySelector(`[data-${k}=${v}]`).focus({ preventScroll: true });
}
paint();
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', paint);

/* ---------- 4. État et sauvegarde automatique ---------- */
let db = null;        // { v, days: { 'AAAA-MM-JJ': jour }, meds: [{ id, name, stop }], backup: 'AAAA-MM-JJ' | null }
let session = null;   // { key, salt, iter } ; effacé au verrouillage
let period = 90, withDays = false, withNotes = true;   // réglages du résumé
let folder = 'exams';                // feuillet ouvert dans « Dossier »
let view = 'cal', date = today(), month = today().slice(0, 7), stoolId = null;
let queue = Promise.resolve(), noteTimer = 0, hiddenAt = 0;

// high : douleur à l'estomac ; during, outside : douleur aux intestins, pendant et hors selles (0 à 4)
// flow : règles, 1 à 4 ; meds : { idDuTraitement: 1 pris | 0 oublié }
const emptyNotes = () => ({ matin: '', midi: '', soir: '', plus: '' });
const emptyDay = () => ({ stools: [], high: null, during: null, outside: null, sym: [], flow: null, weight: null, spots: [], when: [], prn: [], meds: {}, notes: emptyNotes() });
const newDb = () => ({ v: 2, days: {}, meds: [], exams: [], questions: [], profile: { family: [] }, fileKey: null, noFlow: false, since: null, backup: null });
const dayOf = k => db.days[k] || emptyDay();
const hasNote = d => Object.values(d.notes).some(Boolean);
const isEmpty = d => !d.stools.length && d.high === null && d.during === null && d.outside === null && d.flow === null && d.weight === null && !d.spots.length && !d.when.length && !d.prn.length && !d.sym.length && !Object.keys(d.meds).length && !hasNote(d);
const inZone = (d, z) => d.sym.some(x => SYMPTOMS[x][2] === z);
const hasStomach = d => d.high > 0 || inZone(d, 's');
const hasGut = d => d.during > 0 || d.outside > 0 || inZone(d, 'i');
const hasBlood = d => d.stools.some(s => s.blood);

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

// Ancienne note unique « Midi : … Soir : … » : répartie dans les 4 zones. Le reste va dans les notes complémentaires.
function splitNote(text) {
  const out = emptyNotes(), marks = [], re = /(^|[.;\n]\s*)(matin|midi|soir)\s*:\s*/gi;
  const add = (slot, t) => { t = t.trim(); if (t) out[slot] = out[slot] ? `${out[slot]} ${t}` : t; };
  for (let m; (m = re.exec(text));) marks.push({ at: m.index + m[1].trimEnd().length, from: re.lastIndex, slot: m[2].toLowerCase() });
  add('plus', text.slice(0, marks.length ? marks[0].at : undefined));
  marks.forEach((m, i) => {
    const next = marks[i + 1], part = text.slice(m.from, next ? next.at : undefined);
    const end = next ? part.length : (/\.(?=\s)|\n/.exec(part) || { index: part.length }).index + 1;   // dernier repas : sa première phrase
    add(m.slot, part.slice(0, end)); add('plus', part.slice(end));
  });
  for (const k in out) out[k] = out[k].slice(0, NOTE_MAX);
  return out;
}
const DAY = /^\d{4}-\d\d-\d\d$/, str = (x, n) => typeof x === 'string' ? x.slice(0, n) : '';
function cleanExam(e) {
  if (!e || typeof e !== 'object' || !DAY.test(e.date) || keyOf(toDate(e.date)) !== e.date) return null;
  const list = (a, n) => (Array.isArray(a) ? a : []).filter(x => x && typeof x === 'object').slice(0, n);
  return {
    id: /^[\w-]{1,40}$/.test(e.id) ? e.id : newId(), date: e.date, type: Object.hasOwn(EXAMS, e.type) ? e.type : 'autre',
    title: str(e.title, 80), obs: str(e.obs, 600), link: str(e.link, 300),
    markers: list(e.markers, 60).map(m => ({ name: str(m.name, 60), value: str(m.value, 40), unit: str(m.unit, 20), low: str(m.low, 20), high: str(m.high, 20), flag: ['ok', 'abn'].includes(m.flag) ? m.flag : '' })),
    files: list(e.files, 20).filter(f => /^[\w-]{1,40}$/.test(f.id) && /^(application\/pdf|image\/jpeg)$/.test(f.mime)).map(f => ({ id: f.id, name: str(f.name, 120) || 'Document', mime: f.mime, size: Number.isFinite(f.size) ? f.size : 0 })),
  };
}
// N'accepte d'un fichier importé que des valeurs connues, et convertit les données des versions précédentes
function clean(raw) {
  const out = newDb();
  if (raw && /^[A-Za-z0-9+/]{43}=$/.test(raw.fileKey)) out.fileKey = raw.fileKey;
  out.noFlow = !!raw && raw.noFlow === true;
  const known = (map, a) => Object.keys(map).filter(k => Array.isArray(a) && a.includes(k)), prof = raw && raw.profile && typeof raw.profile === 'object' ? raw.profile : {};
  out.profile = { family: known(FAMILY, prof.family) };
  for (const k in PROFILE) if (str(prof[k], 1)) out.profile[k] = str(prof[k], NOTE_MAX);
  for (const q of Array.isArray(raw && raw.questions) ? raw.questions.slice(0, 50) : []) if (q && str(q.text, 200).trim()) out.questions.push({ id: /^[\w-]{1,40}$/.test(q.id) ? q.id : newId(), text: str(q.text, 200).trim(), done: q.done === true });
  for (const e of Array.isArray(raw && raw.exams) ? raw.exams.slice(0, 500) : []) { const x = cleanExam(e); if (x && !out.exams.some(y => y.id === x.id)) out.exams.push(x); }
  for (const m of Array.isArray(raw && raw.meds) ? raw.meds.slice(0, 50) : []) {
    if (!m || !/^[a-z][\w-]{0,40}$/i.test(m.id) || typeof m.name !== 'string' || !m.name.trim() || out.meds.some(x => x.id === m.id)) continue;
    out.meds.push({ id: m.id, name: m.name.trim().slice(0, MED_MAX), stop: m.stop === true });
  }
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
      high: level(d.high), during: level(d.during), outside: level(d.outside), flow: level(d.flow) || null,
      weight: Number.isFinite(d.weight) && d.weight >= 20 && d.weight <= 300 ? Math.round(d.weight * 10) / 10 : null,
      spots: known(SPOTS, d.spots), when: known(WHEN, d.when), prn: known(PRN, d.prn),
      sym: Object.keys(SYMPTOMS).filter(x => Array.isArray(d.sym) && d.sym.includes(x)),
      meds: Object.fromEntries(out.meds.filter(m => d.meds && Object.hasOwn(d.meds, m.id) && (d.meds[m.id] === 1 || d.meds[m.id] === 0)).map(m => [m.id, d.meds[m.id]])),
      notes: d.notes && typeof d.notes === 'object' ? Object.fromEntries(Object.keys(SLOTS).map(k => [k, str(d.notes[k], NOTE_MAX)])) : splitNote(str(d.note, NOTE_MAX)),
    };
    if (!isEmpty(day)) out.days[k] = day;
  }
  if (raw && DAY.test(raw.backup)) out.backup = raw.backup;
  // Avant cette date, la douleur était notée « au ventre » sans distinguer estomac et intestins
  out.since = raw && DAY.test(raw.since) ? raw.since : raw && raw.v === 1 && Object.keys(out.days).length ? today() : null;
  return out;
}
/* ---------- 4 bis. Documents : chiffrés un par un dans IndexedDB ---------- */
// La clé des documents est tirée au hasard et rangée dans le coffre : changer de code PIN ne les touche pas
const files = {
  base: null,
  open() {
    return this.base ||= new Promise((ok, no) => {
      const r = indexedDB.open('carnet-files', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result);
      r.onerror = () => { this.base = null; no(r.error); };
    });
  },
  async run(mode, fn) {
    const t = (await this.open()).transaction('f', mode), q = fn(t.objectStore('f'));
    return new Promise((ok, no) => { t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); });
  },
  get(id) { return this.run('readonly', o => o.get(id)); },
  put(id, x) { return this.run('readwrite', o => o.put(x, id)); },
  del(id) { return this.run('readwrite', o => o.delete(id)); },
  clear() { return this.run('readwrite', o => o.clear()); },
};
const aesKey = raw => crypto.subtle.importKey('raw', unb64(raw), 'AES-GCM', false, ['encrypt', 'decrypt']);
const myKey = () => aesKey(db.fileKey ||= b64(crypto.getRandomValues(new Uint8Array(32))));
async function sealFile(buf, key) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return { iv, data: await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, buf) };
}
const openFile = (x, key) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: x.iv }, key, x.data);

const newId = () => b64(crypto.getRandomValues(new Uint8Array(9))).replace(/\+/g, '-').replace(/\//g, '_');

/* ---------- 5. Notification et boîte de dialogue ---------- */
document.body.insertAdjacentHTML('beforeend', '<dialog id="exam" aria-label="Analyse"></dialog><dialog id="viewer" aria-label="Document"></dialog>');
let toastTimer = 0;
function toast(text, undo) {
  const t = $('toast');
  t.innerHTML = undo ? `${esc(text)}<button>Annuler</button>` : `${/^(Échec|Import imp|Format|Document trop|Fichier)/.test(text) ? icon('alert') : icon('check')}${esc(text)}`;
  if (undo) t.querySelector('button').onclick = () => { hideToast(); undo(); };
  hideToast();                       // repasse au premier plan, même sur une fenêtre
  if (t.showPopover) t.showPopover();
  toastTimer = setTimeout(hideToast, undo ? 6000 : text.length > 24 ? 3200 : 1400);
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
  await queue; try { await files.clear(); } catch { /* aucun document */ } store.del(VAULT); store.del(TRIES); store.del(SKIN); store.del(MODE);
  return true;
}

// Verrouille : les données en clair quittent la mémoire et l'écran
async function lock() {
  if (!db) return;
  if (noteTimer) save('');
  db = null;            // les fenêtres se ferment sans rien réenregistrer
  for (const d of [$('viewer'), $('sheet'), $('ask'), $('exam')]) if (d.open) d.close();
  session = null;
  hideToast(); $('view').innerHTML = ''; $('app').hidden = true;
  await queue; start();
}

/* ---------- 7. Vues ---------- */
const NAV = [['cal', 'Calendrier', 'cal'], ['day', 'Saisie', 'pen'], ['sum', 'Résumé', 'report'], ['file', 'Dossier', 'folder'], ['set', 'Réglages', 'gear']];
function backupDue() {
  const keys = Object.keys(db.days).sort();
  return keys.length > 0 && shift(db.backup || keys[0], 14) <= today();
}
function render(top = true) {
  if (!db) return;
  $('nav').innerHTML = NAV.map(([v, l, i]) => `<button data-nav="${v}" class="${v === 'set' && backupDue() ? 'due' : ''}" ${
    v === view && (v !== 'day' || date === today()) ? 'aria-current="page"' : ''}>${icon(i)}${l}</button>`).join('');
  $('view').innerHTML = { cal: calView, day: dayView, sum: sumView, file: fileView, set: setView }[view]();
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
  const sum = { stools: 0, high: 0, gut: 0, flow: 0, med: 0, blood: 0, note: 0 };
  let cells = '<span></span>'.repeat(lead);
  for (let n = 1; n <= count; n++) {
    const k = `${month}-${p2(n)}`, d = db.days[k];
    let dots = '', label = fmt(toDate(k), { weekday: 'long', day: 'numeric', month: 'long' });
    if (d) {
      const s = d.stools.length;
      if (s) { sum.stools += s; dots += '<span class="dot stool"></span>'; label += `, ${s} selle${s > 1 ? 's' : ''}`; }
      if (hasStomach(d)) { sum.high++; dots += '<span class="dot pain"></span>'; label += ', estomac'; }
      if (hasGut(d)) { sum.gut++; dots += '<span class="dot gut"></span>'; label += ', intestins'; }
      if (d.flow && !db.noFlow) { sum.flow++; label += ', règles'; }
      const taken = Object.values(d.meds);
      if (taken.length) {
        if (taken.includes(1)) sum.med++;
        dots += `<span class="dot med ${taken.includes(0) ? 'miss' : ''}"></span>`; label += taken.includes(0) ? ', traitement oublié' : ', traitement pris';
      }
      if (hasNote(d)) { sum.note++; dots += '<span class="dot note"></span>'; label += ', note'; }
      if (hasBlood(d)) { sum.blood++; label += ', sang'; }
    }
    cells += `<button class="day ${d ? 'has' : ''} ${k === now ? 'now' : ''} ${d && d.flow && !db.noFlow ? 'flowing' : ''}" data-day="${k}" aria-label="${label}" ${k > now ? 'disabled' : ''}><b>${n}</b><i>${dots}</i>${d && hasBlood(d) ? icon('drop') : ''}</button>`;
  }
  const tile = (c, n, l, i) => `<div class="${c}"><strong>${i || '<span class="dot"></span>'}${n}</strong>${l}</div>`;
  return `<header class="top"><div class="bar">
      <button class="round" data-month="-1" aria-label="Mois précédent">${icon('left')}</button>
      <div class="month"><h1>${fmt(first, { month: 'long' })}</h1><p>${y}</p></div>
      <button class="round" data-month="1" aria-label="Mois suivant" ${month >= now.slice(0, 7) ? 'disabled' : ''}>${icon('right')}</button></div></header>
    <div class="cal"><div class="week" aria-hidden="true">${['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map(x => `<span>${x}</span>`).join('')}</div><div class="days">${cells}</div></div>
    <div class="sum">${tile('stool', sum.stools, sum.stools > 1 ? 'Selles' : 'Selle')}${tile('pain', sum.high + ' j', 'Estomac')}${tile('gut', sum.gut + ' j', 'Intestins')}${
      db.noFlow ? '' : tile('flow', sum.flow + ' j', 'Règles')}${tile('med', sum.med + ' j', 'Traitement')}${tile('note', sum.note + ' j', 'Notes')}${tile('blood', sum.blood + ' j', 'Sang', icon('drop'))}${
      tile('lab', db.exams.filter(e => e.date.startsWith(month)).length, 'Analyses', icon('lab'))}</div>
    <div class="pad"><button class="btn" data-today>${month === now.slice(0, 7) ? icon('plus') + 'Saisir aujourd’hui' : icon('cal') + 'Aujourd’hui'}</button></div>`;
}

function dayView() {
  const d = dayOf(date), now = today();
  const rel = date === now ? 'aujourd’hui' : date === shift(now, -1) ? 'hier' : toDate(date).getFullYear();
  const scale = (f, title) => `<h3 id="h-${f}">${title}</h3><div class="scale" role="group" aria-labelledby="h-${f}">${
    PAIN.map((l, n) => `<button class="pick" data-pain="${f}" data-n="${n}" aria-pressed="${d[f] === n}"><span class="disc" style="--k:${n}">${icon('p' + n)}</span>${l}</button>`).join('')}</div>`;
  const tiles = keys => `<div class="tiles">${keys.map(k => `<button class="pick" data-sym="${k}" aria-pressed="${d.sym.includes(k)}"><span class="disc">${icon(SYMPTOMS[k][1])}</span>${SYMPTOMS[k][0]}</button>`).join('')}</div>`;
  return `<header class="top"><div class="bar">
      <button class="round" data-shift="-1" aria-label="Jour précédent">${icon('left')}</button>
      <div class="month"><h1>${fmt(toDate(date), { day: 'numeric', month: 'long' })}</h1><p>${fmt(toDate(date), { weekday: 'long' })}${typeof rel === 'string' ? ', ' + rel : ' ' + rel}</p></div>
      <button class="round" data-shift="1" aria-label="Jour suivant" ${date >= now ? 'disabled' : ''}>${icon('right')}</button></div></header>
    <div id="jump" role="group" aria-label="Aller à">${jumpBar(d)}</div>
    <section class="sec stool" id="stools">${stoolSection(d)}</section>
    <section class="sec pain" id="s-high"><div class="head">${icon('stomach')}<h2>Estomac<small>Haut du ventre</small></h2></div>${scale('high', 'Douleur à l’estomac')}${tiles(zone('s'))}</section>
    <section class="sec gut" id="s-gut"><div class="head">${icon('gut')}<h2>Intestins<small>Bas du ventre, transit</small></h2></div>${scale('during', 'Douleur pendant les selles')}${scale('outside', 'Douleur hors selles')}${tiles(zone('i'))}</section>
    <section class="sec symp" id="s-spot"><div class="head">${icon('aim')}<h2>Où et quand ?<small>Si vous avez eu mal au ventre</small></h2></div>
      ${belly((k, l) => `<button data-multi="spots" data-v="${k}" aria-pressed="${d.spots.includes(k)}">${l}</button>`)}${opts('when', WHEN, d.when)}</section>
    <section class="sec symp" id="s-gen"><div class="head">${icon('steth')}<h2>État général</h2></div>${tiles(zone('g'))}
      <div class="weight"><label for="weight">Poids<small>Une fois par mois suffit</small></label><input id="weight" inputmode="decimal" autocomplete="off" maxlength="5" placeholder="–" value="${d.weight === null ? '' : num(d.weight)}"><span>kg</span></div></section>
    ${db.noFlow ? '' : `<section class="sec flow" id="s-flow"><div class="head">${icon('cycle')}<h2>Règles</h2></div>
      <div class="scale four" role="group" aria-label="Intensité des règles">${[1, 2, 3, 4].map(n => `<button class="pick" data-flow="${n}" aria-pressed="${d.flow === n}"><span class="disc" style="--k:${n}">${icon('f' + n)}</span>${FLOW[n]}</button>`).join('')}</div>
      <h3>Symptômes associés</h3>${tiles(CYCLE)}</section>`}
    <section class="sec med" id="meds">${medSection(d)}</section>
    <section class="sec note" id="s-note"><div class="head">${icon('meal')}<h2>Repas et notes</h2></div>${Object.entries(SLOTS).map(([k, [l, i, ph]]) =>
      `<div class="slot"><label for="note-${k}">${icon(i)}${l}</label><span id="count-${k}">${d.notes[k].length} / ${NOTE_MAX}</span><textarea id="note-${k}" data-slot="${k}" rows="2" maxlength="${NOTE_MAX}" placeholder="${ph}">${esc(d.notes[k])}</textarea></div>`).join('')}</section>
    <div class="pad"><button class="btn line bad" data-wipe-day ${isEmpty(d) ? 'hidden' : ''}>${icon('trash')}Effacer la journée</button></div>`;
}
const opts = (field, map, on) => `<div class="opts" role="group">${Object.entries(map).map(([k, l]) => `<button data-multi="${field}" data-v="${k}" aria-pressed="${on.includes(k)}">${l}</button>`).join('')}</div>`;
const belly = (cell, sides = ['Votre droite', 'Votre gauche']) => `<div class="belly"><span>${sides[0]}</span><span>${sides[1]}</span><svg viewBox="0 0 270 210" preserveAspectRatio="none" aria-hidden="true"><path d="M22 0c4 45 16 70 13 100C31 140 8 165 4 210h262c-4-45-27-70-31-110-3-30 9-55 13-100z"/></svg><div>${Object.entries(SPOTS).map(([k, l]) => cell(k, l)).join('')}</div></div>`;
// Raccourcis vers chaque rubrique ; une rubrique remplie est colorée
function jumpBar(d) {
  return [['stools', 'Selles', bristol(4), 'stool', d.stools.length], ['s-high', 'Estomac', icon('stomach'), 'pain', hasStomach(d) || d.high !== null],
    ['s-gut', 'Intestins', icon('gut'), 'gut', hasGut(d) || d.during !== null || d.outside !== null], !db.noFlow && ['s-flow', 'Règles', icon('cycle'), 'flow', d.flow || inZone(d, 'r')],
    ['meds', 'Soins', icon('pill'), 'med', Object.keys(d.meds).length || d.prn.length], ['s-note', 'Notes', icon('meal'), 'note', hasNote(d)]]
    .filter(Boolean).map(([id, l, i, c, on]) => `<button class="${c} ${on ? 'on' : ''}" data-jump="${id}"><span>${i}</span>${l}</button>`).join('');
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
// Traitements en cours, plus ceux arrêtés depuis mais notés ce jour-là
const medsOf = d => db.meds.filter(m => !m.stop || Object.hasOwn(d.meds, m.id));
function medSection(d) {
  const list = medsOf(d), n = list.filter(m => d.meds[m.id] === 1).length;
  const rows = list.map(m => `<li><b>${esc(m.name)}</b>${[[1, 'Pris'], [0, 'Oublié']].map(([v, l]) =>
    `<button data-med="${m.id}" data-v="${v}" aria-pressed="${d.meds[m.id] === v}" aria-label="${esc(m.name)} : ${l}">${l}</button>`).join('')}</li>`).join('');
  return `<div class="head">${icon('pill')}<h2>Traitement</h2>${list.length ? `<span class="n">${n} / ${list.length} pris</span>` : ''}</div>${
    rows ? `<ul class="meds">${rows}</ul>` : ''}${list.length > 1 && n < list.length ? `<button class="btn" data-all-meds>${icon('check')}Tout pris</button>` : ''}
    <button class="btn ${list.length ? 'ghost' : ''}" data-med-list>${icon(list.length ? 'edit' : 'plus')}${list.length ? 'Ma liste' : 'Ajouter un traitement'}</button>
    <h3>Pris ponctuellement ce jour</h3>${opts('prn', PRN, d.prn)}`;
}
// Après un choix : rafraîchit le strict nécessaire, sans perdre le focus
function refreshDay() {
  if (view !== 'day') return render(false);
  const d = dayOf(date);
  $('stools').innerHTML = stoolSection(d); $('meds').innerHTML = medSection(d); $('jump').innerHTML = jumpBar(d);
  $('view').querySelector('[data-wipe-day]').hidden = isEmpty(d);
}

function setView() {
  const n = Object.keys(db.days).length;
  const last = db.backup ? 'Dernière : ' + fmt(toDate(db.backup), { day: 'numeric', month: 'long', year: 'numeric' }) : 'Aucune sauvegarde';
  const item = (a, i, t, s, c = '') => `<button class="item ${c}" data-set="${a}">${icon(i)}<span>${t}<small>${s}</small></span></button>`;
  return `<header class="top"><h1>Réglages</h1><p style="margin-top:6px">${n} jour${n > 1 ? 's' : ''} enregistré${n > 1 ? 's' : ''} sur cet appareil</p></header>
    <div class="set"><div class="mode" role="group" aria-label="Luminosité">${Object.entries(MODES).map(([k, [l, i]]) =>
      `<button data-mode="${k}" aria-pressed="${k === look.mode}">${icon(i)}${l}</button>`).join('')}</div>
      <div class="skins" role="group" aria-label="Couleurs">${Object.entries(SKINS).map(([k, l]) =>
      `<button data-skin="${k}" aria-pressed="${k === look.skin}"><i></i>${l}</button>`).join('')}</div></div>
    <div class="set"><button class="item" data-set="flow" role="switch" aria-checked="${!db.noFlow}">${icon('cycle')}<span>Suivi des règles<small>${db.noFlow ? 'Masqué' : 'Affiché'}</small></span><i class="sw"></i></button></div>
    <div class="set">${item('export', 'down', 'Exporter', last)}${item('import', 'up', 'Importer', 'Fichier ou texte')}${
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
      <h3>Couleur</h3><div class="cols" role="group" aria-label="Couleur">${Object.entries(COLORS).map(([k, [l, c]]) => press('color', k, s.color === k, `<i style="background:${c}${k === 'pale' ? ';color:#3a2c12' : ''}">${icon('check')}</i>${l}`)).join('')}</div>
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
    : s.color === 'noir' || s.color === 'rouge' ? 'Couleur inhabituelle sans aliment ni fer en cause : avis médical rapide.'
    : s.color === 'pale' ? 'Selles pâles : parlez-en à votre médecin, sans attendre si les urines sont foncées ou la peau jaune.' : '';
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

/* ---------- 9. Liste des traitements ---------- */
function editMeds() {
  const d = $('ask'); guard();
  const used = id => Object.values(db.days).some(x => Object.hasOwn(x.meds, id));
  const draw = () => {
    d.innerHTML = `<h2>Mes traitements</h2>
      <form class="add"><input id="medName" maxlength="${MED_MAX}" autocomplete="off" enterkeyhint="done" aria-label="Nom du traitement" placeholder="Nom, dosage"><button class="round" aria-label="Ajouter">${icon('plus')}</button></form>
      <ul class="names">${db.meds.map(m => `<li class="${m.stop ? 'off' : ''}"><span>${esc(m.name)}${m.stop ? '<small>Arrêté</small>' : ''}</span>${
        m.stop ? `<button class="link" data-on="${m.id}">Reprendre</button>` : `<button class="link" data-off="${m.id}">${used(m.id) ? 'Arrêter' : 'Retirer'}</button>`}</li>`).join('')}</ul>
      <div class="foot"><button class="btn" data-ok>Terminé</button></div>`;
  };
  draw(); d.setAttribute('aria-label', 'Mes traitements');
  d.onsubmit = e => {
    e.preventDefault();
    const name = $('medName').value.trim(); if (!name) return;
    const old = db.meds.find(m => m.name.toLowerCase() === name.toLowerCase());
    if (old) old.stop = false; else db.meds.push({ id: 'm' + newId(), name, stop: false });
    save(); draw(); $('medName').focus();
  };
  d.onclick = e => {
    if (e.target === d || e.target.closest('[data-ok]')) return d.close();
    const b = e.target.closest('[data-on],[data-off]'); if (!b) return;
    const m = db.meds.find(x => x.id === (b.dataset.on || b.dataset.off));
    // Arrêter garde l'historique ; un traitement jamais noté est simplement retiré
    if (b.dataset.off && !used(m.id)) db.meds = db.meds.filter(x => x !== m); else m.stop = !!b.dataset.off;
    save(); draw();
  };
  d.onclose = () => { d.onsubmit = null; if (db && view === 'day') refreshDay(); };
  d.showModal();
}

/* ---------- 10. Résumé pour la consultation ---------- */
const plural = (n, w) => `${n} ${w}${n > 1 && !w.endsWith('s') ? 's' : ''}`;
const num = n => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
const short = k => fmt(toDate(k), { day: 'numeric', month: 'short', year: k.slice(0, 4) === today().slice(0, 4) ? undefined : 'numeric' });
const long = k => fmt(toDate(k), { day: 'numeric', month: 'long', year: 'numeric' });
const medName = id => (db.meds.find(m => m.id === id) || { name: '?' }).name;
const medLine = (id, m) => `pris ${plural(m.yes, 'jour')}, oublié ${plural(m.no, 'jour')}`;
const symLabel = k => SYMPTOMS[k][0].replace(/\u00ad/g, '');
const percent = (n, of) => of ? Math.round(n / of * 100) : 0;
const gap = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
const isLoose = s => s.type >= 6;

// Les calculs portent uniquement sur les jours renseignés : un jour vide n'est pas un jour sans symptôme
function summary(to = today(), length = period) {
  const all = Object.keys(db.days).sort().filter(k => k <= to);
  const from = length ? shift(to, 1 - length) : all[0] || to, keys = all.filter(k => k >= from);
  const s = { from, to, keys, span: gap(from, to) + 1, stools: 0, stoolDays: 0, max: 0, types: Array(8).fill(0), colors: {}, noColor: 0, loose: 0,
    blood: [], dark: [], red: [], pale: [], fever: [], severe: [], night: [], weights: [], spots: {}, when: {}, prn: {}, anti: [], mucus: 0, strain: 0, highDays: 0, gutDays: 0, both: 0,
    high: Array(5).fill(0), during: Array(5).fill(0), outside: Array(5).fill(0), sym: {}, meds: {} };
  for (const k of keys) {
    const d = db.days[k], n = d.stools.length, color = c => d.stools.some(x => x.color === c);
    s.stools += n; s.max = Math.max(s.max, n); if (n) s.stoolDays++;
    for (const x of d.stools) {
      s.types[x.type || 0]++; s.mucus += x.mucus; s.strain += x.strain; s.loose += isLoose(x);
      if (x.color) s.colors[x.color] = (s.colors[x.color] || 0) + 1; else s.noColor++;
    }
    if (hasBlood(d)) s.blood.push(k);
    if (color('noir')) s.dark.push(k); if (color('rouge')) s.red.push(k); if (color('pale')) s.pale.push(k);
    if (d.sym.includes('fievre')) s.fever.push(k);
    if (Math.max(d.high, d.during, d.outside) === 4) s.severe.push(k);
    if (d.sym.includes('reveil')) s.night.push(k);
    if (d.weight !== null) s.weights.push([k, d.weight]);
    if (d.prn.includes('ains') || d.prn.includes('aspirine')) s.anti.push(k);
    for (const f of ['spots', 'when', 'prn']) for (const x of d[f]) s[f][x] = (s[f][x] || 0) + 1;
    s.highDays += hasStomach(d); s.gutDays += hasGut(d); s.both += hasStomach(d) && hasGut(d);
    for (const f of ['high', 'during', 'outside']) if (d[f] !== null) s[f][d[f]]++;
    for (const x of d.sym) s.sym[x] = (s.sym[x] || 0) + 1;
    for (const [id, v] of Object.entries(d.meds)) {
      const m = s.meds[id] ||= { yes: 0, no: 0, first: k, last: k };
      if (v) m.yes++; else m.no++;
      m.last = k;
    }
  }
  s.typed = s.stools - s.types[0];
  return s;
}

// Règles : des jours notés à 3 jours d'écart au plus forment un épisode. Des traces isolées n'en sont pas un.
function cycles(s) {
  const groups = [];
  for (const k of s.keys.filter(k => db.days[k].flow)) {
    const g = groups.at(-1);
    if (g && gap(g.at(-1), k) <= 3) g.push(k); else groups.push([k]);
  }
  const list = groups.filter(g => g.some(k => db.days[k].flow >= 2));
  if (!list.length || db.noFlow) return null;
  const during = new Set(list.flat()), before = new Set(list.flatMap(g => [1, 2, 3].map(n => shift(g[0], -n))));
  // Comparaison à partir du premier épisode noté : avant, on ignore si les règles étaient suivies
  const keys = s.keys.filter(k => k >= shift(list[0][0], -3));
  const part = keep => {
    const days = keys.filter(keep).map(k => db.days[k]), st = days.flatMap(d => d.stools), typed = st.filter(x => x.type);
    return { n: days.length, perDay: days.length ? st.length / days.length : 0, loose: [typed.filter(isLoose).length, typed.length], high: [days.filter(hasStomach).length, days.length],
      gut: [days.filter(hasGut).length, days.length], strong: [days.filter(d => Math.max(d.high, d.during, d.outside) >= 3).length, days.length] };
  };
  const sym = {};
  for (const k of during) for (const x of db.days[k].sym) if (CYCLE.includes(x)) sym[x] = (sym[x] || 0) + 1;
  const gaps = list.slice(1).map((g, i) => gap(list[i][0], g[0]));
  return { list, gaps, sym, parts: [['Avant (3 j)', part(k => before.has(k) && !during.has(k))], ['Pendant', part(k => during.has(k))], ['Autres jours', part(k => !during.has(k) && !before.has(k))]],
    thin: list.length < 2 || part(k => during.has(k)).n < 5 };
}
const CROSS = [['Selles par jour', p => p.n ? [num(p.perDay)] : null], ['Molles ou liquides', p => p.loose], ['Estomac', p => p.high], ['Intestins', p => p.gut], ['Douleur forte ou sévère', p => p.strong]];

// Une journée en lignes [rubrique, texte], pour l'écran, le PDF et la copie
function dayLines(d) {
  const out = [], names = z => d.sym.filter(x => SYMPTOMS[x][2] === z).map(x => symLabel(x).toLowerCase()), pain = (f, l) => d[f] === null ? [] : [`douleur ${PAIN[d[f]].toLowerCase()}${l}`];
  if (d.stools.length) out.push(['Selles', [...d.stools].sort((a, b) => (a.time || '99').localeCompare(b.time || '99')).map(s => [
    s.time && s.time.replace(':', ' h '), s.type ? `type ${s.type} (${BRISTOL[s.type][0].toLowerCase()})` : 'type non noté', s.color && COLORS[s.color][0].toLowerCase(),
    s.blood && 'sang', s.mucus && 'glaires', s.strain && 'effort'].filter(Boolean).join(', ')).join(' ; ')]);
  for (const [l, a] of [['Estomac', [...pain('high', ''), ...names('s')]], ['Intestins', [...pain('during', ' pendant les selles'), ...pain('outside', ' hors selles'), ...names('i')]],
    ['Douleur', [d.spots.map(k => SPOTS[k].toLowerCase()).join(' et '), ...d.when.map(k => WHEN[k].toLowerCase())].filter(Boolean)], ['Général', [...names('g'), ...(d.weight === null ? [] : [`${num(d.weight)} kg`])]], ['Règles', db.noFlow ? [] : [...(d.flow ? [FLOW[d.flow].toLowerCase()] : []), ...names('r')]]]) if (a.length) out.push([l, a.join(', ')]);
  const med = v => Object.keys(d.meds).filter(id => d.meds[id] === v).map(medName).join(', ');
  if (med(1)) out.push(['Pris', med(1)]);
  if (med(0)) out.push(['Oublié', med(0)]);
  if (d.prn.length) out.push(['Ponctuel', d.prn.map(k => PRN[k].toLowerCase()).join(', ')]);
  if (withNotes) for (const [k, [l]] of Object.entries(SLOTS)) if (d.notes[k]) out.push([k === 'plus' ? 'Notes' : l, d.notes[k]]);
  return out;
}

// Frise : une colonne par jour, par semaine ou par mois. Tout est sur la même échelle de temps.
function overview(s) {
  const size = s.span <= 31 ? 1 : s.span <= 190 ? 7 : 30, n = Math.ceil(s.span / size), cols = [];
  for (let i = n - 1; i >= 0; i--) {
    const end = shift(s.to, -i * size), start = i === n - 1 ? s.from : shift(end, 1 - size);
    cols.push(s.keys.filter(k => k >= start && k <= end).map(k => db.days[k]));
  }
  // Un jour seul montre l'intensité ; une semaine ou un mois, la part des jours concernés
  const level = (is, force) => days => size === 1 ? (is(days[0]) ? Math.max(.35, force(days[0]) / 4) : 0) : days.filter(is).length / days.length;
  const rows = [['Selles', 'stool', days => Math.min(1, days.reduce((a, d) => a + d.stools.length, 0) / days.length / 4)],
    ['Molles', 'stool', level(d => d.stools.some(isLoose), () => 3)], ['Sang', 'blood', days => days.some(hasBlood) ? 1 : 0],
    ['Estomac', 'pain', level(hasStomach, d => d.high)], ['Intestins', 'gut', level(hasGut, d => Math.max(d.during, d.outside))],
    s.night.length && ['Réveils', 'symp', level(d => d.sym.includes('reveil'), () => 4)], !db.noFlow && ['Règles', 'flow', level(d => d.flow > 0, d => d.flow)]].filter(Boolean);
  return `<section class="sec grid"><div class="head">${icon('grid')}<h2>Vue d’ensemble</h2><span class="n">${{ 1: 'par jour', 7: 'par semaine', 30: 'par mois' }[size]}</span></div>
    <div role="img" aria-label="Évolution des selles, du sang, de l’estomac, des intestins et des règles du ${long(s.from)} au ${long(s.to)}">${rows.map(([l, c, f]) => `<div class="line ${c}"><span>${l}</span>${cols.map(days => {
      const v = days.length ? f(days) : null;
      return v === null ? '<i class="na"></i>' : v ? `<i class="on" style="--v:${Math.round(25 + 75 * v)}%"></i>` : '<i></i>';
    }).join('')}</div>`).join('')}<div class="line ends"><span></span><b>${short(s.from)}</b><b>${short(s.to)}</b></div></div>
    <p class="tip">Plus c’est foncé, plus c’est ${size === 1 ? 'intense' : 'fréquent'}. Sang : plein dès un jour noté. Trait fin : rien de renseigné.</p></section>`;
}

const status = m => {
  const nb = t => { const x = /^[<>≤≥]?(-?\d+(?:[.,]\d+)?)$/.exec(t.replace(/\s/g, '')); return x ? +x[1].replace(',', '.') : null; };
  const v = nb(m.value), lo = nb(m.low), hi = nb(m.high), sign = m.value.trim()[0];
  if (v === null || (lo === null && hi === null)) return m.flag;
  if (lo !== null && (v < lo || (sign === '<' && v <= lo))) return 'low';
  return hi !== null && (v > hi || (sign === '>' && v >= hi)) ? 'high' : 'ok';
};
const STATUS = { low: 'Bas', high: 'Haut', abn: 'Hors norme', ok: 'Normal', '': '' };
const isOut = m => ['low', 'high', 'abn'].includes(status(m));
const norm = m => m.low && m.high ? `${m.low} à ${m.high}` : m.high ? `≤ ${m.high}` : m.low ? `≥ ${m.low}` : '';
const examsSorted = () => [...db.exams].sort((a, b) => b.date.localeCompare(a.date));
const examName = e => EXAMS[e.type] + (e.title ? ` : ${e.title}` : '');
// Résultat précédent du même marqueur, pour situer l'évolution
function earlier(e, m) {
  const name = m.name.trim().toLowerCase(); if (!name) return null;
  for (const x of examsSorted()) if (x.date < e.date) { const o = x.markers.find(y => y.name.trim().toLowerCase() === name && y.value); if (o) return `${o.value} le ${short(x.date)}`; }
  return null;
}
function markerRows(e) {
  const list = e.markers.filter(m => m.name || m.value).sort((a, b) => isOut(b) - isOut(a));
  return list.length ? `<ul class="marks">${list.map(m => {
    const st = status(m), old = earlier(e, m);
    return `<li class="${isOut(m) ? 'out' : ''}"><span>${esc(m.name || 'Résultat')}<small>${[norm(m) && `Norme ${esc(norm(m))}`, old && `avant : ${esc(old)}`].filter(Boolean).join(' · ')}</small></span><b>${esc(m.value)} ${esc(m.unit)}${st && st !== 'ok' ? `<em>${STATUS[st]}</em>` : ''}</b></li>`;
  }).join('')}</ul>` : '';
}

// Évolution du poids sur la période : première et dernière mesure
function weightLine(s) {
  if (!s.weights.length) return null;
  const [k0, a] = s.weights[0], [k1, b] = s.weights.at(-1), diff = Math.round((b - a) * 10) / 10;
  return { drop: a > b && (a - b) / a >= .05, text: k0 === k1 ? `${num(b)} kg le ${short(k1)}` : `${num(a)} kg le ${short(k0)}, ${num(b)} kg le ${short(k1)} (${diff > 0 ? '+' : ''}${num(diff)} kg)` };
}
const profileLines = () => [...['sante', 'operations', 'allergies'].filter(k => db.profile[k]).map(k => [PROFILE[k][0], db.profile[k]]),
  ...(db.profile.family.length || db.profile.famille ? [['Famille', [db.profile.family.map(k => FAMILY[k]).join(', '), db.profile.famille].filter(Boolean).join('. ')]] : [])];

function sumView() {
  const s = summary(), prev = period ? summary(shift(s.from, -1)) : null, before = prev && prev.keys.length >= 5 ? prev : null;
  const bars = rows => { const max = Math.max(1, ...rows.map(r => r[1])); return `<ul class="bars">${rows.map(([l, n]) => `<li><span>${l}</span><i>${n ? `<u style="width:${n / max * 100}%"></u>` : ''}</i><b>${n}</b></li>`).join('')}</ul>`; };
  const chips = [[30, '30 jours'], [90, '3 mois'], [180, '6 mois'], [0, 'Tout']].map(([v, l]) => `<button data-period="${v}" aria-pressed="${period === v}">${l}</button>`).join('');
  const N = s.keys.length;
  const top = `<header class="top"><h1>Résumé<span class="paper"> du suivi digestif</span></h1><p>Du ${long(s.from)} au ${long(s.to)}<br>${plural(N, 'jour')} renseigné${N > 1 ? 's' : ''} sur ${s.span}</p>
    <p class="paper">Nom : ……………………………………………</p><p class="paper tiny">Données saisies par la personne suivie, sans interprétation médicale. Les pourcentages portent sur les jours renseignés : un jour vide n’est pas un jour sans symptôme.</p><div class="chips" role="group" aria-label="Période">${chips}</div></header>`;
  const exams = examsSorted();
  if (!N && !exams.length && !db.questions.length && !profileLines().length) return `${top}<p class="sec">Aucune saisie sur cette période.</p>`;

  /* À signaler */
  const kg = weightLine(s);
  const flag = (list, i, l) => list.length && `<li>${icon(i)}<span><b>${l} : ${plural(list.length, 'jour')}</b>${list.map(short).join(', ')}</span></li>`;
  const odd = exams.filter(e => e.date >= shift(today(), -365)).flatMap(e => e.markers.filter(isOut).map(m => `${m.name} ${m.value} ${m.unit}`.trim() + ` (${STATUS[status(m)].toLowerCase()}, ${short(e.date)})`));
  const alerts = [flag(s.blood, 'drop', 'Sang dans les selles'), flag(s.dark, 'alert', 'Selles noires'), flag(s.red, 'alert', 'Selles rougeâtres'), flag(s.pale, 'alert', 'Selles pâles'), flag(s.severe, 'pulse', 'Douleur sévère'), flag(s.fever, 'thermo', 'Fièvre'), flag(s.night, 'moon', 'Réveil la nuit à cause du ventre'), flag(s.anti, 'pill', 'Anti-inflammatoire ou aspirine'),
    kg && kg.drop && `<li>${icon('steth')}<span><b>Poids en baisse</b>${kg.text}</span></li>`,
    odd.length && `<li>${icon('lab')}<span><b>Résultats hors norme (12 mois)</b>${esc(odd.join(', '))}</span></li>`].filter(Boolean).join('');

  /* Chiffres clés, avec la période précédente de même durée */
  const fact = (v, l, f, c) => `<div class="${c}"><strong>${v}</strong>${l}${before ? `<small>avant : ${f(before)}</small>` : ''}</div>`;
  const rate = x => x.stoolDays ? num(x.stools / x.stoolDays) : '–', pc = (n, of) => of ? `${percent(n, of)} %` : '–';
  const facts = `<section class="sec facts">${fact(rate(s), 'selles par jour, les jours avec selles', rate, 'stool')}${fact(pc(s.loose, s.typed), 'de selles molles ou liquides', x => pc(x.loose, x.typed), 'stool')}${
    fact(pc(s.highDays, N), `des jours : estomac (${s.highDays}\u00a0j)`, x => pc(x.highDays, x.keys.length), 'pain')}${fact(pc(s.gutDays, N), `des jours : intestins (${s.gutDays}\u00a0j)`, x => pc(x.gutDays, x.keys.length), 'gut')}</section>`;

  /* Selles : consistance et couleur */
  const t = s.types, big = Math.max(1, ...t.slice(1)), tint = Object.keys(COLORS).filter(k => s.colors[k]), colored = s.stools - s.noColor;
  const stools = `<section class="sec stool"><div class="head">${bristol(4)}<h2>Selles</h2><span class="n">${s.stools}, max. ${s.max} par jour</span></div>${s.typed ? `<h3>Consistance</h3><div class="seven">${[1, 2, 3, 4, 5, 6, 7].map(i =>
      `<div aria-label="Type ${i}, ${BRISTOL[i][0]} : ${t[i]}"><b>${t[i] || ''}</b><i><u style="height:${t[i] / big * 100}%"></u></i>${bristol(i)}<span>${i}</span></div>`).join('')}</div>
      <p class="split">Dures (1-2) <b>${pc(t[1] + t[2], s.typed)}</b> · Intermédiaires (3-5) <b>${pc(t[3] + t[4] + t[5], s.typed)}</b> · Molles ou liquides (6-7) <b>${pc(s.loose, s.typed)}</b></p>` : '<p>Aucun type noté.</p>'}
      <h3>Couleur</h3>${colored ? `<div class="strip" aria-hidden="true">${tint.map(k => `<i style="flex:${s.colors[k]};background:${COLORS[k][1]}"></i>`).join('')}</div><ul class="tints">${tint.sort((a, b) => s.colors[b] - s.colors[a]).map(k =>
      `<li><i style="background:${COLORS[k][1]}"></i>${COLORS[k][0]}<b>${s.colors[k]} (${pc(s.colors[k], colored)})</b></li>`).join('')}</ul>${s.noColor ? `<p class="tip">Couleur non notée : ${plural(s.noColor, 'selle')}.</p>` : ''}` : '<p>Aucune couleur notée.</p>'}${
      s.mucus || s.strain ? `<p class="split">Glaires <b>${s.mucus}</b> · Effort <b>${s.strain}</b></p>` : ''}</section>`;

  /* Estomac et intestins, côte à côte sur papier */
  const pain = (f, l) => { const a = s[f], n = a.reduce((x, y) => x + y); return n ? `<h3>${l}</h3><div class="strip lv" aria-hidden="true">${a.map((x, i) => x ? `<i style="flex:${x};--k:${i}"></i>` : '').join('')}</div><p class="split">${[4, 3, 2, 1, 0].filter(i => a[i]).map(i => `${PAIN[i]} <b>${a[i]} j</b>`).join(' · ')}</p>` : ''; };
  const syms = z => { const a = zone(z).filter(k => s.sym[k]).sort((x, y) => s.sym[y] - s.sym[x]); return a.length ? `<h3>Symptômes, en jours</h3>${bars(a.map(k => [symLabel(k), s.sym[k]]))}` : ''; };
  const old = db.since && s.keys.some(k => k < db.since && db.days[k].outside !== null);
  const organ = (c, i, h, sub, days, body, note = '') => `<section class="sec ${c}"><div class="head">${icon(i)}<h2>${h}<small>${sub}</small></h2><span class="n">${days} j sur ${N}</span></div>${body || '<p>Rien de noté.</p>'}${note}</section>`;
  const organs = `<div class="duo">${organ('pain', 'stomach', 'Estomac', 'Haut du ventre', s.highDays, pain('high', 'Douleur') + syms('s'))}${
    organ('gut', 'gut', 'Intestins', 'Bas du ventre, transit', s.gutDays, pain('during', 'Douleur pendant les selles') + pain('outside', 'Douleur hors selles') + syms('i'),
      old ? `<p class="tip">Avant le ${long(db.since)}, la douleur hors selles était notée sans préciser haut ou bas du ventre.</p>` : '')}</div>${
    s.both ? `<p class="sec both">Estomac et intestins le même jour : <b>${plural(s.both, 'jour')}</b></p>` : ''}`;
  const general = kg || zone('g').some(k => s.sym[k]) ? `<section class="sec symp"><div class="head">${icon('steth')}<h2>État général</h2><span class="n">en jours</span></div>${bars(zone('g').filter(k => s.sym[k]).map(k => [symLabel(k), s.sym[k]]))}${kg ? `<p class="split">Poids : <b>${kg.text}</b></p>` : ''}</section>` : '';

  /* Où et quand la douleur */
  const hot = Math.max(1, ...Object.values(s.spots)), located = Object.keys(s.spots).length || Object.keys(s.when).length;
  const where = located ? `<section class="sec symp where"><div class="head">${icon('aim')}<h2>Où et quand la douleur</h2><span class="n">en jours</span></div><div class="pair">${belly((k, l) =>
    `<p class="${s.spots[k] ? 'on' : ''}" style="--v:${s.spots[k] ? Math.round(20 + 80 * s.spots[k] / hot) : 0}%">${l}<b>${s.spots[k] || ''}</b></p>`, ['Côté droit', 'Côté gauche'])}${Object.keys(s.when).length ? bars(Object.entries(s.when).sort((a, b) => b[1] - a[1]).map(([k, n]) => [WHEN[k], n])) : ''}</div></section>` : '';

  /* Règles et digestion */
  const c = cycles(s);
  const flow = db.noFlow ? '' : `<section class="sec flow"><div class="head">${icon('cycle')}<h2>Règles et digestion</h2>${c ? `<span class="n">${plural(c.list.length, 'épisode')}</span>` : ''}</div>${c ? `
      <p>${c.list.map(g => g.length > 1 ? `du ${short(g[0])} au ${short(g.at(-1))}` : short(g[0])).join(', ')}${c.gaps.length ? `<br>Écart entre deux débuts : ${c.gaps.join(', ')} jours.` : ''}</p>
      <table><thead><tr><td></td>${c.parts.map(([l, p]) => `<th scope="col">${l}<small>${p.n} j notés</small></th>`).join('')}</tr></thead><tbody>${CROSS.map(([l, f]) => `<tr><th scope="row">${l}</th>${c.parts.map(([, p]) => {
        const v = f(p); return !v || v[1] === 0 ? '<td>–</td>' : v.length === 1 ? `<td><b>${v[0]}</b></td>` : `<td><b>${percent(...v)} %</b><small>${v[0]} sur ${v[1]}</small></td>`; }).join('')}</tr>`).join('')}</tbody></table>
      ${Object.keys(c.sym).length ? `<h3>Pendant les règles, en jours</h3>${bars(Object.entries(c.sym).sort((a, b) => b[1] - a[1]).map(([k, n]) => [symLabel(k), n]))}` : ''}
      <p class="tip">${c.thin ? 'Encore peu de données : comptez au moins 2 ou 3 cycles notés avant de comparer.' : 'Simple comparaison de fréquences : elle ne prouve pas un lien de cause.'}</p>` : '<p>Aucune période de règles notée. Notez-les dans la saisie pour comparer avec les symptômes digestifs.</p>'}</section>`;

  const meds = Object.entries(s.meds);
  const treat = `<section class="sec med"><div class="head">${icon('pill')}<h2>Traitement</h2></div>${meds.length ? `<ul class="meds sumup">${meds.map(([id, m]) =>
      `<li><b>${esc(medName(id))}</b><span>${medLine(id, m)}<br><em>. </em>${m.first === m.last ? 'Noté le ' + short(m.first) : `Noté du ${short(m.first)} au ${short(m.last)}`}</span></li>`).join('')}</ul>` : '<p>Aucun traitement suivi noté.</p>'}${Object.keys(s.prn).length ? `<h3>Pris ponctuellement, en jours</h3>${bars(Object.entries(s.prn).sort((a, b) => b[1] - a[1]).map(([k, n]) => [PRN[k].replace(/ \(.*/, ''), n]))}` : ''}</section>`;
  const open = db.questions.filter(q => !q.done), who = profileLines();
  const asks = `<section class="sec symp asks ${open.length ? '' : 'none'}"><div class="head">${icon('ask')}<h2>Mes questions</h2><button class="act" data-go-ask aria-label="Modifier mes questions et mon profil">${icon('edit')}</button></div>${open.length ? `<ol>${open.map(q => `<li>${esc(q.text)}</li>`).join('')}</ol>` : '<p>Aucune question notée pour l’instant.</p>'}</section>`;
  const about = who.length ? `<section class="sec symp"><div class="head">${icon('user')}<h2>Profil de santé</h2></div><dl>${who.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></section>` : '';
  const labs = exams.length ? `<section class="sec lab"><div class="head">${icon('lab')}<h2>Analyses</h2><span class="n">${exams.length > 5 ? '5 dernières' : exams.length}</span></div>${exams.slice(0, 5).map(e =>
    `<article><h3>${short(e.date)} · ${esc(examName(e))}</h3>${markerRows(e)}${e.obs ? `<p>${esc(e.obs)}</p>` : ''}</article>`).join('')}</section>` : '';
  const days = `<section class="sec journal"><button class="check" data-days aria-pressed="${withDays}">${icon('check')}Ajouter le détail jour par jour</button>${withDays ? `
      <button class="check" data-notes aria-pressed="${withNotes}">${icon('check')}Inclure repas et notes</button><h2>Jour par jour</h2>
      ${s.keys.map(k => [k, dayLines(db.days[k])]).filter(x => x[1].length).reverse().map(([k, l]) => `<article><h3>${fmt(toDate(k), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</h3><dl>${
        l.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></article>`).join('')}` : ''}</section>`;

  return `${top}${N ? facts : ''}
    <section class="sec blood ${alerts ? 'alert' : ''}"><div class="head">${icon('alert')}<h2>À signaler</h2></div>${alerts ? `<ul class="alerts">${alerts}</ul>` : '<p>Ni sang, ni couleur inhabituelle, ni douleur sévère, ni fièvre, ni réveil la nuit notés.</p>'}</section>
    ${asks}${about}${N ? overview(s) + organs + where + stools + flow + general + treat : ''}${labs}${N ? days : ''}
    <div class="dock"><button class="btn" data-print>${icon('print')}PDF ou imprimer</button><button class="round" data-copy aria-label="Copier le résumé en texte">${icon('copy')}</button></div>`;
}
function summaryText() {
  const s = summary(), N = s.keys.length, L = ['RÉSUMÉ DU SUIVI DIGESTIF', `Du ${long(s.from)} au ${long(s.to)}`, `${N} jour(s) renseigné(s) sur ${s.span}`, ''];
  const levels = a => a.map((n, i) => n ? `${PAIN[i].toLowerCase()} ${plural(n, 'jour')}` : '').filter(Boolean).reverse().join(', ');
  const names = z => zone(z).filter(k => s.sym[k]).sort((a, b) => s.sym[b] - s.sym[a]).map(k => `${symLabel(k).toLowerCase()} ${plural(s.sym[k], 'jour')}`).join(', ');
  L.push(`Sang : ${s.blood.length ? s.blood.map(short).join(', ') : 'aucun noté'}`);
  for (const [k, l] of [['dark', 'Selles noires'], ['red', 'Selles rougeâtres'], ['pale', 'Selles pâles'], ['severe', 'Douleur sévère'], ['fever', 'Fièvre'], ['night', 'Réveil la nuit à cause du ventre'], ['anti', 'Anti-inflammatoire ou aspirine']]) if (s[k].length) L.push(`${l} : ${s[k].map(short).join(', ')}`);
  const kg = weightLine(s), open = db.questions.filter(q => !q.done), who = profileLines(), count = (o, map) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${map[k].toLowerCase()} ${plural(n, 'jour')}`).join(', ');
  if (kg) L.push(`Poids : ${kg.text}`);
  if (open.length) L.push('', 'MES QUESTIONS', ...open.map((q, i) => `${i + 1}. ${q.text}`));
  if (who.length) L.push('', 'PROFIL DE SANTÉ', ...who.map(([a, b]) => `${a} : ${b}`));
  if (s.stools) L.push('', 'SELLES', `${s.stools} au total, ${num(s.stools / s.stoolDays)} par jour avec selles, ${s.max} au maximum`,
    `Bristol : ${s.types.map((n, i) => i && n ? `type ${i} ×${n}` : '').filter(Boolean).join(', ') || 'non noté'}`,
    `Couleur : ${Object.keys(COLORS).filter(k => s.colors[k]).map(k => `${COLORS[k][0].toLowerCase()} ×${s.colors[k]}`).join(', ') || 'non notée'}`);
  const block = (h, days, rows) => { L.push('', `${h} : ${plural(days, 'jour')} sur ${N}`); for (const [l, t] of rows) if (t) L.push(`${l} : ${t}`); };
  block('ESTOMAC', s.highDays, [['Douleur', levels(s.high)], ['Symptômes', names('s')]]);
  block('INTESTINS', s.gutDays, [['Douleur pendant les selles', levels(s.during)], ['Douleur hors selles', levels(s.outside)], ['Symptômes', names('i')]]);
  if (Object.keys(s.spots).length) L.push('', `ENDROIT DE LA DOULEUR : ${count(s.spots, SPOTS)}`);
  if (Object.keys(s.when).length) L.push(`MOMENT : ${count(s.when, WHEN)}`);
  if (names('g')) L.push('', `ÉTAT GÉNÉRAL : ${names('g')}`);
  const c = cycles(s);
  if (c) {
    L.push('', 'RÈGLES', c.list.map(g => `${short(g[0])} au ${short(g.at(-1))}`).join(', '));
    for (const [l, f] of CROSS) L.push(`${l} : ${c.parts.map(([h, p]) => { const v = f(p); return `${h.toLowerCase()} ${!v || v[1] === 0 ? '–' : v.length === 1 ? v[0] : `${percent(...v)} % (${v[0]}/${v[1]})`}`; }).join(' | ')}`);
    if (c.thin) L.push('Encore peu de cycles notés pour comparer.');
  }
  if (Object.keys(s.meds).length || Object.keys(s.prn).length) L.push('', 'TRAITEMENT');
  if (Object.keys(s.prn).length) L.push(`Ponctuellement : ${count(s.prn, PRN)}`);
  for (const [id, m] of Object.entries(s.meds)) L.push(`${medName(id)} : ${medLine(id, m)}`);
  const exams = examsSorted().slice(0, 5);
  if (exams.length) L.push('', 'ANALYSES');
  for (const e of exams) L.push(`${long(e.date)}, ${examName(e)}${e.markers.length ? ' : ' + e.markers.map(m => `${m.name} ${m.value} ${m.unit}`.trim() + (norm(m) ? ` [norme ${norm(m)}]` : '') + (isOut(m) ? ` (${STATUS[status(m)].toUpperCase()})` : '')).join(', ') : ''}${e.obs ? `. ${e.obs}` : ''}`);
  if (withDays) {
    L.push('', 'JOUR PAR JOUR');
    for (const k of [...s.keys].reverse()) { const l = dayLines(db.days[k]); if (l.length) L.push(`${long(k)} : ${l.map(([a, b]) => `${a} : ${b}`).join(' | ')}`); }
  }
  return L.join('\n');
}
async function printSummary() {
  if (window.top !== window) return ask('Impression indisponible ici', 'Ouvrez l’app installée sur votre téléphone, ou copiez le résumé en texte.', [['Compris', null]]);
  if (!await ask('Créer le PDF', 'Choisissez « Enregistrer au format PDF ». Ce fichier ne sera pas protégé par votre code.', [['Continuer', true], ['Annuler', null, 'line']]) || !db) return;
  const title = document.title; document.title = `Resume-digestif-${today()}`;   // nom proposé pour le fichier
  window.print(); setTimeout(() => { document.title = title; }, 1000);
}

/* ---------- 10 bis. Dossier : analyses médicales et fiches d'information ---------- */
function fileView() {
  const top = `<header class="top"><h1>Dossier</h1><div class="chips three-up" role="group" aria-label="Feuillet">${[['exams', 'Analyses'], ['me', 'Mon profil'], ['infos', 'Infos maladies']].map(([k, l]) =>
    `<button data-folder="${k}" aria-pressed="${folder === k}">${l}</button>`).join('')}</div></header>`;
  if (folder === 'infos') return top + infoView();
  if (folder === 'me') return top + meView();
  const list = examsSorted();
  return `${top}<div class="sec lab intro"><button class="btn" data-new-exam>${icon('plus')}Ajouter une analyse</button></div>${list.length ? list.map(e => `
    <section class="sec lab"><div class="head">${icon('lab')}<h2>${EXAMS[e.type]}<small>${long(e.date)}</small></h2><button class="act" data-exam="${e.id}" aria-label="Modifier : ${esc(examName(e))}">${icon('edit')}</button></div>
      ${e.title ? `<p><b>${esc(e.title)}</b></p>` : ''}${markerRows(e)}${e.obs ? `<p>${esc(e.obs)}</p>` : ''}${/^https?:\/\//i.test(e.link) ? `<p><a href="${esc(e.link)}" target="_blank" rel="noopener noreferrer">${icon('ext')}Ouvrir le lien</a></p>` : e.link ? `<p class="tip">Référence : ${esc(e.link)}</p>` : ''}
      ${e.files.map(f => `<button class="doc" data-file="${f.id}">${icon(f.mime === 'application/pdf' ? 'file' : 'photo')}<span>${esc(f.name)}</span></button>`).join('')}</section>`).join('')
    : `<p class="sec">Gardez ici vos comptes rendus : photo ou PDF, date, résultats principaux et valeurs hors norme. Tout est chiffré sur ce téléphone.</p>`}<div class="pad"></div>`;
}

function meView() {
  const area = k => `<div class="slot"><label for="p-${k}">${PROFILE[k][0]}</label><textarea id="p-${k}" data-prof="${k}" rows="2" maxlength="${NOTE_MAX}" placeholder="${PROFILE[k][1]}">${esc(db.profile[k] || '')}</textarea></div>`;
  return `<section class="sec symp"><div class="head">${icon('ask')}<h2>Questions pour le médecin<small>Affichées dans le résumé</small></h2></div>
      <form class="add"><input id="newQ" maxlength="200" autocomplete="off" enterkeyhint="done" aria-label="Nouvelle question" placeholder="Écrire une question"><button class="round" aria-label="Ajouter">${icon('plus')}</button></form>
      ${db.questions.length ? `<ul class="qs">${db.questions.map(q => `<li class="${q.done ? 'off' : ''}"><button class="check" data-asked="${q.id}" aria-pressed="${q.done}" aria-label="Posée">${icon('check')}</button><span>${esc(q.text)}</span><button class="act" data-unask="${q.id}" aria-label="Supprimer">${icon('trash')}</button></li>`).join('')}</ul><p class="tip">Cochez une question posée : elle quitte le résumé.</p>` : ''}</section>
    <section class="sec symp"><div class="head">${icon('user')}<h2>Mon profil de santé</h2></div>${['sante', 'operations', 'allergies'].map(area).join('')}</section>
    <section class="sec symp"><div class="head">${icon('heart')}<h2>Dans ma famille<small>Parents, frères, sœurs, enfants</small></h2></div><div class="opts" role="group">${Object.entries(FAMILY).map(([k, l]) => `<button data-fam="${k}" aria-pressed="${db.profile.family.includes(k)}">${l}</button>`).join('')}</div>${area('famille')}</section><div class="pad"></div>`;
}

let examId = null, draft = null;
const exam = () => db.exams.find(e => e.id === examId) || draft;
const keepExam = () => { if (draft) { db.exams.push(draft); draft = null; } };
function openExam(id) {
  guard(); examId = id;
  if (!id) { draft = { id: newId(), date: today(), type: 'sang', title: '', obs: '', link: '', markers: [], files: [] }; examId = draft.id; }
  drawExam(id ? 'Modifier l’analyse' : 'Nouvelle analyse');
  $('exam').showModal(); $('exam').scrollTop = 0;
}
function drawExam(title) {
  const e = exam(), d = $('exam'); title ||= d.querySelector('h2').textContent;
  const field = (i, k, l, ph, more = '') => `<label>${l}<input data-m="${i}" data-k="${k}" id="m-${i}-${k}" value="${esc(e.markers[i][k])}" placeholder="${ph}" autocomplete="off" ${more}></label>`;
  d.innerHTML = `<div class="bar"><h2 tabindex="-1" autofocus>${title}</h2><button class="round" data-done aria-label="Fermer">${icon('x')}</button></div><div class="in lab">
    <div class="form"><label>Date<input type="date" id="examDate" data-e="date" max="${today()}" value="${e.date}"></label>
      <label>Type d’examen<select id="examType" data-e="type">${Object.entries(EXAMS).map(([k, l]) => `<option value="${k}" ${k === e.type ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="all">Précision<input id="examTitle" data-e="title" maxlength="80" value="${esc(e.title)}" placeholder="Bilan de juin, laboratoire…"></label></div>
    <h3>Documents</h3>${e.files.map(f => `<div class="docrow"><button class="doc" data-file="${f.id}">${icon(f.mime === 'application/pdf' ? 'file' : 'photo')}<span>${esc(f.name)}</span></button><button class="act" data-unfile="${f.id}" aria-label="Retirer ${esc(f.name)}">${icon('trash')}</button></div>`).join('')}
      <button class="btn soft" data-pick>${icon('clip')}Photo ou PDF</button><input type="file" id="examFile" accept="application/pdf,image/*" multiple hidden>
    <h3>Résultats principaux</h3><datalist id="names">${MARKERS.map(m => `<option value="${m}">`).join('')}</datalist>
      ${e.markers.map((m, i) => `<fieldset class="mark"><div class="docrow"><label>Marqueur ou résultat<input data-m="${i}" data-k="name" id="m-${i}-name" list="names" maxlength="60" value="${esc(m.name)}" placeholder="CRP, ferritine…" autocomplete="off"></label><button class="act" data-unmark="${i}" aria-label="Retirer ce résultat">${icon('trash')}</button></div>
        <div class="four-up">${field(i, 'value', 'Valeur', '', 'maxlength="40"')}${field(i, 'unit', 'Unité', 'mg/L', 'maxlength="20"')}${field(i, 'low', 'Norme min.', '', 'inputmode="decimal" maxlength="20"')}${field(i, 'high', 'Norme max.', '', 'inputmode="decimal" maxlength="20"')}</div><div class="verdict" id="v-${i}">${verdict(i)}</div></fieldset>`).join('')}
      <button class="btn soft" data-mark>${icon('plus')}Ajouter un résultat</button>${e.markers.length ? '<p class="tip">Recopiez les normes de votre compte rendu : elles changent d’un laboratoire à l’autre.</p>' : ''}
    <h3><label for="examObs">Observations</label></h3><textarea id="examObs" data-e="obs" maxlength="600" rows="3" placeholder="Conclusion du compte rendu, avis du médecin…">${esc(e.obs)}</textarea>
    <h3><label for="examLink">Lien ou référence</label></h3><input id="examLink" data-e="link" maxlength="300" value="${esc(e.link)}" placeholder="Adresse web ou numéro de dossier" autocomplete="off">
    <div class="foot"><button class="btn" data-done>Terminé</button><button class="btn line bad" data-drop ${draft ? 'hidden' : ''}>${icon('trash')}Supprimer</button></div></div>`;
}
// Calculé si la valeur et une norme sont des nombres, sinon à cocher soi-même
function verdict(i) {
  const m = exam().markers[i], st = status(m);
  if (norm(m) && st && status({ ...m, flag: '' })) return `<b class="${isOut(m) ? 'out' : ''}">${st === 'ok' ? 'Dans la norme' : `Hors norme : ${STATUS[st].toLowerCase()}`}</b>`;
  return `<button class="check" data-abn="${i}" aria-pressed="${m.flag === 'abn'}">${icon('check')}Hors norme</button>`;
}
$('exam').addEventListener('input', ev => {
  const t = ev.target, a = t.dataset, e = exam(); if (!db || !e) return;
  if (a.e === 'date') { if (!DAY.test(t.value) || t.value > today()) return; e.date = t.value; }
  else if (a.e) e[a.e] = t.value;
  else if (a.m) { e.markers[a.m][a.k] = t.value; $('v-' + a.m).innerHTML = verdict(a.m); }
  else return;
  keepExam(); $('exam').querySelector('[data-drop]').hidden = false;
  clearTimeout(noteTimer); noteTimer = setTimeout(save, 500);
});
$('exam').addEventListener('change', async ev => {
  if (ev.target.id !== 'examFile') return;
  const list = [...ev.target.files], e = exam(); ev.target.value = '';
  for (const f of list) if (!await addFile(f, e)) return;
  if (db && $('exam').open) redrawExam();
});
function redrawExam() { const y = $('exam').scrollTop; drawExam(); $('exam').scrollTop = y; }
$('exam').onclick = async ev => {
  if (ev.target === $('exam') || ev.target.closest('[data-done]')) return $('exam').close();
  const b = ev.target.closest('button'); if (!b) return;
  const a = b.dataset, e = exam();
  if ('pick' in a) $('examFile').click();
  else if ('mark' in a) { e.markers.push({ name: '', value: '', unit: '', low: '', high: '', flag: '' }); redrawExam(); $(`m-${e.markers.length - 1}-name`).focus(); }
  else if (a.unmark) { e.markers.splice(+a.unmark, 1); if (!draft) save(); redrawExam(); }
  else if (a.abn) { const m = e.markers[a.abn]; m.flag = m.flag === 'abn' ? '' : 'abn'; keepExam(); save(); $('v-' + a.abn).innerHTML = verdict(a.abn); }
  else if (a.file) showFile(a.file);
  else if (a.unfile) {
    if (!await ask('Retirer ce document ?', 'Il sera effacé de l’application.', [['Retirer', true, 'bad'], ['Garder', null, 'line']]) || !db) return;
    e.files = e.files.filter(f => f.id !== a.unfile); await save(); files.del(a.unfile).catch(() => {}); redrawExam();
  } else if ('drop' in a) {
    if (!await ask('Supprimer cette analyse ?', 'Ses résultats et ses documents seront effacés.', [['Supprimer', true, 'bad'], ['Garder', null, 'line']]) || !db) return;
    db.exams = db.exams.filter(x => x !== e); await save('Supprimée'); for (const f of e.files) files.del(f.id).catch(() => {});
    $('exam').close();
  }
};
$('exam').addEventListener('close', () => {
  if (!db) { draft = null; return; }
  const e = exam();
  if (e && !draft) {      // retire les lignes et les fiches laissées vides
    e.markers = e.markers.filter(m => m.name.trim() || m.value.trim());
    if (!e.title && !e.obs && !e.link && !e.markers.length && !e.files.length) db.exams = db.exams.filter(x => x !== e);
    save('');
  }
  draft = null; examId = null; render(false);
});

// Photo : réduite et convertie en JPEG. PDF : gardé tel quel. Puis chiffrement et rangement sur l'appareil.
async function addFile(f, e) {
  let buf, mime = 'image/jpeg', name = f.name || 'Document';
  try {
    if (f.type === 'application/pdf') {
      if (f.size > 12e6) { toast('Document trop lourd : 12 Mo au maximum'); return false; }
      buf = await f.arrayBuffer(); mime = 'application/pdf';
    } else {
      const img = await createImageBitmap(f), k = Math.min(1, 2200 / Math.max(img.width, img.height));
      const c = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) }), x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); img.close();
      buf = await (await new Promise(ok => c.toBlob(ok, 'image/jpeg', .86))).arrayBuffer(); name = name.replace(/\.\w+$/, '') + '.jpg';
    }
  } catch { toast('Format non reconnu : photo ou PDF'); return false; }
  if (!db) return false;
  const id = newId();
  try { await files.put(id, await sealFile(buf, await myKey())); } catch { toast('Échec : espace insuffisant sur l’appareil'); return false; }
  if (!db) return false;
  e.files.push({ id, name: name.slice(0, 120), mime, size: buf.byteLength }); keepExam();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  await save('Document ajouté');
  return true;
}
async function showFile(id) {
  const f = db.exams.flatMap(e => e.files).find(x => x.id === id); if (!f) return;
  let buf;
  try { buf = await openFile(await files.get(id), await myKey()); } catch { return toast('Échec : document introuvable'); }
  if (!db) return;
  const keep = async () => { let ok = false; try { ok = await saveFile(f.name, buf, f.mime); } catch { /* refusé */ } toast(ok ? 'Document enregistré' : 'Échec du téléchargement'); };
  if (f.mime === 'application/pdf') {
    if (await ask('Ouvrir le PDF', 'Une copie non chiffrée ira dans vos téléchargements. Ouvrez-la depuis la notification.', [['Télécharger', true], ['Annuler', null, 'line']])) await keep();
    return;
  }
  guard();
  $('viewer').innerHTML = `<div class="bar"><h2>${esc(f.name)}</h2><button class="round" data-done aria-label="Fermer">${icon('x')}</button></div><div class="zoom"><img alt="${esc(f.name)}" src="data:image/jpeg;base64,${b64(buf)}"></div>`;
  $('viewer').showModal();
}
$('viewer').onclick = e => { if (e.target.closest('[data-done]') || e.target === $('viewer')) $('viewer').close(); else if (e.target.closest('img')) e.target.classList.toggle('full'); };
$('viewer').addEventListener('close', () => { $('viewer').innerHTML = ''; });

// Import : reprend les analyses absentes et rechiffre leurs documents avec la clé de cet appareil
async function takeExams(list, docs, key) {
  let lost = 0;
  const theirs = key ? await aesKey(key) : null;
  for (const e of list) {
    if (db.exams.some(x => x.id === e.id)) continue;
    const kept = [];
    for (const f of e.files) {
      try {
        const x = docs[f.id], buf = theirs ? await openFile({ iv: unb64(x.iv), data: unb64(x.data) }, theirs) : unb64(x.data);
        await files.put(f.id, await sealFile(buf, await myKey())); kept.push(f);
      } catch { lost++; }
      if (!db) return lost;
    }
    db.exams.push({ ...e, files: kept });
  }
  return lost;
}

// Fiches rédigées d'après les pages grand public et recommandations citées en source (consultées en décembre 2026)
const AMELI = 'https://www.ameli.fr/assure/sante/themes/', SNFGE = 'https://www.snfge.org/grand-public/maladies-digestives/';
const INFOS = [
  ['Estomac et haut du ventre', 'stomach', 'pain', [
    ['Reflux gastro-œsophagien (RGO)', 'Le contenu acide de l’estomac remonte dans l’œsophage. Très fréquent : au moins un adulte sur cinq en a de temps en temps.', 'Brûlures qui montent derrière le sternum, remontées acides, surtout après les repas, couché ou penché en avant. Parfois rots, hoquet ou toux.', 'Souvent aucun au début. Gastroscopie si les signes durent, s’aggravent ou résistent au traitement.', 'Une gêne pour avaler, un amaigrissement ou un saignement demandent une consultation rapide.', ['Assurance Maladie', AMELI + 'rgo-adulte/definition-symptomes-causes']],
    ['Gastrite', 'Inflammation de la paroi de l’estomac, brève ou durable. La bactérie Helicobacter pylori en est une cause principale.', 'Souvent aucun signe. Sinon douleur sourde, brûlures ou crampes au creux de l’estomac, que manger peut calmer ou aggraver.', 'Gastroscopie avec biopsies, recherche d’Helicobacter pylori.', 'Certains médicaments irritent l’estomac, dont les anti-inflammatoires : signalez ceux que vous prenez.', ['Assurance Maladie', AMELI + 'douleurs-estomac-gastrite/douleurs-l-estomac-et-gastrite-manifestations-et-causes']],
    ['Ulcère de l’estomac ou du duodénum', 'Plaie profonde de la paroi de l’estomac ou du début de l’intestin. Le plus souvent lié à Helicobacter pylori ou aux anti-inflammatoires, aspirine comprise.', 'Douleur au creux de l’estomac, parfois aucun signe.', 'Gastroscopie, biopsies, recherche d’Helicobacter pylori.', 'Vomissement de sang ou selles noires : urgence, appelez le 15.', ['Assurance Maladie', AMELI + 'ulcere-estomac-duodenum/symptomes-diagnostic']],
    ['Dyspepsie fonctionnelle', 'Digestion difficile et durable sans lésion retrouvée. Souvent associée à l’intestin irritable.', 'Pesanteur après le repas, estomac vite plein, douleur ou brûlure au creux de l’estomac, nausées, rots.', 'Selon l’âge et les signes : prise de sang, gastroscopie, recherche d’Helicobacter pylori.', 'Le diagnostic se pose après avoir écarté les autres causes.', ['Assurance Maladie', AMELI + 'dyspepsie-mauvaise-digestion/definition-causes-symptomes-dyspepsie']],
    ['Calculs biliaires', 'Petits cailloux dans la vésicule. Plus de 8 fois sur 10, ils ne provoquent rien.', 'Crise de douleur vive en haut du ventre, de 30 minutes à quelques heures, pouvant aller vers le dos ou l’épaule droite.', 'Échographie du ventre, prise de sang.', 'Fièvre, peau jaune, urines foncées ou selles décolorées avec la douleur : consultez en urgence.', ['Assurance Maladie', AMELI + 'lithiase-vesiculaire/symptomes-diagnostic']],
  ]],
  ['Intestins et bas du ventre', 'gut', 'gut', [
    ['Syndrome de l’intestin irritable', 'Trouble du fonctionnement de l’intestin, sans lésion visible aux examens courants. Gênant, mais sans gravité pour l’intestin.', 'Douleurs qui reviennent, liées aux selles, avec diarrhée, constipation ou les deux. Ballonnements, gaz.', 'Souvent aucun si le tableau est typique. Prise de sang ou coloscopie en cas de doute.', 'Sang dans les selles, amaigrissement, fièvre, anémie ou symptômes la nuit n’en font pas partie : ils font chercher une autre cause.', ['Assurance Maladie', AMELI + 'syndrome-intestin-irritable/consultation-medicale-traitement']],
    ['Maladie de Crohn', 'Inflammation chronique qui peut toucher tout le tube digestif, par poussées.', 'Diarrhée prolongée, douleurs au ventre, fatigue, perte de poids.', 'Coloscopie avec biopsies, prise de sang, calprotectine dans les selles, imagerie.', 'La calprotectine signale une inflammation, mais ne suffit pas à dire laquelle.', ['Assurance Maladie', AMELI + 'maladie-crohn/symptomes-diagnostic-evolution']],
    ['Rectocolite hémorragique', 'Inflammation chronique du rectum et souvent du côlon, par poussées. L’intestin grêle n’est pas touché.', 'Sang et glaires dans les selles, envies pressantes, diarrhée, douleurs, fatigue.', 'Coloscopie avec biopsies, prise de sang, analyse de selles.', 'Du sang et des glaires dans les selles justifient toujours une consultation.', ['Assurance Maladie', AMELI + 'rectocolite-hemorragique/symptomes-diagnostic-evolution']],
    ['Maladie cœliaque', 'Réaction auto-immune au gluten qui abîme l’intestin grêle. Environ 1 personne sur 100, souvent sans le savoir.', 'Très variables : diarrhée, ballonnements, fatigue, manque de fer, amaigrissement, ou rien.', 'Prise de sang (IgA anti-transglutaminase et IgA totales), puis souvent gastroscopie avec biopsies.', 'Ne commencez pas un régime sans gluten avant les examens : il peut les rendre faussement négatifs.', ['Haute Autorité de Santé', 'https://www.has-sante.fr/jcms/p_4231687/fr/maladie-coeliaque-diagnostic-chez-l-enfant-et-l-adulte']],
    ['Intolérance au lactose', 'Le sucre du lait est mal digéré, faute d’une enzyme en quantité suffisante. Ce n’est pas une allergie.', 'Gaz, gargouillis, ballonnements, crampes ou diarrhée après des produits laitiers.', 'Arrêt temporaire du lactose, test respiratoire à l’hydrogène.', 'Gardez un apport suffisant en calcium si vous réduisez les laitages.', ['Assurance Maladie', AMELI + 'intolerance-lactose/que-faire-quand-consulter']],
    ['Diverticulose et diverticulite', 'Petites poches sur la paroi du côlon, fréquentes avec l’âge et sans symptôme. La diverticulite est leur inflammation.', 'Diverticulite : douleur en bas à gauche, souvent fièvre, transit modifié.', 'Prise de sang et scanner du ventre.', 'Douleur intense avec fièvre : consultez le jour même.', ['Haute Autorité de Santé', 'https://www.has-sante.fr/jcms/pprd_2974214/fr/diverticulite-colique-de-nouvelles-regles-de-prise-en-charge']],
    ['Constipation chronique', 'Selles rares, dures ou difficiles à évacuer, sur une longue durée. Transit lent, évacuation difficile, ou les deux.', 'Effort de poussée, selles de type 1 ou 2, impression de ne pas tout évacuer.', 'Examen médical, parfois prise de sang, coloscopie ou mesure du transit.', 'Glaires ou sang, anémie ou fatigue inhabituelle doivent être signalés.', ['Société de gastro-entérologie (SNFGE)', SNFGE + 'constipation-chronique']],
    ['Hémorroïdes et fissure anale', 'Vaisseaux gonflés autour de l’anus, ou petite plaie de sa peau. Très courants.', 'Sang rouge sur le papier ou les selles, douleur, démangeaisons. La fissure fait surtout mal au passage des selles.', 'Examen par le médecin. Coloscopie selon l’âge et les signes.', 'N’attribuez pas un saignement aux hémorroïdes sans avis médical : d’autres causes existent.', ['Assurance Maladie', AMELI + 'rectorragie-sang-dans-les-selles/definition-causes']],
    ['Cancer colorectal', 'Tumeur du côlon ou du rectum, plus fréquente après 50 ans. Trouvé tôt, il guérit dans 9 cas sur 10.', 'Longtemps aucun signe. Sinon sang dans les selles, transit modifié récemment, douleurs, amaigrissement, anémie.', 'Coloscopie avec biopsies en cas de signes.', 'Un test de dépistage est proposé tous les 2 ans de 50 à 74 ans. Il ne remplace pas la consultation si vous voyez du sang.', ['Assurance Maladie', AMELI + 'cancer-colorectal/cancer-colorectal-depistage']],
  ]],
  ['Lien avec les règles', 'cycle', 'flow', [
    ['Endométriose', 'Tissu semblable à la muqueuse de l’utérus, présent hors de l’utérus. Environ une femme sur dix. L’intestin peut être touché.', 'Règles très douloureuses, douleurs du bas-ventre. En cas d’atteinte digestive : douleur en allant à la selle, parfois traces de sang, surtout pendant les règles.', 'Consultation gynécologique, échographie, IRM.', 'Des troubles digestifs qui reviennent avec les règles méritent d’être signalés : votre résumé peut y aider.', ['Assurance Maladie', AMELI + 'endometriose/symptomes-diagnostic-evolution']],
  ]],
];
function infoView() {
  return `<section class="sec symp"><div class="head">${icon('book')}<h2>À titre informatif</h2></div><p>Ces fiches ne remplacent pas un avis médical et ne permettent pas de poser un diagnostic. Des maladies différentes donnent souvent les mêmes signes.</p></section>
    <section class="sec blood alert"><div class="head">${icon('alert')}<h2>Quand consulter vite</h2></div><ul class="alerts">
      <li>${icon('timer')}<span><b>Appelez le 15 ou le 112</b>Douleur très intense et brutale, vomissement de sang, saignement abondant, selles noires avec malaise ou pâleur.</span></li>
      <li>${icon('steth')}<span><b>Prenez rendez-vous rapidement</b>Sang dans les selles, amaigrissement, fièvre, symptômes qui réveillent la nuit, transit modifié depuis plusieurs semaines.</span></li></ul></section>
    ${INFOS.map(([h, i, c, list]) => `<section class="sec ${c} infos"><div class="head">${icon(i)}<h2>${h}</h2></div>${list.map(([name, what, signs, tests, know, [src, url]]) => `<details><summary>${name}${icon('chev')}</summary><p>${what}</p><dl>
      <div><dt>Signes</dt><dd>${signs}</dd></div><div><dt>Examens</dt><dd>${tests}</dd></div><div><dt>À savoir</dt><dd>${know}</dd></div></dl><p><a href="${url}" target="_blank" rel="noopener noreferrer">${icon('ext')}${src}</a></p></details>`).join('')}</section>`).join('')}<div class="pad"></div>`;
}

/* ---------- 11. Actions ---------- */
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
    for (const x of $('view').querySelectorAll(`[data-sym=${a.sym}]`)) x.setAttribute('aria-pressed', on);   // aussi dans l'autre rubrique
    refreshDay();
  } else if (a.multi) {
    const f = a.multi, on = !dayOf(date)[f].includes(a.v);
    edit(d => { d[f] = on ? [...d[f], a.v] : d[f].filter(x => x !== a.v); });
    b.setAttribute('aria-pressed', on); refreshDay();
    $('view').querySelector(`[data-multi=${f}][data-v=${a.v}]`)?.focus({ preventScroll: true });
  } else if (a.fam) {
    const l = db.profile.family, on = !l.includes(a.fam);
    db.profile.family = on ? (a.fam === 'aucun' ? ['aucun'] : [...l.filter(x => x !== 'aucun'), a.fam]) : l.filter(x => x !== a.fam);
    for (const x of $('view').querySelectorAll('[data-fam]')) x.setAttribute('aria-pressed', db.profile.family.includes(x.dataset.fam));
    save();
  } else if (a.asked) { const q = db.questions.find(x => x.id === a.asked); q.done = !q.done; save(); render(false); }
  else if (a.unask) { db.questions = db.questions.filter(x => x.id !== a.unask); save('Supprimée'); render(false); }
  else if ('goAsk' in a) { folder = 'me'; go('file'); }
  else if (a.flow) {
    const n = +a.flow, on = dayOf(date).flow !== n;
    edit(d => { d.flow = on ? n : null; });
    for (const x of $('view').querySelectorAll('[data-flow]')) x.setAttribute('aria-pressed', on && +x.dataset.flow === n);
    refreshDay();
  } else if (a.jump) {
    $(a.jump).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  } else if (a.med) {
    const v = +a.v, on = dayOf(date).meds[a.med] !== v;   // un second appui retire la réponse
    edit(d => { if (on) d.meds[a.med] = v; else delete d.meds[a.med]; });
    refreshDay(); $('view').querySelector(`[data-med="${a.med}"][data-v="${v}"]`)?.focus({ preventScroll: true });
  } else if ('allMeds' in a) {
    edit(d => { for (const m of medsOf(d)) d.meds[m.id] = 1; }); refreshDay();
  } else if ('medList' in a) editMeds();
  else if (a.skin) setLook('skin', a.skin);
  else if (a.mode) setLook('mode', a.mode);
  else if (a.period) { period = +a.period; render(false); }
  else if ('days' in a) { withDays = !withDays; render(false); }
  else if ('notes' in a) { withNotes = !withNotes; render(false); }
  else if (a.folder) { folder = a.folder; render(); }
  else if ('newExam' in a) openExam(null);
  else if (a.exam) openExam(a.exam);
  else if (a.file) showFile(a.file);
  else if ('print' in a) printSummary();
  else if ('copy' in a) {
    try { await navigator.clipboard.writeText(summaryText()); toast('Résumé copié'); } catch { toast('Échec de la copie'); }
  } else if ('wipeDay' in a) {
    const k = date;
    if (await ask('Effacer la journée ?', 'Selles, douleurs, symptômes, règles, poids, traitement et notes.', [['Effacer', true, 'bad'], ['Garder', null, 'line']]) && db) {
      clearTimeout(noteTimer); noteTimer = 0;
      delete db.days[k]; save('Journée effacée'); render();
    }
  } else if (a.set) settings[a.set]();
};
// Note : la donnée suit chaque frappe, l'écriture attend une courte pause
$('view').addEventListener('input', e => {
  const later = () => { clearTimeout(noteTimer); noteTimer = setTimeout(save, 500); };
  if (e.target.dataset.prof) { const v = e.target.value.slice(0, NOTE_MAX); if (v) db.profile[e.target.dataset.prof] = v; else delete db.profile[e.target.dataset.prof]; return later(); }
  if (e.target.id === 'weight') {
    const n = parseFloat(e.target.value.replace(',', '.')), d = db.days[date] || (db.days[date] = emptyDay());
    d.weight = n >= 20 && n <= 300 ? Math.round(n * 10) / 10 : null; if (isEmpty(d)) delete db.days[date];
    $('view').querySelector('[data-wipe-day]').hidden = !db.days[date];
    return later();
  }
  const slot = e.target.dataset.slot; if (!slot) return;
  const v = e.target.value.slice(0, NOTE_MAX), d = db.days[date] || (db.days[date] = emptyDay());
  d.notes[slot] = v; if (isEmpty(d)) delete db.days[date];
  $('count-' + slot).textContent = `${v.length} / ${NOTE_MAX}`;
  $('jump').innerHTML = jumpBar(dayOf(date));
  $('view').querySelector('[data-wipe-day]').hidden = !db.days[date];
  clearTimeout(noteTimer); noteTimer = setTimeout(save, 500);
});
$('view').addEventListener('submit', e => {
  e.preventDefault();
  const text = $('newQ').value.trim(); if (!text) return;
  db.questions.push({ id: newId(), text: text.slice(0, 200), done: false }); save(); render(false); $('newQ').focus();
});
// Balayer le calendrier change de mois
let touch = null;
$('view').addEventListener('touchstart', e => { touch = view === 'cal' && e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
$('view').addEventListener('touchend', e => {
  if (!touch) return;
  const dx = e.changedTouches[0].clientX - touch[0], dy = e.changedTouches[0].clientY - touch[1]; touch = null;
  if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) moveMonth(dx < 0 ? 1 : -1);
}, { passive: true });

/* ---------- 12. Réglages : export, import, code, effacement ---------- */
// Dans l'aperçu Claude, l'enregistrement de fichier passe par la plateforme
let downloads = null;
if (window.claude && window.claude.use) window.claude.use('downloads').then(d => { downloads = d; }, () => {});

async function saveFile(name, data, type = 'application/json') {
  const blob = new Blob([data], { type });
  if (downloads) { await downloads.save({ filename: name, data: typeof data === 'string' ? data : blob }); return true; }
  if (window.top !== window) return false;       // cadre sans téléchargement : proposer la copie
  const url = URL.createObjectURL(blob);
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
    // Les documents joints partent avec la sauvegarde : encore chiffrés, ou en clair dans le fichier lisible
    const head = { app: 'carnet-digestif', format: 2, date: today() }, docs = {};
    let lost = 0;
    for (const f of db.exams.flatMap(e => e.files)) {
      try {
        const x = await files.get(f.id);
        docs[f.id] = kind === 'enc' ? { iv: b64(x.iv), data: b64(x.data) } : { data: b64(await openFile(x, await myKey())) };
      } catch { lost++; }
      if (!db) return;
    }
    const text = JSON.stringify(kind === 'enc' ? { ...head, vault: store.get(VAULT), files: docs } : { ...head, meds: db.meds, exams: db.exams, profile: db.profile, questions: db.questions, days: db.days, files: docs }, null, 2);
    const name = `carnet-${today()}${kind === 'enc' ? '-chiffre' : ''}.json`;
    let ok = false;
    try { ok = await saveFile(name, text); } catch { /* refusé : on propose la copie */ }
    if (!ok) {
      const copy = await ask('Fichier non enregistré', 'Copiez la sauvegarde, puis collez-la dans un endroit sûr.', [['Copier', true], ['Annuler', null, 'line']]);
      if (!copy) return;
      try { await navigator.clipboard.writeText(text); } catch { return toast('Échec de la copie'); }
    }
    if (!db) return;
    db.backup = today(); save(lost ? `Fichier prêt, sauf ${plural(lost, 'document')}` : ok ? 'Sauvegarde prête' : 'Sauvegarde copiée'); render(false);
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
    let data, docs, docKey = null;
    try {
      data = JSON.parse(text); docs = data.files && typeof data.files === 'object' ? data.files : {};
      if (data.vault) {
        if (!validVault(data.vault)) throw 0;
        let plain = null;
        const code = await askPin({
          title: 'Code du fichier', sub: 'Celui utilisé lors de l’export', cancel: true,
          check: async c => { try { plain = await open(data.vault, await derive(c, data.vault.salt, data.vault.iter)); } catch { return 'Code incorrect'; } },
        });
        closeLock();
        if (code === null) return;
        data = plain; docKey = plain.fileKey || null;
      }
      if (!(data.days && typeof data.days === 'object') && !Array.isArray(data.exams)) throw 0;
      data = clean(data);
    } catch { return toast('Import impossible : fichier non reconnu'); }
    const n = Object.keys(data.days).length, m = data.exams.length;
    if (!n && !m) return toast('Import impossible : fichier vide');
    const mode = !Object.keys(db.days).length && !db.exams.length ? 'all' : await ask([n && plural(n, 'jour'), m && plural(m, 'analyse')].filter(Boolean).join(' et ') + ' à importer',
      'Fusionner complète vos données. Remplacer les efface d’abord.', [['Fusionner', 'merge'], ['Remplacer tout', 'all', 'line bad'], ['Annuler', null, 'line']]);
    if (!mode || !db) return;
    // Un même médicament peut porter un autre identifiant dans le fichier : on rapproche par le nom
    if (mode === 'all') { db.profile = data.profile; db.questions = data.questions; db.meds = data.meds; db.days = data.days; db.exams = []; try { await files.clear(); } catch { /* aucun document */ } }
    const lost = await takeExams(data.exams, docs, docKey); if (!db) return;
    if (mode !== 'all') {
      db.profile = { ...data.profile, ...db.profile, family: db.profile.family.length ? db.profile.family : data.profile.family };
      db.questions.push(...data.questions.filter(q => !db.questions.some(x => x.id === q.id)));
    }
    const same = {};
    if (mode !== 'all') for (const m of data.meds) {
      const mine = db.meds.find(x => x.id === m.id) || db.meds.find(x => x.name.toLowerCase() === m.name.toLowerCase());
      if (mine) same[m.id] = mine.id; else { db.meds.push(m); same[m.id] = m.id; }
    }
    if (mode !== 'all') for (const [k, d] of Object.entries(data.days)) {      // fusion : vos saisies actuelles restent prioritaires
      d.meds = Object.fromEntries(Object.entries(d.meds).map(([id, v]) => [same[id], v]));
      const cur = db.days[k]; if (!cur) { db.days[k] = d; continue; }
      const ids = new Set(cur.stools.map(s => s.id));
      cur.stools.push(...d.stools.filter(s => !ids.has(s.id)));
      cur.during ??= d.during; cur.outside ??= d.outside; cur.high ??= d.high; cur.flow ??= d.flow; cur.weight ??= d.weight;
      for (const f of ['spots', 'when', 'prn']) cur[f] = [...new Set([...cur[f], ...d[f]])];
      for (const slot in cur.notes) cur.notes[slot] ||= d.notes[slot];
      cur.meds = { ...d.meds, ...cur.meds };
      cur.sym = [...new Set([...cur.sym, ...d.sym])];
    }
    await save(lost ? `Importé, sauf ${plural(lost, 'document')}` : 'Importé'); view = 'cal'; render();
  },

  flow() { db.noFlow = !db.noFlow; save(db.noFlow ? 'Règles masquées' : 'Règles affichées'); render(false); },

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

/* ---------- 13. Cycle de vie ---------- */
// Bouton « retour » d'Android dans l'app installée : ferme la fenêtre, puis revient au calendrier
let guarded = false;
function guard() { if (!guarded && window.top === window) { try { history.pushState({ g: 1 }, ''); guarded = true; } catch { /* sans effet */ } } }
addEventListener('popstate', () => {
  guarded = false;
  const top = ['viewer', 'ask', 'sheet', 'exam'].find(id => $(id).open);
  if (top) { $(top).close(); if (view !== 'cal' || $('exam').open) guard(); }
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
  if ($('exam').open) $('exam').close();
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
    session = await newSession(code); db = newDb();
    await save('');
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});   // évite le nettoyage automatique
  }
  view = 'cal'; date = today(); month = date.slice(0, 7);
  closeLock(); render();
}
start();

// Hors ligne : seulement si l'app est hébergée à sa propre adresse
if (window.top === window && 'serviceWorker' in navigator && /^http/.test(location.protocol)) {
  const had = navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(() => {});
  // Nouvelle version reçue : rechargement seulement si l'app est encore verrouillée, rien de saisi
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !db && !pin) location.reload(); });
}
}
