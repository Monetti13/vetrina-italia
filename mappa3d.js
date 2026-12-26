/* Mercatale · Italia in rilievo
   Le regioni sono estruse in WebGL (nessuna libreria): l'altezza segue il numero di produttori,
   toccando una regione la camera ci vola sopra e spuntano i segnaposto.
   Usa REGIONS, EX, CATS, state, filtered, apply, popupHtml, regLabel di index.html.
   Se il WebGL non parte resta la mappa di prima. */
(function(){
"use strict";
if(typeof REGIONS==="undefined" || typeof EX==="undefined") return;
var RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var FINE = window.matchMedia("(hover:hover) and (pointer:fine)").matches;
var PI = Math.PI, RAD = PI/180;
var clamp = function(v,a,b){ return Math.max(a,Math.min(b,v)); };
var lerp = function(a,b,t){ return a+(b-a)*t; };
var LON0 = 12.55, LAT0 = 41.9, KX = Math.cos(LAT0*RAD);
function proj(lon,lat){ return [(lon-LON0)*KX, lat-LAT0]; }

/* ---------- matrici 4x4, per colonne ---------- */
function persp(fovy,asp,n,f){ var t = 1/Math.tan(fovy/2), o = new Float32Array(16); o[0]=t/asp; o[5]=t; o[10]=(f+n)/(n-f); o[11]=-1; o[14]=2*f*n/(n-f); return o; }
function sub(a,b){ return [a[0]-b[0],a[1]-b[1],a[2]-b[2]]; }
function cross(a,b){ return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; }
function dot(a,b){ return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; }
function norm(a){ var l = Math.sqrt(dot(a,a))||1; return [a[0]/l,a[1]/l,a[2]/l]; }
function lookAt(e,c,up){ var f = norm(sub(c,e)), s = norm(cross(f,up)), u = cross(s,f), o = new Float32Array(16);
  o[0]=s[0];o[4]=s[1];o[8]=s[2]; o[1]=u[0];o[5]=u[1];o[9]=u[2]; o[2]=-f[0];o[6]=-f[1];o[10]=-f[2];
  o[12]=-dot(s,e);o[13]=-dot(u,e);o[14]=dot(f,e);o[15]=1; return o; }
function mul(a,b){ var o = new Float32Array(16); for(var c=0;c<4;c++) for(var r=0;r<4;r++) o[c*4+r] = a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3]; return o; }

/* ---------- triangolazione a orecchie di un anello semplice ---------- */
function pulisci(r){ var o = []; for(var i=0;i<r.length;i++){ var a = r[i], b = o[o.length-1]; if(!b || Math.abs(a[0]-b[0])>1e-9 || Math.abs(a[1]-b[1])>1e-9) o.push(a); }
  if(o.length>1 && Math.abs(o[0][0]-o[o.length-1][0])<1e-9 && Math.abs(o[0][1]-o[o.length-1][1])<1e-9) o.pop(); return o; }
function area2(r){ var s = 0; for(var i=0,n=r.length;i<n;i++){ var a = r[i], b = r[(i+1)%n]; s += a[0]*b[1]-b[0]*a[1]; } return s; }
function triangola(P){
  var n = P.length, idx = [], out = [], i;
  for(i=0;i<n;i++) idx.push(i);
  var guard = n*n+8;
  while(idx.length>3 && guard-->0){
    var m = idx.length, fatto = false;
    for(i=0;i<m;i++){
      var ia = idx[(i+m-1)%m], ib = idx[i], ic = idx[(i+1)%m], a = P[ia], b = P[ib], c = P[ic];
      var cr = (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
      if(cr<-1e-12) continue;
      if(cr<1e-12){ idx.splice(i,1); fatto = true; break; }
      var ok = true;
      for(var j=0;j<m;j++){ var q = idx[j]; if(q===ia||q===ib||q===ic) continue; var p = P[q];
        var d1 = (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]), d2 = (c[0]-b[0])*(p[1]-b[1])-(c[1]-b[1])*(p[0]-b[0]), d3 = (a[0]-c[0])*(p[1]-c[1])-(a[1]-c[1])*(p[0]-c[0]);
        if(d1>=0 && d2>=0 && d3>=0){ ok = false; break; } }
      if(ok){ out.push(ia,ib,ic); idx.splice(i,1); fatto = true; break; }
    }
    if(!fatto) idx.splice(0,1);
  }
  if(idx.length===3) out.push(idx[0],idx[1],idx[2]);
  return out;
}
function dentro(pt,r){ var c = false; for(var i=0,j=r.length-1;i<r.length;j=i++){ var a = r[i], b = r[j]; if((a[1]>pt[1])!==(b[1]>pt[1]) && pt[0]<(b[0]-a[0])*(pt[1]-a[1])/(b[1]-a[1])+a[0]) c = !c; } return c; }

/* ---------- geometria delle regioni ---------- */
var REG = [], VERT = [], LINE = [];
(function(){
  REGIONS.features.forEach(function(f){
    var g = f.geometry, polys = g.type==="Polygon" ? [g.coordinates] : g.coordinates;
    var R = {nome:f.properties.reg_name, anelli:[], x0:1e9,x1:-1e9,y0:1e9,y1:-1e9, v0:VERT.length/6, l0:LINE.length/3,
      alza:0, vel:0, meta:0, top:[.8,.86,.83], lato:[.43,.53,.5], topM:[.8,.86,.83], latoM:[.43,.53,.5], n:0};
    var best = 0;
    polys.forEach(function(pl){
      var r = pulisci(pl[0].map(function(c){ return proj(c[0],c[1]); })); if(r.length<3) return;
      var A = area2(r); if(A<0){ r.reverse(); A = -A; }
      R.anelli.push(r);
      var cx = 0, cy = 0, i, n = r.length;
      for(i=0;i<n;i++){ var a = r[i], b = r[(i+1)%n], w = a[0]*b[1]-b[0]*a[1]; cx += (a[0]+b[0])*w; cy += (a[1]+b[1])*w;
        R.x0 = Math.min(R.x0,a[0]); R.x1 = Math.max(R.x1,a[0]); R.y0 = Math.min(R.y0,a[1]); R.y1 = Math.max(R.y1,a[1]); }
      if(A>best){ best = A; R.cx = cx/(3*A); R.cy = cy/(3*A); }
      var zf = A<.024 ? .16 : 1;        /* le isole piccole restano basse: niente colonne sottili */
      var t = triangola(r);
      for(i=0;i<t.length;i++){ var p = r[t[i]]; VERT.push(p[0],p[1],zf, 0,0,1); }
      for(i=0;i<n;i++){ var p0 = r[i], p1 = r[(i+1)%n], dx = p1[0]-p0[0], dy = p1[1]-p0[1], l = Math.sqrt(dx*dx+dy*dy)||1, nx = dy/l, ny = -dx/l;
        VERT.push(p0[0],p0[1],0,nx,ny,0, p1[0],p1[1],0,nx,ny,0, p1[0],p1[1],zf,nx,ny,0, p0[0],p0[1],0,nx,ny,0, p1[0],p1[1],zf,nx,ny,0, p0[0],p0[1],zf,nx,ny,0);
        LINE.push(p0[0],p0[1],zf, p1[0],p1[1],zf); }
    });
    /* il centro deve cadere dentro la regione: serve per bolle ed etichette */
    if(R.anelli.length && !R.anelli.some(function(r){ return dentro([R.cx,R.cy],r); })){ var r0 = R.anelli[0]; R.cx = r0[0][0]; R.cy = r0[0][1]; }
    R.vn = VERT.length/6 - R.v0; R.ln = LINE.length/3 - R.l0;
    REG.push(R);
  });
})();
var REGN = {}; REG.forEach(function(r){ REGN[r.nome] = r; });
var BASE = .09;

/* ---------- avvio ---------- */
function avvia(mapcol){
  if(avvia.vivo) return avvia.vivo;
  var host = document.createElement("div"); host.className = "m3";
  var cv = document.createElement("canvas"); cv.setAttribute("role","img");
  var strato = document.createElement("div"); strato.className = "m3-strato";
  host.appendChild(cv); host.appendChild(strato);
  var gl = cv.getContext("webgl",{antialias:true,alpha:false,powerPreference:"default"}) || cv.getContext("experimental-webgl",{antialias:true,alpha:false});
  if(!gl) return null;
  var mapEl = document.getElementById("map");
  cv.setAttribute("aria-label",(mapEl && mapEl.getAttribute("aria-label")) || "Italia");
  mapcol.insertBefore(host, mapEl ? mapEl.nextSibling : null);
  /* il riquadro 3D prende esattamente il posto della mappa di prima */
  function posto(){ if(!mapEl) return; host.style.inset = "auto"; host.style.left = mapEl.offsetLeft+"px"; host.style.top = mapEl.offsetTop+"px"; host.style.width = mapEl.offsetWidth+"px"; host.style.height = mapEl.offsetHeight+"px"; }
  posto(); mapcol.classList.add("m3-on");

  var prog, progM, bufV, bufL, bufM, tex, U = {}, UM = {};
  function sh(type,src){ var s = gl.createShader(type); gl.shaderSource(s,src); gl.compileShader(s); return s; }
  function pr(vs,fs){ var p = gl.createProgram(); gl.attachShader(p,sh(gl.VERTEX_SHADER,vs)); gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs)); gl.linkProgram(p); return p; }
  function mare(){
    var S = 1024, c = document.createElement("canvas"); c.width = c.height = S; var x = c.getContext("2d");
    var g = x.createRadialGradient(S*.5,S*.5,S*.04,S*.5,S*.5,S*.5); g.addColorStop(0,"#16443D"); g.addColorStop(.5,"#0F2E29"); g.addColorStop(1,"#0A1D1A");
    x.fillStyle = "#0A1D1A"; x.fillRect(0,0,S,S); x.fillStyle = g; x.fillRect(0,0,S,S);
    var E = 9, px = function(p){ return [(p[0]+E)/(2*E)*S, (1-(p[1]+E)/(2*E))*S]; };
    for(var a=-E;a<=E;a+=.36) for(var b=-E;b<=E;b+=.36){ var q = px([a,b]), f = 1-Math.sqrt(a*a+b*b)/E; if(f<=0) continue;
      x.fillStyle = "rgba(61,255,176,"+(.16*Math.min(1,f*1.6)).toFixed(3)+")"; x.beginPath(); x.arc(q[0],q[1],1.25,0,6.3); x.fill(); }
    function terra(){ x.beginPath(); REG.forEach(function(r){ r.anelli.forEach(function(an){ an.forEach(function(p,i){ var q = px(p); if(i) x.lineTo(q[0],q[1]); else x.moveTo(q[0],q[1]); }); x.closePath(); }); }); }
    x.save(); x.shadowColor = "rgba(61,255,176,.42)"; x.shadowBlur = 46; x.fillStyle = "#0B2420"; terra(); x.fill(); x.restore();
    x.save(); x.shadowColor = "rgba(0,0,0,.6)"; x.shadowBlur = 20; x.shadowOffsetX = 9; x.shadowOffsetY = -11; x.fillStyle = "#081614"; terra(); x.fill(); x.restore();
    return c;
  }
  function gpu(){
    prog = pr("attribute vec3 aP;attribute vec3 aN;uniform mat4 uVP;uniform float uH;varying vec3 vN;varying float vZ;void main(){vN=aN;vZ=aP.z;gl_Position=uVP*vec4(aP.xy,aP.z*uH+step(.01,aP.z)*step(.5,aN.z)*0.,1.);}",
      "precision mediump float;uniform vec3 uTop;uniform vec3 uSide;uniform vec3 uL;uniform float uFlat;varying vec3 vN;varying float vZ;void main(){float d=max(dot(normalize(vN),uL),0.);vec3 s=uSide*(.5+.75*d)*(.55+.45*vZ);vec3 c=mix(s,uTop,step(.5,vN.z));gl_FragColor=vec4(mix(c,uTop,uFlat),1.);}");
    progM = pr("attribute vec2 aP;uniform mat4 uVP;varying vec2 vU;void main(){vU=aP/18.+.5;gl_Position=uVP*vec4(aP,0.,1.);}",
      "precision mediump float;uniform sampler2D uT;varying vec2 vU;void main(){gl_FragColor=texture2D(uT,vec2(vU.x,1.-vU.y));}");
    ["uVP","uH","uTop","uSide","uL","uFlat"].forEach(function(n){ U[n] = gl.getUniformLocation(prog,n); });
    UM.uVP = gl.getUniformLocation(progM,"uVP"); UM.uT = gl.getUniformLocation(progM,"uT");
    bufV = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,bufV); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(VERT),gl.STATIC_DRAW);
    bufL = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,bufL); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(LINE),gl.STATIC_DRAW);
    bufM = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,bufM); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-9,-9,9,-9,9,9,-9,-9,9,9,-9,9]),gl.STATIC_DRAW);
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,tex); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,mare());
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.enable(gl.DEPTH_TEST); gl.clearColor(.039,.114,.102,1);
  }
  gpu();
  cv.addEventListener("webglcontextlost",function(e){ e.preventDefault(); });
  cv.addEventListener("webglcontextrestored",function(){ gpu(); chiedi(); });

  /* ---------- camera ---------- */
  var Wd = 1, Hd = 1, dpr = 1, FOV = 30*RAD;
  var cam = {tx:.05,ty:-.25,dist:30,az:-.08,el:62*RAD};
  var volo = null, par = {az:0,el:0,taz:0,tel:0}, giro = {az:0,v:0}, scorr = 0;
  var VP = new Float32Array(16), EYE = [0,0,1], camF = [0,0,-1], camR = [1,0,0], camU = [0,1,0];
  function vista(c,extraAz,extraEl){
    var az = c.az+(extraAz||0), el = clamp(c.el+(extraEl||0),18*RAD,89*RAD), ce = Math.cos(el);
    var eye = [c.tx+c.dist*Math.sin(az)*ce, c.ty-c.dist*Math.cos(az)*ce, c.dist*Math.sin(el)], tg = [c.tx,c.ty,0];
    var V = lookAt(eye,tg,[0,0,1]), P = persp(FOV,Wd/Hd,.1,120);
    return {vp:mul(P,V),eye:eye,f:norm(sub(tg,eye))};
  }
  function bordi(c,pts){ var m = vista(c).vp, x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    for(var j=0;j<pts.length;j++){ var p = pts[j], w = m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15]; if(w<=0) return null;
      var x = (m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])/w, y = (m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])/w;
      if(x<x0) x0 = x; if(x>x1) x1 = x; if(y<y0) y0 = y; if(y>y1) y1 = y; }
    return {x0:x0,x1:x1,y0:y0,y1:y1}; }
  /* trova distanza e centro perché i punti riempiano la finestra data (in coordinate schermo -1..1) */
  function inquadra(pts,az,el,fin,minDist){
    var cx = 0, cy = 0, i; for(i=0;i<pts.length;i++){ cx += pts[i][0]; cy += pts[i][1]; }
    var c = {tx:cx/pts.length,ty:cy/pts.length,dist:20,az:az,el:el}, th = Math.tan(FOV/2);
    for(var it=0;it<6;it++){
      var lo = 1, hi = 90;
      for(var k=0;k<20;k++){ c.dist = (lo+hi)/2; var b = bordi(c,pts); if(b && (b.x1-b.x0)<=(fin.r-fin.l) && (b.y1-b.y0)<=(fin.t-fin.b)) hi = c.dist; else lo = c.dist; }
      c.dist = Math.max(hi,minDist||0); var q = bordi(c,pts); if(!q) break;
      var ex = (q.x0+q.x1)/2-(fin.l+fin.r)/2, ey = (q.y0+q.y1)/2-(fin.b+fin.t)/2;
      var wx = ex*c.dist*th*(Wd/Hd), wy = ey*c.dist*th/Math.sin(el);
      c.tx += Math.cos(az)*wx-Math.sin(az)*wy; c.ty += Math.sin(az)*wx+Math.cos(az)*wy;
    }
    return c;
  }
  function riquadro(x0,x1,y0,y1,h){ return [[x0,y0,0],[x1,y0,0],[x0,y1,0],[x1,y1,0],[x0,y0,h],[x1,y0,h],[x0,y1,h],[x1,y1,h]]; }
  var IT = {x0:1e9,x1:-1e9,y0:1e9,y1:-1e9}, ITP = [];
  REG.forEach(function(r){ IT.x0 = Math.min(IT.x0,r.x0); IT.x1 = Math.max(IT.x1,r.x1); IT.y0 = Math.min(IT.y0,r.y0); IT.y1 = Math.max(IT.y1,r.y1);
    r.anelli.forEach(function(an){ for(var i=0;i<an.length;i+=4){ ITP.push([an[i][0],an[i][1],0],[an[i][0],an[i][1],.5]); } }); });
  var AZ0 = .36;
  function sotto(){ var lg = document.getElementById("legend"); if(!lg || !lg.offsetHeight || lg.offsetParent===null) return 0; return (lg.offsetHeight+26)/Hd*2; }
  function camItalia(){ var largo = Wd/Hd>1.15; return inquadra(ITP,AZ0,(largo?52:64)*RAD,{l:-.9,r:.9,t:.9,b:-.92+sotto()}); }
  function camRegione(r){ var tx = (r.x0+r.x1)/2, az = AZ0*.55+clamp(-tx*.07,-.3,.3), pts = [];
    r.anelli.forEach(function(an){ for(var i=0;i<an.length;i+=3){ pts.push([an[i][0],an[i][1],0],[an[i][0],an[i][1],.9]); } });
    return inquadra(pts,az,44*RAD,{l:-.74,r:.74,t:.52,b:-.7+sotto()*.5},5.4); }
  function vola(a,ms){
    if(RM || ms===0){ cam = a; volo = null; giro.az = 0; chiedi(); return; }
    var da = {tx:cam.tx,ty:cam.ty,dist:cam.dist,az:cam.az+giro.az,el:cam.el}; giro.az = 0; giro.v = 0;
    var dd = Math.sqrt(Math.pow(a.tx-da.tx,2)+Math.pow(a.ty-da.ty,2));
    volo = {da:da,a:a,t0:performance.now(),ms:ms||clamp(1150+dd*130,1200,1900),gobba:clamp(dd*.22+Math.abs(a.dist-da.dist)*.06,.4,2.6),lato:(a.tx>=da.tx?1:-1)};
    chiedi();
  }

  /* ---------- stato: conteggi, regione in primo piano, segnaposto ---------- */
  var fuoco = "", sopra = "", attivo = null, pronto = false, elenco = [];
  var bolle = {}, spilli = {}, etich, nome, pop, popId = null;
  function crea(tag,cls){ var e = document.createElement(tag); e.className = cls; strato.appendChild(e); return e; }
  REG.forEach(function(r){ var b = crea("button","m3-bolla via"); b.type = "button"; b.onclick = function(){ scegli(r.nome); }; bolle[r.nome] = b; });
  etich = crea("div","m3-etichetta via");
  nome = crea("div","m3-nome via"); nome.innerHTML = '<button type="button"><svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg><span></span></button><b></b>';
  nome.querySelector("button").onclick = function(){ if(state.reg){ scegli(state.reg); } else { fuocoLibero = ""; ignora = firma(); allinea(); } };
  pop = crea("div","m3-pop via");
  var fuocoLibero = "", ignora = "";
  function firma(){ var c = []; state.certs.forEach(function(x){ c.push(x); }); return [state.cat,state.q,state.exp,state.moq,c.join(",")].join("|"); }
  function jit(e){ var k = e.lat.toFixed(2)+","+e.lng.toFixed(2); jit.m = jit.m || {}; var a = jit.m[k] = jit.m[k] || []; var i = a.indexOf(e.id); if(i<0){ a.push(e.id); i = a.length-1; }
    if(!i) return [0,0]; var an = i*2.4, ra = .05+.022*i; return [Math.cos(an)*ra, Math.sin(an)*ra]; }
  EX.forEach(function(e){ jit(e); });
  function spillo(e){
    if(spilli[e.id]) return spilli[e.id];
    var b = crea("button","m3-spillo via"); b.type = "button"; b.title = e.n; b.setAttribute("aria-label",e.n);
    var c2 = e.cat2 && CATS[e.cat2];
    b.innerHTML = c2 ? '<div class="pin pin2" style="--c:'+CATS[e.cat].c+';--c2:'+c2.c+'"><b>'+CATS[e.cat].l+'<i></i>'+c2.l+'</b></div>' : '<div class="pin" style="--c:'+CATS[e.cat].c+'"><b>'+CATS[e.cat].l+'</b></div>';
    var p = proj(e.lng,e.lat), j = jit(e);
    b._p = [p[0]+j[0],p[1]+j[1]]; b._e = e;
    b.onclick = function(ev){ ev.stopPropagation(); attiva(e.id,false,true); };
    return spilli[e.id] = b;
  }
  function apriPop(e){
    popId = e.id; pop.innerHTML = '<button type="button" class="x" aria-label="'+(typeof t==="function" ? t("m.close") : "Chiudi")+'">×</button>'+popupHtml(e);
    pop.querySelector(".x").onclick = function(){ chiudiPop(); };
    pop.classList.remove("via"); chiedi();
  }
  function chiudiPop(){ popId = null; pop.classList.add("via"); }
  function attiva(id,vai,daMappa){
    var e = null; for(var i=0;i<EX.length;i++) if(EX[i].id===id){ e = EX[i]; break; }
    if(attivo && spilli[attivo]) spilli[attivo].classList.remove("on");
    attivo = id; if(!e) return;
    if(vai && !state.reg && fuoco!==e.reg && REGN[e.reg]){ fuocoLibero = e.reg; allinea(); }
    if(spilli[id]) spilli[id].classList.add("on");
    if((vai || daMappa) && (fuoco===e.reg)){ apriPop(e); if(daMappa && typeof setActive==="function"){ try{ _setActive(id,false); }catch(err){} } }
    chiedi();
  }
  function scegli(n){
    var r = REGN[n]; if(!r) return;
    if(state.reg!==n && !r.n){ r.vel += 1.6; chiedi(); return; }       /* regione senza produttori: un sussulto e basta */
    fuocoLibero = "";
    state.reg = state.reg===n ? "" : n;
    var s = document.getElementById("f-reg"); if(s) s.value = state.reg;
    if(state.reg && typeof track==="function") track("filtro",{tipo:"reg",valore:n});
    var eraSu = document.activeElement, torna = nome.querySelector("button");
    apply();
    try{ if(state.reg && eraSu===bolle[n]) torna.focus({preventScroll:true}); else if(!state.reg && eraSu===torna && bolle[n]) bolle[n].focus({preventScroll:true}); }catch(err){}
  }
  function allinea(){
    var tieni = state.reg; state.reg = ""; var base = filtered(); state.reg = tieni;
    var filtri = !!(state.cat || state.q || state.exp || state.moq || state.certs.size);
    var max = 0; REG.forEach(function(r){ r.n = 0; });
    base.forEach(function(e){ var r = REGN[e.reg]; if(r){ r.n++; if(r.n>max) max = r.n; } });
    var una = ""; if(filtri && base.length){ una = base[0].reg; for(var i=1;i<base.length;i++) if(base[i].reg!==una){ una = ""; break; } }
    if(una && ignora===firma()) una = ""; else if(ignora && ignora!==firma()) ignora = "";
    if(fuocoLibero && (!REGN[fuocoLibero] || !REGN[fuocoLibero].n)) fuocoLibero = "";
    var nuovo = tieni && REGN[tieni] ? tieni : (una && REGN[una] ? una : fuocoLibero);
    elenco = nuovo ? base.filter(function(e){ return e.reg===nuovo; }) : [];
    REG.forEach(function(r){
      var q = max ? Math.sqrt(r.n/max) : 0, sel = r.nome===nuovo, altri = nuovo && !sel;
      r.meta = (r.n ? .10+.34*q : 0)*(altri ? .55 : 1) + (sel ? .30 : 0);
      var top = r.n ? [lerp(.90,.60,q),lerp(.96,.97,q),lerp(.92,.80,q)] : [.74,.80,.77];
      var lato = r.n ? [.10,.42,.31] : [.36,.46,.43];
      if(sel){ top = [.24,1,.69]; lato = [.05,.50,.34]; }
      if(altri){ top = [lerp(top[0],.10,.52),lerp(top[1],.20,.52),lerp(top[2],.18,.52)]; lato = [lato[0]*.55,lato[1]*.55,lato[2]*.55]; }
      r.topM = top; r.latoM = lato;
      var b = bolle[r.nome]; b.textContent = r.n || ""; b.setAttribute("aria-label",regLabel(r.nome)+": "+r.n);
      b.classList.toggle("via", !pronto || !r.n || !!nuovo);
    });
    Object.keys(spilli).forEach(function(id){ spilli[id].classList.add("via"); });
    elenco.forEach(function(e,i){ var s = spillo(e); s.style.setProperty("--n",i%14); if(pronto) s.classList.remove("via"); });
    if(popId && !elenco.some(function(e){ return e.id===popId; })) chiudiPop();
    nome.classList.toggle("via",!nuovo || !pronto);
    if(nuovo){ nome.querySelector("b").textContent = regLabel(nuovo); nome.querySelector("span").textContent = typeof t==="function" ? t("f.allR") : "Italia"; }
    if(nuovo!==fuoco){ fuoco = nuovo; if(pronto) vola(nuovo ? camRegione(REGN[nuovo]) : camItalia()); }
    chiedi();
  }

  /* ---------- puntatore: tocco, trascinamento, regione sotto il dito ---------- */
  function raggio(cx,cy){
    var r = cv.getBoundingClientRect(), nx = (cx-r.left)/r.width*2-1, ny = 1-(cy-r.top)/r.height*2, th = Math.tan(FOV/2);
    var d = [camF[0]+camR[0]*nx*th*Wd/Hd+camU[0]*ny*th, camF[1]+camR[1]*nx*th*Wd/Hd+camU[1]*ny*th, camF[2]+camR[2]*nx*th*Wd/Hd+camU[2]*ny*th];
    var best = null, bt = 1e9;
    for(var i=0;i<REG.length;i++){ var R = REG[i], h = BASE+R.alza; if(Math.abs(d[2])<1e-6) continue;
      var tt = (h-EYE[2])/d[2]; if(tt<=0 || tt>=bt) continue;
      var x = EYE[0]+d[0]*tt, y = EYE[1]+d[1]*tt; if(x<R.x0||x>R.x1||y<R.y0||y>R.y1) continue;
      for(var k=0;k<R.anelli.length;k++) if(dentro([x,y],R.anelli[k])){ best = R; bt = tt; break; } }
    return best;
  }
  var giu = null;
  cv.addEventListener("pointerdown",function(e){ if(e.button) return; giu = {x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,mosso:false,id:e.pointerId,t:performance.now()}; });
  cv.addEventListener("pointermove",function(e){
    if(giu && e.pointerId===giu.id){
      var dx = e.clientX-giu.x, dy = e.clientY-giu.y;
      if(!giu.mosso){ if(Math.abs(dx)<7 || Math.abs(dx)<Math.abs(dy)) return; giu.mosso = true; host.classList.add("presa"); try{ cv.setPointerCapture(giu.id); }catch(err){} }
      var ddx = e.clientX-giu.lx; giu.lx = e.clientX; giu.ly = e.clientY;
      giro.az = clamp(giro.az - ddx*.0062,-.75,.75); giro.v = -ddx*.0062*40; volo = null; chiedi(); return;
    }
    if(!FINE) return;
    var r = cv.getBoundingClientRect(); par.taz = ((e.clientX-r.left)/r.width*2-1)*-.07; par.tel = ((e.clientY-r.top)/r.height*2-1)*.045;
    var R = raggio(e.clientX,e.clientY), n = R ? R.nome : "";
    if(n!==sopra){ if(sopra && REGN[sopra]) REGN[sopra]._s = 0; sopra = n; if(R) R._s = 1; host.classList.toggle("punta",!!R); etich.classList.toggle("via",!R || R.nome===fuoco); if(R) etich.textContent = regLabel(R.nome)+(R.n?" · "+R.n:""); }
    chiedi();
  });
  function su(e){
    if(!giu || (e && e.pointerId!==giu.id)) return;
    var g = giu; giu = null; host.classList.remove("presa");
    if(!g.mosso && e && e.type==="pointerup"){ var R = raggio(e.clientX,e.clientY); if(popId) chiudiPop(); if(R) scegli(R.nome); }
    chiedi();
  }
  cv.addEventListener("pointerup",su); cv.addEventListener("pointercancel",su);
  cv.addEventListener("pointerleave",function(){ par.taz = 0; par.tel = 0; if(sopra && REGN[sopra]) REGN[sopra]._s = 0; sopra = ""; host.classList.remove("punta"); etich.classList.add("via"); chiedi(); });
  var tS = 0;
  window.addEventListener("scroll",function(){ if(tS || RM) return; tS = requestAnimationFrame(function(){ tS = 0; var r = host.getBoundingClientRect(), vh = window.innerHeight; if(r.bottom<0 || r.top>vh) return;
    var s = clamp(((r.top+r.height/2)-vh/2)/(vh*.8),-1,1); if(Math.abs(s-scorr)>.004){ scorr = s; chiedi(); } }); },{passive:true});

  /* ---------- disegno ---------- */
  var raf = 0, ult = 0;
  function chiedi(){ if(!raf) raf = requestAnimationFrame(quadro); }
  function misura(){
    posto();
    var r = host.getBoundingClientRect(); if(r.width<2 || r.height<2) return false;
    dpr = Math.min(window.devicePixelRatio||1,2); Wd = r.width; Hd = r.height;
    var w = Math.round(Wd*dpr), h = Math.round(Hd*dpr); if(cv.width!==w || cv.height!==h){ cv.width = w; cv.height = h; }
    return true;
  }
  function schermo(x,y,z){ var w = VP[3]*x+VP[7]*y+VP[11]*z+VP[15]; if(w<=.01) return null;
    return [((VP[0]*x+VP[4]*y+VP[8]*z+VP[12])/w*.5+.5)*Wd, (1-((VP[1]*x+VP[5]*y+VP[9]*z+VP[13])/w*.5+.5))*Hd]; }
  function metti(el,x,y,z){
    var w = VP[3]*x+VP[7]*y+VP[11]*z+VP[15]; if(w<=.01){ el.style.transform = "translate3d(-999px,-999px,0)"; return; }
    var sx = ((VP[0]*x+VP[4]*y+VP[8]*z+VP[12])/w*.5+.5)*Wd, sy = (1-((VP[1]*x+VP[5]*y+VP[9]*z+VP[13])/w*.5+.5))*Hd;
    el.style.transform = "translate3d("+sx.toFixed(1)+"px,"+sy.toFixed(1)+"px,0)";
  }
  function quadro(now){
    raf = 0;
    var dt = Math.min(.04,(now-ult)/1000) || .016; ult = now; var mov = false, i;
    if(volo){ var u = clamp((now-volo.t0)/volo.ms,0,1), e = u<.5 ? 4*u*u*u : 1-Math.pow(-2*u+2,3)/2, s = Math.sin(PI*u), A = volo.da, B = volo.a;
      cam = {tx:lerp(A.tx,B.tx,e),ty:lerp(A.ty,B.ty,e),dist:lerp(A.dist,B.dist,e)+s*volo.gobba,az:lerp(A.az,B.az,e)+s*.2*volo.lato,el:lerp(A.el,B.el,e)+s*9*RAD};
      if(u>=1){ cam = B; volo = null; } else mov = true; }
    if(!giu || !giu.mosso){ if(Math.abs(giro.v)>.01){ giro.az = clamp(giro.az+giro.v*dt,-.75,.75); giro.v *= Math.pow(.02,dt); mov = true; } else giro.v = 0; }
    var pa = par.taz-par.az, pe = par.tel-par.el; if(Math.abs(pa)>.0004 || Math.abs(pe)>.0004){ par.az += pa*Math.min(1,dt*6); par.el += pe*Math.min(1,dt*6); mov = true; }
    var v = vista(cam, giro.az+par.az, par.el+scorr*.085);
    VP = v.vp; EYE = v.eye; camF = v.f; camR = norm(cross(camF,[0,0,1])); camU = cross(camR,camF);
    for(i=0;i<REG.length;i++){ var R = REG[i], m = R.meta+(R._s?.07:0);
      var a = -95*(R.alza-m)-13*R.vel; R.vel += a*dt; R.alza += R.vel*dt; if(R.alza<-.06){ R.alza = -.06; R.vel = 0; }
      if(Math.abs(R.alza-m)>.0008 || Math.abs(R.vel)>.004) mov = true; else { R.alza = m; R.vel = 0; }
      var k = Math.min(1,dt*7);
      for(var c=0;c<3;c++){ var d1 = R.topM[c]-R.top[c], d2 = R.latoM[c]-R.lato[c]; if(Math.abs(d1)>.003 || Math.abs(d2)>.003) mov = true; R.top[c] += d1*k; R.lato[c] += d2*k; } }
    gl.viewport(0,0,cv.width,cv.height); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.useProgram(progM); gl.uniformMatrix4fv(UM.uVP,false,VP); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,tex); gl.uniform1i(UM.uT,0);
    gl.bindBuffer(gl.ARRAY_BUFFER,bufM); var aM = gl.getAttribLocation(progM,"aP"); gl.enableVertexAttribArray(aM); gl.vertexAttribPointer(aM,2,gl.FLOAT,false,0,0);
    gl.depthMask(false); gl.drawArrays(gl.TRIANGLES,0,6); gl.depthMask(true);
    gl.useProgram(prog); gl.uniformMatrix4fv(U.uVP,false,VP); gl.uniform3f(U.uL,-.52,-.38,.76);
    var aP = gl.getAttribLocation(prog,"aP"), aN = gl.getAttribLocation(prog,"aN");
    gl.bindBuffer(gl.ARRAY_BUFFER,bufV); gl.enableVertexAttribArray(aP); gl.enableVertexAttribArray(aN);
    gl.vertexAttribPointer(aP,3,gl.FLOAT,false,24,0); gl.vertexAttribPointer(aN,3,gl.FLOAT,false,24,12); gl.uniform1f(U.uFlat,0);
    for(i=0;i<REG.length;i++){ var Q = REG[i]; gl.uniform1f(U.uH,BASE+Q.alza); gl.uniform3f(U.uTop,Q.top[0],Q.top[1],Q.top[2]); gl.uniform3f(U.uSide,Q.lato[0],Q.lato[1],Q.lato[2]); gl.drawArrays(gl.TRIANGLES,Q.v0,Q.vn); }
    gl.bindBuffer(gl.ARRAY_BUFFER,bufL); gl.disableVertexAttribArray(aN); gl.vertexAttrib3f(aN,0,0,1); gl.vertexAttribPointer(aP,3,gl.FLOAT,false,0,0); gl.uniform1f(U.uFlat,1);
    gl.depthFunc(gl.LEQUAL);
    for(i=0;i<REG.length;i++){ var Z = REG[i]; gl.uniform1f(U.uH,BASE+Z.alza+.004); gl.uniform3f(U.uTop,Z.top[0]*.5,Z.top[1]*.56,Z.top[2]*.54); gl.drawArrays(gl.LINES,Z.l0,Z.ln); }
    gl.depthFunc(gl.LESS);
    /* strato HTML: bolle, segnaposto, etichetta */
    for(i=0;i<REG.length;i++){ var B2 = REG[i], bb = bolle[B2.nome]; if(!bb.classList.contains("via")) metti(bb,B2.cx,B2.cy,BASE+B2.alza+.02); }
    /* segnaposto: quelli troppo vicini si scostano di lato, cosi' si leggono tutti */
    var S2 = [];
    for(i=0;i<elenco.length;i++){ var sp = spilli[elenco[i].id], rr = REGN[elenco[i].reg]; if(!sp) continue; var q2 = schermo(sp._p[0],sp._p[1],BASE+(rr?rr.alza:0)+.01); if(q2) S2.push({el:sp,x:q2[0],y:q2[1]}); else sp.style.transform = "translate3d(-999px,-999px,0)"; }
    for(var giri=0;giri<3;giri++) for(i=0;i<S2.length;i++) for(var j2=i+1;j2<S2.length;j2++){ var ddx = S2[j2].x-S2[i].x, ddy = S2[j2].y-S2[i].y;
      if(Math.abs(ddx)<24 && Math.abs(ddy)<20){ var sp2 = (24-Math.abs(ddx))/2*(ddx>=0?1:-1); S2[i].x -= sp2; S2[j2].x += sp2; } }
    for(i=0;i<S2.length;i++){ S2[i].el._s = [S2[i].x,S2[i].y]; S2[i].el.style.transform = "translate3d("+S2[i].x.toFixed(1)+"px,"+S2[i].y.toFixed(1)+"px,0)"; }
    if(sopra && REGN[sopra]) metti(etich,REGN[sopra].cx,REGN[sopra].cy,BASE+REGN[sopra].alza+.02);
    if(popId && spilli[popId] && spilli[popId]._s){ var ps = spilli[popId]._s, px2 = clamp(ps[0],124,Math.max(124,Wd-124)); pop.style.transform = "translate3d("+px2.toFixed(1)+"px,"+Math.max(ps[1],150).toFixed(1)+"px,0)"; }
    if(mov) chiedi();
  }

  /* ---------- ingresso: l'Italia sale dal tavolo ---------- */
  function ingresso(){
    if(pronto) return; pronto = true;
    if(!misura()) { pronto = false; return; }
    var fine = fuoco ? camRegione(REGN[fuoco]) : camItalia();
    if(RM){ cam = fine; REG.forEach(function(r){ r.alza = r.meta; }); allinea(); return; }
    var it = camItalia(); cam = {tx:it.tx,ty:it.ty,dist:it.dist*1.2,az:-.25,el:86*RAD};
    REG.forEach(function(r){ r.alza = -.06; r.vel = 0; var m = r.meta; r.meta = 0; setTimeout(function(){ r.meta = m; allineaLeggero(); },120+Math.max(0,(IT.y1-r.cy))*85); });
    volo = {da:{tx:cam.tx,ty:cam.ty,dist:cam.dist,az:cam.az,el:cam.el},a:fine,t0:performance.now(),ms:1900,gobba:0,lato:0};
    setTimeout(function(){ allinea(); },1250);
    chiedi();
  }
  function allineaLeggero(){ chiedi(); }
  misura(); cam = camItalia(); allinea();
  if("IntersectionObserver" in window){ var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ ingresso(); io.disconnect(); } }); },{threshold:.3}); io.observe(host); }
  else ingresso();
  if("ResizeObserver" in window){ new ResizeObserver(function(){ if(misura()){ if(pronto && !volo){ var c = fuoco ? camRegione(REGN[fuoco]) : camItalia(); cam = c; } chiedi(); } }).observe(mapEl || host); }
  window.addEventListener("resize",function(){ if(misura()) chiedi(); });
  document.addEventListener("mercatale:lang",function(){ allinea(); if(popId){ var e = spilli[popId] && spilli[popId]._e; if(e) apriPop(e); } });

  /* quando una card è puntata o si chiede di mostrare un produttore sulla mappa */
  var _setActive = window.setActive;
  if(typeof _setActive==="function"){
    window.setActive = function(id,vai){ var r = _setActive.apply(this,arguments); try{ attiva(id,!!vai,false); }catch(err){} return r; };
  }
  avvia.vivo = {allinea:allinea};
  api.vivo = avvia.vivo;
  return avvia.vivo;
}
var api = {avvia:avvia,vivo:null};
window.Mappa3D = api;
})();
