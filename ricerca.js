/* Mercatale, ricerca nel catalogo. Gira tutta nel browser: nessun servizio esterno.
   creaRicerca(catalogo, parole) restituisce cerca(testo, staScrivendo). */
function creaRicerca(C, W) {
  const insieme = s => new Set(s.split(' '));
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss').replace(/[’'`´®™“”"«»]/g, ' ').replace(/[^\u0000-\u007f]/g, c => W.T[c] != null ? W.T[c] : c);
  const frasi = s => { for (const [a, b] of W.P) s = s.split(a).join(b); return s.split('bag in box').join('baginbox'); };
  const radice = w => w.length > 3 ? w.replace(/(?:i|e|a|o|s)$/, '') : w;

  const VUOTE = insieme(W.Z + ' di da in il la le lo gli un una al ai alla allo del della dei delle dal dalla nel nella con per ed od su se si mi ci of to an at for from the de el en et du des les un una y con para por mit im am zu der die das den dem ein eine fur und aus z do na w ze ve cerco cerca vorrei mio mia mie miei ristorante negozio azienda aziende produttore produttori prodotto prodotti italia italiano italiana italiani italiane campione campioni fornitore fornitori tutto tutti anche solo');
  const BIO = insieme(W.B), PAESI = insieme(W.N);
  /* nomi precisi: valgono per quello che sono, non come "un rosso qualsiasi" */
  const PRECISI = insieme('nebbiolo barbera amarone primitivo aglianico montepulciano chianti sangiovese lambrusco valpolicella prosecco vermentino cantucci passata pelati ragu');
  W.W.specialita = ['misti', 0]; W.W.miste = ['misti', 0]; W.W.legumi = W.W.legumi || ['pasta', 1];
  const RECIPIENTI = {
    latta: insieme('latta lattina lattine tin tins can cans kanister blechkanister dose dosen lata latas bidon bidons puszka puszki puszce plechovka plechovky plechovce blik blikken dunk dunke platburk kanna'),
    bottiglia: insieme('bottiglia bottiglie bottle bottles flasche flaschen bouteille bouteilles botella botellas garrafa garrafas fles flessen butelka butelki lahev lahve flaske flasker flaska flaskor'),
    vasetto: insieme('vasetto vasetti barattolo barattoli jar jars glas glaser pot pots tarro tarros frasco frascos'),
    baginbox: insieme('baginbox')
  };
  const GENTE = {};
  [['Sicilia', 'sicilian'], ['Toscana', 'toscan'], ['Campania', 'campan'], ['Veneto', 'venet'], ['Basilicata', 'lucan'], ['Umbria', 'umbr'], ['Sardegna', 'sard'], ['Friuli-Venezia Giulia', 'friulan'], ['Emilia-Romagna', 'emilian'], ['Marche', 'marchigian'], ['Lombardia', 'lombard'], ['Trentino-Alto Adige', 'trentin']].forEach(([r, w]) => 'oaie'.split('').forEach(f => GENTE[w + f] = r));
  [['Piemonte', 'piemontes'], ['Puglia', 'puglies'], ['Calabria', 'calabres'], ['Abruzzo', 'abruzzes'], ['Liguria', 'ligur']].forEach(([r, w]) => 'ei'.split('').forEach(f => GENTE[w + f] = r)); GENTE.laziale = GENTE.laziali = 'Lazio';
  const NOMI_REC = { latta: 'latta', bottiglia: 'bottiglia', vasetto: 'vasetto', baginbox: 'bag in box' };

  /* misure: tutto in millilitri o grammi */
  const UNITA = '(kg|chili|chilo|kili|kilo|g|gr|grammi|gram|grams|gramm|ml|cl|l|lt|ltr|litri|litro|liter|liters|litre|litres|litros|litrow|litra|litru|litre)';
  const RE_MIS = new RegExp('((?:\\d+(?:[.,]\\d+)?\\s*(?:·|/|-|o|e|x)\\s*)*\\d+(?:[.,]\\d+)?)\\s*' + UNITA + '(?![a-z])', 'g');
  const inBase = (n, u) => /^(kg|chil|kil)/.test(u) ? ['g', n * 1000] : /^g/.test(u) ? ['g', n] : u === 'ml' ? ['v', n] : u === 'cl' ? ['v', n * 10] : ['v', n * 1000];
  function misure(testo) {
    const out = [];
    for (const m of testo.matchAll(RE_MIS)) for (const n of m[1].match(/\d+(?:[.,]\d+)?/g)) out.push(inBase(parseFloat(n.replace(',', '.')), m[2]));
    return out;
  }
  const etichetta = ([t, v]) => t === 'v' ? (v >= 1000 ? (v / 1000 + '').replace('.', ',') + (v === 1000 ? ' litro' : ' litri') : v + ' ml') : (v >= 1000 ? (v / 1000 + '').replace('.', ',') + ' kg' : v + ' g');

  /* indice */
  const parti = s => frasi(' ' + norm(s) + ' ').split(/[^a-z0-9]+/).filter(Boolean);
  const nomeR = new Map(), testoR = new Map(), standR = new Map(), vocab = new Map();
  const metti = (m, w, p, peso) => {
    if (w.length < 2 || /^\d+$/.test(w)) return;
    const r = radice(w); let s = m.get(r); if (!s) m.set(r, s = new Set()); s.add(p);
    vocab.set(w, (vocab.get(w) || 0) + peso);
  };
  const PR = C.P.map((p, i) => {
    const st = C.S[p.s];
    parti(p.n).forEach(w => metti(nomeR, w, i, 3));
    p.k.split(' ').forEach(w => metti(testoR, w, i, 1));
    parti(st.n + ' ' + st.l).forEach(w => metti(standR, w, i, 2));
    const f = norm(p.f + ' ' + p.n);
    return { mis: misure(f), rec: frasi(f), nome: ' ' + parti(p.n).join(' ') + ' ' };
  });
  const parole = [...vocab.keys()].sort();

  function distanza(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return 9;
    let pp = [], pr = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) {
      const r = [i]; let min = i;
      for (let j = 1; j <= b.length; j++) {
        const k = a[i - 1] === b[j - 1] ? 0 : 1;
        let v = Math.min(pr[j] + 1, r[j - 1] + 1, pr[j - 1] + k);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, pp[j - 2] + 1);
        r.push(v); if (v < min) min = v;
      }
      if (min > max) return 9;
      pp = pr; pr = r;
    }
    return pr[b.length];
  }
  function trova(w, inizio) {
    const punti = new Map(), su = (s, n) => s && s.forEach(p => { if ((punti.get(p) || 0) < n) punti.set(p, n); });
    const r = radice(w);
    su(testoR.get(r), 3); su(standR.get(r), 7); su(nomeR.get(r), 10);
    if (inizio || w.length > 4) {
      let i = 0, j = parole.length;
      while (i < j) { const m = (i + j) >> 1; parole[m] < w ? i = m + 1 : j = m; }
      for (; i < parole.length && parole[i].startsWith(w); i++) { const q = radice(parole[i]); su(testoR.get(q), inizio ? 1.5 : 1); su(standR.get(q), 5); su(nomeR.get(q), 7); }
    }
    return punti;
  }
  function correggi(w) {
    if (w.length < 5) return null;
    const max = w.length > 8 ? 2 : 1; let b = null, bd = 9, bn = 0;
    for (const v of parole) {
      if (v[0] !== w[0] || v === w) continue;
      const d = distanza(w, v, max); if (d > max) continue;
      const n = vocab.get(v); if (d < bd || (d === bd && n > bn)) { b = v; bd = d; bn = n; }
    }
    return b;
  }

  /* le parole del dizionario (categorie, prodotti tipici, regioni, in tutte le lingue): servono a finire una parola scritta a metà */
  const DIZ = [...new Set([...Object.keys(W.W), ...Object.keys(W.C), ...Object.keys(W.R)])].sort();
  function completa(w) {
    let i = 0, j = DIZ.length, scelta = null, firma = null;
    while (i < j) { const m = (i + j) >> 1; DIZ[m] < w ? i = m + 1 : j = m; }
    for (; i < DIZ.length && DIZ[i].startsWith(w); i++) {
      const k = DIZ[i], f = (W.R[k] || '') + '|' + (W.W[k] ? W.W[k].join() : '') + '|' + (W.C[k] || '');
      if (firma === null) { firma = f; scelta = k; } else if (f !== firma) return null; else if (k.length < scelta.length) scelta = k;   /* se le parole possibili vogliono dire cose diverse non si sceglie */
    }
    return scelta;
  }

  const NOME_CAT = {}; C.cat.forEach(c => NOME_CAT[c.k] = c.n.toLowerCase());
  const NOME_CON = { rosso: 'rosso', bianco: 'bianco', spumante: 'spumante', pomodoro: 'pomodoro', sugo: 'sugo', marmellata: 'marmellata', biscotti: 'biscotti', cioccolato: 'cioccolato', farina: 'farina', riso: 'riso', granoduro: 'grano duro', prosciutto: 'prosciutto', salame: 'salame', capsule: 'capsule', grappa: 'grappa', amaro: 'amaro' };

  return function cerca(testo, scrive) {
    const base = frasi(' ' + norm(testo) + ' ');
    const V = [];                                   /* condizioni da rispettare */
    const agg = (tipo, v, nome, prova) => { const g = V.find(x => x.tipo === tipo && (tipo === 'cat' || tipo === 'reg')); if (g) { if (!g.v.includes(v)) { g.v.push(v); g.nome.push(nome); } } else if (!V.some(x => x.tipo === tipo && x.v[0] === v)) V.push({ tipo, v: [v], nome: [nome], prova }); };
    const ignote = []; let corretto = null;

    const senza = base.replace(RE_MIS, (m, n, u) => {
      for (const k of n.match(/\d+(?:[.,]\d+)?/g)) { const q = inBase(parseFloat(k.replace(',', '.')), u); agg('mis', q.join(), etichetta(q)); }
      return ' ';
    });
    const T = senza.split(/[^a-z0-9]+/).filter(Boolean);
    const finita = !scrive || /\s$/.test(testo) || !/[a-z0-9]$/.test(senza.slice(0, -1));   /* 'senza' finisce sempre con lo spazio aggiunto in 'base': si guarda la lettera prima */
    const dopoLattiero = { latte: 1 };
    const parola = (w, ultima) => {
      if (/^\d+$/.test(w)) return;
      const rec = Object.keys(RECIPIENTI).find(k => RECIPIENTI[k].has(w));
      if (rec && !dopoLattiero[w]) return agg('rec', rec, NOMI_REC[rec]);
      if (BIO.has(w)) return agg('bio', 'bio', 'bio');
      if (W.D[w]) return agg('cert', W.D[w], W.D[w]);
      if (W.R[w]) return agg('reg', W.R[w].replace(/\/.*$/, ''), W.R[w].replace(/\/.*$/, ''));
      if (GENTE[w]) return agg('reg', GENTE[w], GENTE[w]);
      const con = W.C[w], cat = W.W[w];
      if (PRECISI.has(w)) { const p = trova(w, ultima); if (p.size) return V.push({ tipo: 'txt', v: [w], nome: [w], punti: p }); }
      if (cat && !cat[1]) return agg('cat', cat[0], NOME_CAT[cat[0]] || cat[0]);
      if (con && !PRECISI.has(w)) return agg('con', con, NOME_CON[con] || w);
      if (W.X[w]) return agg('cat', W.X[w], NOME_CAT[W.X[w]]);
      if (VUOTE.has(w) || (w.length < 3 && !ultima) || PAESI.has(w) || w.length < 2) return;
      let p = trova(w, ultima);
      if (!p.size && ultima && w.length > 2) { const c = completa(w); if (c) return parola(c, false); }   /* una parola a metà che il catalogo non ha ma il dizionario sì: "limoncel" vale "limoncello" */
      if (!p.size && !ultima) { const c = correggi(w); if (c) { p = trova(c, false); corretto = [w, c]; w = c; } }
      if (!p.size && !ultima && w.length > 3) { const c = completa(w); if (c && c !== w) return parola(c, false); }   /* lo stesso con Invio: chi ha visto i risultati di "limoncel" non deve trovarsi "non c'è" */
      if (!p.size && ultima && w.length > 5) { const c = correggi(w); if (c) { p = trova(c, false); corretto = [w, c]; w = c; } }
      else if (p.size && p.size < 6 && !ultima && w.length > 6) {      /* una lettera in meno: "bergamoto" */
        const c = correggi(w), q = c && distanza(w, c, 1) === 1 ? trova(c, false) : null;
        if (q && q.size > p.size * 2) { q.forEach((n, i) => { if ((p.get(i) || 0) < n) p.set(i, n); }); w = c; }
      }
      if (p.size) V.push({ tipo: 'txt', v: [w], nome: ultima ? [] : [w], punti: p });   /* di una parola a metà non si dice "ho capito" */
      else if (con) agg('con', con, NOME_CON[con] || w), ignote.push(w);
      else if (cat) agg('cat', cat[0], NOME_CAT[cat[0]]), ignote.push(w);
      else if (!ultima || w.length > 3) ignote.push(w);
    };
    T.forEach((w, i) => parola(w, i === T.length - 1 && !finita));

    const sinonimi = {};
    V.filter(v => v.tipo === 'con').forEach(v => { sinonimi[v.v[0]] = new Set((W.K[v.v[0]] || [v.v[0]]).map(radice)); });
    const vale = (v, p, i) => {
      const x = PR[i];
      switch (v.tipo) {
        case 'cat': return v.v.includes(p.c) ? 4 : 0;
        case 'reg': return v.v.includes(C.S[p.s].r) ? 5 : 0;
        case 'bio': return p.b === 2 ? 5 : p.b ? 2 : 0;
        case 'cert': return (p.q || []).some(q => q.toUpperCase().includes(v.v[0])) || x.nome.includes(' ' + v.v[0].toLowerCase() + ' ') ? 5 : 0;
        case 'mis': { const [t, q] = v.v[0].split(','); return x.mis.some(m => m[0] === t && Math.abs(m[1] - q) <= q * .02) ? 6 : 0; }
        case 'rec': return x.rec.includes(v.v[0] === 'latta' ? 'latt' : v.v[0]) ? 5 : 0;
        case 'txt': return v.punti.get(i) || 0;
        case 'con': { const s = sinonimi[v.v[0]]; let n = 0; for (const r of s) { if (nomeR.get(r)?.has(i)) return 8; if (testoR.get(r)?.has(i)) n = 3; } return n; }
      }
      return 0;
    };

    const capito = V.flatMap(v => v.nome);
    if (!V.length) return { tot: 0, prodotti: [], stand: [], vicini: false, ignote, capito, corretto, segni: { cat: [], reg: [], altro: false, prima: '' } };
    let ris = [], vicini = false;
    C.P.forEach((p, i) => { let s = 0; for (const v of V) { const n = vale(v, p, i); if (!n) return; s += n; } ris.push([i, s]); });
    if (!ris.length) {                              /* niente di esatto: i più vicini, senza far finta di nulla */
      vicini = true; let max = 0; const t = [];
      const cosa = V.filter(v => ['cat', 'txt', 'con'].includes(v.tipo));
      C.P.forEach((p, i) => {
        let n = 0, s = 0; for (const v of V) { const k = vale(v, p, i); if (k) { n += ['cat', 'txt', 'con'].includes(v.tipo) ? 2 : 1; s += k; } }
        if (!n || (cosa.length && !cosa.some(v => vale(v, p, i)))) return;
        t.push([i, s, n]); if (n > max) max = n;
      });
      ris = t.filter(x => x[2] === max).map(x => [x[0], x[1]]);
    }
    /* prima i più pertinenti, alternando gli stand */
    ris.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
    const conta = {}, voti = ris.map(([i, s], k) => { const st = C.P[i].s; conta[st] = (conta[st] || 0) + 1; return [i, s - (conta[st] - 1) * 1.7 - (C.P[i].t < 0 ? .5 : 0), k]; });
    voti.sort((a, b) => b[1] - a[1] || a[2] - b[2]);
    const stand = Object.keys(conta).map(Number).sort((a, b) => conta[b] - conta[a]).map(s => [s, conta[s]]);
    /* che cosa ha capito, in breve: serve alle luci dell'ingresso */
    const testa = voti.slice(0, 30), perCat = {}; testa.forEach(v => { const c = C.P[v[0]].c; perCat[c] = (perCat[c] || 0) + 1; });
    const prima = Object.keys(perCat).sort((x, y) => perCat[y] - perCat[x])[0];
    const segni = { cat: V.filter(v => v.tipo === 'cat').flatMap(v => v.v), reg: V.filter(v => v.tipo === 'reg').flatMap(v => v.v), altro: V.some(v => v.tipo === 'txt' || v.tipo === 'con'), prima: prima && perCat[prima] / testa.length >= .6 ? prima : '' };
    return { tot: voti.length, prodotti: voti.map(v => v[0]), stand, vicini, ignote, capito, corretto, segni };
  };
}

/* Il catalogo per la ricerca nasce dai dati degli stand (vetrine.js), nel browser: un prodotto per riga, con le parole per trovarlo.
   Così uno stand aggiunto a vetrine.js compare da solo nella ricerca, nella cassetta, nei padiglioni e nei numeri in alto. */
function creaCatalogo(EX, W, oggi, IMG) {
  const stop = new Set(W.Z.split(' ')), foto = IMG || {}, vuote = new Set(['prod-V-100-2', 'prod-V-100-3', 'prod-V-12-5']);   /* tre foto che i siti dei produttori non danno più */
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/[’'`´®™“”"]/g, ' ').replace(/[^\u0000-\u007f]/g, c => W.T[c] != null ? W.T[c] : c);
  const fras = s => { W.P.forEach(p => { s = s.split(p[0]).join(p[1]); }); return s; };
  const toks = s => fras(' ' + norm(s) + ' ').split(/[^a-z0-9]+/).filter(w => w.length > 2 && !/^\d+$/.test(w) && !stop.has(w));
  const frase = (t, n) => { t = String(t || '').trim(); if (t.length <= n) return t; const c = t.slice(0, n + 1), i = Math.max(c.lastIndexOf('. '), c.lastIndexOf('! '), c.lastIndexOf('? ')); return i > 90 ? c.slice(0, i + 1) : c.slice(0, c.lastIndexOf(' ')) + '…'; };
  const spoglia = (n, st) => { const i = n.indexOf(', '); if (i < 2) return n; const pre = norm(n.slice(0, i)).trim(), t = norm(st); return t.includes(pre) && n.length - i > 6 ? n.slice(i + 2, i + 3).toUpperCase() + n.slice(i + 3) : n; };
  const S = [], P = [];
  for (const e of EX) {
    const cc = new Set([].concat(e.cat, e.cat2 || []));
    const s = { i: e.id, n: e.n, c: e.cat, r: String(e.reg || '').replace('/Südtirol', ''), l: e.city, q: (e.certs || []).slice(0, 4), g: e.lg || [], s: frase(e.d && e.d.it, 330) }; if (e.logoBg) s.b = e.logoBg;
    const si = S.length;
    (e.p || []).forEach((p, i) => {
      const id = e.id + '-' + i, d = (e.pd || {})[id] || {}, u = (e.sub || []).find(x => x.k === p[2]), c = u ? u.cat : e.cat; cc.add(c);
      const nome = new Set(toks(p[0])), w = new Set();
      [d.d && d.d.it, d.d && d.d.en, d.d && d.d.de, d.a && d.a.it, u && u.n.it, u && u.n.en, (d.c || []).join(' ')].forEach(t => toks(t).forEach(x => { if (!nome.has(x)) w.add(x); }));
      const certi = norm((d.c || []).join(' | '));
      const bio = /(^|\| )(bio|biologico)\b/.test(certi) || /\bbio\b|biologic/.test(norm(p[0])) ? 2 : /metodo biologico/.test(certi) ? 1 : 0;
      const x = { s: si, n: spoglia(p[0], e.n), f: p[1] || '', c, t: foto['prod-' + id] && !vuote.has('prod-' + id) ? 0 : -1, k: [...w].join(' ') };   /* t: -1 se manca la foto (in ricerca passa dopo) */ if (bio) x.b = bio; if ((d.c || []).length) x.q = d.c; P.push(x);
    });
    s.cc = [...cc]; S.push(s);
  }
  const nomi = { vino: 'Vino', olio: 'Olio', pasta: 'Pasta e legumi', formaggi: 'Formaggi', salumi: 'Salumi', dolci: 'Dolci e pane', conserve: 'Conserve', liquori: 'Liquori', misti: 'Altre specialità' };
  const cat = Object.keys(nomi).map(k => ({ k, n: nomi[k], st: S.filter(s => s.cc.includes(k)).length, pr: P.filter(p => p.c === k).length }));
  /* "Oggi al banco": i prodotti scelti si riconoscono dallo stand e dalla posizione (V-86-4), così restano giusti anche se gli stand cambiano */
  const og = (oggi || []).map(o => { const m = String(o.f).match(/^(V-\d+)-(\d+)$/), si = m ? S.findIndex(s => s.i === m[1]) : -1; if (si < 0) return null; const pi = P.findIndex(p => p.s === si) + +m[2]; return P[pi] && P[pi].s === si ? Object.assign({}, o, { p: pi }) : null; }).filter(Boolean);
  return { S, P, cat, oggi: og };
}
/* I formati li scrivono i produttori in italiano ("vasetto da 212 g", "sfuse al kg"): qui diventano inglesi o tedeschi.
   Regole a parole intere, in ordine: prima le frasi, poi "da" davanti a un numero, poi i nomi. Una parola che non conosce resta com'è. */
