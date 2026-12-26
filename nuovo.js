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
const MINI = window.MINI || {};
const IMm = k => IM(k) && MINI[k] ? 'img/m/' + k + '.webp' : IM(k);   /* negli elenchi le miniature che stanno sul sito; uno stand nuovo che non le ha ancora usa le foto originali */

let C, cerca, primo = [];
const VERS = window.MERCATALE_V ? '?v=' + window.MERCATALE_V : '';   /* cambia a ogni pubblicazione: il browser non tiene file vecchi */
const sitoPronto = new Promise(ok => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', ok) : ok());
let montato; const sitoMontato = new Promise(ok => { montato = ok; });
const pronto = Promise.all(['parole.json', 'oggi.json'].map(f => fetch(f + VERS).then(r => { if (!r.ok) throw new Error(f); return r.json(); })).concat(sitoPronto))
  .then(([w, og]) => {            /* il catalogo nasce qui, dai dati degli stand: uno stand nuovo in vetrine.js basta a farlo comparire ovunque */
    if (!window.VETRINE || !window.VETRINE.EX) throw new Error('vetrine.js');
    C = creaCatalogo(window.VETRINE.EX, w, og, window.VETRINE.IMG); cerca = creaRicerca(C, w); C.P.forEach((p, i) => { if (primo[p.s] == null) primo[p.s] = i; });
    const nS = C.S.length, nR = new Set(C.S.map(x => x.r)).size, nP = C.P.length, sotto = $('.ing-sotto'); if (sotto) { sotto.dataset.tn = nS + '|' + nR + '|' + nP; sotto.textContent = tr('ing.sotto', nS, nR, nP); }
  });

/* ---------- le luci dell'ingresso ---------- */
const ingresso = $('#inizio');
let luciFerme = false; try { luciFerme = localStorage.getItem('mercatale-luci') === 'ferme'; } catch (e) { /* senza memoria vale per questa visita */ }
if (window.LUCI && luciFerme) LUCI.ferma(true);                 /* chi le ha fermate le ritrova ferme */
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
const quadro = (k, extra = '', stile = '') => IM(k) ? `<span class="ft${extra}"${stile}><img src="${IMm(k)}" alt="" loading="lazy" decoding="async"></span>` : `<span class="ft ft-no${extra}"></span>`;
const fotoDi = i => IM(chiaveP(i)) ? quadro(chiaveP(i)) : logo(C.S[C.P[i].s]);
/* se una foto non arriva resta il riquadro vuoto di sempre, non l'icona rotta */
document.addEventListener('error', e => { const i = e.target, q = i && i.tagName === 'IMG' ? i.parentElement : null; if (q && q.classList.contains('ft')) { q.classList.add('ft-no'); i.remove(); } }, true);
const logo = s => quadro('logo-' + s.i, ' lg', s.b ? ` style="background:${h(s.b)}"` : '');
/* i formati sono scritti in italiano dai produttori: nelle altre lingue li traduce il sito (formatoIn, in ricerca.js), in tedesco o in inglese */
const inLingua = f => { try { return formatoIn(f, L()); } catch (e) { return f; } };
const primiFormati = f => { const p = f ? f.split(' · ') : []; return !f ? tr('fmt.chiedere') : p.length > 2 ? tr('fmt.altri', inLingua(p[0]), p.length - 1) : inLingua(f); };
const formato = f => f.length > 64 ? primiFormati(f) : inLingua(f);
const pulsante = (i, classe = 'camp') => { const d = cassa.includes(i); return `<button type="button" class="${classe}" data-p="${i}" aria-pressed="${d}">${tr(d ? 'camp.dentro' : 'camp.chiedi')}</button>`; };
function voce(i, tit = 'h3') {
  const p = C.P[i], s = C.S[p.s];
  return `<li class="riga-p"><button type="button" class="rp-foto" data-scheda="${i}" aria-label="${h(tr('riga.apri', p.n))}">${fotoDi(i)}</button><div><${tit}><button type="button" data-scheda="${i}">${h(p.n)}</button></${tit}>${p.f ? `<p class="fm">${h(formato(p.f))}</p>` : ''}<p class="ch"><button type="button" class="lk" data-open="${s.i}">${h(s.n)}</button>, ${h(s.r)}</p>${pulsante(i)}</div></li>`;
}
const etiStand = ([s, n]) => `<li><button type="button" data-open="${C.S[s].i}">${logo(C.S[s])}<span><b>${h(C.S[s].n)}</b><small>${h(C.S[s].r)}, ${tr('n.prodotti', n)}</small></span></button></li>`;

/* ---------- conteggi: senza cookie e senza collegarli a una persona ---------- */
const conta = (nome, dati) => { try { if (typeof track === 'function') track(nome, dati); } catch (e) { /* le statistiche non fermano nulla */ } };
const personale = q => /@|\d{5,}/.test(q);                       /* un indirizzo o un numero lungo non è una ricerca da contare né da scrivere nell'indirizzo della pagina */
let contata = '', tConta = 0;
function contaRicerca(q, r, come) {
  const t = personale(q) ? '' : q.trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 60);
  if (come === 'scritta' && (!t || t === contata)) return;
  contata = t; conta('ricerca', Object.assign({ risultati: r.tot, come }, t ? { testo: t } : {}));
}

