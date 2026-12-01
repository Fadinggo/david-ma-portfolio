(() => {
  const stage = document.querySelector("#display");
  const space = document.querySelector("#project-space");
  const image = document.querySelector("#exhibit-image");
  const button = document.querySelector("#dot-mode");
  const field = window.rollInkField;
  if (!stage || !space || !image || !button || !field) return;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {button.hidden=true;return;}
  canvas.className="roll-dot-canvas";
  canvas.setAttribute("aria-hidden","true");
  space.append(canvas);

  const cols=field.columns, rows=field.rows, count=cols*rows;
  const frames=[];
  const jitterX=new Float32Array(count), jitterY=new Float32Array(count);
  const density=new Float32Array(count), drift=new Float32Array(count);
  const dx=new Float32Array(count),dy=new Float32Array(count),vx=new Float32Array(count),vy=new Float32Array(count);
  let seed=9237;
  function random() { seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296; }
  for (let i=0;i<count;i++) {
    jitterX[i]=(random()-.5)*.94;jitterY[i]=(random()-.5)*.94;
    density[i]=random();drift[i]=random();
  }
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const colors=["#617984","#91a9ac","#b2c9c8","#c3d7d3","#d8e8df","#f0fff0","#ffffff"];
  const paths=colors.map(()=>[]);
  const motion={x:0,y:0,on:false};
  let view={w:0,h:0,ox:0,oy:0,pitch:0,radius:0,mobile:false};
  let enabled=button.getAttribute("aria-pressed")!=="false", visible=true, active=false;
  let frame=0, pending=0, appearance=-10000;

  function decode(index) {
    if (frames[index]) return frames[index];
    const raw=atob(field.frames[index]);
    const ink=[];
    for(let at=0;at<raw.length;) {
      const y=raw.charCodeAt(at++),x=raw.charCodeAt(at++),n=raw.charCodeAt(at++);
      for(let j=0;j<n;j++) {
        const id=y*cols+x+j, tone=raw.charCodeAt(at++)/255;
        if(density[id]>.23+.82*tone) continue;
        ink.push({id,x:x+j+.5+jitterX[id],y:y+.5+jitterY[id],tone,shade:Math.min(6,Math.floor(tone*7))});
      }
    }
    frames[index]=ink;
    return ink;
  }
  function resize() {
    const rect=space.getBoundingClientRect(), art=image.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    const dpr=Math.min(2,window.devicePixelRatio||1);
    const w=Math.round(rect.width),h=Math.round(rect.height);
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)) {
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    }
    const scale=Math.min(art.width/cols,art.height/rows);
    view={w,h,ox:art.left-rect.left+(art.width-cols*scale)/2,oy:art.top-rect.top+(art.height-rows*scale)/2,
      pitch:scale,radius:Math.min(85,Math.max(39,w*.09)),mobile:w<565};
    ctx.setTransform(dpr,0,0,dpr,0,0);
    schedule();
  }
  function schedule() {
    if(!pending&&active&&visible&&!document.hidden) pending=requestAnimationFrame(paint);
  }
  function paint(now) {
    pending=0;
    if(!active || !visible || !view.pitch || document.hidden) return;
    const {w,h,ox,oy,pitch,radius,mobile}=view;
    const radiusSq=radius*radius;
    const reach=motion.on && !reduced.matches;
    const intro=reduced.matches?0:Math.max(0,1-(now-appearance)/730);
    let moving=false;
    ctx.clearRect(0,0,w,h);
    paths.forEach(list=>{list.length=0;});
    for (const point of decode(frame)) {
      const id=point.id;
      if(mobile && drift[id]>.83)continue;
      const baseX=ox+point.x*pitch, baseY=oy+point.y*pitch;
      let destX=0,destY=0;
      if(reach) {
        const ax=baseX-motion.x, ay=baseY-motion.y, ds=ax*ax+ay*ay;
        if(ds<radiusSq) {
          const dist=Math.max(1,Math.sqrt(ds));
          const force=Math.pow(1-dist/radius,1.4)*radius*(.52+.85*drift[id]);
          destX=force*(ax/dist+(.5-density[id])*.85);
          destY=force*(ay/dist+(.5-drift[id])*.85);
        }
      }
      if(!reduced.matches && (destX||destY||dx[id]||dy[id])) {
        vx[id]=(vx[id]+(destX-dx[id])*.16)*.73;
        vy[id]=(vy[id]+(destY-dy[id])*.16)*.73;
        dx[id]+=vx[id];dy[id]+=vy[id];
        if(Math.abs(vx[id])+Math.abs(vy[id])+Math.abs(destX-dx[id])+Math.abs(destY-dy[id])>.17) moving=true;
        else {dx[id]=destX;dy[id]=destY;vx[id]=0;vy[id]=0;}
      }
      const unfold=intro*intro*(.25+drift[id])*pitch*9;
      const x=baseX+dx[id]+jitterY[id]*unfold;
      const y=baseY+dy[id]+jitterX[id]*unfold;
      const dotRadius=Math.max(mobile ? .4 : .42,pitch*(.12+.34*point.tone)*(.76+.48*drift[id]));
      const list=paths[point.shade];list.push(x,y,dotRadius);
    }
    paths.forEach((list,bin)=>{
      ctx.fillStyle=colors[bin];ctx.beginPath();
      for(let i=0;i<list.length;i+=3) {
        const x=list[i],y=list[i+1],r=list[i+2];
        ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,Math.PI*2);
      }
      ctx.fill();
    });
    if(moving||intro>0)schedule();
  }
  function resetMotion() {dx.fill(0);dy.fill(0);vx.fill(0);vy.fill(0);motion.on=false;}
  function update() {
    const available=stage.dataset.orbit==="true" && stage.dataset.project==="roll";
    button.hidden=!available;
    button.setAttribute("aria-pressed",String(enabled));
    button.setAttribute("aria-label",enabled?"看材質，目前為點陣顯示":"看點陣，目前為材質顯示");
    button.textContent=enabled?"看材質":"看點陣";
    button.title=enabled?"切回材質顯示":"切換點陣顯示";
    const src=image.getAttribute("src")||"";
    const match=src.match(/roll-(\d+)\.webp(?:[?#]|$)/);
    frame=match?Math.min(field.frames.length-1,+match[1]):0;
    const previous=active;
    active=available && enabled;
    stage.dataset.dotRendering=String(active);
    if(active) {
      if(!previous) {appearance=performance.now();resetMotion();resize();}
      schedule();
    } else {
      resetMotion();cancelAnimationFrame(pending);pending=0;
    }
  }
  function push(event) {
    if(!active||reduced.matches||!event.isPrimary)return;
    const rect=space.getBoundingClientRect();
    const x=event.clientX-rect.left,y=event.clientY-rect.top;
    if(x<0||y<0||x>rect.width||y>rect.height) {release();return;}
    motion.x=x;motion.y=y;motion.on=true;schedule();
  }
  function release() {if(motion.on) {motion.on=false;schedule();}}
  button.addEventListener("click",()=>{enabled=!enabled;update();});
  space.addEventListener("pointermove",push,{passive:true});
  space.addEventListener("pointerdown",push,{passive:true});
  space.addEventListener("pointerleave",release);
  space.addEventListener("pointercancel",release);
  space.addEventListener("pointerup",event=>{if(event.pointerType!=="mouse")release();});
  new MutationObserver(update).observe(image,{attributes:true,attributeFilter:["src"]});
  new MutationObserver(update).observe(stage,{attributes:true,attributeFilter:["data-orbit","data-project"]});
  new ResizeObserver(resize).observe(space);
  if("IntersectionObserver" in window) new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(visible)schedule(); else {cancelAnimationFrame(pending);pending=0;resetMotion();}
  }).observe(stage);
  reduced.addEventListener("change",()=>{resetMotion();schedule();});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)schedule();});
  update();
})();
