(() => {
  const theatre = document.querySelector(".theatre");
  if (!theatre) return;
  const data = JSON.parse(document.querySelector("#exhibit-data").textContent);
  const byId = id => document.getElementById(id);
  const stage = byId("display"), space = byId("project-space"), art = byId("exhibit-image");
  const slider = byId("angle"), angleText = byId("angle-value"), viewTabs = byId("view-tabs");
  const tabs = Array.from(theatre.querySelectorAll("[data-show]"));
  const frameCount = Number(theatre.dataset.count);
  const playButton=byId("orbit-play");
  let running=false,playLoop=0,playToken=0;
  const frames = new Map();
  let showIndex=0, viewIndex=0, frame=0, drag=null, ticket=0;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const frameFolder = window.matchMedia("(max-width:700px)").matches ? "assets/orbit-mobile/" : "assets/orbit/";
  const frameUrl = i => frameFolder+"roll-"+String(i).padStart(2,"0")+".webp";
  const wrapFrame = n => (n % frameCount + frameCount) % frameCount;
  const orbitOn = () => showIndex === 0 && viewIndex === 0;
  function preload(i) {
    i=wrapFrame(i);
    if (!frames.has(i)) {
      const img=new Image();img.decoding="async";img.src=frameUrl(i);
      const load=img.decode().then(() => img).catch(() => {
        frames.delete(i);return null;
      });
      frames.set(i,load);
    }
    return frames.get(i);
  }
  function warm(i) { [-2,-1,1,2].forEach(k => preload(i+k)); }
  function setAngle(n, direction=1) {
    frame=wrapFrame(n);
    const degrees=Math.round(frame*360/frameCount);
    slider.value=String(frame);
    slider.setAttribute("aria-valuetext",degrees+" 度");
    angleText.textContent=String(degrees).padStart(3,"0")+"°";
    slider.style.setProperty("--done",(frame/(frameCount-1)*100)+"%");
    space.style.setProperty("--rotation",degrees+"deg");
    const now=++ticket, requested=frame;
    preload(requested).then(img => {
      if (!img || ticket!==now || !orbitOn()) return;
      art.src=img.src;
    });
    for(let step=1;step<=3;step++) preload(requested+direction*step);
  }
  function animate(node) {
    if (reduced.matches) return;
    node.classList.remove("reveal"); void node.offsetWidth; node.classList.add("reveal");
  }
  function stopOrbit() {
    running=false;playToken++;clearTimeout(playLoop);
    playButton.setAttribute("aria-pressed","false");playButton.setAttribute("aria-label","自動旋轉模型");playButton.title="自動旋轉模型";
  }
  playButton.addEventListener("click",()=>{
    if(running){stopOrbit();return;}
    running=true;const token=++playToken;
    playButton.setAttribute("aria-pressed","true");playButton.setAttribute("aria-label","暫停模型旋轉");playButton.title="暫停模型旋轉";
    async function advance() {
      const next=wrapFrame(frame+1),image=await preload(next);
      if(!running||token!==playToken)return;
      if(!image){stopOrbit();return;}
      setAngle(next); playLoop=window.setTimeout(advance,118);
    }
    advance();
  });
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stopOrbit();});
  if("IntersectionObserver" in window) new IntersectionObserver(entries=>{
    if(!entries[0].isIntersecting)stopOrbit();
  }).observe(stage);
  function selectView(index, announce=true) {
    stopOrbit();
    viewIndex=index;ticket+=1;
    const d=data[showIndex], v=d.views[index];
    stage.dataset.orbit=String(orbitOn());
    stage.dataset.fit=index===0 ? "cover" : "contain";
    art.alt=v[2]; art.src=orbitOn() ? frameUrl(frame) : v[1];
    viewTabs.querySelectorAll("button").forEach((btn,i)=>btn.setAttribute("aria-pressed",String(i===index)));
    byId("angle-tool").hidden=!orbitOn();
    byId("still-caption").textContent=v[2];byId("still-caption").hidden=orbitOn();
    if (orbitOn()) setAngle(frame);
    else animate(art);
    if(announce) byId("show-status").textContent=d.title+"，"+v[0]+"。";
  }
  function selectShow(i, withMotion=true) {
    if(i===showIndex)return;
    const finish=withMotion && window.PortfolioMotion?.prepareExhibit(stage,i>showIndex?1:-1);
    showIndex=i;drag=null;stage.classList.remove("dragging");
    const d=data[i];
    stage.dataset.project=d.id;
    const address=new URL(location.href);
    if(i)address.searchParams.set("exhibit",d.id);else address.searchParams.delete("exhibit");
    try {history.replaceState(null,"",address);}catch{}
    const fields={"show-word":d.word,"show-title":d.title,"show-en":d.en,"show-summary":d.text,"show-category":d.type,"show-year":d.time,"show-no":String(i+1).padStart(2,"0")};
    Object.entries(fields).forEach(([id,text])=> {byId(id).textContent=text;});
    byId("case-link").href="projects/"+d.id+".html";
    tabs.forEach((tab,j)=>tab.setAttribute("aria-current",String(j===i)));
    viewTabs.replaceChildren(...d.views.map(([name],j)=>{
      const b=document.createElement("button");b.type="button";b.dataset.view=String(j);b.textContent=name;return b;
    }));
    selectView(0);
    if(finish) finish();
    else {animate(stage.querySelector(".exhibit-copy")); animate(art);}
  }
  tabs.forEach((tab,i)=>{
    tab.addEventListener("click",event=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
      event.preventDefault();selectShow(i);
    });
    tab.addEventListener("keydown",event=>{
      const offsets={ArrowRight:1,ArrowLeft:-1,ArrowDown:1,ArrowUp:-1};
      if(!(event.key in offsets))return;
      event.preventDefault();const j=(i+offsets[event.key]+tabs.length)%tabs.length;
      selectShow(j);tabs[j].focus({preventScroll:true});
    });
  });
  viewTabs.addEventListener("click",e=>{
    const btn=e.target.closest("[data-view]");if(btn)selectView(Number(btn.dataset.view));
  });
  slider.setAttribute("aria-valuetext","0 度");
  slider.addEventListener("focus",()=>warm(frame));
  slider.addEventListener("input",()=>{
    stopOrbit();
    const n=Number(slider.value);setAngle(n,n>=frame ? 1 : -1);
  });
  space.addEventListener("pointerenter",()=>{if(orbitOn())warm(frame);});
  space.addEventListener("pointerdown",e=>{
    if(!e.isPrimary||e.button!==0)return;
    stopOrbit();
    drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,start:frame,axis:""};
    if(orbitOn())warm(frame);
    space.setPointerCapture(e.pointerId);
  });
  space.addEventListener("pointermove",e=>{
    if(!drag||drag.pointer!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.axis && Math.max(Math.abs(dx),Math.abs(dy))>6)drag.axis=Math.abs(dx)>Math.abs(dy)?"x":"y";
    if(drag.axis!=="x" || !orbitOn())return;
    stage.classList.add("dragging","has-dragged");
    const step=Math.round(dx/Math.max(5,space.clientWidth*.70/frameCount));
    const n=wrapFrame(drag.start+step);
    if(n!==frame)setAngle(n,dx>0?1:-1);
  });
  function end(e,cancel=false) {
    if(!drag||drag.pointer!==e.pointerId)return;
    const dx=e.clientX-drag.x;
    if(!cancel&&!orbitOn()&&drag.axis==="x"&&Math.abs(dx)>40){
      const count=data[showIndex].views.length;selectView((viewIndex+(dx<0?1:-1)+count)%count);
    }
    drag=null;stage.classList.remove("dragging");
  }
  space.addEventListener("pointerup",e=>end(e));
  space.addEventListener("pointercancel",e=>end(e,true));
  space.addEventListener("lostpointercapture",e=>end(e,true));
  const linked=data.findIndex(d=>d.id===new URLSearchParams(location.search).get("exhibit"));
  if(linked>0) selectShow(linked,false);
})();