/* ---------- ricerca: risponde mentre scrivi ---------- */
const campo = $('#cq'), sugg = $('#sugg'), elenco = $('#elenco');
let ultimo = null, quanti = 12, tNo = 0;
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
  const q = campo.value; $('#vuota').hidden = !q; clearTimeout(tNo); clearTimeout(tConta);
  if (q.trim().length < 2) { sugg.hidden = true; segnala(null); return; }
  await pronto; if (q !== campo.value) return;
  const r = cerca(q, true);
  const disegna = () => {
    sugg.hidden = false; segnala(r);
    sugg.innerHTML = `<h2 class="solo-voce">${tr('ris.mentre')}</h2>` + frase(q, r) + (r.tot ? `<ul class="righe">${r.prodotti.slice(0, 3).map(i => voce(i)).join('')}</ul>` : '')
      + (r.tot > 3 ? `<button type="button" class="tutti" data-tutti>${tr('ris.tutti', r.tot)}</button>` : '')
      + (r.tot && r.tot <= 3 ? chiedi(q) : r.tot ? '' : `<button type="button" class="tutti" data-richiesta="${h(q)}">${tr('ric.pubblica')}</button>`);
  };
  /* "questo non c'è" si dice solo quando la mano si ferma: a metà parola resta a schermo quello che c'era */
  if (!r.tot && document.activeElement === campo) tNo = setTimeout(() => { if (q === campo.value) disegna(); }, 420); else disegna();
  tConta = setTimeout(() => { if (q === campo.value) contaRicerca(q, r, 'scritta'); }, 1600);
}
async function apriElenco(q, titolo, come = 'elenco') {
  await pronto; clearTimeout(tNo); clearTimeout(tConta); sugg.hidden = true; const r = cerca(q, false); ultimo = { q, r, titolo }; quanti = 12; disegnaElenco(); elenco.hidden = false;
  contaRicerca(q, r, come); storia.segna();
  /* se le luci stanno ridisegnando quello che hai chiesto, un secondo per vederle, poi i risultati */
  const siMuovono = segnala(r) === true && inVista($('#luci'));
  setTimeout(() => { vai(elenco); $('#el-t').focus({ preventScroll: true }); }, siMuovono ? 1000 : 0);
}
/* tornando indietro o avanti nella cronologia l'elenco si ridisegna subito, senza attese e senza spostare la pagina: la posizione la rimette il browser */
function elencoSubito(q) {
  if (!C) return;
  clearTimeout(tNo); clearTimeout(tConta); campo.value = q; $('#vuota').hidden = false; vediVoce(); sugg.hidden = true;
  ultimo = { q, r: cerca(q, false), titolo: '' }; quanti = 12; disegnaElenco(); elenco.hidden = false; segnala(ultimo.r);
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
const imposta = (q, titolo, come) => { campo.value = q; $('#vuota').hidden = false; vediVoce(); apriElenco(q, titolo, come); };

/* ---------- la cassetta dei campioni ---------- */
let cassa = [];
/* il modulo per chiedere è uno solo: con la cassetta chiede i campioni, da uno stand chiede informazioni al produttore */
let modoCassa = 'cassetta', perStand = null, notaDi = '';
const ICO_CASSA = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M3 9h18l-1.5 10h-15zM7 9V6h10v3M8.500 13v3M12 13v3M15.500 13v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const vestiGettone = b => { b.hidden = !cassa.length; b.innerHTML = ICO_CASSA + '<b>' + cassa.length + '</b>'; b.setAttribute('aria-label', tr('cassa.apri') + ': ' + tr('n.prodotti', cassa.length)); };
const chiave = PROVA ? 'mercatale-prova-cassetta' : 'mercatale-cassetta';
/* la cassetta si ricorda per stand e posizione del prodotto (V-33-2), non per numero di riga: resta giusta anche quando gli stand cambiano */
const salva = () => { try { localStorage.setItem(chiave, JSON.stringify(cassa.map(i => chiaveP(i).slice(5)))); } catch (e) { /* senza memoria funziona lo stesso */ } };
const daChiave = k => { const m = /^(V-\d+)-(\d+)$/.exec(k), si = m ? C.S.findIndex(s => s.i === m[1]) : -1, i = si < 0 || primo[si] == null ? -1 : primo[si] + +m[2]; return C.P[i] && C.P[i].s === si ? i : -1; };
function cambia(i) {
  const k = cassa.indexOf(i); let pieno = false;
  if (k >= 0) cassa.splice(k, 1); else if (cassa.length >= MAX) pieno = true; else { cassa.push(i); if (luci && inVista($('#luci'))) luci.onda(ingresso.clientWidth / 2, ingresso.clientHeight, .5, 700); }
  conta(pieno ? 'cassetta_piena' : k >= 0 ? 'campione_tolto' : 'campione_aggiunto', pieno ? undefined : { stand: C.S[C.P[i].s].i, prodotto: C.P[i].n.slice(0, 60) });
  salva(); aggiornaCassa(pieno);
}
function aggiornaCassa(pieno) {
  $$('[data-p]').forEach(b => { const d = cassa.includes(+b.dataset.p); b.setAttribute('aria-pressed', d); b.textContent = tr(d ? 'camp.dentro' : 'camp.chiedi'); });
  const bar = $('#cassa'), chi = new Set(cassa.map(i => C.P[i].s));
  bar.hidden = !cassa.length; document.body.classList.toggle('con-cassa', !!cassa.length);
  $('#cassa-dentro').innerHTML = cassa.map(fotoDi).join('');
  $('#cassa-conto').innerHTML = pieno ? tr('cassa.piena.h', MAX) : tr('cassa.conto.h', tr('n.prodotti', cassa.length), tr('n.produttori', chi.size));
  $$('.m-cassa').forEach(vestiGettone);
  if ($('#d-cassa').open && modoCassa === 'cassetta') disegnaCassa();
}
function gruppi() { const g = new Map(); cassa.forEach(i => { const s = C.P[i].s; if (!g.has(s)) g.set(s, []); g.get(s).push(i); }); return g; }
function vestiModulo() {
  const c = modoCassa === 'contatto' && perStand, s = c && C ? C.S.find(x => x.i === perStand.e.id) : null;
  $('#t-cassa').textContent = c ? tr('contatto.t', perStand.e.n) : tr('cassa.t');
  $('#cassa-achi').textContent = tr(c ? 'contatto.achi' : 'cassa.achi'); $('#cassa-info').textContent = tr(c ? 'contatto.info' : 'cassa.info');
  $('#cassa-lista').hidden = !!c; $('#cassa-su').hidden = !c;
  if (c) $('#cassa-su').innerHTML = (s ? logo(s) : '') + `<p>${perStand.prodotto ? `<span>${h(tr('contatto.su', perStand.prodotto))}</span>` : ''}${s ? `<small>${h(s.l)}, ${h(s.r)}</small>` : ''}</p>`;   /* il nome è già nel titolo */
}
function prontoModulo(per) {      /* la nota vale per quello che si sta chiedendo: cambiando richiesta si riparte da capo, i dati di chi scrive restano */
  pulito('#cassa-modulo'); $('#cassa-modulo').hidden = false; $('#cassa-fatto').hidden = true;
  if (per !== notaDi) { $('#c-nota').value = ''; notaDi = per; }
  vestiModulo();
}
function apriCassa() { modoCassa = 'cassetta'; prontoModulo('cassetta'); disegnaCassa(); if (!cassa.length) return; conta('cassetta_aperta', { prodotti: cassa.length }); apri('#d-cassa'); }
function apriContatto(e, prodotto, comEra) {
  modoCassa = 'contatto'; perStand = { e, prodotto: prodotto || '' };
  if (comEra) vestiModulo(); else { prontoModulo(e.id + '|' + (prodotto || '')); conta('richiesta_aperta', { stand: e.id }); }
  apri('#d-cassa');
}
function disegnaCassa() {
  if (!cassa.length) { if ($('#cassa-fatto').hidden) $('#d-cassa').close(); return; }   /* dopo l'invio la cassetta è vuota, ma il grazie resta da leggere */
  $('#cassa-lista').innerHTML = [...gruppi()].map(([s, l]) => `<section><h3>${h(C.S[s].n)}<small>${h(C.S[s].l)}, ${h(C.S[s].r)}</small></h3><ul>${l.map(i => `<li>${fotoDi(i)}<span><b>${h(C.P[i].n)}</b>${C.P[i].f ? `<small>${h(formato(C.P[i].f))}</small>` : ''}</span><button type="button" class="togli" data-togli="${i}" aria-label="${h(tr('cassa.togli.aria', C.P[i].n))}">${tr('cassa.togli')}</button></li>`).join('')}</ul></section>`).join('');
}

/* ---------- finestre ---------- */
const apri = id => { const d = $(id); if (!d.open) d.showModal(); d.scrollTop = 0; storia.segna(); return d; };
$$('dialog').forEach(d => {
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-chiudi]')) d.close(); });
  d.addEventListener('close', () => { storia.segna(); setTimeout(fuocoDopo, 0); });
});
/* chiusa una finestra il fuoco torna a chi l'aveva aperta; se quel pulsante non c'è più (la cassetta inviata si svuota e la sua barra sparisce) va in un posto sicuro */
function fuocoDopo() {
  const a = document.activeElement; if ($('dialog[open]') || (a && a !== document.body && a.getClientRects().length)) return;
  const dove = sId ? $('#m-close') : $('#top'); if (dove) dove.focus({ preventScroll: true });
}

