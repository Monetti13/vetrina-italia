/* Mercatale, prova C · La fiera accesa
   Qui c'è solo il nuovo: l'ingresso con le luci, la ricerca che risponde mentre scrivi, la cassetta dei campioni,
   la richiesta in sei domande, il nome del produttore in luce.
   Corso dei padiglioni, vetrine, scheda dello stand, mappa in rilievo e recensioni sono quelli del sito, senza modifiche. */
(function(){
"use strict";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MAX = 6;
const PROVA = !!window.MERCATALE_PROVA;                 /* nella pagina di prova i moduli non partono */
const tr = window.tr, L = () => window.trLingua();
const locale = () => ({ it: 'it-IT', en: 'en-GB' }[L()] || L());
const linguaSito = () => { try { return lang; } catch (e) { return L(); } };   /* la lingua delle parti tenute del sito */
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const vai = (el, dove = 'start') => el && el.scrollIntoView({ block: dove, behavior: calmo ? 'auto' : 'smooth' });
const IM = k => ((window.VETRINE && window.VETRINE.IMG) || {})[k];   /* le foto degli stand arrivano con i dati del sito, dopo questo file */

let C, cerca, primo = [];
const VERS = window.MERCATALE_V ? '?v=' + window.MERCATALE_V : '';   /* cambia a ogni pubblicazione: il browser non tiene file vecchi */
const sitoPronto = new Promise(ok => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', ok) : ok());
const pronto = Promise.all(['parole.json', 'oggi.json'].map(f => fetch(f + VERS).then(r => { if (!r.ok) throw new Error(f); return r.json(); })).concat(sitoPronto))
  .then(([w, og]) => {            /* il catalogo nasce qui, dai dati degli stand: uno stand nuovo in vetrine.js basta a farlo comparire ovunque */
    if (!window.VETRINE || !window.VETRINE.EX) throw new Error('vetrine.js');
    C = creaCatalogo(window.VETRINE.EX, w, og, window.VETRINE.IMG); cerca = creaRicerca(C, w); C.P.forEach((p, i) => { if (primo[p.s] == null) primo[p.s] = i; });
    const nS = C.S.length, nR = new Set(C.S.map(x => x.r)).size, sotto = $('.ing-sotto'); if (sotto) { sotto.dataset.tn = nS + '|' + nR; sotto.textContent = tr('ing.sotto', nS, nR); }
  });

/* ---------- le luci dell'ingresso ---------- */
const ingresso = $('#inizio');
const luci = window.LUCI ? LUCI.Portale($('#luci')) : null;
const inVista = el => { const r = el.getBoundingClientRect(); return r.bottom > 80 && r.top < innerHeight - 80; };
function segnala(r) {
  if (!luci) return;
  if (!r) { luci.fioco(1); return luci.riposo(); }
  luci.fioco(r.tot ? 1 : .3);
  if (!r.tot) return luci.riposo();
  const s = r.segni, soloRegione = s.reg.length === 1 && !s.cat.length && !s.altro;
  if (soloRegione) return luci.segno('reg', s.reg[0]);
  const cat = s.cat.length === 1 ? s.cat[0] : s.prima || (/(^|\s)nduja(\s|$)/.test(r.capito.join(' ')) ? 'salumi' : '');
  if (cat) return luci.segno('cat', cat);
  if (s.reg.length === 1) return luci.segno('reg', s.reg[0]);
  luci.riposo(); luci.onda(null, null, .35); return false;
}

/* un tocco sul buio dell'ingresso: le luci rispondono con un'onda */
ingresso.addEventListener('pointerdown', e => { if (!luci || e.target.closest('button,a,input,form,#sugg')) return; const r = ingresso.getBoundingClientRect(); luci.onda(e.clientX - r.left, e.clientY - r.top, .7, 460); });

/* ---------- l'ora vera: la fiera non chiude ---------- */
function adesso() {
  const d = new Date(), hh = d.getHours() + d.getMinutes() / 60;
  $('#adesso').textContent = tr('ing.adesso', d.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' }));
  const notte = hh < 6 || hh >= 20 ? 1 : hh < 8 ? (8 - hh) / 2 : hh >= 17 ? (hh - 17) / 3 : 0;
  ingresso.style.setProperty('--notte', notte.toFixed(2));
}
adesso(); setInterval(adesso, 15000);

/* ---------- pezzi ---------- */
const chiaveP = i => 'prod-' + C.S[C.P[i].s].i + '-' + (i - primo[C.P[i].s]);
const quadro = (k, extra = '', stile = '') => IM(k) ? `<span class="ft${extra}"${stile}><img src="${IM(k)}" alt="" loading="lazy" decoding="async"></span>` : `<span class="ft ft-no${extra}"></span>`;
const fotoDi = i => IM(chiaveP(i)) ? quadro(chiaveP(i)) : logo(C.S[C.P[i].s]);
const logo = s => quadro('logo-' + s.i, ' lg', s.b ? ` style="background:${h(s.b)}"` : '');
/* i formati sono scritti in italiano dai produttori: nelle altre lingue li traduce il sito, come fa già nelle schede */
const MESI_EN = { gennaio: 'January', febbraio: 'February', marzo: 'March', aprile: 'April', maggio: 'May', giugno: 'June', luglio: 'July', agosto: 'August', settembre: 'September', ottobre: 'October', novembre: 'November', dicembre: 'December' };
const PIU_EN = { bottiglietta: 'small bottle', bottiglie: 'bottles', bottiglia: 'bottle', lattina: 'can', latta: 'tin', vaso: 'jar', busta: 'bag', bustine: 'sachets', bustina: 'sachet', sacchetto: 'bag', sacco: 'sack', flacone: 'bottle',
  confezioni: 'packs', confezione: 'pack', cartoni: 'cases', cartone: 'case', pezzo: 'piece', trancio: 'piece', porzioni: 'portions', porzione: 'portion', sfuse: 'loose', sfuso: 'loose', litro: 'litre', scatola: 'box', cassetta: 'crate', miste: 'mixed', raccolta: 'harvest', annata: 'vintage' };
const RE_PIU_EN = new RegExp('(^|[^a-zà-ù])(' + Object.keys(PIU_EN).concat(Object.keys(MESI_EN)).join('|') + ')(?![a-zà-ù])', 'gi');
const inLingua = f => {
  try {
    let t = typeof fmtP === 'function' ? fmtP(f) : f;
    if (L() !== 'it' && L() !== 'de') t = t.replace(/\bal chilo\b/g, 'per kilo').replace(/\bprezzo riferito (?:alla|allo|al|ai|alle|a)\b/g, 'price for').replace(/\bin legno\b/g, 'wooden').replace(RE_PIU_EN, (m, p, w) => p + (PIU_EN[w.toLowerCase()] || MESI_EN[w.toLowerCase()] || w));
    return t;
  } catch (e) { return f; }
};
const primiFormati = f => { const p = f ? f.split(' · ') : []; return !f ? tr('fmt.chiedere') : p.length > 2 ? tr('fmt.altri', inLingua(p[0]), p.length - 1) : inLingua(f); };
const formato = f => f.length > 64 ? primiFormati(f) : inLingua(f);
const pulsante = (i, classe = 'camp') => { const d = cassa.includes(i); return `<button type="button" class="${classe}" data-p="${i}" aria-pressed="${d}">${tr(d ? 'camp.dentro' : 'camp.chiedi')}</button>`; };
function voce(i, tit = 'h3') {
  const p = C.P[i], s = C.S[p.s];
  return `<li class="riga-p"><button type="button" class="rp-foto" data-scheda="${i}" aria-label="${h(tr('riga.apri', p.n))}">${fotoDi(i)}</button><div><${tit}><button type="button" data-scheda="${i}">${h(p.n)}</button></${tit}>${p.f ? `<p class="fm">${h(formato(p.f))}</p>` : ''}<p class="ch"><button type="button" class="lk" data-open="${s.i}">${h(s.n)}</button>, ${h(s.r)}</p>${pulsante(i)}</div></li>`;
}
const etiStand = ([s, n]) => `<li><button type="button" data-open="${C.S[s].i}">${logo(C.S[s])}<span><b>${h(C.S[s].n)}</b><small>${h(C.S[s].r)}, ${tr('n.prodotti', n)}</small></span></button></li>`;

/* ---------- ricerca: risponde mentre scrivi ---------- */
const campo = $('#cq'), sugg = $('#sugg'), elenco = $('#elenco');
let ultimo = null, quanti = 12;
const virg = s => tr('virg', h(s));
/* quello che la ricerca ha capito lo dice in italiano: qui prende la lingua della pagina */
function capita(x) {
  if (L() === 'it') return x;
  const m = tr('capito') || {}, k = C && C.cat.find(c => c.n.toLowerCase() === x);
  if (m[x]) return m[x];
  if (k) { try { return catName(k.k).toLowerCase(); } catch (e) { return x; } }
  return x.replace(/(\d),(\d)/g, '$1.$2').replace(/\b(litri|litro)\b/g, w => m[w] || w);
}
function frase(q, r) {
  const parole = q.trim().split(/\s+/).length, ig = parole <= 4 ? r.ignote : [];
  if (!r.tot) return `<p class="esito">${tr('ris.nonce.h')}</p>`;
  let t = `<p class="esito">${tr('ris.conto.h', tr('n.prodotti', r.tot), tr('n.stand', r.stand.length))}`;
  if (r.vicini) t = `<p class="esito">${tr('ris.vicini.h')}`;
  else if (ig.length) t = `<p class="esito">${tr('ris.nontrovato.h', virg(ig[0]))}`;
  t += '</p>';
  if (r.corretto && !r.ignote.includes(r.corretto[0])) t += `<p class="capito">${tr('ris.cercato', virg(r.corretto[1]))}</p>`;
  else if (r.capito.length > 1) t += `<p class="capito">${h(tr('ris.capito', r.capito.map(capita).join(', ')))}</p>`;
  return t;
}
const chiedi = q => `<p class="chiedi">${tr('ris.chiedi')} <button type="button" class="lk" data-richiesta="${h(q)}">${tr('ric.pubblica')}</button></p>`;
async function suggerisci() {
  const q = campo.value; $('#vuota').hidden = !q;
  if (q.trim().length < 2) { sugg.hidden = true; segnala(null); return; }
  await pronto; if (q !== campo.value) return;
  const r = cerca(q, true); sugg.hidden = false; segnala(r);
  sugg.innerHTML = `<h2 class="solo-voce">${tr('ris.mentre')}</h2>` + frase(q, r) + (r.tot ? `<ul class="righe">${r.prodotti.slice(0, 3).map(i => voce(i)).join('')}</ul>` : '')
    + (r.tot > 3 ? `<button type="button" class="tutti" data-tutti>${tr('ris.tutti', r.tot)}</button>` : '')
    + (r.tot && r.tot <= 3 ? chiedi(q) : r.tot ? '' : `<button type="button" class="tutti" data-richiesta="${h(q)}">${tr('ric.pubblica')}</button>`);
}
async function apriElenco(q, titolo) {
  await pronto; sugg.hidden = true; const r = cerca(q, false); ultimo = { q, r, titolo }; quanti = 12; disegnaElenco(); elenco.hidden = false;
  /* se le luci stanno ridisegnando quello che hai chiesto, un secondo per vederle, poi i risultati */
  const siMuovono = segnala(r) === true && inVista($('#luci'));
  setTimeout(() => { vai(elenco); $('#el-t').focus({ preventScroll: true }); }, siMuovono ? 1000 : 0);
}
function disegnaElenco() {
  const { q, r, titolo } = ultimo;
  $('#el-t').textContent = titolo || (q.trim().charAt(0).toUpperCase() + q.trim().slice(1));
  $('#el-info').innerHTML = frase(q, r);
  $('#el-stand').innerHTML = r.stand.slice(0, 24).map(etiStand).join(''); $('#el-stand').hidden = !r.tot;
  $('#el-righe').innerHTML = r.prodotti.slice(0, quanti).map(i => voce(i)).join('');
  const resta = r.tot - quanti;
  $('#el-altri').innerHTML = (resta > 0 ? `<button type="button" class="tutti" data-altri>${tr('ris.altri', Math.min(resta, 24))}</button>` : '')
    + (r.tot ? chiedi(q) : `<button type="button" class="tutti" data-richiesta="${h(q)}">${tr('ric.pubblica')}</button>`);
}
campo.addEventListener('input', suggerisci);
campo.addEventListener('focus', () => { if (campo.value) suggerisci(); else if (luci) luci.onda(null, null, .3); });
$('#cerca').addEventListener('submit', e => { e.preventDefault(); const q = campo.value.trim(); if (q.length < 2) { campo.focus(); return; } campo.blur(); apriElenco(q); });
$('#vuota').addEventListener('click', () => { campo.value = ''; sugg.hidden = true; $('#vuota').hidden = true; vediVoce(); segnala(null); campo.focus(); });
const imposta = (q, titolo) => { campo.value = q; $('#vuota').hidden = false; vediVoce(); apriElenco(q, titolo); };

/* ---------- la cassetta dei campioni ---------- */
let cassa = [];
const chiave = PROVA ? 'mercatale-prova-cassetta' : 'mercatale-cassetta';
/* la cassetta si ricorda per stand e posizione del prodotto (V-33-2), non per numero di riga: resta giusta anche quando gli stand cambiano */
const salva = () => { try { localStorage.setItem(chiave, JSON.stringify(cassa.map(i => chiaveP(i).slice(5)))); } catch (e) { /* senza memoria funziona lo stesso */ } };
const daChiave = k => { const m = /^(V-\d+)-(\d+)$/.exec(k), si = m ? C.S.findIndex(s => s.i === m[1]) : -1, i = si < 0 || primo[si] == null ? -1 : primo[si] + +m[2]; return C.P[i] && C.P[i].s === si ? i : -1; };
function cambia(i) {
  const k = cassa.indexOf(i); let pieno = false;
  if (k >= 0) cassa.splice(k, 1); else if (cassa.length >= MAX) pieno = true; else { cassa.push(i); if (luci && inVista($('#luci'))) luci.onda(ingresso.clientWidth / 2, ingresso.clientHeight, .5, 700); }
  salva(); aggiornaCassa(pieno);
}
function aggiornaCassa(pieno) {
  $$('[data-p]').forEach(b => { const d = cassa.includes(+b.dataset.p); b.setAttribute('aria-pressed', d); b.textContent = tr(d ? 'camp.dentro' : 'camp.chiedi'); });
  const bar = $('#cassa'), chi = new Set(cassa.map(i => C.P[i].s));
  bar.hidden = !cassa.length; document.body.classList.toggle('con-cassa', !!cassa.length);
  $('#cassa-dentro').innerHTML = cassa.map(fotoDi).join('');
  $('#cassa-conto').innerHTML = pieno ? tr('cassa.piena.h', MAX) : tr('cassa.conto.h', tr('n.prodotti', cassa.length), tr('n.produttori', chi.size));
  if ($('#d-cassa').open) disegnaCassa();
}
function gruppi() { const g = new Map(); cassa.forEach(i => { const s = C.P[i].s; if (!g.has(s)) g.set(s, []); g.get(s).push(i); }); return g; }
function disegnaCassa() {
  if (!cassa.length) { if ($('#cassa-fatto').hidden) $('#d-cassa').close(); return; }   /* dopo l'invio la cassetta è vuota, ma il grazie resta da leggere */
  $('#cassa-lista').innerHTML = [...gruppi()].map(([s, l]) => `<section><h3>${h(C.S[s].n)}<small>${h(C.S[s].l)}, ${h(C.S[s].r)}</small></h3><ul>${l.map(i => `<li>${fotoDi(i)}<span><b>${h(C.P[i].n)}</b>${C.P[i].f ? `<small>${h(formato(C.P[i].f))}</small>` : ''}</span><button type="button" class="togli" data-togli="${i}" aria-label="${h(tr('cassa.togli.aria', C.P[i].n))}">${tr('cassa.togli')}</button></li>`).join('')}</ul></section>`).join('');
}

/* ---------- finestre ---------- */
const apri = id => { const d = $(id); if (!d.open) d.showModal(); d.scrollTop = 0; return d; };
$$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-chiudi]')) d.close(); }));

/* la scheda del prodotto e dello stand è quella del sito: qui si aggiunge solo il pulsante del campione */
document.addEventListener('DOMContentLoaded', () => {
  const schedaSito = window.openProduct; if (typeof schedaSito !== 'function') return;
  window.openProduct = function (e, i) {
    schedaSito(e, i);
    const a = $('#modal .m-actions'), s = C && C.S.findIndex(x => x.i === e.id);
    if (a && s >= 0 && C.P[primo[s] + i]) a.insertAdjacentHTML('beforeend', pulsante(primo[s] + i, 'btn ghost camp-sito'));
  };
});
/* un padiglione senza espositori è un banco libero: chi compra può pubblicare una richiesta, chi produce può aprire lo stand */
function bancoLibero() {
  const el = document.getElementById('list'), k = typeof state === 'object' && state ? state.cat : '';
  const vuoto = el && k ? el.querySelector('.empty') : null;
  if (!vuoto || vuoto.dataset.libero || EX.some(x => inCat(x, k))) return;
  const nome = catName(k), sicuro = nome.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  vuoto.dataset.libero = '1';
  vuoto.innerHTML = '<h3>' + tr('libero.t') + '</h3><p>' + tr('libero.p', sicuro) + '</p>' +
    '<div class="libero-az"><button class="btn primary small" type="button" data-richiesta="' + sicuro + '">' + tr('ric.pubblica') + '</button><a class="btn ghost small" href="#produci">' + tr('cta.stand') + '</a></div>';
}
/* dentro un padiglione si vedono anche i prodotti, non solo gli stand: stesse righe della ricerca, un prodotto per produttore a giro */
let ppN = 0, ppChi = '';
function prodottiPadiglione() {
  const k = typeof state === 'object' && state ? state.cat : '';
  let box = $('#pad-prod');
  if (!k || !C || typeof filtered !== 'function') { if (box) box.hidden = true; return; }
  const tetto = $('#padiglioni .tetto'); if (!tetto) return;
  if (!box) {
    box = document.createElement('section'); box.id = 'pad-prod'; box.className = 'pad-prod nuovo'; box.hidden = true; box.setAttribute('aria-labelledby', 'pp-t');
    box.innerHTML = '<div class="pp-testa"><h3 id="pp-t"></h3><a class="lk" href="#vetrine" data-t="pp.vetrine">' + tr('pp.vetrine') + '</a></div><ul class="righe" id="pp-righe"></ul><div id="pp-altri"></div>';
    tetto.after(box);
  }
  const visti = new Set(filtered().map(x => x.id)), per = new Map();
  C.P.forEach((p, i) => { if (p.c === k && visti.has(C.S[p.s].i)) { if (!per.has(p.s)) per.set(p.s, []); per.get(p.s).push(i); } });
  const giro = [];
  for (let r = 0, n = 1; n; r++) { n = 0; per.forEach(l => { if (r < l.length) { giro.push(l[r]); n++; } }); }
  const era = box.hidden; box.hidden = !giro.length; if (!giro.length) { ppChi = ''; return; }
  const chi = k + '|' + (state.reg || '') + '|' + giro.length;
  if (chi !== ppChi) { ppChi = chi; const col = innerWidth >= 760 ? Math.max(1, Math.floor((box.clientWidth + 36) / 366)) : 1; ppN = col === 1 ? 3 : col * 2; }
  $('#pp-t').textContent = state.reg && typeof regLabel === 'function' ? tr('pp.con', regLabel(state.reg), tr('n.prodotti', giro.length)) : tr('n.prodotti', giro.length);
  $('#pp-righe').innerHTML = giro.slice(0, ppN).map(i => voce(i, 'h4')).join('');
  const resta = giro.length - ppN;
  $('#pp-altri').innerHTML = resta > 0 ? `<button type="button" class="tutti" data-pp-altri>${tr('ris.altri', Math.min(resta, 12))}</button>` : '';
  if (era && !calmo && box.animate) box.animate([{ opacity: 0, transform: 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 240, easing: 'ease-out', fill: 'backwards' });
}
/* dopo "Mostra altri" il fuoco va sul primo prodotto appena arrivato */
const primoNuovo = (lista, da) => { const r = $$('.riga-p', lista)[da]; const b = r && $('h3 button,h4 button', r); if (b) b.focus({ preventScroll: true }); };
document.addEventListener('DOMContentLoaded', () => {
  const applica = window.apply; if (typeof applica !== 'function') return;
  window.apply = function () { const r = applica.apply(this, arguments); try { bancoLibero(); prodottiPadiglione(); } catch (e) {} return r; };
});
/* quando arrivano le miniature, quello che è già a schermo si ridisegna con le foto */
document.addEventListener('mercatale:foto', () => { if (!C) return; if (!sugg.hidden && campo.value.trim().length > 1) suggerisci(); if (!elenco.hidden && ultimo) disegnaElenco(); prodottiPadiglione(); aggiornaCassa(); });
function apriScheda(i) {
  const s = C.S[C.P[i].s], e = typeof EX !== 'undefined' && EX.find(x => x.id === s.i);
  if (!e || typeof openStand !== 'function') return;
  openStand(e.id); window.openProduct(e, i - primo[C.P[i].s]);
}

/* ---------- controlli dei moduli ---------- */
function valido(f) {
  let primoErr = null;
  $$('[required]', f).forEach(c => {
    if (c.closest('[hidden]')) return;
    const v = c.type === 'checkbox' ? c.checked : c.type === 'radio' ? $$(`[name="${c.name}"]`, f).some(x => x.checked) : c.value.trim();
    const ok = v && (c.type !== 'email' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.value.trim()));
    const e = $('#' + (c.dataset.err || c.id + '-e')); if (e) { e.hidden = !!ok; if (!ok) e.textContent = c.type === 'email' && v ? tr('err.mail') : tr(c.dataset.msg || 'err.serve'); }
    c.setAttribute('aria-invalid', !ok); if (!ok && !primoErr) primoErr = c;
  });
  if (primoErr) primoErr.focus(); return !primoErr;
}
document.addEventListener('input', e => { if (e.target.getAttribute && e.target.getAttribute('aria-invalid') === 'true') { e.target.removeAttribute('aria-invalid'); const x = $('#' + (e.target.dataset.err || e.target.id + '-e')); if (x) x.hidden = true; } });
const val = id => $(id).value.trim();
const paese = id => { const o = $(id).selectedOptions[0]; return o ? (o.dataset.it || o.textContent) : ''; };   /* al team il Paese arriva in italiano */

/* I moduli arrivano a info@mercatale.eu con lo stesso servizio del sito di oggi. Nella pagina di prova non parte nulla:
   si vede com'è fatta la richiesta. Etichette e oggetto restano in italiano, perché li legge il team. */
async function invia(form, oggetto, righe, rispondi) {
  if (PROVA || typeof sendMail !== 'function') return 'prova';
  const dati = {}; righe.forEach(([a, b]) => { if (b) dati[a] = b; });
  const b = $('button[type="submit"]', form), testo = b.textContent; let esito = false;
  try { esito = await sendMail(oggetto, dati, rispondi, form); }
  catch (e) { $$('.senderr', form).forEach(x => x.remove()); form.insertAdjacentHTML('beforeend', `<p class="senderr sbaglio" role="alert">${tr('err.invio.h')}</p>`); }
  b.disabled = false; b.textContent = testo;   /* il sito lascia il pulsante spento dopo l'invio: qui lo stesso modulo si può usare di nuovo */
  return esito ? 'ok' : 'no';
}
const pulito = f => $$('.senderr', $(f)).forEach(x => x.remove());   /* un vecchio avviso di invio non riuscito non resta su un modulo riaperto */
const AREA = window.MERCATALE_AREA || (window.MERCATALE_AREA = {});
const daSalvare = [];   /* quello che il buyer chiede dalla fiera: l'area riservata lo mette nel suo elenco quando entra. Resta in memoria, solo in questa pagina */
const invito = () => AREA.attiva ? `<p class="fatto-area">${tr(AREA.dentro ? 'fatto.area.dentro.h' : 'fatto.area.h')}</p>` : '';
const foglio = (titolo, righe) => `<div class="fatto" tabindex="-1"><h3>${tr('prova.t')}</h3><p>${tr('prova.p')}</p><div class="nota"><b>${h(titolo)}</b>${righe.filter(r => r[1]).map(([a, b]) => `<p><span>${h(a)}</span> ${h(b)}</p>`).join('')}</div>${invito()}<button type="button" class="tutti" data-chiudi>${tr('chiudi')}</button></div>`;
const grazie = (chiave, mail) => `<div class="fatto" tabindex="-1"><h3>${tr('fatto.t')}</h3><p>${h(tr(chiave, mail))}</p>${invito()}<button type="button" class="tutti" data-chiudi>${tr('chiudi')}</button></div>`;
const mostraFatto = (dove, html) => { dove.innerHTML = html; dove.hidden = false; const f = $('.fatto', dove); f.focus({ preventScroll: true }); dove.closest('dialog').scrollTop = 0; if (luci && inVista($('#luci'))) luci.festa(); };
const conta = (nome, dati) => { try { if (typeof track === 'function') track(nome, dati); } catch (e) { /* le statistiche non fermano nulla */ } };

$('#f-cassa').addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target; if (!valido(f)) return;
  const n = cassa.length, titolo = n === 1 ? '1 campione richiesto' : n + ' campioni richiesti';
  const righe = [['Tipo di attività', val('#c-tipo')], ['Consegna', val('#c-citta') + ', ' + paese('#c-paese')], ['Email', val('#c-mail')], ['Nota', val('#c-nota')]];
  gruppi().forEach((l, s) => righe.push([C.S[s].n + ' (' + C.S[s].i + ')', l.map(i => 'campione di ' + C.P[i].n + (C.P[i].f ? ' [' + C.P[i].f.split(' · ')[0] + ']' : '')).join('; ')]));
  const voci = cassa.map(i => ({ stand_id: C.S[C.P[i].s].i, prodotto: C.P[i].n, formato: C.P[i].f ? C.P[i].f.split(' · ')[0] : '' }));
  const esito = await invia(f, 'Cassetta: ' + titolo, righe, val('#c-mail')); if (esito === 'no') return;
  if (AREA.attiva) { daSalvare.push({ tipo: 'campioni', dati: { voci, nota: val('#c-nota'), tipo: val('#c-tipo'), paese: paese('#c-paese'), citta: val('#c-citta') } }); document.dispatchEvent(new CustomEvent('mercatale:campioni')); }
  $('#cassa-modulo').hidden = true; mostraFatto($('#cassa-fatto'), esito === 'ok' ? grazie('fatto.cassa', val('#c-mail')) : foglio(titolo, righe));
  if (esito === 'ok') { conta('cassetta_inviata', { prodotti: n }); cassa = []; salva(); aggiornaCassa(); }
});

/* ---------- pubblica una richiesta: una domanda per schermata ---------- */
const passi = $$('#f-ric fieldset'); let passo = 0;
function mostraPasso(n, fuoco = true) {
  passo = n; passi.forEach((p, i) => p.hidden = i !== n);
  $('#ric-conto').textContent = tr('ric.conto', n + 1, passi.length); $('#ric-barra').style.setProperty('--n', (n + 1) / passi.length);
  $('#ric-indietro').hidden = !n; $('#ric-avanti').textContent = tr(n === passi.length - 1 ? 'ric.manda' : 'ric.avanti');
  if (fuoco) { const c = $('input:not([type=radio]):not([type=checkbox]),select,textarea', passi[n]) || $('input', passi[n]); c && c.focus({ preventScroll: true }); }
}
function apriRichiesta(q) { pulito('#f-ric'); $('#ric-fatto').hidden = true; $('#f-ric').hidden = false; if (q) $('#w-cosa').value = q; apri('#d-ric'); mostraPasso(0); }
$('#ric-indietro').addEventListener('click', () => mostraPasso(passo - 1));
$('#f-ric').addEventListener('submit', async e => {
  e.preventDefault(); if (!valido(passi[passo])) return;
  if (passo < passi.length - 1) return mostraPasso(passo + 1);
  const tipo = $('#f-ric [name=w-tipo]:checked'), f = e.target;
  const dati = { cosa: val('#w-cosa'), quanto: val('#w-quanto'), tipo: tipo ? tipo.value : '', paese: paese('#w-paese'), citta: val('#w-citta'), quando: val('#w-quando'), email: val('#w-mail'), pubblica: $('#w-si').checked };
  const righe = [['Formato e quantità', dati.quanto], ['Tipo di attività', dati.tipo], ['Consegna', dati.citta + ', ' + dati.paese], ['Entro quando', dati.quando || 'non indicato'], ['Email', dati.email], ['Sul sito', dati.pubblica ? 'sì, senza nome né contatti' : 'no, solo al team di Mercatale']];
  const esito = await invia(f, 'Richiesta: cerco ' + dati.cosa, righe, dati.email); if (esito === 'no') return;
  if (AREA.attiva) { daSalvare.push({ tipo: 'richiesta', dati }); document.dispatchEvent(new CustomEvent('mercatale:richiesta')); }
  f.hidden = true; mostraFatto($('#ric-fatto'), esito === 'ok' ? grazie('fatto.ric', dati.email) : foglio('Cerco: ' + dati.cosa, righe));
  if (esito === 'ok') { conta('richiesta_inviata'); f.reset(); }
});
$$('#f-ric [name=w-tipo]').forEach(r => r.addEventListener('change', () => { if (passi[passo].contains(r)) setTimeout(() => mostraPasso(passo + 1), 180); }));

/* ---------- chi produce: il nome in luce ---------- */
const insegna = window.LUCI ? LUCI.Insegna($('#insegna')) : null;
let prodCat = 'olio';
function scriviInsegna() {
  const n = $('#p-nome').value;
  if (insegna) { const t = insegna.scrivi(n, prodCat, prodCat, tr('insegna.vuota')); $('#insegna').setAttribute('aria-label', t ? tr('insegna.aria1', t) : tr('insegna.aria0')); }
  $$('#p-cat [data-c]').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === prodCat));
  const c = window.LUCI && LUCI.TINTE[prodCat]; if (c) $('#produci').style.setProperty('--luce', `rgb(${c.join(',')})`);
}
$('#p-nome').addEventListener('input', scriviInsegna);
$('#f-insegna').addEventListener('submit', e => { e.preventDefault(); pulito('#f-apri'); $('#a-nome').value = $('#p-nome').value; $('#a-cat').value = prodCat; $('#apri-fatto').hidden = true; $('#f-apri').hidden = false; apri('#d-apri'); ($('#a-nome').value ? $('#a-chi') : $('#a-nome')).focus(); });
$('#f-apri').addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target; if (!valido(f)) return;
  const righe = [['Che cosa produce', $('#a-cat').value], ['Referente', val('#a-chi')], ['Email', val('#a-mail')], ['Sito o pagina social', val('#a-sito')]];
  const esito = await invia(f, 'Nuovo stand: ' + val('#a-nome'), righe, val('#a-mail')); if (esito === 'no') return;
  f.hidden = true; mostraFatto($('#apri-fatto'), esito === 'ok' ? grazie('fatto.apri', val('#a-mail')) : foglio('Nuovo stand: ' + val('#a-nome'), righe));
  if (esito === 'ok') { conta('stand_richiesto'); f.reset(); }
});

