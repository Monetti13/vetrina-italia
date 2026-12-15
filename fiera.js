/* Mercatale · Il corso del mercato
   1. Padiglioni come banchi in 3D su un binario trascinabile, con inerzia e oggetti appesi che dondolano
   2. Il tendone del banco scelto diventa il tetto del padiglione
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

/* ------------------------------------------------------------------ */
/* 1. La fila dei banchi                                               */
/* ------------------------------------------------------------------ */
var corso = document.createElement("div");
corso.className = "corso prima";
corso.innerHTML =
  '<div class="corso-scena" id="corso-scena"><div class="corso-terra"></div><div class="corso-piano" id="corso-piano"></div></div>'+
  '<button type="button" class="corso-freccia prev" aria-label="←" tabindex="-1"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'+
  '<button type="button" class="corso-freccia next" aria-label="→" tabindex="-1"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>'+
  '<div class="corso-binario" id="corso-binario" aria-hidden="true"></div>'+
  '<p class="corso-invito" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24"><path d="M8 7l-4 5 4 5M16 7l4 5-4 5M5 12h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span></span></p>';
var tetto = document.createElement("div");
tetto.className = "tetto"; tetto.hidden = true;
tetto.innerHTML =
  '<div class="tetto-tenda"></div>'+
  '<div class="tetto-sotto">'+
    '<button type="button" class="tetto-indietro"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg><span></span></button>'+
    '<div class="tetto-insegna" aria-live="polite"></div>'+
    '<div class="tetto-giro"><button type="button" class="prev"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button type="button" class="next"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div>'+
  '</div>';
pavs.parentNode.insertBefore(corso, pavs);
pavs.parentNode.insertBefore(tetto, corso);
document.documentElement.classList.add("fiera-on");

var scena = $("#corso-scena"), piano = $("#corso-piano"), binario = $("#corso-binario");
var banchi = [], tacche = [];
/* cassette dei padiglioni (scenografia): img/scena/<padiglione>.webp, altezza in px su 640 di larghezza */
var SCENE = {}, SCENE_H = {vino:480,olio:525,pasta:521,formaggi:417,salumi:517,dolci:537,conserve:505,caffe:527,liquori:456,misti:514};
Object.keys(SCENE_H).forEach(function(k){ if(CATS[k]) SCENE[k] = "img/scena/"+k+".webp?v=1"; });

function exOf(k){ return EX.filter(function(e){ return inCat(e,k); }); }
function bancoHTML(k,i){
  var ex = exOf(k), regs = [], seen = {}, ph = [];
  ex.forEach(function(e){ var r = regLabel(e.reg); if(!seen[r]){ seen[r]=1; regs.push(r); } });
  var nome = catName(k), merce = "";
  if(SCENE[k]){
    merce = '<img class="bk-scena" src="'+SCENE[k]+'" alt="" width="640" height="'+SCENE_H[k]+'" loading="lazy" decoding="async" draggable="false" onerror="this.parentNode.classList.remove(\'ha-scena\');this.remove()">';
  }
  /* riserva: le foto vere dei produttori (si vedono solo se la cassetta non c'e' o non si carica) */
  for(var a=0; a<ex.length && ph.length<4; a++){ var pi = prodIdx(ex[a],k)[0]||0, key = "prod-"+ex[a].id+"-"+pi; if(IMG[key]) ph.push(key); }
  var cards = ph.map(function(key){ return icon(k,30)+'<img src="'+esc(IMG[key])+'" alt="" loading="lazy" decoding="async" draggable="false" onerror="this.remove()">'; });
  while(cards.length<3) cards.push(icon(k,30));
  var m = (cards.length-1)/2, R = [-9,5,-4,8], Z = [0,16,4,22];
  return '<div class="bk'+(SCENE[k]?" ha-scena":"")+'" data-k="'+k+'" style="--c:'+CATS[k].c+';--m:'+m+'">'+
    '<span class="bk-ombra"></span>'+
    '<span class="bk-fondo">'+icon(k,120)+'</span><span class="bk-fianco l"></span><span class="bk-fianco r"></span>'+
    '<span class="bk-piano"></span>'+
    cards.map(function(c,j){ return '<span class="bk-foto" style="--j:'+j+';--r:'+R[(j+i)%4]+';--z:'+Z[(j+i)%4]+'">'+c+'</span>'; }).join("")+'<span class="bk-cassa"></span>'+
    merce+
    '<span class="bk-tetto"></span><span class="bk-balza"></span>'+
    '<span class="bk-palo l"></span><span class="bk-palo r"></span>'+
    '<span class="bk-insegna'+(nome.length>13?" lungo":"")+'"><span>'+icon(k,22)+'<b>'+esc(nome)+'</b></span></span>'+
    '<span class="bk-fronte"><span class="bk-riga"><span class="bk-n'+((String(t("pav.n",ex.length)).length+tx("enter").length)>19?" lungo":"")+'">'+t("pav.n",ex.length)+'</span><span class="bk-go">'+esc(tx("enter"))+'<i>→</i></span></span>'+(regs.length?'<span class="bk-reg">'+esc(t("pav.regs")+" "+regs.join(", "))+'.</span>':"")+'</span>'+
    '<span class="bk-velo"></span>'+
    '<button type="button" class="bk-hit" data-pav="'+k+'" data-cursor="'+esc(tx("enter"))+'" aria-pressed="'+(state.cat===k)+'" aria-label="'+esc(nome+", "+t("pav.n",ex.length))+'"></button>'+
  '</div>';
}
function monta(){
  piano.innerHTML = KEYS.map(bancoHTML).join("");
  banchi = [].slice.call(piano.querySelectorAll(".bk"));
  binario.innerHTML = KEYS.map(function(k){ return '<button type="button" tabindex="-1" style="--c:'+CATS[k].c+'"></button>'; }).join("");
  tacche = [].slice.call(binario.children);
  tacche.forEach(function(b,i){ b.onclick = function(){ vai(i); }; });
  banchi.forEach(function(b,i){
    var hit = b.querySelector(".bk-hit");
    hit.addEventListener("click",function(ev){ if(mosso){ ev.preventDefault(); return; } entra(KEYS[i]); });
    hit.addEventListener("focus",function(){ if(Math.abs(i-meta)>(vis-1)/2+.01) vai(scatto(i)); });
    hit.addEventListener("keydown",function(ev){
      if(ev.key==="ArrowRight" || ev.key==="ArrowLeft"){ ev.preventDefault(); var n = clamp(i+(ev.key==="ArrowRight"?1:-1),0,N-1); banchi[n].querySelector(".bk-hit").focus({preventScroll:true}); }
    });
  });
  $(".corso-invito span",corso).textContent = tx("drag");
  $(".tetto-indietro span",tetto).textContent = t("pav.title");
  $(".tetto-indietro",tetto).setAttribute("aria-label",t("pav.title"));
  misura(); disegna(true); if(state.cat) insegnaTetto(state.cat,false);
}

