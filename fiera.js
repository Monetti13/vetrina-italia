/* Mercatale · Il bancone del mercato (prova C)
   1. I dieci padiglioni tutti insieme, come cassette sotto un solo tendone, senza 3D
   2. Il tendone prende il colore del padiglione scelto e gli fa da tetto
   3. La card della vetrina diventa la scheda
   4. Avvio dell'Italia in rilievo (mappa3d.js), con la mappa di prima come riserva
   Dipende dalle funzioni globali di index.html (state, EX, CATS, apply, openStand...). */
(function(){
"use strict";
if(typeof EX==="undefined" || typeof CATS==="undefined" || typeof state==="undefined") return;
var RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var $ = function(s,r){ return (r||document).querySelector(s); };
var clamp = function(v,a,b){ return Math.max(a,Math.min(b,v)); };
var wrap = $("#padiglioni"), pavs = $("#pavs");
if(!wrap || !pavs) return;

/* testi nuovi, in tutte le lingue del sito */
var TX = {
  enter:{it:"Entra",en:"Enter",de:"Eintreten",fr:"Entrer",es:"Entrar",pt:"Entrar",nl:"Naar binnen",pl:"Wejdź",cs:"Vstoupit",sk:"Vstúpiť",sl:"Vstopi",hr:"Uđi",ro:"Intră",bg:"Влез",el:"Είσοδος",hu:"Belépés",fi:"Sisään",sv:"Gå in",da:"Gå ind",et:"Sisene",lv:"Ieiet",lt:"Įeiti",ga:"Isteach",mt:"Idħol"},
  drag:{it:"Trascina i banchi",en:"Drag the stalls",de:"Stände ziehen",fr:"Faites glisser les étals",es:"Arrastra los puestos",pt:"Arraste as bancas",nl:"Sleep de kramen",pl:"Przeciągnij stoiska",cs:"Táhněte stánky",sk:"Potiahnite stánky",sl:"Povlecite stojnice",hr:"Povucite štandove",ro:"Trageți standurile",bg:"Плъзнете щандовете",el:"Σύρετε τους πάγκους",hu:"Húzza a standokat",fi:"Vedä kojuja",sv:"Dra i stånden",da:"Træk i boderne",et:"Lohista lette",lv:"Velciet stendus",lt:"Vilkite prekystalius",ga:"Tarraing na stainníní",mt:"Kaxkar il-posti"}
};
var tx = function(k){ return TX[k][lang] || TX[k].en; };
var KEYS = Object.keys(CATS), N = KEYS.length;
KEYS = KEYS.filter(function(k){ return EX.some(function(e){ return inCat(e,k); }); }).concat(KEYS.filter(function(k){ return !EX.some(function(e){ return inCat(e,k); }); }));   /* i banchi ancora liberi stanno in fondo */

/* ------------------------------------------------------------------ */
/* 1. Il bancone: i dieci padiglioni tutti insieme, senza 3D           */
/*    (prova C: sostituisce la fila di banchi da trascinare)           */
/* ------------------------------------------------------------------ */
var corso = document.createElement("div");
corso.className = "bancone";
corso.innerHTML =
  '<p class="bancone-invito" data-t="pad.invito"></p>'+
  '<div class="bancone-banco"><div class="tetto-tenda bancone-tenda" aria-hidden="true"></div><div class="bancone-casse" id="bancone-casse"></div></div>';
var tetto = document.createElement("div");
tetto.className = "tetto"; tetto.hidden = true;
tetto.innerHTML =
  '<div class="tetto-tenda"></div>'+
  '<div class="tetto-sotto">'+
    '<button type="button" class="tetto-indietro"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg><span></span></button>'+
    '<div class="tetto-insegna" aria-live="polite"></div>'+
    '<div class="tetto-giro"><button type="button" class="prev" data-ta="aria-label:pad.prec"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button type="button" class="next" data-ta="aria-label:pad.succ"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>'+
  '</div>';
pavs.parentNode.insertBefore(corso, pavs);
pavs.parentNode.insertBefore(tetto, corso);
document.documentElement.classList.add("fiera-on");

var casse = $("#bancone-casse",corso), banchi = [];
/* cassette dei padiglioni: img/scena/<padiglione>.webp, altezza in px su 640 di larghezza */
var SCENE = {}, SCENE_H = {vino:480,olio:525,pasta:521,formaggi:417,salumi:517,dolci:537,conserve:505,caffe:527,liquori:456,misti:514};
Object.keys(SCENE_H).forEach(function(k){ if(CATS[k]) SCENE[k] = "img/scena/"+k+".webp?v=1"; });
var LIBERO = {it:"banco libero",en:"free stall"};
var GIRO = {it:["Padiglione precedente","Padiglione successivo"],en:["Previous pavilion","Next pavilion"]};
var INVITO = {it:"Scegli una cassetta per entrare.",en:"Pick a crate to step in."};
/* questi quattro testi stanno con gli altri testi nuovi (testi.js, 24 lingue); gli elementi hanno data-t o data-ta, così cambiano lingua insieme al resto */
function testoN(k,riserva){ var v = typeof window.tr==="function" ? window.tr(k) : k; return v!==k ? v : (riserva[lang] || riserva.en); }

function exOf(k){ return EX.filter(function(e){ return inCat(e,k); }); }
function bancoHTML(k,i){
  var ex = exOf(k), regs = [], seen = {};
  ex.forEach(function(e){ var r = regLabel(e.reg); if(!seen[r]){ seen[r]=1; regs.push(r); } });
  var foto = SCENE[k]
    ? '<img src="'+SCENE[k]+'" alt="" width="640" height="'+SCENE_H[k]+'" loading="lazy" decoding="async" draggable="false" onerror="this.remove()">'
    : icon(k,54);
  return '<button type="button" class="cs" data-k="'+k+'" style="--c:'+CATS[k].c+'"'+(regs.length?' title="'+esc(t("pav.regs")+" "+regs.join(", "))+'"':"")+'>'+
    '<span class="cs-cassa" aria-hidden="true">'+foto+'</span>'+
    '<span class="cs-targa"><b>'+esc(catName(k))+'</b>'+(ex.length ? '<small>'+t("pav.n",ex.length) : '<small data-t="pad.libero">'+esc(testoN("pad.libero",LIBERO)))+'</small></span>'+
  '</button>';
}
function monta(){
  casse.innerHTML = KEYS.map(bancoHTML).join("");
  banchi = [].slice.call(casse.children);
  banchi.forEach(function(b,i){
    b.addEventListener("click",function(){ entra(KEYS[i]); });
    b.addEventListener("keydown",function(ev){
      if(ev.key==="ArrowRight" || ev.key==="ArrowLeft"){ ev.preventDefault(); banchi[clamp(i+(ev.key==="ArrowRight"?1:-1),0,N-1)].focus(); }
    });
  });
  $(".bancone-invito",corso).textContent = testoN("pad.invito",INVITO);
  $(".tetto-indietro span",tetto).textContent = t("pav.title");
  $(".tetto-indietro",tetto).setAttribute("aria-label",t("pav.title"));
  $(".tetto-giro .prev",tetto).setAttribute("aria-label",testoN("pad.prec",{it:GIRO.it[0],en:GIRO.en[0]}));
  $(".tetto-giro .next",tetto).setAttribute("aria-label",testoN("pad.succ",{it:GIRO.it[1],en:GIRO.en[1]}));
  if(state.cat) insegnaTetto(state.cat,false);
}
function vai(){}
/* il tendone cambia colore come una tenda che scorre: da verde Mercatale al colore del padiglione, e ritorno */
function scorre(dove,colore){
  if(RM || !dove || !dove.animate) return;
  var eco = document.createElement("div"); eco.className = "tetto-tenda eco"; eco.setAttribute("aria-hidden","true"); eco.style.setProperty("--c",colore);
  dove.parentNode.insertBefore(eco,dove.nextSibling);
  var a = eco.animate([{clipPath:"inset(0 0 -34px 0)"},{clipPath:"inset(0 0 -34px 100%)"}],{duration:620,easing:"cubic-bezier(.6,0,.2,1)"});
  a.onfinish = a.oncancel = function(){ eco.remove(); };
}

/* ------------------------------------------------------------------ */
/* 2. Dentro il padiglione                                             */
/* ------------------------------------------------------------------ */
var dentro = "", tenda = $(".tetto-tenda",tetto), insegna = $(".tetto-insegna",tetto);
function insegnaTetto(k,dondola){
  tetto.style.setProperty("--c",CATS[k].c);
  insegna.innerHTML = icon(k,26)+'<span><b>'+esc(catName(k))+'</b><small>'+t("pav.n",exOf(k).length)+'</small></span>';
  if(dondola && !RM){ insegna.classList.remove("dondola"); void insegna.offsetWidth; insegna.classList.add("dondola"); }
}
function docRect(el){ var r = el.getBoundingClientRect(); return {x:r.left+window.scrollX,y:r.top+window.scrollY,w:r.width,h:r.height}; }
function portaInVista(){
  var y = wrap.getBoundingClientRect().top + window.scrollY - 78;
  if(Math.abs(window.scrollY-y)>40) window.scrollTo({top:y,behavior:RM?"auto":"smooth"});
}
/* allinea la vista allo stato dei filtri: chiamata dopo ogni apply() */
function allinea(anima){
  var k = state.cat || "";
  if(k===dentro) return;
  var prima = dentro; dentro = k;
  if(k && !prima){                               /* entra: il tendone del bancone prende il colore del padiglione e gli fa da tetto */
    var viene = anima && !corso.hidden, fuoco = corso.contains(document.activeElement);
    insegnaTetto(k,true);
    corso.hidden = true; tetto.hidden = false;
    if(viene){
      scorre(tenda,"var(--bottle)");
      if(!RM && tenda.animate) tetto.querySelector(".tetto-sotto").animate([{opacity:0,transform:"translateY(-10px)"},{opacity:1,transform:"none"}],{duration:420,delay:200,easing:"ease-out",fill:"backwards"});
    }
    if(fuoco) $(".tetto-indietro",tetto).focus({preventScroll:true});
  } else if(!k && prima){                        /* esce: si torna al bancone, sulla cassetta da cui si viene */
    var era = tetto.contains(document.activeElement), j = KEYS.indexOf(prima);
    tetto.hidden = true; corso.hidden = false;
    if(anima && CATS[prima]) scorre($(".bancone-tenda",corso),CATS[prima].c);
    if(era && banchi[j]) banchi[j].focus({preventScroll:true});
  } else if(k){                                  /* cambia padiglione restando dentro */
    insegnaTetto(k,true);
    if(tenda.animate && !RM) tenda.animate([{transform:"scaleY(.82)"},{transform:"none"}],{duration:520,easing:"cubic-bezier(.3,1.6,.5,1)"});
  }
}
function scegli(k){
  state.cat = k;
  if(k && typeof track==="function") track("padiglione",{categoria:k});
  fillSelects(); apply();
}
function entra(k){ if(state.cat===k) return; scegli(k); portaInVista(); }
$(".tetto-indietro",tetto).onclick = function(){ scegli(""); var y = wrap.getBoundingClientRect().top + window.scrollY - 78; if(window.scrollY>y+40) window.scrollTo({top:y,behavior:RM?"auto":"smooth"}); };
$(".tetto-giro .prev",tetto).onclick = function(){ var i = KEYS.indexOf(state.cat); scegli(KEYS[(i-1+N)%N]); };
$(".tetto-giro .next",tetto).onclick = function(){ var i = KEYS.indexOf(state.cat); scegli(KEYS[(i+1)%N]); };

/* aggancio alle funzioni del sito */
var _apply = window.apply, _renderPavs = window.renderPavs;
var primoGiro = true;
window.apply = function(){
  var r = _apply.apply(this,arguments);
  try{ allinea(!primoGiro); }catch(err){}
  try{ if(window.Mappa3D && Mappa3D.vivo) Mappa3D.vivo.allinea(); }catch(err){}
  return r;
};
window.renderPavs = function(){
  var r = _renderPavs.apply(this,arguments);
  try{ monta(); }catch(err){}
  return r;
};
monta();
allinea(false);
primoGiro = false;
if(RM) corso.classList.remove("prima");

/* ------------------------------------------------------------------ */
/* 3. La card diventa la scheda                                        */
/* ------------------------------------------------------------------ */
var puoVT = typeof document.startViewTransition==="function" && !RM;
var _open = window.openStand, _close = window.closeStand;
function inVista(el){ var r = el.getBoundingClientRect(); return r.bottom>60 && r.top<window.innerHeight-20 && r.right>20 && r.left<window.innerWidth-20 && r.width>0; }
function cardDi(id){ try{ return document.querySelector('.vcard[data-id="'+id+'"]'); }catch(err){ return null; } }
function cascata(){
  var m = document.getElementById("modal"); if(!m) return;
  var a = m.querySelectorAll(".m-body>div:first-child>*"); for(var i=0;i<a.length;i++) a[i].style.setProperty("--k",Math.min(i,8));
  var l = m.querySelectorAll(".prods li"); for(var j=0;j<l.length;j++) l[j].style.setProperty("--k",Math.min(j,10));
  m.classList.remove("entra"); void m.offsetWidth; m.classList.add("entra");
  setTimeout(function(){ m.classList.remove("entra"); },1600);
}
window.openStand = function(id,mode){
  var sc = document.getElementById("scrim"), m = document.getElementById("modal");
  var aperta = sc && sc.classList.contains("open");
  var card = !aperta && !mode ? cardDi(id) : null;
  if(!puoVT || !card || !inVista(card) || card.classList.contains("flipped")){
    var r0 = _open.apply(this,arguments); if(!aperta && !RM) cascata(); return r0;
  }
  var self = this, args = arguments;
  card.style.viewTransitionName = "mk-scheda";
  var vt = document.startViewTransition(function(){
    card.style.viewTransitionName = "";
    _open.apply(self,args);
    m.classList.remove("reveal"); m.classList.add("senza-sipario");
    m.style.viewTransitionName = "mk-scheda";
    cascata();
  });
  vt.finished.then(fine,fine);
  function fine(){ m.style.viewTransitionName = ""; }
};
window.closeStand = function(){
  var m = document.getElementById("modal"), id = typeof openId!=="undefined" ? openId : null;
  var card = id ? cardDi(id) : null;
  if(!puoVT || !card || !m){ if(m) m.classList.remove("senza-sipario"); return _close.apply(this,arguments); }
  var self = this, args = arguments;
  /* la card è sotto la scheda: per sapere se è in vista guardiamo la sua posizione reale */
  if(!inVista(card)){ m.classList.remove("senza-sipario"); return _close.apply(this,arguments); }
  m.style.viewTransitionName = "mk-scheda";
  var vt = document.startViewTransition(function(){
    m.style.viewTransitionName = ""; m.classList.remove("senza-sipario");
    _close.apply(self,args);
    card.style.viewTransitionName = "mk-scheda";
  });
  vt.finished.then(fine,fine);
  function fine(){ card.style.viewTransitionName = ""; }
};

/* ------------------------------------------------------------------ */
/* 4. Italia in rilievo: si carica solo quando la mappa si avvicina    */
/* ------------------------------------------------------------------ */
function webglOk(){ try{ var c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl"))); }catch(err){ return false; } }
var mapcol = $(".mapcol");
function caricaMappa(){
  if(caricaMappa.fatto || !mapcol || !webglOk()) return; caricaMappa.fatto = true;
  var s = document.createElement("script"); s.src = "mappa3d.js?v=20261226b"; s.async = true;
  s.onload = function(){ try{ if(window.Mappa3D) Mappa3D.avvia(mapcol); }catch(err){ mapcol.classList.remove("m3-on"); } };
  document.head.appendChild(s);
}
if(mapcol){
  if("IntersectionObserver" in window){
    var iom = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ caricaMappa(); iom.disconnect(); } }); },{rootMargin:"700px 0px"});
    iom.observe(mapcol);
  } else caricaMappa();
}
window.Fiera = {vai:vai,scegli:scegli};
})();