/* ---------- oggi al banco ---------- */
async function disegnaOggi() {
  await pronto; const o = new Date(), giorno = Math.floor((Date.UTC(o.getFullYear(), o.getMonth(), o.getDate()) - Date.UTC(2026, 11, 24)) / 864e5);
  const x = C.oggi[(giorno % C.oggi.length + C.oggi.length) % C.oggi.length], p = C.P[x.p], s = C.S[p.s];
  $('#oggi').classList.toggle('ritaglio', !!x.d[2]);
  $('#oggi-foto').innerHTML = `<button type="button" data-scheda="${x.p}" aria-label="${h(tr('riga.apri', p.n))}"><img src="img/oggi-${x.f}.webp" width="${x.d[0]}" height="${x.d[1]}" alt="${h(tr('oggi.alt', p.n, s.n))}"></button>`;
  $('#oggi-data').textContent = o.toLocaleDateString(locale(), { day: 'numeric', month: 'long' });
  $('#oggi-nome').innerHTML = `<button type="button" data-scheda="${x.p}">${h(p.n)}</button>`; $('#oggi-testo').textContent = tr('oggi.f.' + x.f);
  $('#oggi-chi').innerHTML = `<button type="button" class="lk" data-open="${s.i}">${h(s.n)}</button>, ${h(s.l)}`;
  $('#oggi-camp').innerHTML = pulsante(x.p, 'camp pieno');
}