/* La scheda dello stand e del prodotto è quella del sito. Qui le si aggiunge quello che serve a chiedere: il campione su ogni prodotto,
   una barra che sui telefoni resta sempre in vista con "Richiedi informazioni" e la cassetta, il modulo unico al posto di quello di prima.
   sId e sP dicono che cosa è aperto (stand e prodotto): li leggono la barra e la cronologia. */
let sId = '', sP = -1, attesoP = null;
const standDi = id => typeof EX !== 'undefined' ? EX.find(x => x.id === id) : null;
const standSu = () => document.documentElement.classList.toggle('stand-su', !!sId);
function arreda() {       /* dopo ogni disegno del sito */
  const m = $('#modal'); if (!m || !C || !sId || !$('.m-head', m) || $('.m-barra', m)) return;
  const e = standDi(sId), s = C.S.findIndex(x => x.i === sId); if (!e || s < 0) return;
  const pi = $('#p-back', m) ? +m.dataset.pi : -1, ip = pi >= 0 && C.P[primo[s] + pi] && C.P[primo[s] + pi].s === s ? primo[s] + pi : -1;
  if (pi >= 0) {
    const a = $('.m-actions', m), chiedi = $('#p-req', m);
    if (a && ip >= 0 && !$('.camp-sito', a)) a.insertAdjacentHTML('beforeend', pulsante(ip, 'btn ghost camp-sito'));
    if (chiedi) chiedi.onclick = () => apriContatto(e, e.p[pi][0]);      /* si chiede restando sul prodotto */
  } else $$('.prods li.pl', m).forEach(li => { const b = $('[data-pi]', li), i = b ? primo[s] + +b.dataset.pi : -1; if (b && C.P[i] && C.P[i].s === s && !$('.camp', li)) li.insertAdjacentHTML('beforeend', pulsante(i, 'camp mini')); });
  m.insertAdjacentHTML('beforeend', `<div class="m-barra nuovo">${ip >= 0 ? pulsante(ip, 'camp') : ''}<button type="button" class="forte" data-inf>${tr('inf.chiedi')}</button><button type="button" class="m-cassa" data-cassa hidden></button></div>`);
  $$('.m-cassa', m).forEach(vestiGettone);
}
document.addEventListener('DOMContentLoaded', () => {
  const standSito = window.openStand, prodottoSito = window.openProduct, chiudiSito = window.closeStand, m = $('#modal');
  if (typeof standSito !== 'function' || typeof prodottoSito !== 'function' || typeof chiudiSito !== 'function' || !m) return;
  window.openStand = function (id) {
    const e = standDi(id); if (!e) return standSito.apply(this, arguments);
    const torna = typeof focusPi !== 'undefined' && focusPi != null;                 /* "Torna allo stand" */
    const resta = id === sId && sP >= 0 && !torna && attesoP === null ? sP : -1;       /* il sito ridisegna lo stand quando cambia la lingua: il prodotto aperto resta aperto */
    const r = standSito.apply(this, arguments);
    sId = id; sP = attesoP === null ? -1 : attesoP; standSu(); arreda();
    if (resta >= 0 && e.p[resta]) window.openProduct(e, resta);
    storia.segna(); return r;
  };
  window.openProduct = function (e, i) {
    prodottoSito(e, i); m.dataset.pi = i;
    sId = e.id; sP = i; standSu(); arreda(); storia.segna();
  };
  window.closeStand = function () { const r = chiudiSito.apply(this, arguments); sId = ''; sP = -1; standSu(); storia.segna(); return r; };
  window.reqForm = function (e, tipo, prodotto) { apriContatto(e, prodotto); };     /* il modulo di prima, dentro la scheda, non c'è più: si chiede con quello unico */
  new MutationObserver(arreda).observe(m, { childList: true });                     /* la scheda può arrivare un attimo dopo, con la sua transizione */
});
/* apre lo stand e, se serve, il prodotto: per la cronologia è una mossa sola */
function apriStandE(id, ip) {
  const e = standDi(id); if (!e || typeof openStand !== 'function') return;
  if (!(ip >= 0 && e.p[ip])) ip = -1;
  const su = () => $('#scrim').classList.contains('open');
  if (ip < 0) { if (sId !== id || sP >= 0 || !su()) { attesoP = -1; try { openStand(id); } finally { attesoP = null; } } return; }
  if (sId !== id || !su()) { attesoP = ip; try { openStand(id); } finally { attesoP = null; } }
  sId = id; sP = ip;
  const prodotto = () => { if (sId === id && sP === ip) window.openProduct(e, ip); }, t0 = performance.now();
  (function aspetta() { if (su()) prodotto(); else if (sId === id && sP === ip && performance.now() - t0 < 2500) requestAnimationFrame(aspetta); })();
}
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
  window.apply = function () {
    const r = applica.apply(this, arguments); try { bancoLibero(); prodottiPadiglione(); } catch (e) {}
    const istr = $('.mappa-istr'); if (istr) istr.hidden = !!(typeof state === 'object' && state && state.reg);     /* scelta una regione, l'invito sulla mappa ha finito */
    storia.segna(); return r;
  };
});
/* quando arrivano le miniature, quello che è già a schermo si ridisegna con le foto */
document.addEventListener('mercatale:foto', () => { if (!C) return; if (!sugg.hidden && campo.value.trim().length > 1) suggerisci(); if (!elenco.hidden && ultimo) disegnaElenco(); prodottiPadiglione(); aggiornaCassa(); });
function apriScheda(i) { apriStandE(C.S[C.P[i].s].i, i - primo[C.P[i].s]); }