/* --- geometria e fisica --- */
var S = 320, W = 0, pmin = 0, pmax = N-1, wide = false, vis = 1;
function scatto(x){ return clamp(pmin+Math.round(x-pmin),pmin,pmax); }
var p = Math.min(1,N-1), v = 0, meta = p, presa = false, mosso = false, raf = 0, last = 0, fermo = true;
var osc = KEYS.map(function(_,i){ return {a:0,w:0,k:52+((i*37)%17),c:2.5+((i*13)%7)*.16,g:4.2+((i*7)%5)*.35}; });
var incl = {x:0,y:0,tx:0,ty:0}, scorr = 0;

function misura(){
  W = scena.clientWidth || window.innerWidth;
  wide = W > 860;
  S = wide ? 326 : Math.min(318, Math.max(292, W*.80));
  vis = Math.max(1, Math.floor((W+40)/S));
  if(vis>=N){ pmin = pmax = (N-1)/2; }
  else { var h = wide ? (vis-1)/2 : 0; pmin = h; pmax = N-1-h; }
  if(!wide){ pmin = 0; pmax = N-1; vis = 1; }
  meta = scatto(meta); if(!presa && fermo){ p = meta; }
}
function disegna(tutto){
  var A = wide ? 5.5 : 15, DZ = wide ? 26 : 86, qui = Math.round(clamp(p,0,N-1));
  for(var i=0;i<N;i++){
    var d = i-p, ad = Math.abs(d), b = banchi[i]; if(!b) continue;
    if(ad>4.2 && !tutto){ if(b._v!==0){ b.style.visibility = "hidden"; b._v = 0; } continue; }
    if(b._v!==1){ b.style.visibility = ""; b._v = 1; }
    var x = d*S, z = -Math.pow(ad,1.35)*DZ, r = -clamp(d,-3,3)*A;
    b.style.transform = "translate3d("+x.toFixed(2)+"px,0,"+z.toFixed(2)+"px) rotateY("+r.toFixed(2)+"deg)";
    b.style.zIndex = String(100-Math.round(ad*10));
    var velo = wide ? clamp((ad-1.6)*.22,0,.5) : clamp((ad-.35)*.42,0,.62);
    if(Math.abs((b._velo||0)-velo)>.008 || tutto){ b.style.setProperty("--velo",velo.toFixed(3)); b._velo = velo; }
    var o = osc[i];
    if(Math.abs((b._sw||0)-o.a)>.02 || tutto){ b.style.setProperty("--sw",o.a.toFixed(2)); b._sw = o.a; }
    var on = !wide ? i===qui : true;
    if(b._on!==on){ b.classList.toggle("qui",on); b._on = on; }
    b.style.setProperty("--d",String(Math.min(6,Math.round(ad))));
  }
  for(var j=0;j<tacche.length;j++){ var q = wide ? Math.abs(j-p)<=(vis-1)/2+.3 : j===qui; if(tacche[j]._q!==q){ tacche[j].classList.toggle("qui",q); tacche[j]._q = q; } }
  piano.style.transform = "translateY("+(scorr*-10).toFixed(2)+"px) rotateX("+(incl.y*-3.2+scorr*3.4).toFixed(2)+"deg) rotateY("+(incl.x*4.2).toFixed(2)+"deg)";
  var fp = $(".corso-freccia.prev",corso), fn = $(".corso-freccia.next",corso);
  fp.disabled = meta<=pmin+.01; fn.disabled = meta>=pmax-.01;
}
function passo(now){
  raf = 0;
  var dt = Math.min(.034,(now-last)/1000) || .016; last = now;
  var mov = false;
  if(!presa){
    var a = -118*(p-meta) - 17.5*v; v += a*dt; p += v*dt;
    if(Math.abs(p-meta)<.0006 && Math.abs(v)<.004){ p = meta; v = 0; } else mov = true;
  } else { mov = true; if(now-tMove>70) v *= Math.pow(.001,dt); }
  for(var i=0;i<N;i++){
    var o = osc[i], tg = clamp(-v*o.g,-24,24);
    var acc = -o.k*(o.a-tg) - o.c*o.w; o.w += acc*dt; o.a += o.w*dt;
    if(Math.abs(o.a)>.03 || Math.abs(o.w)>.05 || Math.abs(tg)>.03) mov = true; else { o.a = 0; o.w = 0; }
  }
  var ix = incl.tx-incl.x, iy = incl.ty-incl.y;
  if(Math.abs(ix)>.002 || Math.abs(iy)>.002){ incl.x += ix*Math.min(1,dt*7); incl.y += iy*Math.min(1,dt*7); mov = true; }
  disegna(false);
  fermo = !mov;
  if(mov) avvia();
}
function avvia(){ if(!raf){ if(fermo) last = performance.now(); fermo = false; raf = requestAnimationFrame(passo); } }
function vai(i){ meta = clamp(i,pmin,pmax); if(RM){ p = meta; v = 0; disegna(false); } else avvia(); }