/* ---------- la settimana a tema: una fascia sopra "Oggi al banco", accesa solo nelle date scritte in window.MERCATALE_SETTIMANA ----------
   { dal: '2027-01-11', al: '2027-01-17', cat: 'olio', titolo: { it: '…', en: '…' }, testo: { it: '…', en: '…' } }   Senza questo oggetto, o fuori dalle date, la fascia non c'è. */
let settProva = false;
function disegnaSettimana() {
  const box = $('#settimana'); if (!box) return;
  const S = settProva ? { esempio: true, cat: 'olio', dal: new Date(Date.now() - 864e5), al: new Date(Date.now() + 5 * 864e5), titolo: { [L()]: tr('sett.es.t') }, testo: { [L()]: tr('sett.es.p') } } : window.MERCATALE_SETTIMANA;
  const g = d => d instanceof Date ? d : new Date(d + 'T00:00:00'), oggi = new Date();
  if (!S || !S.dal || !S.al || oggi < g(S.dal) || oggi > new Date(g(S.al).getTime() + 864e5 - 1)) { box.hidden = true; return; }
  const in_ = o => (o && (o[L()] || o.en || o.it)) || '', data = d => g(d).toLocaleDateString(locale(), { day: 'numeric', month: 'long' });
  box.hidden = false; if (S.cat && window.LUCI && LUCI.TINTE[S.cat]) box.style.setProperty('--luce', `rgb(${LUCI.TINTE[S.cat].join(',')})`);
  $('.wrap', box).innerHTML = `<div class="sett-c"><p class="sett-date">${h(tr('sett.date', data(S.dal), data(S.al)))}${S.esempio ? ` <span class="ar-es">${tr('sett.es')}</span>` : ''}</p><h2 id="sett-t">${h(in_(S.titolo))}</h2><p>${h(in_(S.testo))}</p>
    ${S.cat ? `<button type="button" class="forte chiara" data-sett="${h(S.cat)}">${tr('sett.entra')}</button>` : ''}</div>`;
}
document.addEventListener('mercatale:testi', disegnaSettimana);

