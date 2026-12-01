(() => {
  "use strict";
  const dialog = document.getElementById("case-panel");
  const payload = document.getElementById("cp-data");
  if (!payload || !dialog || typeof dialog.showModal !== "function") return;
  const data = JSON.parse(payload.textContent);
  const get = selector => dialog.querySelector(selector);
  const stage=get(".cp-stage"), thumbRow=get(".cp-thumbs"), scroll=get(".cp-scroll");
  const closeButton=get(".cp-close"), copy=get(".cp-copy");
  const fine=matchMedia("(any-hover:hover) and (any-pointer:fine)");
  const reduced=matchMedia("(prefers-reduced-motion:reduce)");
  let slug=null, origin=null, current=-1, shots=[], gesture=null, outside=null, copyTimer=0;
  let previewTimer=0, animation=null;
  const pad=n=>String(n).padStart(2,"0");
  const make=(name,contents)=>{const el=document.createElement(name);el.textContent=contents;return el;};

  function cancelPreview() {clearTimeout(previewTimer);previewTimer=0;}
  function select(index, direction=0) {
    cancelPreview();
    const next=(index+shots.length)%shots.length;
    if(next===current || !shots.length) return;
    current=next;
    const frame=shots[next], img=get(".cp-image");
    img.alt=frame.alt;img.src=frame.src;
    get(".cp-number").textContent=shots.length>1?pad(next+1)+" / "+pad(shots.length):"";
    get(".cp-note").textContent=frame.caption;
    for(const [i,button] of Array.from(thumbRow.children).entries()){
      button.setAttribute("aria-pressed", String(next===i));
    }
    const active=thumbRow.children[next];
    if (active && thumbRow.scrollWidth>thumbRow.clientWidth) {
      const a=active.getBoundingClientRect(), rail=thumbRow.getBoundingClientRect();
      if(a.left<rail.left || a.right>rail.right) thumbRow.scrollLeft+=a.left-rail.left-(rail.width-a.width)/2;
    }
    animation?.cancel();
    if(direction && !reduced.matches) {
      animation=img.animate([{opacity:.48,transform:"translateX("+direction*9+"px)"},{opacity:1,transform:"translateX(0)"}],{duration:170,easing:"ease-out"});
    }
  }
  function clearGesture() {gesture=null;stage.style.removeProperty("--cp-drag");}
  function requestClose() {
    if(typeof window.Chapters?.closeProject==="function") window.Chapters.closeProject();
    else close();
  }
  function resetCopy() {
    clearTimeout(copyTimer);copy.textContent="複製作品連結";get(".cp-sr").textContent="";
  }
  function open(id, trigger) {
    if(!Object.hasOwn(data,id))return false;
    if(dialog.open && id===slug)return true;
    if(!dialog.open) {
      origin=trigger instanceof HTMLElement?trigger:document.activeElement;
      document.documentElement.classList.add("cp-is-open");
    }
    cancelPreview();clearGesture();resetCopy();outside=null;
    slug=id;current=-1;
    const item=data[id];shots=item.images;
    get(".cp-en").textContent=item.en;get("#cp-title").textContent=item.title;
    get(".cp-facts").replaceChildren(...item.facts.map(f=>make("span",f)));
    get(".cp-concept").replaceChildren(...item.concept.map(p=>make("p",p)));
    get(".cp-credit div").replaceChildren(...item.credit.map(p=>make("p",p)));
    get(".cp-credit").hidden=!item.credit.length;
    get(".cp-tools").hidden=shots.length===1;
    thumbRow.replaceChildren();
    if(shots.length>1) {
      shots.forEach((frame,i)=>{
        const button=document.createElement("button"), img=document.createElement("img");
        button.type="button";button.dataset.index=String(i);button.setAttribute("aria-label","第 "+(i+1)+" 張，"+frame.caption);
        img.src=frame.src;img.alt="";img.decoding="async";img.draggable=false;button.append(img);thumbRow.append(button);
      });
    }
    if(!dialog.open) dialog.showModal();
    dialog.dataset.project=id;scroll.scrollTop=0;thumbRow.scrollLeft=0;
    select(0);closeButton.focus({preventScroll:true});
    return true;
  }
  function close() {
    if(!dialog.open)return false;
    const restore=origin;origin=null;
    cancelPreview();clearGesture();resetCopy();animation?.cancel();outside=null;
    dialog.close();document.documentElement.classList.remove("cp-is-open");delete dialog.dataset.project;
    slug=null;shots=[];current=-1;
    if(restore?.isConnected && restore!==document.body && !restore.closest("[inert]")) restore.focus({preventScroll:true});
    return true;
  }
  closeButton.addEventListener("click",requestClose);
  dialog.addEventListener("cancel",event=>{event.preventDefault();requestClose();});
  dialog.addEventListener("pointerdown",e=>{
    outside=e.target===dialog && e.isPrimary?{x:e.clientX,y:e.clientY}:null;
  });
  dialog.addEventListener("pointercancel",()=>{outside=null;});
  dialog.addEventListener("click",e=>{
    if(outside && e.target===dialog && Math.hypot(e.clientX-outside.x,e.clientY-outside.y)<12) requestClose();
    outside=null;
  });
  get(".cp-prev").addEventListener("click",()=>select(current-1,-1));
  get(".cp-next").addEventListener("click",()=>select(current+1,1));
  thumbRow.addEventListener("click",e=>{
    const b=e.target.closest("button[data-index]");if(b)select(Number(b.dataset.index));
  });
  thumbRow.addEventListener("pointerover",e=>{
    const b=e.target.closest("button[data-index]");
    if(!b || !fine.matches || e.pointerType==="touch" || e.buttons || b.contains(e.relatedTarget))return;
    cancelPreview();previewTimer=setTimeout(()=>select(Number(b.dataset.index)),70);
  });
  thumbRow.addEventListener("pointerout",e=>{
    const b=e.target.closest("button[data-index]");
    if(b && !b.contains(e.relatedTarget))cancelPreview();
  });
  dialog.addEventListener("keydown",e=>{
    if(!dialog.open || shots.length<2 || e.altKey || e.metaKey || e.ctrlKey)return;
    const dir=({ArrowLeft:-1,ArrowRight:1})[e.key];
    if(!dir)return;
    e.preventDefault();e.stopPropagation();select(current+dir,dir);
    if(thumbRow.contains(document.activeElement))thumbRow.children[current]?.focus({preventScroll:true});
  });
  // Native vertical scrolling wins. A horizontal gesture must establish its
  // direction and retain that direction on release; a diagonal drag never
  // flips a frame simply because its absolute horizontal distance is large.
  stage.addEventListener("pointerdown",e=>{
    if(e.pointerType==="mouse" || !e.isPrimary || shots.length<2){clearGesture();return;}
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY,axis:null};
  });
  stage.addEventListener("pointermove",e=>{
    if(!gesture || gesture.id!==e.pointerId)return;
    const dx=e.clientX-gesture.x, dy=e.clientY-gesture.y;
    const ax=Math.abs(dx), ay=Math.abs(dy);
    if(!gesture.axis && Math.max(ax,ay)>=14) {
      if(ax>ay*1.65)gesture.axis="x";
      else if(ay>ax*1.15)gesture.axis="y";
    }
    if(gesture.axis==="x" && !reduced.matches)stage.style.setProperty("--cp-drag",Math.max(-30,Math.min(30,dx*.20))+"px");
  },{passive:true});
  stage.addEventListener("pointerup",e=>{
    if(!gesture || gesture.id!==e.pointerId)return;
    const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
    const horizontal=gesture.axis!=="y" && Math.abs(dx)>=Math.max(36,Math.min(60,stage.clientWidth*.13)) && Math.abs(dx)>Math.abs(dy)*1.65;
    clearGesture();
    if(horizontal){const dir=dx<0?1:-1;select(current+dir,dir);}
  });
  stage.addEventListener("pointercancel",clearGesture);
  copy.addEventListener("click",async()=>{
    if(!slug)return;
    const url=new URL(location.href);url.hash="work-"+slug;
    let ok=false;
    try {
      await navigator.clipboard.writeText(url.href);ok=true;
    } catch {
      const field=document.createElement("textarea");field.className="cp-sr";field.value=url.href;
      dialog.append(field);field.focus({preventScroll:true});field.select();
      try{ok=document.execCommand("copy");}catch{}field.remove();
      copy.focus({preventScroll:true});
    }
    if(!dialog.open)return;
    clearTimeout(copyTimer);copy.textContent=ok?"已複製連結":"請複製網址列";
    get(".cp-sr").textContent=copy.textContent;copyTimer=setTimeout(resetCopy,2000);
  });
  window.CasePanel={open,close};
})();