/* ---------- controlli dei moduli ---------- */
function valido(f) {
  let primoErr = null;
  $$('[required]', f).forEach(c => {
    if (c.closest('[hidden]')) return;
    const v = c.type === 'checkbox' ? c.checked : c.type === 'radio' ? $$(`[name="${c.name}"]`, f).some(x => x.checked) : c.value.trim();
    const ok = v && (c.type !== 'email' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.value.trim()));
    const e = $('#' + (c.dataset.err || c.id + '-e')); if (e) { e.hidden = !!ok; if (!ok) e.textContent = c.type === 'email' && v ? tr('err.mail') : tr(c.dataset.msg || 'err.serve'); }
    c.setAttribute('aria-invalid', !ok); if (e && !ok) c.setAttribute('aria-describedby', e.id); else c.removeAttribute('aria-describedby');   /* chi ascolta lo schermo sente l'avviso insieme al campo */
    if (!ok && !primoErr) primoErr = c;
  });
  if (primoErr) primoErr.focus(); return !primoErr;
}
/* lo stesso controllo, senza scrivere avvisi: serve per le domande che in quel momento non si vedono */
const completo = f => $$('[required]', f).every(c => { const v = c.type === 'checkbox' ? c.checked : c.type === 'radio' ? $$(`[name="${c.name}"]`, f).some(x => x.checked) : c.value.trim(); return !!v && (c.type !== 'email' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.value.trim())); });
document.addEventListener('input', e => {
  const c = e.target; if (!c.getAttribute || c.getAttribute('aria-invalid') !== 'true') return;
  (c.type === 'radio' && c.form ? $$(`[name="${c.name}"]`, c.form) : [c]).forEach(x => { x.removeAttribute('aria-invalid'); x.removeAttribute('aria-describedby'); });
  const x = $('#' + (c.dataset.err || c.id + '-e')); if (x) x.hidden = true;
});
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
/* dopo l'invio resta a schermo che cosa si è chiesto, da copiare e tenere. Nessun tempo di risposta promesso. */
const etichetta = k => String(tr(k)).replace(/<small>.*?<\/small>/g, '').replace(/<[^>]+>/g, '').trim();
const scelta = id => { const o = $(id).selectedOptions[0]; return o && o.value ? o.textContent.trim() : ''; };
let nRiep = 0;
function riepilogo(titolo, righe) {       /* righe: [etichetta, valore]; senza etichetta la riga si legge da sola */
  const r = righe.filter(x => x[1]), data = new Date().toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' }), id = 'riep-' + (++nRiep);
  const testo = ['Mercatale, ' + data, titolo].concat(r.map(([a, b]) => a ? a + ': ' + b : b)).join('\n');
  return `<section class="riep" aria-labelledby="${id}"><div class="riep-su"><h4 id="${id}">${tr('riep.t')}</h4><button type="button" class="lk" data-copia="${h(testo)}" aria-live="polite">${tr('riep.copia')}</button></div><p class="riep-q"><b>${h(titolo)}</b><small>${h(data)}</small></p><dl>${r.map(([a, b]) => `<div>${a ? `<dt>${h(a)}</dt>` : ''}<dd>${h(b)}</dd></div>`).join('')}</dl></section>`;
}
async function copia(t, b) {
  let ok = false;
  try { await navigator.clipboard.writeText(t); ok = true; }
  catch (e) { try { const a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;top:0;opacity:0'; (b.closest('dialog') || document.body).appendChild(a); a.select(); ok = document.execCommand('copy'); a.remove(); b.focus({ preventScroll: true }); } catch (e2) { /* il riepilogo resta a schermo */ } }
  if (ok) { b.textContent = tr('riep.copiato'); setTimeout(() => { b.textContent = tr('riep.copia'); }, 2600); }
}
const grazie = (chiave, mail, riep = '') => `<div class="fatto" tabindex="-1"><h3>${tr('fatto.t')}</h3><p>${h(tr(chiave, mail))}</p>${riep}${invito()}<button type="button" class="tutti" data-chiudi>${tr('chiudi')}</button></div>`;
const mostraFatto = (dove, html) => { dove.innerHTML = html; dove.hidden = false; const f = $('.fatto', dove); f.focus({ preventScroll: true }); dove.closest('dialog').scrollTop = 0; if (luci && inVista($('#luci'))) luci.festa(); };

$('#f-cassa').addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target; if (!valido(f)) return;
  const chi = [[etichetta('f.tipo'), scelta('#c-tipo')], [etichetta('f.citta'), val('#c-citta')], [etichetta('f.paese'), scelta('#c-paese')], [etichetta('f.mail'), val('#c-mail')], [etichetta('f.nota.h'), val('#c-nota')]];
  if (modoCassa === 'contatto' && perStand) {       /* informazioni a un produttore: al team arriva come è sempre arrivata dal sito */
    const st = perStand.e, pr = perStand.prodotto;
    const posta = [['Tipo richiesta', pr ? 'Prodotto: ' + pr : 'Contatto azienda'], ['Stand', st.n + ' (' + st.id + ')'], ['Tipo di buyer', val('#c-tipo')], ['Paese', paese('#c-paese')], ['Città', val('#c-citta')], ['Email', val('#c-mail')], ['Messaggio', val('#c-nota')]];
    const esito = await invia($('#cassa-modulo'), 'Mercatale: richiesta buyer per ' + st.n + ' (' + st.id + ')', posta, val('#c-mail')); if (esito === 'no') return;
    $('#cassa-modulo').hidden = true;
    mostraFatto($('#cassa-fatto'), esito === 'ok' ? grazie('fatto.contatto', val('#c-mail'), riepilogo(tr('contatto.t', st.n), [['', pr ? tr('contatto.su', pr) : '']].concat(chi))) : foglio('Richiesta per ' + st.n, posta));
    if (esito === 'ok') { conta('richiesta_inviata', { stand: st.id, categoria: st.cat, paese: $('#c-paese').value, tipo: val('#c-tipo') }); $('#c-nota').value = ''; notaDi = ''; }
    return;
  }
  const n = cassa.length, titolo = n === 1 ? '1 campione richiesto' : n + ' campioni richiesti';
  const righe = [['Tipo di attività', val('#c-tipo')], ['Consegna', val('#c-citta') + ', ' + paese('#c-paese')], ['Email', val('#c-mail')], ['Nota', val('#c-nota')]];
  const chiesti = [...gruppi()].map(([s, l]) => [C.S[s].n, l.map(i => C.P[i].n + (C.P[i].f ? ' (' + inLingua(C.P[i].f.split(' · ')[0]) + ')' : '')).join('; ')]);
  gruppi().forEach((l, s) => righe.push([C.S[s].n + ' (' + C.S[s].i + ')', l.map(i => 'campione di ' + C.P[i].n + (C.P[i].f ? ' [' + C.P[i].f.split(' · ')[0] + ']' : '')).join('; ')]));
  const voci = cassa.map(i => ({ stand_id: C.S[C.P[i].s].i, prodotto: C.P[i].n, formato: C.P[i].f ? C.P[i].f.split(' · ')[0] : '' }));
  const esito = await invia($('#cassa-modulo'), 'Cassetta: ' + titolo, righe, val('#c-mail')); if (esito === 'no') return;   /* il pulsante sta fuori dal modulo, per restare sempre in vista: l'invio guarda il contenitore di tutti e due */
  if (AREA.attiva) { daSalvare.push({ tipo: 'campioni', dati: { voci, nota: val('#c-nota'), tipo: val('#c-tipo'), paese: paese('#c-paese'), citta: val('#c-citta') } }); document.dispatchEvent(new CustomEvent('mercatale:campioni')); }
  $('#cassa-modulo').hidden = true; mostraFatto($('#cassa-fatto'), esito === 'ok' ? grazie('fatto.cassa', val('#c-mail'), riepilogo(tr('cassa.aria'), chiesti.concat(chi))) : foglio(titolo, righe));
  if (esito === 'ok') { conta('cassetta_inviata', { prodotti: n }); cassa = []; salva(); aggiornaCassa(); $('#c-nota').value = ''; notaDi = ''; }
});

