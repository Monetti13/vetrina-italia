/* Mercatale, prova: degli effetti del sito restano solo quelli dei pezzi tenuti (tendone, inclinazione delle card, apertura della scheda) */
document.documentElement.classList.add("js");
window.FX=(function(){
  const RM=window.matchMedia("(prefers-reduced-motion: reduce)").matches, FINE=window.matchMedia("(hover:hover) and (pointer:fine)").matches;
  const $=(s,r)=>(r||document).querySelector(s), $$=(s,r)=>[...(r||document).querySelectorAll(s)], clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  let lastPt={x:innerWidth/2,y:innerHeight/3}; addEventListener("pointerdown",e=>{ lastPt={x:e.clientX,y:e.clientY}; },true);
  let io=null;
  function watch(root){
    if(RM || !("IntersectionObserver" in window)){ $$("[data-rv]",root).forEach(e=>e.classList.add("in")); return; }
    if(!io) io=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target); } }),{threshold:.12,rootMargin:"0px 0px -6% 0px"});
    $$("[data-rv]:not(.in)",root).forEach(e=>io.observe(e));
  }
  function curtain(k){
    if(RM || !CATS[k]) return;
    const d=document.createElement("div"); d.className="fx-curtain"; d.setAttribute("aria-hidden","true");
    d.style.setProperty("--c",CATS[k].c); d.style.setProperty("--rx",lastPt.x+"px"); d.style.setProperty("--ry",lastPt.y+"px");
    d.innerHTML=`<div><svg viewBox="0 0 24 24">${ICONS[k]}</svg>${esc(catName(k))}</div>`;
    document.body.appendChild(d); setTimeout(()=>d.remove(),1200);
  }
  function bindTilt(){
    if(!FINE || RM) return;
    $$(".vcard:not([data-t]), .pav:not([data-t])").forEach(el=>{
      el.dataset.t="1";
      const tgt = el.classList.contains("vcard") ? el : el;
      el.addEventListener("pointermove",ev=>{ const r=el.getBoundingClientRect();
        tgt.style.setProperty("--tx",((ev.clientX-r.left)/r.width*2-1).toFixed(3));
        tgt.style.setProperty("--ty",((ev.clientY-r.top)/r.height*2-1).toFixed(3)); });
      el.addEventListener("pointerleave",()=>{ tgt.style.setProperty("--tx",0); tgt.style.setProperty("--ty",0); });
    });
  }
  function modalFx(fresh){
    const m=$("#modal"); if(!m || RM) return;
    m.classList.remove("reveal","swap"); void m.offsetWidth;
    if(fresh){ const r=m.getBoundingClientRect();
      m.style.setProperty("--rx",clamp(lastPt.x-r.left,0,r.width)+"px");
      m.style.setProperty("--ry",clamp(lastPt.y-r.top,0,Math.max(r.height,400))+"px");
      m.classList.add("reveal"); }
    else m.classList.add("swap");
  }
  document.addEventListener("DOMContentLoaded",()=>watch(document));
  return {text(){},seats(){},cards:bindTilt,modal:modalFx,confetti(){},watch,done(){},curtain,faqIcon(){return ""},get globe(){return null}};
})();