/* --- trascinamento --- */
var x0 = 0, y0 = 0, p0 = 0, tMove = 0, xl = 0, tl = 0, pid = null;
scena.addEventListener("pointerdown",function(e){
  if(e.button) return;
  x0 = xl = e.clientX; y0 = e.clientY; p0 = p; tl = tMove = performance.now(); pid = e.pointerId; mosso = false; presa = false;
  scena._giu = true;
});
scena.addEventListener("pointermove",function(e){
  if(!scena._giu || e.pointerId!==pid) return;
  var dx = e.clientX-x0, dy = e.clientY-y0;
  if(!presa){
    if(Math.abs(dx)<7 || Math.abs(dx)<Math.abs(dy)) return;
    presa = true; mosso = true; scena.classList.add("presa"); corso.classList.add("toccato");
    try{ scena.setPointerCapture(pid); }catch(err){}
    x0 = e.clientX; p0 = p; dx = 0;
  }
  var np = p0 - dx/S;
  if(np<pmin) np = pmin-(pmin-np)*.32; else if(np>pmax) np = pmax+(np-pmax)*.32;
  var now = performance.now(), ddt = Math.max(8,now-tl)/1000;
  var iv = -(e.clientX-xl)/S/ddt; v = v*.55 + iv*.45;
  xl = e.clientX; tl = tMove = now; p = np;
  avvia();
});
function molla(e){
  if(!scena._giu || (e && e.pointerId!==pid)) return;
  scena._giu = false; scena.classList.remove("presa");
  if(presa){
    presa = false;
    if(performance.now()-tMove>90) v = 0;
    v = clamp(v,-9,9);
    meta = scatto(p + v*.24);
    avvia();
    setTimeout(function(){ mosso = false; },60);
  }
}
/* niente "lostpointercapture": col dito il browser cattura il tocco sul banco, e quando la cattura passa alla fila
   quell'evento risale fin qui e chiuderebbe il trascinamento appena iniziato */
