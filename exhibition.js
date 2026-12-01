(() => {
  "use strict";
  const scenes = [...document.querySelectorAll("section.scene")];
  if (!scenes.length) return;
  const root = document.documentElement;
  const about = document.getElementById("about");
  const currentLabel = document.getElementById("ex-current");
  const cue = document.getElementById("scroll-cue");
  const angle = document.getElementById("roll-angle");
  const button = document.getElementById("roll-material");
  const surface = document.getElementById("roll-surface");
  const hero = document.getElementById("roll-art");
  const reduced = matchMedia("(prefers-reduced-motion:reduce)");
  const touch = matchMedia("(pointer:coarse)");
  const mouse = matchMedia("(any-hover:hover) and (any-pointer:fine)");
  const slugs = scenes.map(s => s.dataset.slug);
  const loaded = new Set();
  const active = new Set();
  let positions = [], end = 0, current = -1, tick = 0, geometries = true;
  let material = false, requested = -1, textureTicket = 0, orbitPosition = 0;
  let materialPinned=false, hoverTimer=0;
  let aim=0, look=0, lastLookFrame=0, respondsToLook=true;

  const clamp = n => Math.max(0, Math.min(1, n));
  function hydrate(i) {
    if (!scenes[i] || loaded.has(i)) return;
    loaded.add(i);
    scenes[i].querySelectorAll("img[data-src]").forEach(img => {
      if(!img.dataset.poster) img.dataset.poster=img.getAttribute("src");
      if (img.dataset.srcset) img.srcset = img.dataset.srcset;
      img.loading = "eager"; img.src = img.dataset.src;
    });
    scenes[i].querySelectorAll("source[data-srcset]").forEach(source => {source.srcset=source.dataset.srcset;});
  }
  function releaseDistantImages(i) {
    for (const older of loaded) {
      if (Math.abs(older-i)<=3) continue;
      scenes[older].querySelectorAll("img[data-poster]").forEach(img => {
        img.removeAttribute("srcset");img.src=img.dataset.poster;
      });
      loaded.delete(older);
    }
  }
  function showTexture(progress) {
    const index = Math.round(progress * 36) % 36;
    if (index === requested) return;
    requested = index;
    const version = ++textureTicket;
    const img = new Image();
    img.onload = () => {
      if (!material || version !== textureTicket) return;
      surface.src = img.src; surface.hidden = false;
      hero.dataset.surface = "true";
    };
    img.src = (matchMedia("(max-width:700px)").matches ? "assets/orbit-mobile/" : "assets/orbit/") +
      "roll-" + String(index).padStart(2, "0") + ".webp";
  }
  function renderMaterial(preview=false) {
    const next=materialPinned || preview;
    button.textContent=materialPinned?"看點陣":preview?"固定材質":"看材質";
    button.setAttribute("aria-pressed",String(materialPinned));
    if(next===material)return;
    material=next;requested=-1;++textureTicket;
    if(material) showTexture(orbitPosition);
    else {surface.hidden=true;delete hero.dataset.surface;}
    window.RollInk?.setVisible(!material);
    window.RollInk?.seek(orbitPosition);
  }
  function endPreview() {
    clearTimeout(hoverTimer);
    renderMaterial();
  }
  button.addEventListener("pointerenter",event=>{
    if (!mouse.matches || event.pointerType!=="mouse" || materialPinned) return;
    clearTimeout(hoverTimer);
    hoverTimer=setTimeout(()=>renderMaterial(true),125);
  });
  button.addEventListener("pointerleave",endPreview);
  button.addEventListener("click", () => {
    clearTimeout(hoverTimer);
    materialPinned=!materialPinned;renderMaterial();
  });
  function measure() {
    positions = scenes.map(s => s.offsetTop);
    end = about.offsetTop;
    geometries = false;
  }
  function progressAt(y) {
    let lo=0, hi=positions.length;
    while (lo+1<hi) {
      const mid=(lo+hi)>>1;
      if (positions[mid]<=y+.25) lo=mid; else hi=mid;
    }
    return lo;
  }
  function showScene(i, isIncoming) {
    const el = scenes[i];
    el.classList.add("on-stage");
    el.classList.toggle("incoming", isIncoming);
    active.add(i);
    hydrate(i);
  }
  function setCaption(i, atEnd) {
    const wasEnd=root.dataset.end==="true";
    if (current === i && wasEnd === atEnd) return;
    if (current>=0) scenes[current].inert=true;
    current=i; scenes[i].inert=atEnd;
    releaseDistantImages(i);
    root.dataset.activeSlug=slugs[i];root.dataset.end=String(atEnd);
    currentLabel.textContent=String(i+1).padStart(2,"0");
    cue.textContent=i===0?(touch.matches?"滑動環繞車身，接著看下一件":"滾輪逛展　左右移動看車身"):"往下捲，下一件作品";
    root.style.setProperty("--hud", atEnd?"#202324":scenes[i].style.getPropertyValue("--scene-ink"));
    root.style.setProperty("--hud-base", atEnd?"#eeeae0":scenes[i].style.getPropertyValue("--scene-paper"));
    if((i!==0 || atEnd) && !materialPinned) endPreview();
    document.dispatchEvent(new CustomEvent("exhibition:scene",{detail:{slug:slugs[i],atEnd}}));
  }
  function aimAt(value) {
    if(value===aim) return;
    aim=value;
    if(respondsToLook)schedule();
    else {look=value;lastLookFrame=0;}
  }
  window.addEventListener("pointermove",event=>{
    if(event.pointerType!=="mouse" || !mouse.matches || reduced.matches) return;
    if(document.querySelector("dialog[open]") || event.target.closest?.("header,.case-peek,button,a,input"))return;
    const x=Math.max(-1,Math.min(1,event.clientX/Math.max(1,innerWidth)*2-1));
    aimAt(Math.sign(x)*Math.max(0,Math.abs(x)-.055)/.945);
  },{passive:true});
  window.addEventListener("pointerout",e=>{if(e.pointerType==="mouse"&&!e.relatedTarget)aimAt(0);});
  window.addEventListener("blur",()=>{aimAt(0);endPreview();});
  window.addEventListener("pointerdown",e=>{if(e.pointerType==="touch")aimAt(0);},{passive:true});
  reduced.addEventListener("change",()=>{if(reduced.matches){aim=0;look=0;}schedule();});
  document.addEventListener("keydown",event=>{
    if(event.key!=="Escape" || document.querySelector("dialog[open]"))return;
    const peek=scenes[current]?.querySelector(".case-peek:is(:hover,:focus-within)");
    if(peek)peek.dataset.dismissed="";
  });
  function allowGlance(event) {
    const peek=event.target.closest?.(".case-peek[data-dismissed]");
    if(peek && !peek.contains(event.relatedTarget))delete peek.dataset.dismissed;
  }
  document.addEventListener("pointerover",allowGlance);
  document.addEventListener("focusin",allowGlance);
  function draw() {
    tick=0;
    if (geometries) measure();
    const y=Math.max(0,window.scrollY), i=progressAt(y), next=i+1;
    const length=(positions[next]??end)-positions[i];
    const p=clamp((y-positions[i])/Math.max(1,length));
    const threshold=i===0?.65:.49;
    const t=next<scenes.length?clamp((p-threshold)/(1-threshold)):0;
    const entering=t>0;
    // Scrolling selects the scene. Horizontal mouse position steers its view without navigating.
    const visible=entering && t >= .5 ? next : i;
    const atEnd=y>end-innerHeight*.42;
    const oldActive=[...active];
    for (const previous of oldActive) {
      if (previous===i || (entering && previous===next)) continue;
      scenes[previous].classList.remove("on-stage","incoming");active.delete(previous);
    }
    showScene(i,false);
    const art=scenes[i].style;
    const r = reduced.matches;
    respondsToLook=!atEnd && !r && (i===0 || entering);
    const now=performance.now();
    if (respondsToLook && Math.abs(aim-look)>.001) {
      const dt=Math.min(40,lastLookFrame?now-lastLookFrame:16);
      look+=(aim-look)*(1-Math.exp(-dt/65));
      lastLookFrame=now;schedule();
    } else {look=r?0:aim;lastLookFrame=0;}
    if(entering) {
      showScene(next,true);
      const style=scenes[next].style;
      const v=r?(t>=.5?1:0):t*t*(3-2*t);
      // The opening has slanted edges like two gallery shutters. Only two surfaces are composited.
      const center=50+look*20*(1-v), half=62*v, skew=(1-v)*8;
      style.setProperty("--edge-a",(center-half+skew)+"%");style.setProperty("--edge-b",(center+half+skew)+"%");
      style.setProperty("--edge-c",(center+half-skew)+"%");style.setProperty("--edge-d",(center-half-skew)+"%");
      style.setProperty("--art-scale",String(r?1:1+.034*(1-v)));
      style.setProperty("--art-x",r?"0px":((1-v)*innerWidth*.012)+"px");
    }
    art.setProperty("--art-scale",String(r||i===0?1:1+t*.025));art.setProperty("--art-x",r||i===0?"0px":(-t*innerWidth*.016)+"px");
    setCaption(visible,atEnd);
    hydrate(i+1);
    if (p>.25) hydrate(i+2);
    const showingRoll=i===0 && !atEnd;
    window.RollInk?.setVisible(showingRoll && !material);
    if(showingRoll) {
      const orbit=clamp(p/threshold);
      const turned=orbit+look*.16;
      orbitPosition=turned-Math.floor(turned);
      const entry=1-clamp(orbit/.25);
      hero.style.setProperty("--camera-entry",r?"0":String(entry*entry*(3-2*entry)));
      window.RollInk?.seek(orbitPosition);
      angle.textContent=String(Math.round(orbitPosition*360)%360).padStart(3,"0")+"°";
      if(material) showTexture(orbitPosition);
    }
    root.classList.toggle("has-scrolled",y>110);
  }
  function schedule() {if(!tick)tick=requestAnimationFrame(draw);}
  let settled=0, trailing=0;
  function onScroll() {
    schedule();
    // Some mobile compositors commit the new viewport after delivering the scroll event.
    if(!trailing)trailing=requestAnimationFrame(()=>{
      trailing=0;schedule();
    });
    clearTimeout(settled);
    settled=setTimeout(schedule,95);
  }
  function go(slug, {address=true, focus=false}={}) {
    const i=slugs.indexOf(slug);if(i<0)return false;
    measure();hydrate(i);hydrate(i+1);
    if(address) {
      const url=new URL(location.href);url.hash="work-"+slug;
      ["exhibit","group","q","show"].forEach(key=>url.searchParams.delete(key));
      try{history.replaceState(history.state,"",url);}catch{}
    }
    window.scrollTo({top:positions[i],behavior:"instant"});
    draw();
    if (focus) {
      const target=scenes[i].querySelector("h2");
      target.tabIndex=-1;target.focus({preventScroll:true});
    }
    return true;
  }
  const address=()=> {
    const h=decodeURIComponent(location.hash.slice(1));
    if(h.startsWith("work-"))return go(h.slice(5),{address:false});
    if(h==="about"){about.scrollIntoView({behavior:"instant"});return true;}
    if(h==="archive"){document.getElementById("open-directory").click();return true;}
    if(h==="selected"||h==="top")return go(slugs[0],{address:false});
    const q=new URLSearchParams(location.search);
    if(q.has("exhibit"))return go(q.get("exhibit"),{address:false});
    if(q.has("group")){
      const match=scenes.find(el=>el.dataset.category===q.get("group"));if(match)return go(match.dataset.slug,{address:false});
    }
    return false;
  };
  window.Exhibition={go:(slug)=>go(slug,{focus:true}),get current(){return slugs[current]||slugs[0];}};
  window.addEventListener("scroll",onScroll,{passive:true});
  window.addEventListener("scrollend",schedule,{passive:true});
  window.addEventListener("resize",()=>{geometries=true;schedule();},{passive:true});
  window.addEventListener("hashchange",address);reduced.addEventListener("change",schedule);
  window.addEventListener("pageshow",e=>{if(e.persisted){geometries=true;schedule();}});
  root.classList.add("exhibition-ready");
  scenes.forEach(el=>{el.inert=true;});
  measure();
  document.addEventListener("click",e=>{
    const a=e.target.closest?.('a[href^="#work-"]');
    if(!a||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    if(go(a.hash.slice(6),{focus:e.detail===0})){e.preventDefault();}
  });
  draw();
  document.addEventListener("DOMContentLoaded",()=>{
    const type=performance.getEntriesByType("navigation")[0]?.type;
    if(type!=="back_forward")address();
    schedule();
  },{once:true});
})();

