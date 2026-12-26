/* Mercatale · Le luci della fiera
   Un portale di luminarie disegnato lampadina per lampadina su un canvas 2D: niente librerie, niente immagini.
   - si accende una volta, quando la pagina si apre, poi resta quasi fermo
   - il rosone al centro ridisegna quello che la ricerca ha capito: un prodotto o una regione
   - Insegna: una scritta a lampadine, per il nome del produttore
   Con "riduci movimento" attivo le luci sono accese e ferme. */
(function(){
"use strict";
var RM0 = window.matchMedia("(prefers-reduced-motion: reduce)").matches, RM = RM0;   /* RM vale anche quando chi guarda ferma le luci con il suo pulsante */
var PI = Math.PI, TAU = PI*2;
var clamp = function(v,a,b){ return v<a?a:v>b?b:v; };
var ease = function(t){ return t<.5 ? 4*t*t*t : 1-Math.pow(-2*t+2,3)/2; };

var TINTE = { bianco:[255,233,184], oro:[255,186,64], menta:[61,255,176],
  vino:[255,98,130], olio:[202,228,98], pasta:[255,208,100], formaggi:[134,198,255], salumi:[255,144,114],
  dolci:[230,158,255], conserve:[255,154,88], liquori:[114,230,218], misti:[240,218,134], caffe:[226,176,132] };

/* una lampadina: un disco sfumato, preparato una volta per colore */
var pronte = {};
function lampada(nome){
  if(pronte[nome]) return pronte[nome];
  var c = TINTE[nome] || TINTE.bianco, S = 64, cv = document.createElement("canvas"); cv.width = cv.height = S;
  var x = cv.getContext("2d"), g = x.createRadialGradient(S/2,S/2,0,S/2,S/2,S/2), rgb = c[0]+","+c[1]+","+c[2];
  g.addColorStop(0,"rgba(255,255,255,1)"); g.addColorStop(.09,"rgba(255,255,255,.96)"); g.addColorStop(.2,"rgba("+rgb+",.9)");
  g.addColorStop(.4,"rgba("+rgb+",.2)"); g.addColorStop(.7,"rgba("+rgb+",.05)"); g.addColorStop(1,"rgba("+rgb+",0)");
  x.fillStyle = g; x.fillRect(0,0,S,S);
  return pronte[nome] = cv;
}

/* ------------------------------------------------------------------ */
/* figure: i prodotti, disegnati a filo come nelle luminarie (riquadro 100 x 100) */
/* ------------------------------------------------------------------ */
var FIGURE = {
  vino:["M33 6h12v20c0 7 9 9 9 22v39a5 5 0 0 1-5 5H29a5 5 0 0 1-5-5V48c0-13 9-15 9-22z","M24 58h30M24 76h30",
        "M62 40h26c0 16-5 26-13 26s-13-10-13-26z","M75 66v22M65 90h20"],
  olio:["M10 92Q46 76 90 10","M28 82Q9 76 9 53Q28 61 28 82z","M50 63Q31 57 31 34Q50 42 50 63z","M73 38Q56 32 58 9Q75 17 73 38z",
        "M62 52Q80 47 91 61Q75 68 62 52z","M45 75a8.500 8.500 0 1 0 .1 0z","M70 70a7 7 0 1 0 .1 0z"],
  pasta:["M50 41L15 18l6 13-9 10 8 9-8 9 9 10-6 13 35-23z","M50 41l35-23-6 13 9 10-8 9 8 9-9 10 6 13-35-23z","M45 44v12M55 44v12"],
  formaggi:["M8 80V58L68 20q24 8 24 32v28z","M8 58h84","M31 69a5 5 0 1 0 .1 0zM58 66a6.500 6.500 0 1 0 .1 0zM79 70a4 4 0 1 0 .1 0zM66 38a5 5 0 1 0 .1 0z"],
  salumi:["M30 22l34 20a15 15 0 0 1-15 26L15 48a15 15 0 0 1 15-26z","M15 26l-7-8M72 62l8 6","M40 28L25 54M56 37L41 63",
          "M79 72a11 11 0 1 0 .1 0z","M76 80a1.500 1.500 0 1 0 .1 0zM83 85a1.500 1.500 0 1 0 .1 0zM77 88a1.500 1.500 0 1 0 .1 0z"],
  dolci:["M22 48C16 16 84 16 78 48","M22 48l5 42h46l5-42z","M36 50l2 40M50 50v40M64 50l-2 40",
         "M39 33a2.500 2.500 0 1 0 .1 0zM57 28a2.500 2.500 0 1 0 .1 0zM65 38a2.500 2.500 0 1 0 .1 0zM47 40a2.500 2.500 0 1 0 .1 0z"],
  conserve:["M28 8h44v13H28z","M31 21C20 29 20 34 20 42v40a9 9 0 0 0 9 9h42a9 9 0 0 0 9-9V42c0-8 0-13-11-21","M32 48h36v24H32z"],
  liquori:["M38 6h12v18l14 15v46a6 6 0 0 1-6 6H30a6 6 0 0 1-6-6V39l14-15z","M24 56h40M24 75h40","M72 60h19l-3 30H75z"],
  misti:["M24 46C24 6 76 6 76 46","M11 46h78v9H11z","M16 55l8 36h52l8-36","M36 55l4 36M50 55v36M64 55l-4 36","M19 70h62"],
  caffe:["M16 38h52v22a22 22 0 0 1-22 22h-8a22 22 0 0 1-22-22z","M68 44h6a10 10 0 0 1 0 20h-7","M34 10c-5 7 5 10 0 18M50 10c-5 7 5 10 0 18","M10 90h64"]
};
var svgNS = "http://www.w3.org/2000/svg", banco = null, giaFatti = {};
function campiona(nome,n){
  var k = nome+"|"+n; if(giaFatti[k]) return giaFatti[k];
  if(!banco){ banco = document.createElementNS(svgNS,"svg"); banco.setAttribute("width","0"); banco.setAttribute("height","0"); banco.setAttribute("aria-hidden","true"); banco.style.position = "absolute"; document.body.appendChild(banco); }
  var tratti = FIGURE[nome].map(function(d){ var p = document.createElementNS(svgNS,"path"); p.setAttribute("d",d); banco.appendChild(p); return p; });
  var lung = tratti.map(function(p){ return p.getTotalLength(); }), tot = lung.reduce(function(a,b){ return a+b; },0), out = [];
  /* a ogni tratto le lampadine che gli spettano, almeno due */
  var quote = lung.map(function(l){ return Math.max(2,Math.round(n*l/tot)); }), somma = quote.reduce(function(a,b){ return a+b; },0);
  while(somma!==n){ var i = quote.indexOf(Math.max.apply(null,quote)); quote[i] += somma>n?-1:1; somma += somma>n?-1:1; }
  tratti.forEach(function(p,j){ var q = quote[j], chiuso = /z\s*$/i.test(FIGURE[nome][j]) && !/z.*M/i.test(FIGURE[nome][j]);
    for(var i=0;i<q;i++){ var pt = p.getPointAtLength(lung[j]*(chiuso ? i/q : (q===1?.5:i/(q-1)))); out.push([pt.x/100-.5, pt.y/100-.5]); }
    p.remove(); });
  return giaFatti[k] = out;
}
/* il profilo di una regione, preso dalla mappa del sito */
function profilo(nome,n){
  var k = "reg:"+nome+"|"+n; if(giaFatti[k]) return giaFatti[k];
  if(typeof REGIONS==="undefined") return null;
  var f = REGIONS.features.filter(function(x){ return x.properties.reg_name.split("/")[0]===nome; })[0]; if(!f) return null;
  var poli = f.geometry.type==="Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates, k0 = Math.cos(42*PI/180);
  var anelli = poli.map(function(p){ return p[0].map(function(c){ return [c[0]*k0,-c[1]]; }); });
  var lunga = function(a){ var s = 0; for(var i=1;i<a.length;i++) s += Math.hypot(a[i][0]-a[i-1][0],a[i][1]-a[i-1][1]); return s; };
  anelli.sort(function(a,b){ return lunga(b)-lunga(a); });
  var tot = lunga(anelli[0]); anelli = anelli.filter(function(a,i){ return i===0 || lunga(a)>tot*.16; }).slice(0,3);
  var xs = [], ys = []; anelli.forEach(function(a){ a.forEach(function(p){ xs.push(p[0]); ys.push(p[1]); }); });
  var x0 = Math.min.apply(null,xs), x1 = Math.max.apply(null,xs), y0 = Math.min.apply(null,ys), y1 = Math.max.apply(null,ys), sc = 1/Math.max(x1-x0,y1-y0);
  var lun = anelli.map(lunga), somma = lun.reduce(function(a,b){ return a+b; },0), out = [];
  anelli.forEach(function(a,j){ var q = j===anelli.length-1 ? n-out.length : Math.max(6,Math.round(n*lun[j]/somma)), passo = lun[j]/q, fatto = 0, prox = 0;
    for(var i=1;i<a.length && q>0;i++){ var d = Math.hypot(a[i][0]-a[i-1][0],a[i][1]-a[i-1][1]);
      while(prox<=fatto+d && q>0){ var t = d ? (prox-fatto)/d : 0; out.push([((a[i-1][0]+(a[i][0]-a[i-1][0])*t)-(x0+x1)/2)*sc, ((a[i-1][1]+(a[i][1]-a[i-1][1])*t)-(y0+y1)/2)*sc]); prox += passo; q--; }
      fatto += d; } });
  while(out.length<n) out.push(out[out.length-1]);
  return giaFatti[k] = out.slice(0,n);
}

/* ------------------------------------------------------------------ */
/* il portale                                                           */
/* ------------------------------------------------------------------ */
function Portale(canvas){
  var ctx = canvas.getContext("2d"), W = 0, H = 0, dpr = 1, L = [], rosa = [], cen = [0,0], rr = 48, passo = 7.6, grana = 17;
  var t0 = performance.now(), acceso = RM ? 2 : -0.1, partito = RM, onde = [], morph = null, segnoOra = null, fioco = 1, fiocoA = 1;
  var inVista = true, raf = 0, ultimo = 0, misura = {};

  function punto(x,y,col,o,g,s){ var b = {x:x,y:y,hx:x,hy:y,sx:x,sy:y,tx:x,ty:y,c:col,c0:col,c2:col,k:0,o:o,g:g||0,s:s||1,f:Math.random()*TAU,w:.5+Math.random()*.9,r:0}; L.push(b); return b; }
  function arco(cx,cy,r,a0,a1,col,o0,o1,s,salta){ var n = Math.max(2,Math.round(Math.abs(a1-a0)*r/passo)); for(var i=0;i<=n-(salta?1:0);i++){ var t = i/n, a = a0+(a1-a0)*t; punto(cx+Math.cos(a)*r,cy+Math.sin(a)*r,col,o0+(o1-o0)*t,0,s); } }
  function cerchio(cx,cy,r,col,o,g,s,n){ n = n||Math.max(5,Math.round(TAU*r/passo)); for(var i=0;i<n;i++){ var a = i/n*TAU-PI/2; punto(cx+Math.cos(a)*r,cy+Math.sin(a)*r,col,o,g,s); } }
  function linea(x0,y0,x1,y1,col,o0,o1,s){ var n = Math.max(1,Math.round(Math.hypot(x1-x0,y1-y0)/passo)); for(var i=0;i<=n;i++){ var t = i/n; punto(x0+(x1-x0)*t,y0+(y1-y0)*t,col,o0+(o1-o0)*t,0,s); } }

  function costruisci(){
    L.length = 0; rosa.length = 0;
    var largo = W>=760, s = sonda(), R = s ? s.R : (largo ? Math.min(252,W/2-60) : Math.min(W/2-8,206));
    passo = largo ? 8.800 : 7.600; grana = largo ? 20 : 17;
    var cx = W/2, cima = s ? s.su : (largo ? 50 : 36), cy = cima+R, yb = H-10, fondo = H+1900;
    /* colonne, dal piede in su: continuano sotto, perché la sezione cresce quando arrivano i risultati */
    var ord = function(y){ return clamp(.4*(yb-y)/(yb-cy),0,.4); };
    [-1,1].forEach(function(sg){
      for(var y=cy+passo;y<fondo;y+=passo){ punto(cx+sg*R,y,"bianco",ord(y),0,1); punto(cx+sg*(R-11),y+passo*.5,"bianco",ord(y)+.01,0,.78); }
      for(y=cy+34;y<fondo;y+=38) punto(cx+sg*(R-5.500),y,"menta",ord(y),0,.85);
      linea(cx+sg*(R+7),cy+2,cx+sg*(R-18),cy+2,"oro",.4,.43,.95);
    });
    /* archi, dai fianchi alla chiave */
    [[R,1],[R-10.500,.8]].forEach(function(q){ arco(cx,cy,q[0],PI,PI*1.500,"bianco",.43,.68,q[1],false); arco(cx,cy,q[0],TAU,PI*1.500,"bianco",.43,.68,q[1],true); });
    var rc = largo ? 12.500 : 10.400, Rm = R-27.500, N = Math.round(PI*Rm/(rc*2+5.500)); if(N%2===0) N++;
    for(var i=0;i<N;i++){ var a = PI+PI*(i+.5)/N, lato = Math.abs(i-(N-1)/2)/((N-1)/2); cerchio(cx+Math.cos(a)*Rm,cy+Math.sin(a)*Rm,rc,i%2?"menta":"oro",.72-.14*lato,0,.82,9); }
    var Ri = R-45; arco(cx,cy,Ri,PI,PI*1.500,"bianco",.5,.74,.7,false); arco(cx,cy,Ri,TAU,PI*1.500,"bianco",.5,.74,.7,true);
    /* rosone: sboccia dal centro */
    rr = Math.min(largo ? 64 : 48,Ri*.33); cen = [cx,cy-Ri*.54];
    var X = cen[0], Y = cen[1], prima = L.length;
    punto(X,Y,"bianco",.8,1,1.500);
    cerchio(X,Y,rr*.21,"menta",.83,1,.9,9);
    for(var p=0;p<8;p++){ var th = p/8*TAU-PI/2, dx = Math.cos(th), dy = Math.sin(th), r1 = rr*.33, r2 = rr*.86, hw = rr*.165;
      for(var u=1;u<=7;u++){ var t = u/7, r = r1+(r2-r1)*t, w = hw*Math.pow(Math.sin(PI*Math.min(t,.999)),.75);
        if(u===7){ punto(X+dx*r,Y+dy*r,"oro",.84+.12*t,1,.95); break; }
        punto(X+dx*r-dy*w,Y+dy*r+dx*w,"oro",.84+.12*t,1,.9); punto(X+dx*r+dy*w,Y+dy*r-dx*w,"oro",.84+.12*t,1,.9); }
      var tm = th+PI/8; punto(X+Math.cos(tm)*rr*.66,Y+Math.sin(tm)*rr*.66,"menta",.92,1,.9); }
    cerchio(X,Y,rr,"bianco",.97,1,.95);
    for(var j=prima;j<L.length;j++) rosa.push(L[j]);
    rosa.sort(function(a,b){ return Math.atan2(a.hy-Y,a.hx-X)-Math.atan2(b.hy-Y,b.hx-X) || Math.hypot(a.hx-X,a.hy-Y)-Math.hypot(b.hx-X,b.hy-Y); });
    /* stelle ai lati del rosone, puntale in cima */
    [-1,1].forEach(function(sg){ var sx = cx+sg*Ri*.72, sy = cy-Ri*.3; punto(sx,sy,"menta",.9,0,1.100); [[7,0],[-7,0],[0,7],[0,-7]].forEach(function(d){ punto(sx+d[0],sy+d[1],"menta",.92,0,.7); }); });
    cerchio(cx,cima-13,9,"oro",1.02,0,.85,8); punto(cx,cima-13,"bianco",1.05,0,1.300); punto(cx,cima-29,"bianco",1.08,0,1.200);
    /* su schermo largo: due festoni per lato, come sopra una strada */
    if(largo){ [-1,1].forEach(function(sg){ var xa = cx+sg*(R+8), ya = cy-R*.3;
      [[xa, ya, cx+sg*(R+8+(W/2-R)*.5), ya-30, 46],[cx+sg*(R+8+(W/2-R)*.5), ya-30, cx+sg*(W/2+10), ya-70, 40]].forEach(function(f,q){
        var n = Math.round(Math.hypot(f[2]-f[0],f[3]-f[1])/11); for(var i=1;i<n;i++){ var t = i/n; punto(f[0]+(f[2]-f[0])*t, f[1]+(f[3]-f[1])*t+f[4]*4*t*(1-t), i%3?"bianco":"oro", .5+.2*q+.15*t, 0, .8); } }); }); }
    misura = {R:R,cy:cy,cx:cx,cima:cima,rosoneY:Y,rr:rr};
    if(segnoOra) applica(segnoOra,true);
  }

  function applica(s,subito){
    var n = rosa.length, pts = s.tipo==="reg" ? profilo(s.chiave,n) : (FIGURE[s.chiave] ? campiona(s.chiave,n) : null);
    if(!pts) return riposo();
    var lato = rr*2.050, X = cen[0], Y = cen[1];
    var ord = pts.map(function(p,i){ return i; }).sort(function(a,b){ return Math.atan2(pts[a][1],pts[a][0])-Math.atan2(pts[b][1],pts[b][0]) || Math.hypot(pts[a][0],pts[a][1])-Math.hypot(pts[b][0],pts[b][1]); });
    rosa.forEach(function(b,i){ var p = pts[ord[i]]; b.sx = b.x; b.sy = b.y; b.tx = X+p[0]*lato; b.ty = Y+p[1]*lato; b.c0 = b.k>.5 ? b.c2 : b.c; b.c2 = s.tipo==="reg" ? "menta" : s.chiave; b.r = i/n; });
    parti(subito);
  }
  function riposo(subito){
    if(!segnoOra && !morph) return; segnoOra = null;
    rosa.forEach(function(b,i){ b.sx = b.x; b.sy = b.y; b.tx = b.hx; b.ty = b.hy; b.c0 = b.k>.5 ? b.c2 : b.c; b.c2 = b.c; b.r = i/rosa.length; });
    parti(subito);
  }
  function parti(subito){
    if(RM || subito || !partito){ rosa.forEach(function(b){ b.x = b.tx; b.y = b.ty; b.k = 1; }); morph = null; disegna(performance.now()); return; }
    morph = {t:performance.now(),d:950}; rosa.forEach(function(b){ b.k = 0; }); vai();
  }

  function disegna(ora){
    var t = (ora-t0)/1000; ultimo = ora;
    ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,W,H); ctx.globalCompositeOperation = "lighter";
    fiocoA += (fioco-fiocoA)*.12;
    var m = morph ? (ora-morph.t)/morph.d : 2, X = cen[0], Y = cen[1];
    for(var i=0;i<L.length;i++){ var b = L[i];
      if(morph && b.g){ var e = ease(clamp(m*1.350-b.r*.35,0,1)), giro = Math.sin(PI*e)*.85, dx = b.sx-X, dy = b.sy-Y, co = Math.cos(giro), si = Math.sin(giro);
        var ax = X+dx*co-dy*si, ay = Y+dx*si+dy*co;                 /* la partenza ruota attorno al centro mentre scivola verso l'arrivo */
        b.x = ax+(b.tx-ax)*e; b.y = ay+(b.ty-ay)*e; b.k = e; }
      if(b.y>H+4) continue;
      var on = clamp((acceso-b.o)/.05,0,1), lum = .09+.91*on;
      if(on>0){ lum *= .86+.14*Math.sin(t*b.w+b.f); var dt = acceso-b.o; if(dt<.14) lum += (1-dt/.14)*.7; }
      for(var q=0;q<onde.length;q++){ var w = onde[q], d = (Math.hypot(b.x-w.x,b.y-w.y)-w.v*(t-w.t))/w.l; lum += w.g*Math.exp(-d*d); }
      lum *= b.g ? 1 : fiocoA; if(lum<.02) continue;
      var sz = grana*b.s*(1+Math.max(0,lum-1)*.35), al = lum>1?1:lum;
      if(b.g && b.c0!==b.c2 && b.k<1){ if(b.k<.98){ ctx.globalAlpha = al*(1-b.k); ctx.drawImage(lampada(b.c0),b.x-sz/2,b.y-sz/2,sz,sz); } ctx.globalAlpha = al*b.k; ctx.drawImage(lampada(b.c2),b.x-sz/2,b.y-sz/2,sz,sz); }
      else { ctx.globalAlpha = al; ctx.drawImage(lampada(b.g ? b.c2 : b.c),b.x-sz/2,b.y-sz/2,sz,sz); }
    }
    ctx.globalAlpha = 1;
    if(morph && m>=1.050){ rosa.forEach(function(b){ b.x = b.tx; b.y = b.ty; b.k = 1; }); morph = null; }
    onde = onde.filter(function(w){ return (t-w.t)*w.v < Math.max(W,H)*1.500+w.l*3; });
  }
  function giro(ora){
    raf = 0; if(!inVista || document.hidden) return;
    var vivo = morph || onde.length || (partito && acceso<1.300) || Math.abs(fioco-fiocoA)>.01;
    if(partito && acceso<1.300) acceso = Math.min(1.300,-0.1+1.400*(1-Math.pow(1-clamp((ora-partito)/2300,0,1),2.200)));
    if(vivo || ora-ultimo>70) disegna(ora);                        /* da ferme le luci respirano piano: una quindicina di quadri al secondo */
    if(!RM) raf = requestAnimationFrame(giro);
  }
  function vai(){ if(!raf && !RM) raf = requestAnimationFrame(giro); else if(RM) disegna(performance.now()); }

  /* le misure del portale le decide il foglio di stile (anche in base all'altezza della finestra): qui si leggono */
  function sonda(){ var e = canvas.parentNode && canvas.parentNode.querySelector(".sonda"); if(!e) return null; var q = e.getBoundingClientRect(); return q.width>40 ? {R:q.width,su:q.height} : null; }
  var presa = "";
  function misuraTela(){
    var r = canvas.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height); if(!w || !h) return;
    var nd = Math.min(window.devicePixelRatio||1,2), s = sonda(), ora = s ? s.R.toFixed(1)+"|"+s.su.toFixed(1) : "";
    if(w===W && nd===dpr && h===H && ora===presa) return;
    var rifare = w!==W || nd!==dpr || !L.length || ora!==presa; presa = ora; W = w; H = h; dpr = nd; canvas.width = Math.round(w*dpr); canvas.height = Math.round(h*dpr);
    if(rifare) costruisci();
    disegna(performance.now()); vai();
  }
  if("ResizeObserver" in window) new ResizeObserver(misuraTela).observe(canvas);
  addEventListener("resize",misuraTela);
  if("IntersectionObserver" in window) new IntersectionObserver(function(es){ inVista = es[0].isIntersecting; if(inVista) vai(); },{rootMargin:"80px"}).observe(canvas);
  document.addEventListener("visibilitychange",function(){ if(!document.hidden) vai(); });
  misuraTela();

  return {
    accendi:function(){ if(partito) return; partito = performance.now(); vai(); },
    /* ridisegna il rosone; risponde true se le luci si stanno muovendo adesso */
    segno:function(tipo,chiave){ if(segnoOra && segnoOra.tipo===tipo && segnoOra.chiave===chiave) return false; if(tipo==="cat" && !FIGURE[chiave]){ riposo(); return false; } segnoOra = {tipo:tipo,chiave:chiave}; applica(segnoOra); this.onda(cen[0],cen[1],.5); return !RM && !!partito; },
    riposo:function(){ riposo(); },
    onda:function(x,y,g,v){ if(RM) return; onde.push({x:x==null?cen[0]:x,y:y==null?cen[1]:y,t:(performance.now()-t0)/1000,v:v||520,l:46,g:g||.6}); vai(); },
    festa:function(){ if(RM) return; var t = (performance.now()-t0)/1000; for(var i=0;i<4;i++) onde.push({x:W/2,y:H,t:t+i*.28,v:640,l:60,g:.8}); vai(); },
    fioco:function(v){ fioco = v; vai(); },
    /* dopo ferma(): con le luci ferme tutto va subito al suo posto (acceso, senza onde, figura finita) */
    ridisegna:function(){ if(RM){ if(raf){ cancelAnimationFrame(raf); raf = 0; } acceso = 2; if(!partito) partito = performance.now(); onde = []; if(morph){ rosa.forEach(function(b){ b.x = b.tx; b.y = b.ty; b.k = 1; }); morph = null; } fiocoA = fioco; disegna(performance.now()); } else vai(); },
    get misura(){ return misura; }
  };
}