scena.addEventListener("pointerup",molla); scena.addEventListener("pointercancel",molla);
scena.addEventListener("dragstart",function(e){ e.preventDefault(); });
var tRuota = 0;
scena.addEventListener("wheel",function(e){
  if(Math.abs(e.deltaX)<=Math.abs(e.deltaY)) return;
  e.preventDefault(); corso.classList.add("toccato");
  meta = clamp(meta + e.deltaX/S*.9,pmin,pmax); avvia();
  clearTimeout(tRuota); tRuota = setTimeout(function(){ meta = scatto(meta); avvia(); },140);
},{passive:false});
$(".corso-freccia.prev",corso).onclick = function(){ corso.classList.add("toccato"); vai(scatto(meta-1)); };
$(".corso-freccia.next",corso).onclick = function(){ corso.classList.add("toccato"); vai(scatto(meta+1)); };
if(window.matchMedia("(hover:hover) and (pointer:fine)").matches && !RM){
  scena.addEventListener("pointermove",function(e){ var r = scena.getBoundingClientRect(); incl.tx = clamp((e.clientX-r.left)/r.width*2-1,-1,1); incl.ty = clamp((e.clientY-r.top)/r.height*2-1,-1,1); avvia(); });
  scena.addEventListener("pointerleave",function(){ incl.tx = 0; incl.ty = 0; avvia(); });
}
var tScroll = 0;
function suScroll(){
  if(tScroll || RM || corso.hidden) return;
  tScroll = requestAnimationFrame(function(){ tScroll = 0;
    var r = scena.getBoundingClientRect(), vh = window.innerHeight; if(r.bottom<-80 || r.top>vh+80) return;
    var s = clamp(((r.top+r.height/2)-vh/2)/(vh*.75),-1,1);
    if(Math.abs(s-scorr)>.004){ scorr = s; if(fermo) disegna(false); }
  });
}
window.addEventListener("scroll",suScroll,{passive:true});
window.addEventListener("resize",function(){ misura(); disegna(true); });

/* ingresso: i banchi si montano quando la fila arriva in vista */
function ingresso(){
  if(!corso.classList.contains("prima")) return;
  if(RM){ corso.classList.remove("prima"); return; }
  corso.classList.add("monta"); void corso.offsetWidth; corso.classList.remove("prima");
  setTimeout(function(){ corso.classList.remove("monta"); },2600);
  /* una piccola spinta: fa capire che la fila si muove */
  if(pmin!==pmax){ setTimeout(function(){ if(!presa && !corso.classList.contains("toccato")){ v += wide ? 1.6 : 2.6; avvia(); } },1250); }
}
if("IntersectionObserver" in window){
  var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ ingresso(); io.disconnect(); } }); },{threshold:.28});
  io.observe(scena);
} else ingresso();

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
  if(k && !prima){                               /* entra: il tendone del banco diventa il tetto */
    var i = KEYS.indexOf(k), b = banchi[i], da = null;
    if(anima && !RM && b && !corso.hidden){ var tt = b.querySelector(".bk-tetto"), bz = b.querySelector(".bk-balza"); var r1 = docRect(tt), r2 = docRect(bz);
      da = {x:Math.min(r1.x,r2.x),y:Math.min(r1.y,r2.y),w:Math.max(r1.w,r2.w),h:(r2.y+r2.h)-Math.min(r1.y,r2.y)}; }
    insegnaTetto(k,true);
    corso.hidden = true; tetto.hidden = false;
    if(da && tenda.animate){
      var a = docRect(tenda);
      var sx = da.w/a.w, sy = Math.max(.4,(da.h*.72)/a.h);
      tenda.animate([{transform:"translate("+(da.x-a.x)+"px,"+(da.y-a.y)+"px) scale("+sx+","+sy+")",borderRadius:"40px 40px 0 0"},{transform:"none",borderRadius:"14px 14px 0 0"}],
        {duration:760,easing:"cubic-bezier(.2,1.1,.3,1)"});
      tetto.querySelector(".tetto-sotto").animate([{opacity:0,transform:"translateY(-10px)"},{opacity:1,transform:"none"}],{duration:420,delay:180,easing:"ease-out",fill:"backwards"});
    }
  } else if(!k && prima){                        /* esce: si torna alla fila, centrata sul banco da cui si viene */
    tetto.hidden = true; corso.hidden = false;
    var j = KEYS.indexOf(prima); misura(); p = meta = clamp(j,pmin,pmax); v = 0;
    if(!RM){ corso.classList.add("prima"); void corso.offsetWidth; disegna(true); corso.classList.add("monta"); void corso.offsetWidth; corso.classList.remove("prima"); setTimeout(function(){ corso.classList.remove("monta"); },2200); }
    else disegna(true);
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
  var s = document.createElement("script"); s.src = "mappa3d.js?v=20261215b"; s.async = true;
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