/* ---------- pubblica una richiesta: una domanda per schermata ---------- */
const passi = $$('#f-ric fieldset'); let passo = 0;
function mostraPasso(n, fuoco = true) {
  passo = n; passi.forEach((p, i) => p.hidden = i !== n);
  $('#ric-conto').textContent = tr('ric.conto', n + 1, passi.length); $('#ric-barra').style.setProperty('--n', (n + 1) / passi.length);
  $('#ric-indietro').hidden = !n; $('#ric-avanti').textContent = tr(n === passi.length - 1 ? 'ric.manda' : 'ric.avanti');
  if (fuoco) { const c = $('input:not([type=radio]):not([type=checkbox]),select,textarea', passi[n]) || $('input', passi[n]); c && c.focus({ preventScroll: true }); }
}
function apriRichiesta(q) { pulito('#f-ric'); $('#ric-fatto').hidden = true; $('#f-ric').hidden = false; if (q) $('#w-cosa').value = q; conta('richiesta_pubblica_aperta', { da: q ? 'ricerca' : 'pagina' }); apri('#d-ric'); mostraPasso(0); }
$('#ric-indietro').addEventListener('click', () => mostraPasso(passo - 1));
$('#f-ric').addEventListener('submit', async e => {
  e.preventDefault(); if (!valido(passi[passo])) return;
  if (passo < passi.length - 1) { conta('richiesta_passo', { passo: passo + 2 }); return mostraPasso(passo + 1); }
  const manca = passi.findIndex(p => !completo(p));   /* prima di mandare si ricontrollano tutte le domande: se una è rimasta vuota si torna lì */
  if (manca > -1) { mostraPasso(manca, false); valido(passi[manca]); return; }
  const tipo = $('#f-ric [name=w-tipo]:checked'), f = e.target;
  const dati = { cosa: val('#w-cosa'), quanto: val('#w-quanto'), tipo: tipo ? tipo.value : '', paese: paese('#w-paese'), citta: val('#w-citta'), quando: val('#w-quando'), email: val('#w-mail'), pubblica: $('#w-si').checked };
  const righe = [['Formato e quantità', dati.quanto], ['Tipo di attività', dati.tipo], ['Consegna', dati.citta + ', ' + dati.paese], ['Entro quando', dati.quando || 'non indicato'], ['Email', dati.email], ['Sul sito', dati.pubblica ? 'sì, senza nome né contatti' : 'no, solo al team di Mercatale']];
  const esito = await invia(f, 'Richiesta: cerco ' + dati.cosa, righe, dati.email); if (esito === 'no') return;
  if (AREA.attiva) { daSalvare.push({ tipo: 'richiesta', dati }); document.dispatchEvent(new CustomEvent('mercatale:richiesta')); }
  const mie = [[etichetta('ric.q1'), dati.cosa], [etichetta('ric.q2'), dati.quanto], [etichetta('ric.q3'), tipo ? tipo.nextElementSibling.textContent.trim() : ''], [etichetta('ric.q4'), dati.citta + ', ' + scelta('#w-paese')], [etichetta('ric.q5'), dati.quando], [etichetta('ric.q6'), dati.email], ['', dati.pubblica ? etichetta('ric.si') : '']];
  f.hidden = true; mostraFatto($('#ric-fatto'), esito === 'ok' ? grazie('fatto.ric', dati.email, riepilogo(tr('ric.t'), mie)) : foglio('Cerco: ' + dati.cosa, righe));
  if (esito === 'ok') { conta('richiesta_pubblica_inviata'); f.reset(); }
});
/* La scelta fa andare avanti da sola (lo dice la riga sopra le scelte), ma solo con il tocco o con il clic: con la tastiera le frecce scelgono e basta,
   e si va avanti con Invio o con "Avanti". E solo se si è ancora su quella domanda: chi nel frattempo ha toccato "Avanti" o "Indietro" non salta la domanda dopo. */
$$('#f-ric .scelte label').forEach(l => l.addEventListener('click', e => {
  if (e.target.tagName === 'INPUT' || !(e.detail > 0)) return;
  const qui = passo; setTimeout(() => { if (passo === qui && !$('#f-ric').hidden && $('#f-ric [name=w-tipo]:checked')) { conta('richiesta_passo', { passo: qui + 2 }); mostraPasso(qui + 1); } }, 180);
}));

