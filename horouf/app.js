// Horouf : apprendre à lire les lettres arabes, quelques minutes par jour.
// Tout se passe sur le téléphone : aucune donnée n'est envoyée, la progression reste dans le navigateur (un profil par prénom).
(() => {
  'use strict';
  const APP_V = 'h1';
  const { LETTERS, NC, SOSIES, SIGNS, LESSONS, NEEDS, CROWN, ORDER } = window.HOROUF;
  const $ = (s, r = document) => r.querySelector(s);
  const app = $('#app');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const uniq = (a, key = (x) => x) => { const s = new Set(); return a.filter((x) => { const k = key(x); if (x == null || s.has(k)) return false; s.add(k); return true; }); };
  const ar = (t, cls = '') => `<span class="ar ${cls}" lang="ar" dir="rtl">${esc(t)}</span>`;
  const today = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };
  const WORDS = {}; LESSONS.forEach((L, i) => L.words.forEach((w, k) => { WORDS['W' + i + '-' + k] = Object.assign({ lesson: i }, w); }));
  const isLetter = (u) => u[0] !== '@';

  /* ---------- mémoire (dans le téléphone) ---------- */
  const KEY = 'horouf-v1';
  let DB = (() => { try { const j = JSON.parse(localStorage.getItem(KEY)); if (j && j.v === 1 && j.profiles) return j; } catch (e) { /* stockage indisponible */ } return { v: 1, cur: null, profiles: {}, theme: 'nuit', fx: true }; })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { /* on continue sans mémoire */ } };
  let P = DB.cur ? DB.profiles[DB.cur] : null;
  function newProfile() {
    const id = 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
    P = DB.profiles[id] = { id, name: '', sound: null, days: [], items: {}, intro: {}, lesson: 0, first: true, asked: false };
    DB.cur = id; save(); return P;
  }
  const setTheme = () => { document.documentElement.dataset.theme = DB.theme === 'jour' ? 'jour' : 'nuit'; const m = $('meta[name=theme-color]'); if (m) m.content = DB.theme === 'jour' ? '#EEF1F4' : '#0E1A2B'; };

  /* ---------- répétition espacée (boîtes de Leitner, invisibles) ---------- */
  const GAP = [0, 0, 1, 2, 4, 8]; // jours avant la prochaine révision, selon la boîte
  const it = (id) => P.items[id] || (P.items[id] = { b: 0, d: 0, ok: 0, ko: 0 });
  function grade(id, good) { const x = it(id); if (good) { x.b = Math.min(5, x.b + 1); x.ok++; } else { x.b = 1; x.ko++; } x.last = good ? 1 : 0; x.d = today() + GAP[x.b]; }
  const box = (id) => (P.items[id] ? P.items[id].b : 0);
  // Degré d'un carreau : 0 pas encore vue, 1 découverte, 2 lue avec ses voyelles, 3 acquise.
  function degree(ch) { if (!P || !P.intro[ch]) return 0; const b = box('L' + ch); return b >= 4 ? 3 : b >= 2 ? 2 : 1; }
  function fragile(ch) { const x = P && P.items['L' + ch]; return !!(x && P.intro[ch] && (x.last === 0 || (x.b >= 2 && x.d <= today()))); }
  const lessonItems = (i) => [...LESSONS[i].intro.filter(isLetter).map((c) => 'L' + c), ...LESSONS[i].words.map((w, k) => 'W' + i + '-' + k)];
  const lessonDone = (i) => LESSONS[i].intro.every((u) => P.intro[u]) && lessonItems(i).every((id) => box(id) >= 2);
  const wordReady = (w, known) => [...w.ar].every((c) => c === ' ' || (NEEDS[c] ? known[NEEDS[c]] : (LETTERS[c] ? known[c] : true)));
  const dueList = (skip) => Object.keys(P.items).filter((id) => !skip.has(id) && P.items[id].b >= 1 && P.items[id].d <= today() && (id[0] === 'W' || P.intro[id.slice(1)])).sort((a, b) => P.items[a].d - P.items[b].d || P.items[a].b - P.items[b].b);
  const lastDay = () => (P.days.length ? Math.max(...P.days) : null);

  /* ---------- fabrique des questions ---------- */
  const V = { a: { m: 'َ', t: 'a' }, i: { m: 'ِ', t: 'i' }, u: { m: 'ُ', t: 'ou' } };
  const vowels = () => ['a', ...(P.intro['@kasra'] ? ['i'] : []), ...(P.intro['@damma'] ? ['u'] : [])];
  const T = 'ـ'; // trait d'union de l'arabe : il montre la liaison avec la lettre voisine
  const POS = { ini: 'au début d’un mot', med: 'au milieu d’un mot', fin: 'à la fin d’un mot' };
  const form = (ch, pos) => { const nc = NC.includes(ch); return pos === 'ini' ? (nc ? ch : ch + T) : pos === 'med' ? (nc ? T + ch : T + ch + T) : T + ch; };
  const positions = (ch) => (NC.includes(ch) ? ['fin'] : ['ini', 'med', 'fin']);
  // Autres lettres à proposer à côté de la bonne : d'abord ses sosies, puis les lettres déjà vues, puis le reste.
  function others(ch, n, ok = () => true) {
    const sos = [...(SOSIES[ch] || '')];
    const seen = shuffle(ORDER.filter((c) => P.intro[c])), rest = shuffle(ORDER);
    return uniq([...sos.filter((c) => P.intro[c]), ...sos, ...seen, ...rest]).filter((c) => c !== ch && ok(c)).slice(0, n);
  }
  function syllable(ch, v) {
    if (ch === 'ا') { // l'alif se lit avec une consonne devant : il allonge son « a »
      const c = pick(ORDER.filter((x) => x !== 'ا' && P.intro[x])) || 'ب';
      return { ar: c + V.a.m + 'ا', tr: LETTERS[c].s + 'â', c };
    }
    return { ar: ch + V[v].m, tr: LETTERS[ch].s + V[v].t };
  }
  function syllablePool(ch, v, s) {
    const S = (c, z) => ({ ar: c + V[z].m, tr: LETTERS[c].s + V[z].t }), long = (c) => ({ ar: c + V.a.m + 'ا', tr: LETTERS[c].s + 'â' });
    if (ch === 'ا') return [S(s.c, 'a'), ...others(s.c, 6, (c) => c !== 'ا').map(long), ...vowels().filter((z) => z !== 'a').map((z) => S(s.c, z))];
    const same = others(ch, 6, (c) => c !== 'ا').map((c) => S(c, v));
    const alt = shuffle([...vowels().filter((z) => z !== v).map((z) => S(ch, z)), ...(P.intro['ا'] && v === 'a' ? [long(ch)] : [])]);
    return [same[0], same[1], alt[0], ...same.slice(2), ...alt.slice(1)];
  }
  function wordDistractors(w) {
    // Lectures voisines : on change une voyelle ou sa longueur, seulement avec des voyelles déjà apprises.
    const swaps = [['â', 'a'], ['a', 'â'], ...(P.intro['@kasra'] ? [['â', 'î'], ['î', 'â'], ['a', 'i'], ['i', 'a'], ['î', 'i']] : []), ...(P.intro['@damma'] ? [['â', 'oû'], ['oû', 'â'], ['ou', 'a'], ['a', 'ou'], ['oû', 'ou']] : [])];
    const last = (t, a, b) => { const i = t.lastIndexOf(a); return i < 0 ? t : t.slice(0, i) + b + t.slice(i + a.length); };
    const vars = shuffle(uniq(swaps.flatMap(([a, b]) => [w.tr.replace(a, b), last(w.tr, a, b)]).filter((t) => t !== w.tr)));
    const mates = shuffle(Object.values(WORDS).filter((o) => o.lesson <= Math.min(P.lesson, LESSONS.length - 1) && o.tr !== w.tr).map((o) => o.tr));
    return uniq([vars[0], mates[0], mates[1], ...vars.slice(1), ...mates.slice(2)].filter((t) => t && t !== w.tr)).slice(0, 3);
  }
  // Transforme une demande (« une question sur telle lettre ») en question complète, selon ce qui est su à cet instant.
  function make(spec) {
    if (spec.k === 'intro') return spec;
    const id = spec.id, x = it(id), n = spec.n || 4;
    if (id[0] === 'W') {
      const w = WORDS[id], kind = spec.kind || (x.ok === 0 || Math.random() < 0.4 ? 'motqcm' : 'mot');
      if (kind === 'mot') return { k: 'mot', id, ar: w.ar, tr: w.tr, fr: w.fr, say: w.ar, lab: 'Lis ce mot à voix haute', gain: spec.gain };
      return { k: 'qcm', id, big: w.ar, word: true, answer: w.tr, choices: shuffle([w.tr, ...wordDistractors(w)]), say: w.ar, fr: w.fr, lab: 'Comment se lit ce mot ?' };
    }
    const ch = id.slice(1);
    const kind = spec.kind || (x.ok + x.ko === 0 ? 'lire' : pick(['lire', 'ecoute', 'forme', 'lire']));
    if (kind === 'forme') {
      const pos = pick(positions(ch)), oth = others(ch, 3, (c) => pos === 'fin' || !NC.includes(c));
      if (Math.random() < 0.5) return { k: 'qcm', id, big: form(ch, pos), sub: POS[pos], answer: ch, choices: shuffle([ch, ...oth]), arc: true, lab: 'Quelle lettre reconnais-tu ?' };
      return { k: 'qcm', id, big: ch, sub: POS[pos], answer: form(ch, pos), choices: shuffle([ch, ...oth].map((c) => form(c, pos))), arc: true, lab: 'Quelle forme prend-elle ?' };
    }
    const v = spec.v && vowels().includes(spec.v) ? spec.v : pick(vowels()), s = syllable(ch, v);
    const ds = uniq(syllablePool(ch, v, s).filter((o) => o && o.tr !== s.tr), (o) => o.tr).slice(0, n - 1);
    if (kind === 'ecoute') return { k: 'qcm', id, latin: s.tr, answer: s.ar, choices: shuffle([s.ar, ...ds.map((o) => o.ar)]), arc: true, say: s.ar, sayFirst: true, lab: 'Trouve ce son' };
    return { k: 'qcm', id, big: s.ar, answer: s.tr, choices: shuffle([s.tr, ...ds.map((o) => o.tr)]), say: s.ar, lab: 'Comment ça se lit ?' };
  }

  /* ---------- composition d'une séance ---------- */
  function plan(opts = {}) {
    const q = [], cur = P.lesson, fin = cur >= LESSONS.length;
    const curIds = new Set(fin ? [] : lessonItems(cur));
    const due = dueList(curIds), away = lastDay() != null && today() - lastDay() >= 3;
    const only = opts.review || fin || (away && due.length >= 6); // reprise : uniquement de la révision, plafonnée
    const N = P.first ? 7 : 12;
    due.slice(0, only ? 12 : 4).forEach((id) => q.push({ k: 'q', id }));
    if (only) {
      if (q.length < 6) uniq([...ORDER.filter((c) => P.intro[c]).map((c) => 'L' + c), ...Object.keys(WORDS).filter((id) => box(id) >= 1)].sort((a, b) => box(a) - box(b))).filter((id) => !q.some((s) => s.id === id)).slice(0, 8 - q.length).forEach((id) => q.push({ k: 'q', id }));
      return { q: shuffle(q), review: true };
    }
    // Nouveautés : jusqu'à trois lettres ou signes, plus les signes qui suivent immédiatement.
    const pend = LESSONS[cur].intro.filter((u) => !P.intro[u]), take = [];
    while (pend.length && (take.length < 3 || !isLetter(pend[0]))) take.push(pend.shift());
    const known = Object.assign({}, P.intro), hasV = () => known['@fatha'];
    const waiting = []; // lettres présentées avant leur première voyelle : leur question vient juste après
    take.forEach((u) => {
      q.push({ k: 'intro', u }); known[u] = 1;
      if (isLetter(u)) { if (hasV()) q.push({ k: 'q', id: 'L' + u, kind: 'lire', n: P.first ? 2 : 4 }); else waiting.push(u); } else {
        const v = { '@fatha': 'a', '@kasra': 'i', '@damma': 'u' }[u];
        if (v) { const c = waiting.shift() || pick(ORDER.filter((x) => known[x] && x !== 'ا')); if (c) q.push({ k: 'q', id: 'L' + c, kind: 'lire', v, n: P.first ? 2 : 4 }); }
      }
    });
    // Entraînement sur la leçon en cours : ce qui est le moins su d'abord, sans deux fois de suite la même chose.
    const letters = LESSONS[cur].intro.filter((u) => isLetter(u) && known[u]).map((c) => 'L' + c);
    const words = LESSONS[cur].words.map((w, k) => 'W' + cur + '-' + k).filter((id) => wordReady(WORDS[id], known));
    const count = {}, real = () => q.filter((s) => s.k === 'q').length;
    q.forEach((s) => { if (s.id) count[s.id] = 1; });
    const pool = [...letters, ...words];
    while (pool.length && real() < N - 1) {
      const prev = q[q.length - 1] && q[q.length - 1].id;
      const c = pool.filter((id) => id !== prev || pool.length === 1).sort((a, b) => (box(a) + (count[a] || 0)) - (box(b) + (count[b] || 0)) || Math.random() - 0.5)[0];
      count[c] = (count[c] || 0) + 1;
      q.push({ k: 'q', id: c, kind: P.first && c[0] === 'L' ? pick(['ecoute', 'forme']) : undefined, n: P.first ? 3 : 4 });
    }
    // Le mot gagné : la séance finit toujours par un vrai mot, lu en entier.
    const ready = Object.keys(WORDS).filter((id) => WORDS[id].lesson <= cur && wordReady(WORDS[id], known));
    const gain = ready.sort((a, b) => (WORDS[b].lesson === cur) - (WORDS[a].lesson === cur) || box(a) - box(b))[0];
    if (gain) q.push({ k: 'q', id: gain, kind: 'mot', gain: true });
    return { q, review: false };
  }

  /* ---------- voix du téléphone et petits sons ---------- */
  const TTS = { v: null };
  const voices = () => { try { const vs = speechSynthesis.getVoices().filter((v) => /^ar([-_]|$)/i.test(v.lang)); TTS.v = vs.find((v) => /SA/i.test(v.lang)) || vs[0] || null; } catch (e) { /* pas de voix */ } };
  if ('speechSynthesis' in window) { voices(); try { speechSynthesis.addEventListener('voiceschanged', voices); } catch (e) { /* ancien navigateur */ } }
  function say(text, force) {
    if (!text || !('speechSynthesis' in window) || (!force && (!P || P.sound === false))) return;
    try { if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = TTS.v ? TTS.v.lang : 'ar-SA'; if (TTS.v) u.voice = TTS.v; u.rate = 0.7; speechSynthesis.speak(u); } catch (e) { /* silencieux */ }
  }
  let AC = null;
  function tone(freqs, dur = 0.11, type = 'sine', vol = 0.07) {
    if (!DB.fx) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
      freqs.forEach((f, i) => { const t = AC.currentTime + i * dur, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.8); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur * 2); });
    } catch (e) { /* pas de son */ }
  }
  const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];

  /* ---------- la rosace : 28 carreaux, du centre vers le bord dans l'ordre d'apprentissage ---------- */
  const RINGS = [{ n: 4, a: 14, m: 29, b: 45, h: 38, o: 0 }, { n: 8, a: 33, m: 51, b: 68, h: 19, o: 22.5 }, { n: 16, a: 57, m: 75, b: 91, h: 9.6, o: 11.25 }];
  const pt = (r, deg) => { const t = (deg - 90) * Math.PI / 180; return (r * Math.cos(t)).toFixed(2) + ',' + (r * Math.sin(t)).toFixed(2); };
  function rosette(opts = {}) {
    let i = 0, tiles = '';
    RINGS.forEach((R, ri) => { for (let k = 0; k < R.n; k++, i++) {
      const ch = ORDER[i], th = R.o + k * 360 / R.n, d = opts.blank ? 0 : degree(ch);
      const cls = ['tile', 'r' + ri, 'd' + d, !opts.blank && fragile(ch) ? 'frag' : '', opts.fresh && opts.fresh.includes(ch) ? 'fresh' : ''].join(' ');
      tiles += `<polygon class="${cls}" points="${pt(R.a, th)} ${pt(R.m, th - R.h)} ${pt(R.b, th)} ${pt(R.m, th + R.h)}" ${opts.live ? `data-a="tile" data-ch="${ch}" tabindex="0" role="button" aria-label="Lettre ${esc(LETTERS[ch].n)}"` : ''}/>`;
    } });
    const star = Array.from({ length: 16 }, (_, k) => pt(k % 2 ? 5.2 : 11, k * 22.5)).join(' ');
    const done = !opts.blank && P && P.lesson >= LESSONS.length;
    const crown = CROWN.map((u, k) => { const a0 = k * 45 + 4, a1 = k * 45 + 41; return `<path class="seg ${!opts.blank && P && P.intro[u] ? 'on' : ''}" d="M${pt(97, a0)} A97 97 0 0 1 ${pt(97, a1)}"/>`; }).join('');
    return `<svg class="rose" viewBox="-100 -100 200 200" aria-label="Rosace des 28 lettres" role="img"><defs><radialGradient id="hg"><stop offset="0" class="h0"/><stop offset="1" class="h1"/></radialGradient></defs><circle r="100" fill="url(#hg)"/>${crown}${tiles}<polygon class="star ${done ? 'on' : ''}" points="${star}"/></svg>`;
  }

  /* ---------- écrans ---------- */
  let S = null; // séance en cours
  const show = (html, cls = '') => { app.className = 'scr ' + cls; app.innerHTML = html; app.scrollTop = 0; window.scrollTo(0, 0); };
  const standalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

  function welcome() {
    show(`<div class="mid"><p class="lead">Dans une minute, tu liras ce mot.</p><div class="piece">${ar('بَاب', 'xl')}</div></div>
      <footer class="foot"><button class="btn pri" data-a="start">Commencer</button></footer>`, 'welcome');
  }
  function soundTest(step) {
    if (step === 'ask') return show(`<div class="mid"><p class="lead">Tu as entendu « salâm » ?</p><button class="pulse still" data-a="soundPlay" aria-label="Réécouter">${icon('son')}</button><p class="hint">Si tu n’entends rien, vérifie le bouton silencieux sur le côté du téléphone et le volume.</p></div>
      <footer class="foot two"><button class="btn" data-a="soundNo">Non</button><button class="btn pri" data-a="soundYes">Oui</button></footer>`, 'sound');
    show(`<div class="mid"><p class="lead">Touche, écoute.</p><button class="pulse" data-a="soundPlay" aria-label="Écouter">${icon('son')}</button></div>
      <footer class="foot"><button class="link" data-a="soundNo">Continuer sans la voix</button></footer>`, 'sound');
  }
  function home() {
    S = null; if (!P) return welcome();
    const fin = P.lesson >= LESSONS.length, L = fin ? null : LESSONS[P.lesson];
    const due = dueList(new Set(fin ? [] : lessonItems(P.lesson))).length;
    const away = lastDay() != null && today() - lastDay() >= 3 && due >= 6;
    const sub = away ? 'Reprise en 90 secondes' : fin ? (due ? `${due} à revoir` : 'Entraînement libre') : '2 minutes';
    const where = fin ? `<p class="lz">Les 12 leçons sont terminées</p><p class="lzs">Les révisions gardent les lettres en mémoire.</p>`
      : `<p class="lz">Leçon ${P.lesson + 1} sur ${LESSONS.length}</p><p class="lzs">${ar(L.intro.filter(isLetter).join(' ') || L.words.map((w) => w.ar).join(' '), 'lzar')}</p>`;
    const n = P.days.length;
    show(`<header class="top"><button class="chip" data-a="settings">${icon('menu')}<span>${esc(P.name || 'Réglages')}</span></button>
        <div class="days" title="Jours où tu as pratiqué"><b>${n}</b> ${n > 1 ? 'jours' : 'jour'}</div></header>
      <div class="rosewrap">${rosette({ live: true })}</div>
      <div class="where">${where}</div>
      ${!standalone() && n >= 1 && !DB.noInstall ? `<button class="install" data-a="install">Installer l’appli sur ce téléphone</button>` : ''}
      <footer class="foot"><button class="btn pri big" data-a="go"><span>Continuer</span><small>${sub}</small></button></footer>`, 'home');
  }

  function startSession(opts) { const p = plan(opts); S = { q: p.q, i: 0, review: p.review, total: p.q.filter((s) => s.k === 'q').length, done: 0, streak: 0, fresh: [], gain: null, cur: null, first: !!P.first }; step(); }
  function step() {
    if (!S) return;
    if (S.i >= S.q.length) return finish();
    const c = S.cur = make(S.q[S.i]);
    const bar = `<header class="exbar"><button class="x" data-a="quit" aria-label="Arrêter la séance">${icon('x')}</button><div class="prog"><i style="width:${Math.round(100 * S.done / Math.max(1, S.total))}%"></i></div></header>`;
    if (c.k === 'intro') return isLetter(c.u) ? letterCard(c.u, bar) : signCard(c.u, bar);
    if (c.k === 'mot') {
      show(`${bar}<div class="stage"><p class="lab">${c.lab}</p><div class="stim word">${ar(c.ar, 'xl')}</div><div class="reveal" hidden><p class="tr">${esc(c.tr)}</p><p class="fr">${esc(c.fr)}</p></div></div>
        <div class="acts"><button class="btn pri" data-a="reveal">Voir la réponse</button></div>`, 'ex');
      return;
    }
    const stim = c.latin ? `<button class="listen" data-a="say" aria-label="Écouter">${icon('son')}</button><p class="latin">${esc(c.latin)}</p>` : ar(c.big, c.word ? 'xl' : 'xxl');
    show(`${bar}<div class="stage"><p class="lab">${c.lab}</p><div class="stim ${c.word ? 'word' : ''}">${stim}</div>${c.sub ? `<p class="sub">${c.sub}</p>` : ''}</div>
      <div class="answers ${c.arc ? 'arc' : ''} n${c.choices.length}" ${c.arc ? 'dir="rtl"' : ''}>${c.choices.map((t, k) => `<button class="ans" data-a="ans" data-k="${k}">${c.arc ? ar(t) : esc(t)}</button>`).join('')}</div>
      <div class="acts"><button class="btn pri" data-a="next" hidden>Continuer</button></div>`, 'ex');
    if (c.sayFirst) say(c.say);
  }
  function letterCard(ch, bar) {
    const L = LETTERS[ch], ps = positions(ch);
    const forms = [['seule', ch], ...ps.map((p) => [{ ini: 'au début', med: 'au milieu', fin: 'à la fin' }[p], form(ch, p)])];
    show(`${bar}<div class="stage card"><p class="lab">Nouvelle lettre</p>
        <div class="glyph">${ar(ch, 'xxl ink')}<canvas class="trace" aria-hidden="true"></canvas><span class="dir" aria-hidden="true">${icon('fleche')}</span></div><p class="cap">Repasse dessus au doigt, de droite à gauche</p>
        <h2>${esc(L.n)}${L.s ? ` <span class="snd">« ${esc(L.s)} »</span>` : ''}</h2><p class="x1">${esc(L.a)}</p><p class="x2">${esc(L.v)}</p>
        <div class="forms" dir="rtl">${forms.map(([t, f]) => `<div><span class="ar" lang="ar">${esc(f)}</span><small dir="ltr">${t}</small></div>`).join('')}</div></div>
      <div class="acts two">${L.s ? `<button class="btn" data-a="say">${icon('son')} Écouter</button>` : ''}<button class="btn pri" data-a="seen">Compris</button></div>`, 'ex');
    S.cur.say = L.s ? ch + V.a.m : 'بَا';
    trace($('.trace'));
  }
  function signCard(u, bar) {
    const G = SIGNS[u];
    show(`${bar}<div class="stage card"><p class="lab">Nouveau signe</p><div class="glyph small">${ar(G.big, 'xl ink')}</div><h2>${esc(G.t)}</h2><p class="x1">${explain(G.x)}</p></div>
      <div class="acts"><button class="btn pri" data-a="seen">Compris</button></div>`, 'ex');
  }
  // Dans une explication, tout passage en arabe est affiché avec la police arabe, en grand.
  const explain = (t) => esc(t).replace(/[؀-ۿـ]+(?: [؀-ۿ]+)*/g, (m) => `<span class="ar inl" lang="ar" dir="rtl">${m}</span>`);

  function answer(k) {
    const c = S.cur; if (!c || c.done) return; c.done = true;
    const good = c.choices[k] === c.answer; settle(good);
    const btns = [...document.querySelectorAll('.ans')];
    btns.forEach((b, i) => { b.disabled = true; if (c.choices[i] === c.answer) b.classList.add('good'); else if (i === k) b.classList.add('bad'); else b.classList.add('off'); });
    if (c.say && !c.sayFirst) say(c.say);
    if (c.word && c.fr) { const st = $('.stage'); st.insertAdjacentHTML('beforeend', `<p class="fr after">${esc(c.answer)} · ${esc(c.fr)}</p>`); }
    if (good) setTimeout(() => { if (S && S.cur === c) advance(); }, c.word ? 1500 : 850); else { const n = $('[data-a=next]'); n.hidden = false; }
  }
  function settle(good) {
    const c = S.cur, spec = S.q[S.i];
    grade(c.id, good); S.done++;
    if (good) { tone([SCALE[Math.min(S.streak, SCALE.length - 1)]]); S.streak++; } else {
      tone([196, 174.6], 0.14, 'triangle', 0.05); S.streak = 0;
      if (!spec.again) { const at = S.q.length - (S.q[S.q.length - 1].gain && S.i < S.q.length - 1 ? 1 : 0); S.q.splice(Math.max(at, S.i + 1), 0, { k: 'q', id: c.id, again: true, kind: c.k === 'mot' ? 'mot' : undefined }); S.total++; }
    }
    if (c.gain || (c.k === 'mot' && good)) S.gain = c.id;
    save();
  }
  const advance = () => { S.i++; step(); };

  function finish() {
    const t = today(); if (!P.days.includes(t)) P.days.push(t);
    const first = P.first; P.first = false;
    const ended = []; while (P.lesson < LESSONS.length && lessonDone(P.lesson)) { ended.push(P.lesson); P.lesson++; }
    save();
    const trophy = ended.map((i) => LESSONS[i].trophy).filter(Boolean).pop();
    const w = S.gain ? WORDS[S.gain] : null, fresh = uniq(S.fresh), n = P.days.length;
    const nextW = Object.keys(WORDS).find((id) => box(id) === 0 && WORDS[id].lesson >= Math.min(P.lesson, LESSONS.length - 1));
    const all = P.lesson >= LESSONS.length && ended.length;
    let head;
    if (trophy) head = `<p class="lead">${esc(trophy.t)}</p><div class="piece">${ar(trophy.ar, trophy.notes ? 'lg' : 'xl')}</div><p class="tr">${esc(trophy.tr)}</p><p class="fr">${esc(trophy.fr)}</p>${trophy.notes ? `<ul class="notes">${trophy.notes.map((x) => `<li>${explain(x)}</li>`).join('')}</ul>` : ''}`;
    else if (w) head = `<p class="lead">${first ? 'Tu viens de lire ton premier mot' : S.review ? 'Révision faite' : 'Mot gagné'}</p><div class="piece">${ar(w.ar, 'xl')}</div><p class="tr">${esc(w.tr)}</p><p class="fr">${esc(w.fr)}</p>`;
    else head = `<p class="lead">Révision faite</p>`;
    const lit = fresh.length ? `<div class="lit"><div class="mini">${rosette({ fresh })}</div><p>${fresh.length > 1 ? 'Nouveaux carreaux' : 'Nouveau carreau'} ${fresh.map((c) => ar(c)).join(' ')}</p></div>` : '';
    const tail = all ? `<p class="next">Tu sais déchiffrer l’écriture arabe. Reviens quelques minutes par jour : la rosace finit de s’allumer avec les révisions.</p>`
      : (ended.length ? `<p class="next">Leçon ${ended[ended.length - 1] + 1} terminée.</p>` : '') + (nextW ? `<p class="next">La prochaine fois, tu liras ${ar(WORDS[nextW].ar, 'voile')}</p>` : '');
    tone([523.25, 659.25, 783.99, 1046.5], 0.12);
    show(`<div class="mid">${head}${lit}${tail}</div>
      <footer class="foot"><p class="daysline"><b>${n}</b> ${n > 1 ? 'jours pratiqués' : 'jour pratiqué'}</p><button class="btn pri" data-a="${first || !P.asked ? 'askName' : 'home'}">Terminer</button></footer>`, 'end' + (trophy ? ' trophy' : ''));
    if (trophy) say(trophy.ar);
  }
  function askName() {
    P.asked = true; save();
    show(`<div class="mid"><p class="lead">Comment tu t’appelles ?</p><input class="field" id="nm" maxlength="24" autocomplete="given-name" placeholder="Ton prénom" value="${esc(P.name)}"></div>
      <footer class="foot"><button class="btn pri" data-a="nameOk">Continuer</button></footer>`, 'ask');
  }
  function askLevel() {
    show(`<div class="mid"><p class="lead">Tu connais déjà des lettres ?</p><p class="hint">Un test d’une minute te fait passer celles que tu sais lire.</p></div>
      <footer class="foot two col"><button class="btn pri" data-a="place">Faire le test</button><button class="btn" data-a="home">Je débute</button></footer>`, 'ask');
  }

  /* ---------- test de départ : on passe les lettres déjà sues ---------- */
  let PT = null;
  function placeStart() { PT = { l: 0, k: 0, list: [], got: 0 }; placeLesson(); }
  function placeLesson() {
    while (PT.l < 11) { const todo = LESSONS[PT.l].intro.filter((u) => isLetter(u) && u !== 'ا' && !P.intro[u]); if (todo.length) { PT.list = shuffle(todo).slice(0, 2); PT.k = 0; return placeAsk(); } PT.l++; }
    placeEnd();
  }
  function placeAsk() {
    const ch = PT.list[PT.k], s = { ar: ch + V.a.m, tr: LETTERS[ch].s + 'a' };
    const ds = others(ch, 3, (c) => c !== 'ا').map((c) => LETTERS[c].s + 'a');
    PT.cur = { answer: s.tr, choices: shuffle([s.tr, ...ds]) };
    show(`<header class="exbar"><button class="x" data-a="placeStop" aria-label="Arrêter le test">${icon('x')}</button><div class="prog"><i style="width:${Math.round(100 * PT.l / 11)}%"></i></div></header>
      <div class="stage"><p class="lab">Comment ça se lit ?</p><div class="stim">${ar(s.ar, 'xxl')}</div></div>
      <div class="answers n4">${PT.cur.choices.map((t, k) => `<button class="ans" data-a="placeAns" data-k="${k}">${esc(t)}</button>`).join('')}</div>
      <div class="acts"><button class="link" data-a="placeStop">Je ne sais pas</button></div>`, 'ex');
  }
  function placeAns(k) {
    if (PT.cur.choices[k] !== PT.cur.answer) return placeEnd();
    tone([SCALE[Math.min(PT.got, 7)]]); PT.k++;
    if (PT.k < PT.list.length) return placeAsk();
    // Leçon sue : ses lettres sont notées comme connues, elles reviendront en révision dans deux jours.
    LESSONS[PT.l].intro.filter(isLetter).forEach((c) => { P.intro[c] = 1; P.items['L' + c] = { b: 3, d: today() + 2, ok: 1, ko: 0, last: 1 }; });
    if (PT.l === 0) P.intro['@fatha'] = 1;
    PT.got++; PT.l++; save(); placeLesson();
  }
  function placeEnd() {
    const n = ORDER.filter((c) => P.intro[c]).length; PT = null;
    show(`<div class="mid"><p class="lead">${n > 2 ? `${n} lettres déjà allumées` : 'On commence par le début'}</p><div class="mini big">${rosette()}</div><p class="hint">${n > 2 ? 'Tu verras quand même leurs signes et leurs mots, plus vite.' : 'Deux minutes par jour suffisent.'}</p></div>
      <footer class="foot"><button class="btn pri" data-a="home">Continuer</button></footer>`, 'ask');
  }

  /* ---------- fiches et réglages (panneau du bas) ---------- */
  function sheet(html) { closeSheet(); document.body.insertAdjacentHTML('beforeend', `<div class="shade" data-a="closeSheet"></div><div class="sheet" role="dialog" aria-modal="true"><button class="x" data-a="closeSheet" aria-label="Fermer">${icon('x')}</button>${html}</div>`); }
  function closeSheet() { document.querySelectorAll('.shade,.sheet').forEach((n) => n.remove()); }
  function tileSheet(ch) {
    const L = LETTERS[ch], d = degree(ch), ps = positions(ch);
    const forms = [['seule', ch], ...ps.map((p) => [{ ini: 'au début', med: 'au milieu', fin: 'à la fin' }[p], form(ch, p)])];
    const state = ['Pas encore vue', 'Découverte', 'Lue avec ses voyelles', 'Acquise'][d] + (fragile(ch) ? ', à revoir' : '');
    sheet(`<div class="tsheet">${d ? `<div class="glyph small">${ar(ch, 'xl ink')}</div><h2>${esc(L.n)}${L.s ? ` <span class="snd">« ${esc(L.s)} »</span>` : ''}</h2><p class="x1">${esc(L.a)}</p><p class="x2">${esc(L.v)}</p>
      <div class="forms" dir="rtl">${forms.map(([t, f]) => `<div><span class="ar" lang="ar">${esc(f)}</span><small dir="ltr">${t}</small></div>`).join('')}</div>` : `<div class="glyph small locked">${ar(ch, 'xl')}</div><p class="x1">Cette lettre arrive à la leçon ${LESSONS.findIndex((x) => x.intro.includes(ch)) + 1}.</p>`}
      <p class="state">${state}</p>${d && L.s ? `<button class="btn" data-a="sayCh" data-ch="${ch}">${icon('son')} Écouter</button>` : ''}</div>`);
  }
  function settings() {
    const mates = Object.values(DB.profiles).filter((p) => p.id !== P.id);
    sheet(`<h2>Réglages</h2>
      <label class="row">Prénom<input class="field sm" id="nm2" maxlength="24" value="${esc(P.name)}" placeholder="Ton prénom"></label>
      <button class="row" data-a="tgSound">Voix arabe du téléphone<b>${P.sound === false ? 'coupée' : 'active'}</b></button>
      <button class="row" data-a="soundPlay">Tester la voix<b>${icon('son')}</b></button>
      <button class="row" data-a="tgFx">Petits sons<b>${DB.fx ? 'actifs' : 'coupés'}</b></button>
      <button class="row" data-a="tgTheme">Thème<b>${DB.theme === 'jour' ? 'jour' : 'nuit'}</b></button>
      <button class="row" data-a="review">Réviser maintenant<b>${dueList(new Set()).length} à revoir</b></button>
      <button class="row" data-a="place2">Refaire le test des lettres connues</button>
      <h3>Qui apprend sur ce téléphone</h3>
      ${mates.map((p) => `<button class="row" data-a="swap" data-id="${p.id}">${esc(p.name || 'Sans prénom')}<b>${ORDER.filter((c) => p.intro[c]).length} lettres</b></button>`).join('')}
      <button class="row" data-a="addP">Ajouter quelqu’un</button>
      <h3>Partager</h3>
      <button class="row" data-a="share">Inviter quelqu’un<b>envoyer le lien</b></button>
      <button class="row" data-a="install">Installer l’appli sur ce téléphone</button>
      <p class="fine">La progression reste sur ce téléphone, rien n’est envoyé. La voix est celle du téléphone : elle est approximative sur certains sons. Version ${APP_V}.</p>`);
  }
  let deferred = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; });
  function install() {
    if (deferred) { deferred.prompt(); deferred = null; return; }
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    sheet(`<h2>Installer Horouf</h2>${standalone() ? '<p class="x1">L’appli est déjà installée sur ce téléphone.</p>' : ios
      ? '<ol class="steps"><li>Ouvre cette page dans Safari.</li><li>Touche le bouton Partager, le carré avec une flèche vers le haut.</li><li>Choisis « Sur l’écran d’accueil », puis « Ajouter ».</li></ol>'
      : '<ol class="steps"><li>Ouvre le menu du navigateur, les trois points en haut à droite.</li><li>Choisis « Installer l’application » ou « Ajouter à l’écran d’accueil ».</li></ol>'}
      <button class="btn" data-a="noInstall">Ne plus proposer</button>`);
  }
  async function share() {
    const url = location.origin + location.pathname, text = 'Horouf : apprendre à lire les lettres arabes, deux minutes par jour.';
    try { if (navigator.share) { await navigator.share({ title: 'Horouf', text, url }); return; } } catch (e) { return; }
    try { await navigator.clipboard.writeText(url); toast('Lien copié'); } catch (e) { sheet(`<h2>Le lien à envoyer</h2><p class="x1 sel">${esc(url)}</p>`); }
  }
  function toast(t) { const n = document.createElement('div'); n.className = 'toast'; n.textContent = t; document.body.appendChild(n); setTimeout(() => n.remove(), 2200); }

  /* ---------- repasser sur la lettre au doigt (libre, jamais noté) ---------- */
  function trace(cv) {
    if (!cv) return; const g = cv.getContext('2d'); let strokes = [], cur = null, raf = 0;
    const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); cv.width = r.width * d; cv.height = r.height * d; g.setTransform(d, 0, 0, d, 0, 0); };
    const at = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const col = getComputedStyle(document.documentElement).getPropertyValue('--safran').trim() || '#E9A93A';
    const draw = () => {
      const now = performance.now(); g.clearRect(0, 0, cv.width, cv.height); strokes = strokes.filter((s) => s === cur || now - s.t < 1100);
      strokes.forEach((s) => { g.globalAlpha = s === cur ? 0.75 : 0.75 * Math.max(0, 1 - (now - s.t) / 1100); g.strokeStyle = col; g.lineWidth = 14; g.lineCap = g.lineJoin = 'round'; g.beginPath(); s.p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (s.p.length === 1) g.lineTo(s.p[0][0] + 0.1, s.p[0][1]); g.stroke(); });
      raf = strokes.length && cv.isConnected ? requestAnimationFrame(draw) : 0;
    };
    size();
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) { /* rien */ } cur = { p: [at(e)], t: 0 }; strokes.push(cur); if (!raf) raf = requestAnimationFrame(draw); });
    cv.addEventListener('pointermove', (e) => { if (cur) cur.p.push(at(e)); });
    const up = () => { if (cur) { cur.t = performance.now(); cur = null; } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }

  const ICONS = {
    son: '<path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5H4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" fill="none"/>',
    x: '<path d="M6 6l12 12M18 6L6 18" fill="none"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16" fill="none"/>',
    fleche: '<path d="M20 12H5M11 6l-6 6 6 6" fill="none"/>',
  };
  const icon = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

  /* ---------- gestes ---------- */
  const A = {
    start() { if (!P) newProfile(); soundTest(); },
    soundPlay() { say('سَلَام', true); if (app.classList.contains('sound') && !$('.still')) setTimeout(() => { if (app.classList.contains('sound')) soundTest('ask'); }, 1300); },
    soundYes() { P.sound = true; save(); startSession(); },
    soundNo() { P.sound = false; save(); startSession(); },
    go() { if (P.sound == null) return soundTest(); startSession(); },
    review() { closeSheet(); startSession({ review: true }); },
    quit() { save(); home(); },
    say() { if (S && S.cur) say(S.cur.say, true); },
    sayCh(d) { say(d.ch + V.a.m, true); },
    seen() { const u = S.cur.u; P.intro[u] = 1; if (isLetter(u)) { it('L' + u); S.fresh.push(u); } save(); tone([659.25]); advance(); },
    ans(d) { answer(Number(d.k)); },
    next() { advance(); },
    reveal() {
      const c = S.cur; $('.reveal').hidden = false; say(c.say);
      $('.acts').className = 'acts two'; $('.acts').innerHTML = `<button class="btn" data-a="self" data-g="0">Pas encore</button><button class="btn pri" data-a="self" data-g="1">Je l’avais</button>`;
    },
    self(d) { const c = S.cur; if (c.done) return; c.done = true; settle(d.g === '1'); advance(); },
    home() { closeSheet(); home(); },
    askName() { askName(); },
    nameOk() { P.name = ($('#nm').value || '').trim().slice(0, 24); save(); if (ORDER.filter((c) => P.intro[c]).length <= 2) askLevel(); else home(); },
    place() { placeStart(); }, place2() { closeSheet(); placeStart(); },
    placeAns(d) { placeAns(Number(d.k)); }, placeStop() { placeEnd(); },
    tile(d) { tileSheet(d.ch); },
    settings() { settings(); }, closeSheet() { const n = $('#nm2'); if (n && P) { P.name = n.value.trim().slice(0, 24); save(); } closeSheet(); if (app.classList.contains('home')) home(); },
    tgSound() { P.sound = P.sound === false; save(); settings(); }, tgFx() { DB.fx = !DB.fx; save(); settings(); },
    tgTheme() { DB.theme = DB.theme === 'jour' ? 'nuit' : 'jour'; save(); setTheme(); settings(); },
    swap(d) { DB.cur = d.id; P = DB.profiles[d.id]; save(); closeSheet(); home(); },
    addP() { closeSheet(); P = null; DB.cur = null; newProfile(); welcome(); },
    share() { share(); }, install() { closeSheet(); install(); }, noInstall() { DB.noInstall = true; save(); closeSheet(); home(); },
  };
  document.addEventListener('click', (e) => { const t = e.target.closest('[data-a]'); if (!t || t.disabled) return; const f = A[t.dataset.a]; if (f) f(t.dataset, t); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('.tile')) A.tile(e.target.dataset); if (e.key === 'Enter' && e.target.id === 'nm') A.nameOk(); });

  setTheme();
  if (P && P.first && !P.days.length && !Object.keys(P.intro).length) welcome(); else home();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  window.__horouf = { plan, lessonDone, get P() { return P; }, cur: () => (S && S.cur ? S.cur.answer : null) }; // pour les essais
})();