const FMT_NOMI = {   /* italiano: [inglese, tedesco] */
  vasetto: ['jar', 'Glas'], vasetti: ['jars', 'Gläser'], vaso: ['jar', 'Glas'], vasi: ['jars', 'Gläser'], barattolo: ['jar', 'Glas'], barattoli: ['jars', 'Gläser'],
  bottiglia: ['bottle', 'Flasche'], bottiglie: ['bottles', 'Flaschen'], bottiglietta: ['small bottle', 'Fläschchen'], bottigliette: ['small bottles', 'Fläschchen'], flacone: ['bottle', 'Flasche'], flaconi: ['bottles', 'Flaschen'],
  latta: ['tin', 'Kanister'], lattina: ['can', 'Dose'], lattine: ['cans', 'Dosen'], busta: ['bag', 'Beutel'], buste: ['bags', 'Beutel'], bustina: ['sachet', 'Sachet'], bustine: ['sachets', 'Sachets'],
  sacchetto: ['bag', 'Beutel'], sacchetti: ['bags', 'Beutel'], sacco: ['sack', 'Sack'], sacchi: ['sacks', 'Säcke'],
  confezione: ['pack', 'Packung'], confezioni: ['packs', 'Packungen'], cartone: ['case', 'Karton'], cartoni: ['cases', 'Kartons'], scatola: ['box', 'Schachtel'], scatole: ['boxes', 'Schachteln'],
  cassetta: ['crate', 'Kiste'], cassette: ['crates', 'Kisten'], cofanetto: ['gift box', 'Geschenkbox'], box: ['box', 'Box'],
  pezzo: ['piece', 'Stück'], pezzi: ['pieces', 'Stück'], trancio: ['piece', 'Stück'], tranci: ['pieces', 'Stück'], porzione: ['portion', 'Portion'], porzioni: ['portions', 'Portionen'],
  forma: ['wheel', 'Laib'], forme: ['wheels', 'Laibe'], spicchio: ['wedge', 'Stück'], vassoio: ['tray', 'Tablett'], vassoi: ['trays', 'Tabletts'], fiasco: ['fiasco', 'Fiasco'], magnum: ['magnum', 'Magnum'],
  tubo: ['tube', 'Tube'], saponetta: ['soap bar', 'Seifenstück'], mazzetto: ['bunch', 'Bund'], tronchetto: ['log', 'Stange'], espositore: ['display box', 'Display'], dispenser: ['dispenser', 'Dispenser'],
  squeezer: ['squeeze bottle', 'Squeezeflasche'], dosatore: ['dispenser', 'Dosierer'], scaldanduja: ['’nduja warmer', '’Nduja-Wärmer'],
  referenze: ['products', 'Produkte'], formaggi: ['cheeses', 'Käse'], olio: ['oil', 'Öl'], legumi: ['pulses', 'Hülsenfrüchte'], pasta: ['pasta', 'Pasta'],
  raccolta: ['harvest', 'Ernte'], annata: ['vintage', 'Jahrgang'], prezzo: ['price', 'Preis'], litri: ['litres', 'Liter'], litro: ['litre', 'Liter'], circa: ['approx.', 'ca.'],
  gennaio: ['January', 'Januar'], febbraio: ['February', 'Februar'], marzo: ['March', 'März'], aprile: ['April', 'April'], maggio: ['May', 'Mai'], giugno: ['June', 'Juni'], luglio: ['July', 'Juli'],
  agosto: ['August', 'August'], settembre: ['September', 'September'], ottobre: ['October', 'Oktober'], novembre: ['November', 'November'], dicembre: ['December', 'Dezember']
};
const FMT_RE_NOMI = new RegExp('(^|[^A-Za-zÀ-ÿ])(' + Object.keys(FMT_NOMI).join('|') + ')(?![A-Za-zÀ-ÿ])', 'gi');
const FMT_QUANDO = { en: ['from ', ' to ', 'mid-', 'late ', 'early '], de: ['von ', ' bis ', 'Mitte ', 'Ende ', 'Anfang '] };
const FMT_FRASI = {
  en: [
    [/bag in box/g, 'bag-in-box'], [/formato su richiesta/g, 'size on request'], [/\bformato da(?= \d)/g, 'size:'],
    [/prezzo riferito (?:alla|allo|alle|agli|ai|al|a)(?= )/g, 'price for'], [/prezzo al litro/g, 'price per litre'], [/\bal chilo\b/g, 'per kilo'], [/\bsfus[aeio] al kg\b/g, 'loose, per kg'],
    [/\bin box da(?= \d)/g, 'in boxes of'], [/venduto a peso/g, 'sold by weight'], [/\banche in\b/g, 'also in'],
    [/\bda (\d[\d.,-]*(?: [A-Za-z]+)?) fino a(?= )/g, 'from $1 up to'], [/\bfino a(?= )/g, 'up to'],
    [/cassa legno da/g, 'wooden case of'], [/([a-zà-ù]+) (?:in|di) legno\b/g, 'wooden $1'], [/([a-zà-ù]+) in vetro\b/g, 'glass $1'], [/([a-zà-ù]+) in ceramica\b/g, 'ceramic $1'],
    [/bottiglia termica/g, 'insulated bottle'], [/flacone airless/g, 'airless bottle'], [/confezione singola/g, 'single pack'], [/etichetta personalizzata/g, 'custom label'], [/sac à poche/g, 'piping bag'],
    [/busta di sbriciolato da (\d[\d.,]* ?[A-Za-z]+)/g, 'bag of $1, crumbled'], [/intero con osso/g, 'whole, bone-in'], [/forma intera/gi, 'whole wheel'], [/per ristorazione/g, 'for food service'],
    [/([a-zà-ù]+) sottovuoto\b/g, 'vacuum-packed $1'], [/\bsottovuoto\b/g, 'vacuum-packed'], [/([a-zà-ù]+) mist[aeio]\b/g, 'mixed $1'],
    [/(\d[\d.,-]* ?(?:kg|g|ml|cl|l|L|litri|litro)) circa\b/g, 'approx. $1'], [/\bda(?= (?:approx\. )?\d)/g, 'of'],
    [/ o (?=\S)/g, ' or '], [/ e (?=\S)/g, ' and '], [/ con (?=\S)/g, ' with '], [/(\d),(\d)/g, '$1.$2']
  ],
  de: [
    [/bag in box/g, 'Bag-in-Box'], [/\blatta da (\d+(?:,\d+)?) ?(ml|cl|L|l|litri|litro)(?![A-Za-zÀ-ÿ])/g, (m, n, u) => (parseFloat(n.replace(',', '.')) * (u === 'ml' ? .001 : u === 'cl' ? .01 : 1) < 1 ? 'Dose' : 'Kanister') + ' à ' + n + ' ' + u], [/formato su richiesta/g, 'Größe auf Anfrage'], [/\bformato da(?= \d)/g, 'Größe:'],
    [/prezzo riferito (?:alla|allo|alle|agli|ai|al|a)(?= )/g, 'Preis für'], [/prezzo al litro/g, 'Preis pro Liter'], [/\bal chilo\b/g, 'pro Kilo'], [/\bsfus[aeio] al kg\b/g, 'lose, pro kg'],
    [/\bin box da(?= \d)/g, 'in Boxen à'], [/venduto a peso/g, 'Verkauf nach Gewicht'], [/\banche in\b/g, 'auch in'],
    [/\bda (\d[\d.,-]*(?: [A-Za-z]+)?) fino a(?= )/g, 'von $1 bis'], [/\bfino a(?= )/g, 'bis'],
    [/cassa legno da/g, 'Holzkiste à'], [/\bin cassetta di legno\b/g, 'in Holzkiste'], [/([a-zà-ù]+) (?:in|di) legno\b/g, '$1 aus Holz'],
    [/vasetto in vetro\b/g, 'Glas'], [/([a-zà-ù]+) in vetro\b/g, '$1 aus Glas'], [/([a-zà-ù]+) in ceramica\b/g, '$1 aus Keramik'],
    [/bottiglia termica/g, 'Thermoflasche'], [/flacone airless/g, 'Airless-Flasche'], [/confezione singola/g, 'Einzelpackung'], [/etichetta personalizzata/g, 'individuelles Etikett'], [/sac à poche/g, 'Spritzbeutel'],
    [/busta di sbriciolato da (\d[\d.,]* ?[A-Za-z]+)/g, 'Beutel à $1, gerebelt'], [/intero con osso/g, 'ganz, mit Knochen'], [/forma intera/gi, 'ganzer Laib'], [/per ristorazione/g, 'für die Gastronomie'],
    [/bottiglie miste/g, 'gemischte Flaschen'], [/([a-zà-ù]+) sottovuoto\b/g, '$1, vakuumverpackt'], [/\bsottovuoto\b/g, 'vakuumverpackt'], [/([a-zà-ù]+) mist[aeio]\b/g, '$1, gemischt'],
    [/(\d[\d.,-]* ?(?:kg|g|ml|cl|l|L|litri|litro)) circa\b/g, 'ca. $1'], [/\bda(?= (?:ca\. )?\d)/g, 'à'],
    [/ o (?=\S)/g, ' oder '], [/ e (?=\S)/g, ' und '], [/ con (?=\S)/g, ' mit ']
  ]
};
/* i formati li scrivono i produttori, ognuno a modo suo (5 litri, 5 l, 5L, 750ml, 2 x 5 L): a schermo le unità prendono una forma sola */
function formatoUguale(f) {
  return String(f)
    .replace(/(\d)\s?(?:litri|litro|lt|l)(?![A-Za-zÀ-ÿ])/gi, '$1 L')
    .replace(/(\d)\s?(kg|ml|cl|g)(?![A-Za-zÀ-ÿ])/gi, (m, n, u) => n + ' ' + u.toLowerCase())
    .replace(/(\d)\s?gr\.?(?![A-Za-zÀ-ÿ])/gi, '$1 g')
    .replace(/(\d)\s?[x×]\s?(?=\d)/g, '$1 × ');
}
function formatoIn(f, lingua) {
  if (!f) return f;
  f = formatoUguale(f);
  if (lingua === 'it') return f;
  const l = lingua === 'de' ? 'de' : 'en', n = l === 'de' ? 1 : 0, q = FMT_QUANDO[l];
  /* la raccolta: "da metà dicembre a metà aprile" */
  let t = String(f).replace(/raccolta ([^·,]+)/g, (m, d) => 'raccolta ' + d.replace(/\bda /g, q[0]).replace(/ ad? /g, q[1]).replace(/metà /g, q[2]).replace(/\bfine /g, q[3]).replace(/\binizio /g, q[4]));
  for (const [r, v] of FMT_FRASI[l]) t = t.replace(r, v);
  return t.replace(FMT_RE_NOMI, (m, prima, w) => prima + FMT_NOMI[w.toLowerCase()][n]);
}
if (typeof window !== 'undefined') window.MERCATALE_FMT = formatoIn;
if (typeof module !== 'undefined') { module.exports = creaRicerca; module.exports.creaCatalogo = creaCatalogo; module.exports.formatoIn = formatoIn; }