/* ---------- numeri a lampadine spente, sulla carta ---------- */
$$('[data-cifra]').forEach(el => { if (window.LUCI) el.innerHTML = LUCI.cifra(el.dataset.cifra, +el.dataset.passo || 7); });

/* ---------- la prova non invia nulla, nemmeno dalla scheda del sito ---------- */
let tAvviso = 0;
function avviso(t) { const a = $('#avviso'); a.textContent = t; a.hidden = false; clearTimeout(tAvviso); tAvviso = setTimeout(() => { a.hidden = true; }, 5200); }
document.addEventListener('mercatale:prova', () => avviso(tr('prova.avviso')));

/* ---------- la ricerca a voce: solo dove il telefono la offre; il testo resta sempre da correggere a mano ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition, bVoce = $('#voce'); let ascolto = null;
const VOCI = { it: 'it-IT', en: 'en-GB', de: 'de-DE', fr: 'fr-FR', es: 'es-ES', pt: 'pt-PT', nl: 'nl-NL', pl: 'pl-PL', cs: 'cs-CZ', da: 'da-DK', sv: 'sv-SE', fi: 'fi-FI', el: 'el-GR', hu: 'hu-HU', ro: 'ro-RO', bg: 'bg-BG', hr: 'hr-HR', sk: 'sk-SK', sl: 'sl-SI', et: 'et-EE', lv: 'lv-LV', lt: 'lt-LT', ga: 'ga-IE', mt: 'mt-MT' };
const vediVoce = () => { bVoce.hidden = !SR || (!!campo.value && !ascolto); };
const dice = t => { sugg.hidden = false; sugg.innerHTML = `<p class="esito">${h(t)}</p>`; };
if (SR) bVoce.addEventListener('click', () => {
  if (ascolto) { ascolto.stop(); return; }
  try {
    const r = new SR(); let sentito = false, errore = false;
    r.lang = VOCI[linguaSito()] || navigator.language || 'it-IT'; r.interimResults = true; r.maxAlternatives = 1;
    r.onresult = ev => { let s = ''; for (let i = 0; i < ev.results.length; i++) s += ev.results[i][0].transcript; campo.value = s.slice(0, 200); sentito = true; suggerisci(); };
    r.onerror = () => { errore = true; dice(tr('voce.no')); };
    r.onend = () => { ascolto = null; bVoce.setAttribute('aria-pressed', 'false'); vediVoce(); if (sentito) { $('#vuota').hidden = false; campo.focus(); } else if (!errore) sugg.hidden = true; };
    r.start(); ascolto = r; bVoce.setAttribute('aria-pressed', 'true'); dice(tr('voce.ascolto')); if (luci) luci.onda(null, null, .5); conta('ricerca_voce');
  } catch (err) { ascolto = null; bVoce.setAttribute('aria-pressed', 'false'); dice(tr('voce.no')); }
});
campo.addEventListener('input', vediVoce); vediVoce();

/* ---------- le lingue: i testi nuovi seguono la lingua scelta nel sito ---------- */
const filmDi = () => { const F = window.MERCATALE_FILM || {}; return F[L()] || (L() === 'it' ? null : F.en) || F.it || ['film/film.mp4', 'film/film.webp']; };   /* il film ha una versione per lingua */
const PAESI_ALTRO = 'ZZ';
function elenchiInLingua() {
  let nomi = null; try { nomi = new Intl.DisplayNames([L()], { type: 'region' }); } catch (e) { /* restano in italiano */ }
  $$('.sel-paese').forEach(s => {
    const scelto = s.value, op = $$('option', s).filter(o => o.value && o.value !== PAESI_ALTRO);
    op.forEach(o => { let n = ''; try { n = nomi ? nomi.of(o.value) : ''; } catch (e) { /* codice non noto */ } o.textContent = n && n !== o.value ? n : o.dataset.it; });
    op.sort((a, b) => a.textContent.localeCompare(b.textContent, L())).forEach(o => s.insertBefore(o, $(`option[value="${PAESI_ALTRO}"]`, s)));
    s.value = scelto;
  });
  $$('[data-cat]').forEach(b => { try { b.textContent = catName(b.dataset.cat); } catch (e) { /* il sito non è ancora pronto */ } });
  const foto = $('#film-foto'); if (foto) foto.src = filmDi()[1];
}
function inLinguaTutto() {
  adesso(); elenchiInLingua(); $$('.lingua-sel').forEach(s => { s.value = [...s.options].some(o => o.value === linguaSito()) ? linguaSito() : L(); });
  mostraPasso(passo, false); scriviInsegna();
  if (!sugg.hidden && campo.value.trim().length > 1) suggerisci(); if (!elenco.hidden && ultimo) disegnaElenco();
  if (C) { aggiornaCassa(); disegnaOggi(); try { prodottiPadiglione(); } catch (e) { /* nessun padiglione aperto */ } }
  const v = $('#list .empty'); if (v) { delete v.dataset.libero; try { bancoLibero(); } catch (e) { /* niente da rifare */ } }
  document.dispatchEvent(new CustomEvent('mercatale:testi'));
}
async function scegliLingua(x) {
  await window.trCarica(x);
  if (typeof setLang === 'function') { try { await setLang(x); return; } catch (e) { /* si cambia almeno la parte nuova */ } }
  window.trCambia(x); try { localStorage.setItem('vi-lang', x); } catch (e) { /* senza memoria vale per questa visita */ } inLinguaTutto();
}
document.addEventListener('mercatale:lang', () => { const l = linguaSito(); window.trCarica(l).then(() => { if (l !== linguaSito()) return; window.trCambia(l); inLinguaTutto(); }); });   /* lo manda il sito ogni volta che ridisegna i suoi testi */
document.addEventListener('change', e => { if (e.target.classList && e.target.classList.contains('lingua-sel')) scegliLingua(e.target.value); });
document.addEventListener('DOMContentLoaded', () => { if (window.LINGUA_VOLUTA && window.LINGUA_VOLUTA !== linguaSito()) scegliLingua(window.LINGUA_VOLUTA); else inLinguaTutto(); });