/* ------------------------------------------------------------------ */
/* l'insegna: lettere a lampadine, 5 x 7                                */
/* ------------------------------------------------------------------ */
var G = {
 A:".###.#...##...#######...##...##...#", B:"####.#...##...#####.#...##...#####.", C:".###.#...##....#....#....#...#.###.",
 D:"###..#..#.#...##...##...##..#.###..", E:"######....#....####.#....#....#####", F:"######....#....####.#....#....#....",
 G:".###.#...##....#.####...##...#.####", H:"#...##...##...#######...##...##...#", I:"###.#..#..#..#..#.###",
 J:"..###...#....#....#....#.#..#..##..", K:"#...##..#.#.#..##...#.#..#..#.#...#", L:"#....#....#....#....#....#....#####",
 M:"#...###.###.#.##.#.##...##...##...#", N:"#...##...###..##.#.##..###...##...#", O:".###.#...##...##...##...##...#.###.",
 P:"####.#...##...#####.#....#....#....", Q:".###.#...##...##...##.#.##..#..##.#", R:"####.#...##...#####.#.#..#..#.#...#",
 S:".#####....#.....###.....#....#####.", T:"#####..#....#....#....#....#....#..", U:"#...##...##...##...##...##...#.###.",
 V:"#...##...##...##...##...#.#.#...#..", W:"#...##...##...##.#.##.#.##.#.#.#.#.", X:"#...##...#.#.#...#...#.#.#...##...#",
 Y:"#...##...##...#.#.#...#....#....#..", Z:"#####....#...#...#...#...#....#####",
 "0":".###.#...##..###.#.###..##...#.###.", "1":".#.##..#..#..#..#.###", "2":".###.#...#....#...#...#...#...#####",
 "3":"#####...#...#.....#.....##...#.###.", "4":"...#...##..#.#.#..#.#####...#....#.", "5":"######....####.....#....##...#.###.",
 "6":"..##..#...#....####.#...##...#.###.", "7":"#####....#...#...#...#....#....#...", "8":".###.#...##...#.###.#...##...#.###.",
 "9":".###.#...##...#.####....#...#..##..", "&":".##..#..#.#.#...#...#.#.##..#..##.#", "'":"##.....", ".":"......#", ",":"..........#.#.",
 "-":".........###.........", "!":"#####.#", "?":".###.#...#....#...#...#.........#..", "/":"....#....#...#...#...#...#....#....",
 "+":".......#....#..#####..#....#.......", ":":".#...#.", " ":"......."
};
var GL = {};   /* larghezza di ogni lettera: 35 punti = 5 colonne, 21 = 3, 14 = 2, 7 = 1 */
Object.keys(G).forEach(function(k){ GL[k] = G[k].length/7; });
G[" "] = "..............";  GL[" "] = 2;
function pulisciTesto(s){
  return String(s||"").toUpperCase().normalize("NFD").replace(/([AEIOU])[\u0300\u0301]/g,"$1'").replace(/[\u0300-\u036f]/g,"").replace(/[’`´]/g,"'").replace(/[^A-Z0-9&'.,\-!?\/+: ]/g," ").replace(/\s+/g," ").trim();
}
function largParola(w){ var n = 0; for(var i=0;i<w.length;i++) n += GL[w[i]]+1; return n-1; }
/* righe di testo che stanno in "col" colonne di lampadine; null se una parola non entra */
function aCapo(testo,col,maxRighe){
  var par = testo.split(" "), righe = [], ora = "";
  for(var i=0;i<par.length;i++){ var p = par[i]; if(largParola(p)>col) return null;
    var prova = ora ? ora+" "+p : p; if(largParola(prova)<=col) ora = prova; else { righe.push(ora); ora = p; } }
  if(ora) righe.push(ora);
  return righe.length<=maxRighe ? righe : null;
}
function puntiTesto(righe){
  var out = [], larg = righe.map(largParola), W = Math.max.apply(null,larg);
  righe.forEach(function(r,j){ var x = (W-larg[j])/2;
    for(var i=0;i<r.length;i++){ var g = G[r[i]], w = GL[r[i]];
      for(var y=0;y<7;y++) for(var c=0;c<w;c++) if(g[y*w+c]==="#") out.push([x+c,j*9+y,(x+c)/W]);
      x += w+1; } });
  return {p:out,w:W,h:righe.length*9-2};
}

function Insegna(canvas){
  var ctx = canvas.getContext("2d"), W = 0, H = 0, dpr = 1, testo = "", colore = "oro", figura = "", pts = null, bordo = [], icona = [], nato = 0, inVista = false, raf = 0, ultimo = 0, passoT = 6, geo = null;
  var segnaposto = "IL TUO NOME";
  function componi(){
    var r = canvas.parentNode.getBoundingClientRect(); W = Math.round(r.width); if(!W) return;
    var t = testo || segnaposto, margine = W<520 ? 26 : 40, utile = W-margine*2, righe = null, p;
    for(p = W<520 ? 8.200 : 10.500; p>=3; p-=.2){ righe = aCapo(t,Math.floor(utile/p),3); if(righe) break; }
    if(!righe){ p = 3; righe = aCapo(t.slice(0,54),Math.floor(utile/p),4) || [t.slice(0,16)]; }
    passoT = p; pts = puntiTesto(righe);
    var alt = pts.h*p, alto = W<520 ? 74 : 92;                    /* spazio sopra, per la figura */
    H = Math.round(Math.max(W<520?236:280, alto+alt+margine*2+8));
    dpr = Math.min(window.devicePixelRatio||1,2); canvas.width = Math.round(W*dpr); canvas.height = Math.round(H*dpr); canvas.style.height = H+"px";
    /* cornice: un giro di lampadine attorno al nome */
    bordo = []; var bx0 = 9, bx1 = W-9, by0 = alto, by1 = H-9, bp = 11.500, nx = Math.round((bx1-bx0)/bp), ny = Math.round((by1-by0)/bp), i;
    for(i=0;i<nx;i++) bordo.push([bx0+(bx1-bx0)*i/nx,by0]); for(i=0;i<ny;i++) bordo.push([bx1,by0+(by1-by0)*i/ny]);
    for(i=0;i<nx;i++) bordo.push([bx1-(bx1-bx0)*i/nx,by1]); for(i=0;i<ny;i++) bordo.push([bx0,by1-(by1-by0)*i/ny]);
    var lato = alto-18; icona = figura && FIGURE[figura] ? campiona(figura,84).map(function(q){ return [W/2+q[0]*lato, 6+lato/2+q[1]*lato]; }) : [];
    geo = {x0:(W-pts.w*p)/2+p/2, y0:alto+(H-9-alto-alt)/2+p/2};
  }
  function disegna(ora){
    if(!pts) return; ultimo = ora;
    ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,W,H); ctx.globalCompositeOperation = "lighter";
    var t = ora/1000, eta = (ora-nato)/1000, vuoto = !testo, i, q, sz;
    var passoB = RM ? 0 : Math.floor(t*3.200);
    for(i=0;i<bordo.length;i++){ q = bordo[i]; var su = (i+passoB)%3===0; ctx.globalAlpha = su ? 1 : .34; sz = su ? 17 : 13; ctx.drawImage(lampada(su?"bianco":"oro"),q[0]-sz/2,q[1]-sz/2,sz,sz); }
    for(i=0;i<icona.length;i++){ q = icona[i]; ctx.globalAlpha = .9; ctx.drawImage(lampada(colore),q[0]-7,q[1]-7,14,14); }
    sz = Math.max(9,passoT*2.500);
    for(i=0;i<pts.p.length;i++){ q = pts.p[i]; var on = RM ? 1 : clamp((eta-q[2]*.32)/.1,0,1); if(on<=0) continue;
      var lum = (vuoto?.5:1)*on*(.9+.1*Math.sin(t*1.700+i)) + (on<1 ? .5 : 0);
      ctx.globalAlpha = lum>1?1:lum; ctx.drawImage(lampada(vuoto?"bianco":colore), geo.x0+q[0]*passoT-sz/2, geo.y0+q[1]*passoT-sz/2, sz, sz); }
    ctx.globalAlpha = 1;
  }
  function giro(ora){ raf = 0; if(!inVista || document.hidden) return; if(ora-ultimo>90 || ora-nato<700) disegna(ora); if(!RM) raf = requestAnimationFrame(giro); }
  function vai(){ if(RM) return disegna(performance.now()); if(!raf) raf = requestAnimationFrame(giro); }
  function rifai(){ componi(); nato = performance.now(); disegna(nato); vai(); }
  if("ResizeObserver" in window){ var lw = 0; new ResizeObserver(function(){ var w = Math.round(canvas.parentNode.getBoundingClientRect().width); if(w!==lw){ lw = w; rifai(); } }).observe(canvas.parentNode); }
  if("IntersectionObserver" in window) new IntersectionObserver(function(es){ inVista = es[0].isIntersecting; if(inVista) vai(); },{rootMargin:"60px"}).observe(canvas); else inVista = true;
  rifai();
  return { ridisegna:function(){ if(RM){ if(raf){ cancelAnimationFrame(raf); raf = 0; } disegna(performance.now()); } else vai(); }, scrivi:function(t,col,fig,vuoto){ var n = pulisciTesto(t), cambia = n!==testo || fig!==figura; if(vuoto && pulisciTesto(vuoto)!==segnaposto){ segnaposto = pulisciTesto(vuoto); cambia = true; } testo = n; if(col) colore = col; figura = fig||""; if(cambia) rifai(); else disegna(performance.now()); return testo; } };
}

/* numeri e scritte a lampadine spente, in SVG: per la carta chiara */
function cifra(testo,passo,raggio){
  var r = puntiTesto([pulisciTesto(testo)]), p = passo||6, k = raggio||p*.4;
  return '<svg viewBox="0 0 '+(r.w*p)+' '+(7*p)+'" width="'+(r.w*p)+'" height="'+(7*p)+'" aria-hidden="true">'+r.p.map(function(q){ return '<circle cx="'+(q[0]*p+p/2)+'" cy="'+(q[1]*p+p/2)+'" r="'+k+'"/>'; }).join("")+'</svg>';
}

window.LUCI = {Portale:Portale,Insegna:Insegna,cifra:cifra,TINTE:TINTE,FIGURE:FIGURE,
  /* ferma(true): luci accese e immobili, come con "riduci movimento"; ferma(false): tornano a muoversi, se il dispositivo non chiede di ridurre il movimento */
  ferma:function(v){ RM = !!v || RM0; return RM; }, get ferme(){ return RM; }, get sempreFerme(){ return RM0; }};
})();