/* ---------- chi produce: il nome in luce ---------- */
const insegna = window.LUCI ? LUCI.Insegna($('#insegna')) : null;
/* le luci si possono fermare: restano accese e immobili, e così le ritrova chi torna (WCAG 2.2.2) */
const bLuci = $('#luci-pausa');
function fermaLuci(v) {
  luciFerme = !!v; if (window.LUCI) { LUCI.ferma(luciFerme); if (luci) luci.ridisegna(); if (insegna) insegna.ridisegna(); }
  document.documentElement.classList.toggle('luci-ferme', luciFerme); if (bLuci) bLuci.setAttribute('aria-pressed', luciFerme);
  try { if (luciFerme) localStorage.setItem('mercatale-luci', 'ferme'); else localStorage.removeItem('mercatale-luci'); } catch (e) { /* vale per questa visita */ }
}
if (bLuci && window.LUCI && !LUCI.sempreFerme) { bLuci.hidden = false; bLuci.setAttribute('aria-pressed', luciFerme); document.documentElement.classList.toggle('luci-ferme', luciFerme); bLuci.addEventListener('click', () => { fermaLuci(!luciFerme); conta('luci', { ferme: luciFerme }); }); }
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
  const miei = [[etichetta('pr.nome'), val('#a-nome')], [etichetta('pr.cosa'), scelta('#a-cat')], [etichetta('a.chi'), val('#a-chi')], [etichetta('a.mail'), val('#a-mail')], [etichetta('a.sito.h'), val('#a-sito')]];
  f.hidden = true; mostraFatto($('#apri-fatto'), esito === 'ok' ? grazie('fatto.apri', val('#a-mail'), riepilogo(tr('cta.stand'), miei)) : foglio('Nuovo stand: ' + val('#a-nome'), righe));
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
document.addEventListener('mercatale:prova', () => avviso(window.MERCATALE_ANTEPRIMA ? 'Anteprima: da qui non parte nulla.' : tr('prova.avviso')));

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
  if (C) { aggiornaCassa(); disegnaOggi(); try { prodottiPadiglione(); } catch (e) { /* nessun padiglione aperto */ } vestiModulo(); }
  rigaRecensioni();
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