/* ---------- l'area riservata: una pagina a parte, che si carica solo quando serve ---------- */
let areaPronta = null, eraInArea = false;
const aggiungi = (tag, attr) => new Promise((ok, no) => { const e = Object.assign(document.createElement(tag), attr); e.onload = ok; e.onerror = no; document.head.appendChild(e); });
function caricaArea() {
  if (!areaPronta) areaPronta = Promise.all([aggiungi('link', { rel: 'stylesheet', href: 'area.css' }), aggiungi('script', { src: 'area_testi.js' })]).then(() => aggiungi('script', { src: 'area.js' })).catch(e => { areaPronta = null; throw e; });
  return areaPronta;
}
async function rotta() {
  if (!$('#area')) return;                       /* sul sito le aree riservate non ci sono ancora */
  const a = location.hash === '#area';
  if (a === eraInArea) return; eraInArea = a;
  document.documentElement.classList.toggle('in-area', a); $('#top').hidden = a; $('.piede').hidden = a; $('#area').hidden = !a;
  if (a) {
    $$('dialog[open]').forEach(d => d.close()); if (typeof closeStand === 'function' && $('#scrim').classList.contains('open')) closeStand();
    window.scrollTo(0, 0); $('#ar-t').focus({ preventScroll: true });
    try { await caricaArea(); await window.MERCATALE_AREA_UI.apri(); } catch (e) { $('#ar-corpo').innerHTML = `<p class="sbaglio" role="alert">${tr('area.errore')}</p>`; }
  } else {
    if (window.MERCATALE_AREA_UI) window.MERCATALE_AREA_UI.chiudi();
    window.dispatchEvent(new Event('resize'));   /* luci e mappa riprendono le misure */
    const t = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) t.scrollIntoView(); else window.scrollTo(0, 0);
  }
}
addEventListener('hashchange', rotta);
/* chi era già entrato ritrova l'area pronta, così le richieste fatte dalla fiera finiscono nel suo elenco */
addEventListener('load', () => { rotta(); let dentro = false; try { dentro = !!localStorage.getItem('mercatale-area'); } catch (e) { /* senza memoria si entra ogni volta */ } if (AREA.attiva && !AREA.esempio && dentro) caricaArea().catch(() => {}); });

