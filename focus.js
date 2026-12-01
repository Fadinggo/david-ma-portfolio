(() => {
  "use strict";
  const fine = matchMedia("(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)");
  const root = document.documentElement;
  let pointer = null, frame = 0, layout = null, selected = null;
  const within = (point, r) => point.x >= r.left && point.x < r.right && point.y >= r.top && point.y < r.bottom;
  function release() {
    layout?.classList.remove("ap-focus-on", "ap-focus-solo");
    if (selected) {
      selected.classList.remove("ap-point-on");
      // Retain the origin during the return transition so the print retraces
      // its entry cleanly instead of pivoting from a different point.
      selected.style.removeProperty("--ap-zoom");
    }
    layout = selected = null;
  }
  function distance(value, remaining) {
    if (value.endsWith("%")) return parseFloat(value) * remaining / 100;
    if (value.endsWith("px")) return parseFloat(value);
    return ({left:0,top:0,right:remaining,bottom:remaining})[value] ?? remaining/2;
  }
  function photoBounds(sheet) {
    // The figure stays fixed; only its image moves. Discard contain letterboxing
    // using the source dimensions and the current CSS object-position.
    const box = sheet.getBoundingClientRect(), img = sheet.querySelector("img");
    const style = getComputedStyle(img);
    if (!box.width || !box.height) return null;
    if (style.objectFit !== "contain") return {box, photo:box};
    const rw = Number(img.getAttribute("width")), rh = Number(img.getAttribute("height"));
    if (!rw || !rh) return null;
    const scale = Math.min(box.width / rw, box.height / rh);
    const width = rw * scale, height = rh * scale;
    const [x,y="50%"] = style.objectPosition.split(/\s+/);
    const left = box.left + distance(x,box.width-width), top = box.top + distance(y,box.height-height);
    return {box,photo:{left,top,width,height,right:left+width,bottom:top+height}};
  }
  function insideSheet(sheet, geometry) {
    if (!geometry || !within(pointer,geometry.photo)) return false;
    // The cinema spread reveals its second print through a diagonal paper cut.
    if (sheet.classList.contains("ap-2") && sheet.parentElement.classList.contains("ap-cinema") &&
        getComputedStyle(sheet).clipPath !== "none") {
      const box = geometry.box;
      if (pointer.x < box.left + .26 * box.width * (1 - (pointer.y - box.top)/box.height)) return false;
    }
    return true;
  }
  function update() {
    frame = 0;
    const scene = document.getElementById("work-" + (root.dataset.activeSlug || ""));
    const art = scene?.querySelector(".art-layout");
    if (!fine.matches || !pointer || !art || root.dataset.end==="true" || document.querySelector("dialog[open]")) {
      release();return;
    }
    const top = document.elementFromPoint(pointer.x,pointer.y);
    if (top?.closest(".scene")!==scene || top.closest(".case-peek,a,button,input,select,textarea,dialog,[role=dialog]")) {
      release();return;
    }
    // Fixed labels have pointer-events:none; protect their visible area as well.
    const guards = [document.querySelector(".ex-head"),document.querySelector(".ex-meter"),
                    scene.querySelector(".scene-identity"),scene.querySelector(".scene-links")];
    if (guards.some(el => el && within(pointer,el.getBoundingClientRect()))) {release();return;}

    const sheets = Array.from(art.querySelectorAll(".ap-sheet"));
    let target = null, bounds = null;
    for (let i=sheets.length-1;i>=0;i--) {
      const geometry = photoBounds(sheets[i]);
      if (insideSheet(sheets[i],geometry)) {target=sheets[i];bounds=geometry;break;}
    }
    if (!target) {release();return;}
    const solo = sheets.length===1;
    if (selected===target && !solo) return;
    const {box,photo} = bounds;
    const fraction = photo.width*photo.height/(innerWidth*innerHeight);
    if (selected!==target) {
      release();layout=art;selected=target;
      layout.classList.add("ap-focus-on");
      layout.classList.toggle("ap-focus-solo",solo);
      selected.classList.add("ap-point-on");
      selected.style.setProperty("--ap-zoom",solo?"1.065":(1.16+.27*(1-Math.min(1,fraction/.42))).toFixed(3));
    }
    // Anchor smaller prints towards the nearest viewport edge so expansion runs
    // back into the spread. A single print can be examined at the mouse position.
    const horizontal = photo.right > innerWidth*.80 ? .78 : photo.left < innerWidth*.18 ? .22 : .5;
    const vertical = photo.bottom > innerHeight*.80 ? .75 : photo.top < innerHeight*.17 ? .25 : .5;
    const anchorX = solo ? pointer.x : photo.left+photo.width*horizontal;
    const anchorY = solo ? pointer.y : photo.top+photo.height*vertical;
    const origin = ((anchorX-box.left)/box.width*100).toFixed(1)+"% "+((anchorY-box.top)/box.height*100).toFixed(1)+"%";
    if (origin!==selected.style.getPropertyValue("--ap-origin")) selected.style.setProperty("--ap-origin",origin);
  }
  function queue() {if(!frame && pointer && fine.matches) frame=requestAnimationFrame(update);}
  function leave() {pointer=null;if(frame) cancelAnimationFrame(frame);frame=0;release();}
  window.addEventListener("pointermove",e=>{
    if (!fine.matches || e.pointerType!=="mouse" || e.buttons) {leave();return;}
    pointer={x:e.clientX,y:e.clientY};queue();
  },{passive:true});
  window.addEventListener("pointerdown",e=>{if(e.pointerType!=="mouse")leave();},{passive:true});
  window.addEventListener("pointerout",e=>{if(!e.relatedTarget)leave();},{passive:true});
  window.addEventListener("blur",leave);
  window.addEventListener("scroll",queue,{passive:true});
  window.addEventListener("resize",queue,{passive:true});
  window.addEventListener("exhibition:scene",queue,true);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)leave();});
  fine.addEventListener("change",leave);
  new MutationObserver(queue).observe(document.body,{subtree:true,attributes:true,attributeFilter:["open"]});
})();