/* ---------- le recensioni: quante sono, con che voto, a che data (numeri letti da Trustpilot, scritti in src/versione.py) ---------- */
function rigaRecensioni() {
  const R = window.MERCATALE_REC, el = $('#voci-dati'); if (!R || !el) return;
  el.textContent = tr('rec.riga', R.n, Number(R.voto).toLocaleString(locale(), { minimumFractionDigits: 1 }), new Date(R.al + 'T12:00:00').toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' })).replace(/\.\.+$/, '.');   /* in alcune lingue la data finisce già con il punto */
}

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

/* ---------- la cronologia: il tasto Indietro chiude quello che si è aperto, e ogni cosa ha il suo indirizzo ----------
   Ricerca (#cerca=…), padiglione (#padiglione=…), stand (#V-12), prodotto (#V-12-3), cassetta, richiesta, apertura dello stand e informativa.
   Ogni voce della cronologia ricorda com'era la pagina: { q: ricerca aperta, k: padiglione, L: [quello che è aperto sopra la pagina] }.
   Chi apre o chiude qualcosa chiama storia.segna(): guarda com'è la pagina adesso e aggiorna la cronologia (una voce in più, la stessa voce corretta,
   oppure un passo indietro se sotto c'è già la pagina com'è adesso). Con Indietro e Avanti succede il contrario: mostra() porta la pagina a com'era. */
const FINESTRE = { 'd-cassa': () => modoCassa === 'contatto' ? 'contatto' : 'cassetta', 'd-ric': () => 'richiesta', 'd-apri': () => 'apri-stand', 'd-menu': () => 'menu' };
const SENZA_INDIRIZZO = { contatto: 1, menu: 1 };       /* restano all'indirizzo di quello che hanno sotto */
const pv = $('#pv'); let pvDa = null;
function privacy(v) {
  if (!pv || pv.classList.contains('open') === !!v) return;
  pv.classList.toggle('open', !!v); document.body.style.overflow = v ? 'hidden' : '';
  if (v) { pvDa = document.activeElement; const box = $('.pvbox', pv); box.setAttribute('tabindex', '-1'); pv.scrollTop = 0; box.focus({ preventScroll: true }); }
  else { const da = pvDa; pvDa = null; if (da && da.focus && da.getClientRects().length) da.focus({ preventScroll: true }); }
  storia.segna();
}
const storia = (() => {
  const vuota = () => ({ q: '', k: '', L: [] }), norma = d => ({ q: String((d && d.q) || ''), k: String((d && d.k) || ''), L: d && Array.isArray(d.L) ? d.L.map(String) : [] });
  const uguali = (a, b) => a.q === b.q && a.k === b.k && a.L.join('|') === b.L.join('|');
  let ora = vuota(), giu = [], inVolo = 0, tVolo = 0, inCoda = false, viva = false, dopo = [], atterrato = false;
  const leggi = () => {
    const L = [];
    if (sId) { L.push(sId); if (sP >= 0) L.push(sId + '-' + sP); }
    const d = $('dialog[open]'); if (d && FINESTRE[d.id]) L.push(FINESTRE[d.id]());
    if (pv && pv.classList.contains('open')) L.push('privacy');
    return { q: !elenco.hidden && ultimo ? ultimo.q : '', k: typeof state === 'object' && state ? state.cat || '' : '', L };
  };
  const indirizzo = d => {
    let a = ''; for (let i = d.L.length - 1; i >= 0 && !a; i--) if (!SENZA_INDIRIZZO[d.L[i]]) a = '#' + d.L[i];
    if (!a) { const p = []; if (d.k) p.push('padiglione=' + encodeURIComponent(d.k)); if (d.q) p.push(personale(d.q) ? 'cerca' : 'cerca=' + encodeURIComponent(d.q).replace(/%20/g, '+')); if (p.length) a = '#' + p.join('&'); }
    return location.pathname + location.search + a;
  };
  const daIndirizzo = hash => {       /* un indirizzo arrivato per email o scritto a mano: che cosa deve aprire */
    const d = vuota(), a = String(hash || '').replace(/^#/, ''); if (!a) return null;
    const m = /^(V-\d+)(?:-(\d+))?$/i.exec(a);
    if (m) { const id = m[1].toUpperCase(), e = standDi(id); if (!e) return null; d.L.push(id); if (m[2] != null && e.p[+m[2]]) d.L.push(id + '-' + +m[2]); return d; }
    if (a === 'cassetta' || a === 'richiesta' || a === 'apri-stand' || a === 'privacy') { d.L.push(a); return d; }
    let trovato = false;
    a.split('&').forEach(x => {
      const i = x.indexOf('='), n = i < 0 ? x : x.slice(0, i); let v = ''; try { v = decodeURIComponent((i < 0 ? '' : x.slice(i + 1)).replace(/\+/g, ' ')).trim(); } catch (e) { /* indirizzo scritto male */ }
      if (n === 'cerca' && v.length > 1) { d.q = v.slice(0, 200); trovato = true; }
      if (n === 'padiglione' && typeof CATS !== 'undefined' && CATS[v]) { d.k = v; trovato = true; }
    });
    return trovato ? d : null;
  };
  const scrivi = (spingi, d, url) => {       /* dove la cronologia non si può scrivere (una pagina dentro un'altra) il sito funziona lo stesso */
    try { if (spingi) { const sotto = giu.concat([ora]).slice(-8); history.pushState({ m: 1, d, giu: sotto }, '', url); giu = sotto; } else history.replaceState({ m: 1, d, giu }, '', url); } catch (e) { /* resta tutto com'è */ }
    ora = d;
  };
  const prendi = st => { if (st && st.m === 1 && st.d) { ora = norma(st.d); giu = Array.isArray(st.giu) ? st.giu.map(norma) : []; return true; } return false; };
  /* una voce che non abbiamo scritto noi (un'ancora come #produci, un indirizzo scritto a mano): la facciamo nostra */
  const adotta = () => { const d = daIndirizzo(location.hash), u = leggi(); giu = []; ora = d || { q: u.q, k: u.k, L: [] }; try { history.replaceState({ m: 1, d: ora, giu }, '', location.href); } catch (e) { /* come sopra */ } };
  /* quello che aspettava la cronologia. Dopo un passo indietro si lascia al browser il tempo di rimettere la pagina dov'era: se no un collegamento seguito subito dopo verrebbe riportato in cima */
  const finito = () => { const l = dopo, giro = () => l.forEach(f => { try { f(); } catch (e) { /* non ferma il resto */ } }); dopo = []; if (!l.length) atterrato = false; else if (atterrato) { atterrato = false; setTimeout(giro, 80); } else giro(); };
  function fai() {
    inCoda = false; if (!viva || inVolo) return;
    const v = leggi(); if (uguali(v, ora)) return finito();
    const nuovaRicerca = !!v.q && v.q !== ora.q;
    /* se quello che si vede adesso è già una delle ultime voci sotto questa, si torna lì: chiudere uno stand è un passo indietro, non una pagina in più */
    if (!nuovaRicerca) for (let n = 1; n <= Math.min(3, giu.length); n++) if (uguali(giu[giu.length - n], v)) {
      inVolo = n; tVolo = setTimeout(atterra, 900);
      try { history.go(-n); } catch (e) { atterra(); }
      return;
    }
    scrivi(v.L.length > ora.L.length || nuovaRicerca || (!!v.k && !ora.k), v, indirizzo(v));
    finito();
  }
  function atterra() { clearTimeout(tVolo); inVolo = 0; atterrato = true; if (!prendi(history.state)) adotta(); fai(); }
  /* la pagina com'era in quella voce: si chiude quello che c'è in più, si apre quello che manca, senza toccare la cronologia */
  function mostra(d) {
    const fin = d.L.find(x => x === 'cassetta' || x === 'contatto' || x === 'richiesta' || x === 'apri-stand' || x === 'menu') || '';
    $$('dialog[open]').forEach(x => { if (!FINESTRE[x.id] || FINESTRE[x.id]() !== fin) x.close(); });
    privacy(d.L.includes('privacy'));
    const st = d.L.find(x => /^V-\d+$/.test(x)) || '', pr = d.L.find(x => /^V-\d+-\d+$/.test(x)), ip = pr && st ? +pr.slice(st.length + 1) : -1;
    if (!st) { if (sId && typeof closeStand === 'function') closeStand(); } else if (st !== sId || ip !== sP) apriStandE(st, ip);
    if (fin && !$('dialog[open]')) {
      if (fin === 'menu') apri('#d-menu'); else if (fin === 'richiesta') apri('#d-ric'); else if (fin === 'apri-stand') apri('#d-apri');
      else if (fin === 'cassetta') { if (cassa.length || !$('#cassa-fatto').hidden) { modoCassa = 'cassetta'; vestiModulo(); if (cassa.length) disegnaCassa(); apri('#d-cassa'); } }
      else if (fin === 'contatto') { const e = standDi(st); if (e) apriContatto(e, ip >= 0 && e.p[ip] ? e.p[ip][0] : '', true); }
    }
    if (typeof state === 'object' && state && typeof CATS !== 'undefined' && (state.cat || '') !== d.k && (!d.k || CATS[d.k])) { state.cat = d.k; try { fillSelects(); } catch (e) { /* i filtri del sito non sono in pagina */ } window.apply(); }
    if (d.q) { if (elenco.hidden || !ultimo || ultimo.q !== d.q) elencoSubito(d.q); } else if (!elenco.hidden) { elenco.hidden = true; sugg.hidden = true; segnala(null); }
    segna();
  }
  function cambiata() {       /* Indietro, Avanti, un'ancora della pagina */
    if (!viva) return; if (inVolo) return atterra();
    if (!prendi(history.state)) adotta();
    if (location.hash !== '#area') mostra(ora);
  }
  const segna = () => { if (!viva || inCoda) return; inCoda = true; Promise.resolve().then(fai); };
  addEventListener('popstate', cambiata);
  addEventListener('hashchange', () => { if (viva && !inVolo && !(history.state && history.state.m === 1)) cambiata(); });
  return {
    segna,
    /* da fare quando la cronologia è a posto: per esempio seguire un collegamento del menu dopo che il menu si è chiuso */
    poi: f => { if (!viva || (!inCoda && !inVolo)) f(); else dopo.push(f); },
    /* all'apertura: la pagina ricaricata si ritrova com'era; un indirizzo con #V-12, #cerca=… o #privacy apre quello che dice */
    avvia: () => { if (viva) return; viva = true; if (!prendi(history.state)) adotta(); if (!uguali(ora, leggi()) && location.hash !== '#area') mostra(ora); },
  };
})();
if (pv) {
  const apriPv = $('#pv-open'), x = $('.x', pv);
  if (apriPv) apriPv.addEventListener('click', () => privacy(true));
  if (x) x.addEventListener('click', () => privacy(false));
  pv.addEventListener('click', e => { if (e.target === pv) privacy(false); });
}

/* ---------- tastiera ---------- */
/* Esc chiude una cosa per volta: la foto ingrandita, poi la finestra, poi l'informativa; lo stand sotto resta aperto */
addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const foto = $('.p-lb .x');
  if (foto) { e.stopPropagation(); foto.click(); }
  else if ($('dialog[open]')) e.stopPropagation();
  else if (pv && pv.classList.contains('open') && !$('#ckp.open')) { e.stopPropagation(); privacy(false); }
}, true);
/* dentro l'informativa e dentro le preferenze dei cookie il tasto Tab resta lì, e alla chiusura il fuoco torna da dove era partito */
const giro = (e, dentro) => {
  const f = $$('a[href],button,input,select,textarea,[tabindex="0"]', dentro).filter(x => !x.disabled && x.getClientRects().length); if (!f.length) return;
  const a = document.activeElement, primoF = f[0], ultimoF = f[f.length - 1];
  if (!dentro.contains(a)) { e.preventDefault(); primoF.focus(); }
  else if (e.shiftKey && (a === primoF || a === dentro)) { e.preventDefault(); ultimoF.focus(); }
  else if (!e.shiftKey && a === ultimoF) { e.preventDefault(); primoF.focus(); }
};
document.addEventListener('keydown', e => {
  if (e.key !== 'Tab') return;
  const ck = $('#ckp.open'); if (ck) return giro(e, $('.ckbox', ck) || ck);
  if (pv && pv.classList.contains('open')) giro(e, $('.pvbox', pv));
});
let ckDa = null;
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#ck-open,.ck-pi'); if (b) ckDa = b; }, true);
document.addEventListener('DOMContentLoaded', () => {
  const ck = $('#ckp'); if (!ck) return;
  new MutationObserver(() => {
    if (ck.classList.contains('open')) return;
    const da = ckDa; ckDa = null; setTimeout(() => { const a = document.activeElement; if (a && a !== document.body && a.getClientRects().length) return; const dove = da && da.getClientRects().length ? da : $('#ck-open') || $('#top'); if (dove) dove.focus({ preventScroll: true }); }, 0);
  }).observe(ck, { attributes: true, attributeFilter: ['class'] });
});