/* ---------- tocchi ---------- */
document.addEventListener('click', async e => {
  const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset;
  if (d.q) { e.preventDefault(); return imposta(d.q); }
  if (d.p) return cambia(+d.p);
  if (d.togli) return cambia(+d.togli);
  if (d.scheda) return apriScheda(+d.scheda);
  if ('tutti' in d) { const q = campo.value; campo.blur(); return apriElenco(q); }
  if ('altri' in d) { const da = quanti; quanti += 24; disegnaElenco(); return primoNuovo($('#el-righe'), da); }
  if ('ppAltri' in d) { const da = ppN; ppN += 12; prodottiPadiglione(); return primoNuovo($('#pp-righe'), da); }
  if ('richiesta' in d) { $$('dialog[open]').forEach(x => x.close()); if (typeof closeStand === 'function' && $('#scrim').classList.contains('open')) closeStand(); return apriRichiesta(d.richiesta); }
  if ('nuova' in d) { vai($('#inizio')); campo.value = ''; $('#vuota').hidden = true; vediVoce(); segnala(null); return setTimeout(() => campo.focus({ preventScroll: true }), calmo ? 0 : 450); }
  if (d.c) { prodCat = d.c; return scriviInsegna(); }
  if ('settProva' in d) { settProva = !settProva; disegnaSettimana(); if (settProva) { vai($('#settimana')); $('#sett-t').setAttribute('tabindex', '-1'); $('#sett-t').focus({ preventScroll: true }); } return; }
  if (d.sett) { vai($('#padiglioni')); const c = $(`.cs[data-k="${d.sett}"]`); return c && setTimeout(() => c.click(), calmo ? 0 : 500); }
  if ('menu' in d) return apri('#d-menu');
  if ('area' in d && $('#area')) { $$('dialog[open]').forEach(x => x.close()); location.hash = '#area'; return; }
  if (b.closest('#d-menu') && b.matches('a')) $('#d-menu').close();
  if ('cassa' in d) { pulito('#f-cassa'); $('#cassa-modulo').hidden = false; $('#cassa-fatto').hidden = true; disegnaCassa(); return apri('#d-cassa'); }
  if ('film' in d) { const [src, poster] = filmDi(), v = document.createElement('video'); v.src = src; v.controls = true; v.playsInline = true; v.poster = poster; b.replaceWith(v); v.play().catch(() => {}); conta('video_play', { lingua: L() }); }
});

/* ---------- avvio ---------- */
pronto.then(() => {
  try { cassa = [...new Set(JSON.parse(localStorage.getItem(chiave) || '[]').map(x => typeof x === 'string' ? daChiave(x) : -1).filter(i => i >= 0))].slice(0, MAX); } catch (e) { cassa = []; }
  aggiornaCassa(); try { prodottiPadiglione(); } catch (e) { /* il sito non è ancora pronto: i prodotti arrivano al primo padiglione aperto */ }
}).catch(() => { sugg.hidden = false; sugg.innerHTML = `<p class="esito">${tr('ris.errore.h')}</p>`; });
disegnaOggi(); disegnaSettimana(); scriviInsegna(); mostraPasso(0, false);
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(() => luci && luci.accendi(), 250));
/* per le altre parti nuove del sito (aree riservate, settimana a tema) */
window.MERCATALE = { get catalogo() { return C; }, get cerca() { return cerca; }, pronto, apri, valido, h, voce, logo, fotoDi, avviso, apriRichiesta, apriScheda, conta, scegliLingua, inLingua, daSalvare, PROVA };
})();
