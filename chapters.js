(() => {
  "use strict";
  if ("scrollRestoration" in history) history.scrollRestoration="manual";
  const chapters=[...document.querySelectorAll(".chapter")];
  const map=[...document.querySelectorAll(".map-stop")];
  const items=new Map([...document.querySelectorAll(".chapter [data-project]")].map(a=>[a.dataset.project,a]));
  const byId=new Map(chapters.map(ch=>[ch.dataset.section,ch]));
  const root=document.documentElement, reader=document.getElementById("case-panel"), about=document.getElementById("about");
  const reduced=matchMedia("(prefers-reduced-motion:reduce)");
  const fine=matchMedia("(hover:hover) and (pointer:fine)");
  let marks=[],active=null, openSlug=null, returnY=0, localEntry=false, raf=0, settle=0;
  function writeHash(id,push=false,state=null) {
    try{const u=new URL(location.href);u.hash=id;u.searchParams.delete("exhibit");u.searchParams.delete("group");
      history[push?"pushState":"replaceState"](state,"",u);}catch{}
  }
  function measure(){marks=chapters.map(c=>({top:c.offsetTop,height:c.offsetHeight}));}
  function select(ch) {
    if(active===ch)return;
    active=ch;
    root.dataset.chapter=ch.dataset.section;
    root.style.setProperty("--hud",ch.style.getPropertyValue("--ink"));
    root.style.setProperty("--hud-bg",ch.style.getPropertyValue("--paper"));
    document.getElementById("where-name").textContent=ch.dataset.label;
    document.getElementById("where-count").textContent=ch.dataset.ordinal+" / "+String(chapters.length).padStart(2,"0");
    map.forEach(a=>a.setAttribute("aria-current",String(a.dataset.chapter===ch.dataset.section)));
  }
  function update(){
    raf=0;if(!marks.length)measure();
    const y=Math.max(0,scrollY),h=document.documentElement.clientHeight;
    let i=0;while(i<marks.length-1 && y+h*.49>=marks[i+1].top)i++;
    select(chapters[i]);
    for(let j=Math.max(0,i-1);j<=Math.min(chapters.length-1,i+1);j++){
      const top=marks[j].top-y;
      // The adjacent chapters use independent arrival compositions linked to native scroll.
      const enter=Math.max(0,Math.min(1,(top/h-.03)/.93));
      chapters[j].style.setProperty("--enter",String(reduced.matches?0:enter));
    }
    const p=Math.max(0,Math.min(1,(y-marks[i].top)/marks[i].height));
    window.ChapterArt?.update(chapters[i],p);
  }
  function queue(){if(!raf)raf=requestAnimationFrame(update);}
  function go(ch,{address=true}={}){
    if(!ch)return;
    measure();window.scrollTo({top:ch.offsetTop,behavior:"instant"});select(ch);update();
    if(address)writeHash(ch.id);
  }
  function freeze(on){
    root.classList.toggle("reading-case",on);
  }
  function showCase(slug,trigger,push=true){
    const item=items.get(slug);if(!item||!window.CasePanel)return false;
    const ch=item.closest(".chapter");
    if(!trigger && active!==ch)go(ch,{address:false});
    if(!openSlug){returnY=scrollY;localEntry=false;}
    if(push){
      if(!openSlug){writeHash(ch.id);writeHash("work-"+slug,true,{chapterCase:slug,chapter:ch.id,y:returnY});localEntry=true;}
      else writeHash("work-"+slug,false,{chapterCase:slug,chapter:ch.id,y:returnY});
    }
    freeze(true);
    if(!window.CasePanel.open(slug,trigger||item)){freeze(false);return false;}
    openSlug=slug;return true;
  }
  function hideCase(){
    if(!openSlug)return;
    openSlug=null;localEntry=false;
    window.CasePanel.close();freeze(false);
    window.scrollTo({top:returnY,behavior:"instant"});update();
  }
  function closeProject(){
    if(!openSlug)return;
    const parent=items.get(openSlug).closest(".chapter");
    if(localEntry && history.state?.chapterCase===openSlug){history.back();}
    else{hideCase();writeHash(parent.id);}
  }
  window.Chapters={openProject:showCase,closeProject};
  function route(initial=false){
    let id;try{id=decodeURIComponent(location.hash.slice(1));}catch{id="";}
    if(id.startsWith("work-") && items.has(id.slice(5))){
      const slug=id.slice(5),ch=items.get(slug).closest(".chapter");
      if(initial && slug==="roll" && ["pointer","continuous"].includes(new URLSearchParams(location.search).get("v"))){go(ch);return;}
      if(!openSlug){go(ch,{address:false});if(history.state?.chapterCase===slug && Number.isFinite(history.state.y))window.scrollTo({top:history.state.y,behavior:"instant"});}
      showCase(slug,null,false);localEntry=history.state?.chapterCase===slug;
      return;
    }
    if(openSlug){
      const previous=items.get(openSlug).closest(".chapter");hideCase();
      if(id===previous.id || !id)return;
    }
    if(id.startsWith("chapter-")){go(byId.get(id.slice(8)),{address:false});return;}
    if(initial && !id){
      const q=new URLSearchParams(location.search);
      const old=items.get(q.get("exhibit"));if(old){go(old.closest(".chapter"));return;}
      const legacy=chapters.find(c=>c.dataset.label===q.get("group"));
      if(legacy)go(legacy);
    }
    if(id==="about" && !about.open)about.showModal();
  }
  root.classList.add("has-chapters");
  measure();update();route(true);
  // popstate also fires hashchange on history traversal. Apply the destination once.
  let appliedLocation=location.href;
  function onAddress(){if(appliedLocation===location.href)return;appliedLocation=location.href;route();}
  window.addEventListener("popstate",()=>{appliedLocation=location.href;route();});
  window.addEventListener("hashchange",onAddress);
  document.addEventListener("click",event=>{
    if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    const link=event.target.closest("a");if(!link)return;
    if(link.dataset.project){
      if(showCase(link.dataset.project,link)){event.preventDefault();appliedLocation=location.href;}return;
    }
    if(link.hash.startsWith("#chapter-") && byId.has(link.hash.slice(8))){
      event.preventDefault();go(byId.get(link.hash.slice(8)));appliedLocation=location.href;
    }
  });
  function afterScroll(){
    queue();clearTimeout(settle);
    settle=setTimeout(()=>{
      update();
      if(!openSlug && !reader.open && !about.open && !location.hash.startsWith("#work-") && active && location.hash!=="#"+active.id){
        writeHash(active.id);appliedLocation=location.href;
      }
    },115);
  }
  window.addEventListener("scroll",afterScroll,{passive:true});
  window.addEventListener("scrollend",queue,{passive:true});
  window.addEventListener("resize",()=>{measure();queue();},{passive:true});
  window.addEventListener("pageshow",()=>{measure();queue();});
  window.addEventListener("load",()=>{measure();queue();});
  reduced.addEventListener("change",queue);
  document.getElementById("show-about").addEventListener("click",()=>about.showModal());
  document.getElementById("about-close").addEventListener("click",()=>about.close());
  about.addEventListener("click",e=>{if(e.target===about)about.close();});
  for (const shelf of document.querySelectorAll(".shelf")){
    const strip=shelf.querySelector(".minis"),buttons=shelf.querySelector(".shelf-arrows"),[prev,next]=buttons.children;
    function state(){
      buttons.hidden=strip.scrollWidth-strip.clientWidth<3;
      prev.disabled=strip.scrollLeft<2;next.disabled=strip.scrollLeft>=strip.scrollWidth-strip.clientWidth-2;
    }
    [prev,next].forEach((b,i)=>b.addEventListener("click",()=>strip.scrollBy({left:(i?1:-1)*strip.clientWidth*.78,behavior:reduced.matches?"instant":"smooth"})));
    strip.addEventListener("scroll",state,{passive:true});new ResizeObserver(state).observe(strip);state();
    let start=null,blockUntil=0;
    strip.addEventListener("pointerdown",e=>{start={x:e.clientX,y:e.clientY};blockUntil=0;},{passive:true});
    strip.addEventListener("pointermove",e=>{if(start && Math.hypot(e.clientX-start.x,e.clientY-start.y)>10)blockUntil=performance.now()+450;},{passive:true});
    strip.addEventListener("pointercancel",()=>{start=null;blockUntil=performance.now()+450;});
    strip.addEventListener("pointerup",()=>{start=null;});
    strip.addEventListener("click",e=>{if(e.detail && performance.now()<blockUntil){e.preventDefault();e.stopPropagation();}},true);
    // A mouse can browse a long contact sheet by moving along its left or right edge.
    let edge=0,pan=0,last=0;
    function stop(){edge=0;last=0;cancelAnimationFrame(pan);pan=0;}
    function move(time){
      pan=0;if(!edge||reader.open||!strip.matches(":hover")){stop();return;}
      const old=strip.scrollLeft;strip.scrollLeft+=edge*Math.min(28,last?time-last:16)*.45;last=time;
      if(strip.scrollLeft!==old)pan=requestAnimationFrame(move);else stop();
    }
    strip.addEventListener("pointermove",e=>{
      if(e.pointerType!=="mouse"||!fine.matches||reduced.matches||buttons.hidden)return;
      const rect=strip.getBoundingClientRect(),x=(e.clientX-rect.left)/rect.width;
      edge=x>.91?(x-.91)/.09:x<.09?(x-.09)/.09:0;
      if(edge && !pan)pan=requestAnimationFrame(move);else if(!edge)stop();
    },{passive:true});
    strip.addEventListener("pointerleave",stop);
  }
})();