/* ---------- tocchi ---------- */
document.addEventListener('click', async e => {
  const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset;
  if (d.q) { e.preventDefault(); return imposta(d.q, '', 'esempio'); }
  if (d.p) return cambia(+d.p);
  if (d.togli) return cambia(+d.togli);
  if (d.scheda) return apriScheda(+d.scheda);
  if ('tutti' in d) { const q = campo.value; campo.blur(); return apriElenco(q); }
  if ('altri' in d) { const da = quanti; quanti += 24; disegnaElenco(); return primoNuovo($('#el-righe'), da); }
  if ('ppAltri' in d) { const da = ppN; ppN += 12; prodottiPadiglione(); return primoNuovo($('#pp-righe'), da); }
  if ('richiesta' in d) { $$('dialog[open]').forEach(x => x.close()); if (typeof closeStand === 'function' && (sId || $('#scrim').classList.contains('open'))) closeStand(); return apriRichiesta(d.richiesta); }
  if ('nuova' in d) { vai($('#inizio')); campo.value = ''; $('#vuota').hidden = true; vediVoce(); segnala(null); return setTimeout(() => campo.focus({ preventScroll: true }), calmo ? 0 : 450); }
  if (d.c) { prodCat = d.c; return scriviInsegna(); }
  if ('settProva' in d) { settProva = !settProva; disegnaSettimana(); if (settProva) { vai($('#settimana')); $('#sett-t').setAttribute('tabindex', '-1'); $('#sett-t').focus({ preventScroll: true }); } return; }
  if (d.sett) { vai($('#padiglioni')); const c = $(`.cs[data-k="${d.sett}"]`); return c && setTimeout(() => c.click(), calmo ? 0 : 500); }
  if ('menu' in d) return apri('#d-menu');
  if ('area' in d && $('#area')) { $$('dialog[open]').forEach(x => x.close()); location.hash = '#area'; return; }
  if (b.closest('#d-menu') && b.matches('a')) {       /* il menu si chiude, la cronologia torna a posto, poi si va dove dice il collegamento */
    const dove = b.getAttribute('href') || ''; e.preventDefault(); $('#d-menu').close(); storia.segna();
    return storia.poi(() => { if (dove.charAt(0) === '#') location.hash = dove; else if (dove) location.href = b.href; });
  }
  if ('cassa' in d) return apriCassa();
  if ('inf' in d) { const st = standDi(sId); return st && apriContatto(st, sP >= 0 && st.p[sP] ? st.p[sP][0] : ''); }
  if ('copia' in d) return copia(d.copia, b);
  if (b.classList.contains('salta')) { const m = $('#top'); if (m) { e.preventDefault(); m.focus(); m.scrollIntoView(); } return; }
  if ('film' in d) { const [src, poster] = filmDi(), v = document.createElement('video'); v.src = src; v.controls = true; v.playsInline = true; v.poster = poster; b.replaceWith(v); v.play().catch(() => {}); conta('video_play', { lingua: L() }); }
});

/* ---------- avvio ---------- */
pronto.then(() => {
  try { cassa = [...new Set(JSON.parse(localStorage.getItem(chiave) || '[]').map(x => typeof x === 'string' ? daChiave(x) : -1).filter(i => i >= 0))].slice(0, MAX); } catch (e) { cassa = []; }
  aggiornaCassa(); try { prodottiPadiglione(); } catch (e) { /* il sito non è ancora pronto: i prodotti arrivano al primo padiglione aperto */ }
  arreda();
}).catch(() => { sugg.hidden = false; sugg.innerHTML = `<p class="esito">${tr('ris.errore.h')}</p>`; }).then(() => sitoMontato).then(() => storia.avvia());
/* quello che il sito di prima teneva nel browser (le richieste mandate dai moduli vecchi) non serve più: via */
['vi-requests', 'vi-applications', 'vi-app-hide'].forEach(k => { try { localStorage.removeItem(k); } catch (e) { /* niente da togliere */ } });
disegnaOggi(); disegnaSettimana(); scriviInsegna(); mostraPasso(0, false);
/* la cronologia parte solo dopo che tutti i pezzi qui sopra si sono agganciati al sito (questo è l'ultimo ad ascoltare) */
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montato); else montato();
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(() => luci && luci.accendi(), 250));
/* per le altre parti nuove del sito (aree riservate, settimana a tema) */
window.MERCATALE = { get catalogo() { return C; }, get cerca() { return cerca; }, pronto, apri, valido, h, voce, logo, fotoDi, avviso, apriRichiesta, apriScheda, conta, scegliLingua, inLingua, daSalvare, PROVA, storia, fermaLuci };
})();
