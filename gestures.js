(() => {
  const sections = [...document.querySelectorAll('.chapter[data-section]')];
  if (!sections.length) return;
  const fine = matchMedia('(any-hover:hover) and (any-pointer:fine)');
  const coarse = matchMedia('(pointer:coarse)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const orbit = document.querySelector('.chapter-art[data-gesture="orbit"]');
  const first = orbit?.closest('.chapter');
  const model = orbit?.querySelector('#roll-art') || orbit;
  const surface = document.getElementById('roll-surface');
  const materialButton = document.getElementById('roll-material');
  const readout = document.getElementById('roll-angle');
  const gallery = new Map();
  const blockedClicks = new WeakMap();
  const fingers = new Set();
  const textures = new Map();
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const wrap = v => v - Math.floor(v);
  let active = first, scrollProgress = 0, manual = 0, angle = 0, look = 0, aim = 0;
  let textureKey = '', textureTicket = 0, pinned = false, showingMaterial = false;
  let hoverMaterial = false, materialTimer = 0, lookFrame = 0, lastLook = 0;
  let touchMode = coarse.matches, holdInk = false, gesture = null;

  function syncInk() {
    window.RollInk?.setVisible(active===first && !holdInk && model?.dataset.surface!=='true');
  }
  function applyTexture() {
    if (!surface || !showingMaterial || active!==first) return;
    const frame = Math.round(angle*36)%36;
    const folder = matchMedia('(max-width:700px)').matches ? 'orbit-mobile' : 'orbit';
    const key = folder+'/'+frame;
    if (textureKey===key) return;
    textureKey=key;
    const ticket=++textureTicket;
    if (!textures.has(key)) {
      const img = new Image();
      const loaded = new Promise(resolve=>{
        img.onload=()=>resolve(img);
        img.onerror=()=>{textures.delete(key);resolve(null);};
      });
      textures.set(key,loaded);
      img.src='assets/'+folder+'/roll-'+String(frame).padStart(2,'0')+'.webp';
    }
    textures.get(key).then(img=>{
      if (ticket!==textureTicket || !img || !showingMaterial || active!==first) return;
      surface.src=img.src;surface.hidden=false;model.dataset.surface='true';syncInk();
    });
  }
  function paint() {
    if (!orbit || active!==first) return;
    const base = touchMode || reduced.matches ? 0 : clamp(scrollProgress/.53,0,1);
    angle=wrap(base+manual+(touchMode || reduced.matches ? 0 : look*.16));
    const degrees=Math.round(angle*360)%360;
    if (readout) readout.textContent=String(degrees).padStart(3,'0')+'°';
    orbit.dataset.angle=String(degrees);
    window.RollInk?.seek(angle);
    applyTexture();
  }
  function steer(time) {
    lookFrame=0;
    if (active!==first || touchMode || reduced.matches) {look=aim=0;lastLook=0;return;}
    const dt=Math.min(48,lastLook?time-lastLook:17);lastLook=time;
    look+=(aim-look)*(1-Math.exp(-dt/65));
    if (Math.abs(aim-look)<.001) {look=aim;lastLook=0;} else lookFrame=requestAnimationFrame(steer);
    paint();
  }
  function aimAt(value) {
    if (aim===value && !lookFrame) return;
    aim=value;
    if (!lookFrame) lookFrame=requestAnimationFrame(steer);
  }
  function setMaterial() {
    showingMaterial=pinned||hoverMaterial;
    if (materialButton) {
      materialButton.setAttribute('aria-pressed',String(pinned));
      materialButton.textContent=pinned?'看點陣':hoverMaterial?'固定材質':'看材質';
    }
    if (showingMaterial) applyTexture();
    else if (surface && model) {
      ++textureTicket;textureKey='';surface.hidden=true;delete model.dataset.surface;syncInk();
    }
  }
  function endMaterialPreview() {
    clearTimeout(materialTimer);hoverMaterial=false;setMaterial();
  }
  if (materialButton) {
    materialButton.addEventListener('pointerenter',event=>{
      if (event.pointerType!=='mouse' || !fine.matches || pinned) return;
      clearTimeout(materialTimer);
      materialTimer=setTimeout(()=>{hoverMaterial=true;setMaterial();},140);
    });
    materialButton.addEventListener('pointerleave',endMaterialPreview);
    materialButton.addEventListener('click',()=>{
      clearTimeout(materialTimer);pinned=!pinned;hoverMaterial=false;setMaterial();
    });
  }
  function select(art,index) {
    const photos=gallery.get(art);
    if (!photos?.length) return;
    index=clamp(index,0,photos.length-1);
    if (art.dataset.detailIndex===String(index) && photos[index].classList.contains('is-feature')) return;
    art.dataset.detailIndex=String(index);
    photos.forEach((item,i)=>item.classList.toggle('is-feature',i===index));
    const item=photos[index],img=item.matches('img')?item:item.querySelector('img');
    const section=art.closest('.chapter');
    const indexText=section?.querySelector('.view-index');
    const caption=section?.querySelector('.view-caption');
    if(indexText)indexText.textContent=String(index+1).padStart(2,'0')+' / '+String(photos.length).padStart(2,'0');
    if(caption)caption.textContent=item.dataset.caption || img?.dataset.caption || img?.alt || '';
  }
  for (const art of document.querySelectorAll('.chapter-art[data-gesture]')) {
    if(!art.hasAttribute('tabindex'))art.tabIndex=0;
    if(!art.hasAttribute('role'))art.setAttribute('role','group');
    if(!art.hasAttribute('aria-label'))art.setAttribute('aria-label',art===orbit?'環繞作品，左右方向鍵旋轉':'作品細節，左右方向鍵切換圖片');
    const photos=[...art.querySelectorAll('.detail-image')];
    if (photos.length) {gallery.set(art,photos);select(art,0);}
    // Browsers can discard a near-45° scroll when pan-y is the only allowed axis.
    // Leave native pan and pinch enabled, reserving only a confirmed single-finger horizontal drag.
    art.addEventListener('touchmove',event=>{
      if(event.cancelable && event.touches.length===1 && gesture?.art===art && gesture.axis==='horizontal')event.preventDefault();
    },{passive:false});
    function hovered(event) {
      const item=event.target.closest?.('.detail-image');
      if(item && event.pointerType==='mouse' && fine.matches && !event.buttons && !gesture) select(art,photos.indexOf(item));
    }
    art.addEventListener('pointerover',hovered);
    art.addEventListener('focusin',event=>{
      const item=event.target.closest?.('.detail-image');
      if(item)select(art,photos.indexOf(item));
    });
    art.addEventListener('click',event=>{
      if (event.detail && performance.now()<(blockedClicks.get(art)||0)) {
        event.preventDefault();event.stopImmediatePropagation();return;
      }
      const item=event.target.closest?.('.detail-image');
      if (item) select(art,photos.indexOf(item));
    },true);
    art.addEventListener('keydown',event=>{
      if (event.target!==art && event.target.closest('button,a,input,select,textarea')) return;
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      const direction=event.key==='ArrowRight'?1:-1;
      if (art===orbit) {
        if(event.key==='Home'||event.key==='End')manual-=angle;
        else manual+=direction*(event.shiftKey?1/12:1/36);
        paint();
      } else {
        const next=event.key==='Home'?0:event.key==='End'?photos.length-1:Number(art.dataset.detailIndex||0)+direction;
        select(art,next);
        if(event.target.closest('.detail-image'))photos[clamp(next,0,photos.length-1)]?.focus({preventScroll:true});
      }
    });
  }
  function release(block=false) {
    if (!gesture) return;
    const {art,id}=gesture;
    if (block) blockedClicks.set(art,performance.now()+520);
    gesture=null;
    delete art.dataset.axis;
    if (art.hasPointerCapture?.(id)) art.releasePointerCapture(id);
    holdInk=false;syncInk();
  }
  document.addEventListener('pointerdown',event=>{
    if (event.pointerType!=='touch' && event.pointerType!=='pen') return;
    if(event.pointerType==='touch')fingers.add(event.pointerId);
    if (fingers.size>1 || !event.isPrimary) {release(true);return;}
    const art=event.target.closest?.('.chapter-art[data-gesture]');
    if(!art || document.querySelector('dialog[open]'))return;
    const control=event.target.closest?.('a,button,input,select,textarea,[contenteditable="true"]');
    if(control && !control.matches('.detail-image'))return;
    blockedClicks.delete(art);
    if(art===orbit) {
      if(!touchMode){touchMode=true;manual=angle;aim=look=0;}
      holdInk=true;syncInk();
    }
    gesture={art,id:event.pointerId,x:event.clientX,y:event.clientY,width:Math.max(1,art.clientWidth),
      startAngle:angle,startIndex:Number(art.dataset.detailIndex||0),axis:'pending',moved:false};
  },{capture:true,passive:true});
  document.addEventListener('pointermove',event=>{
    const g=gesture;
    if(!g || g.id!==event.pointerId || fingers.size>1) return;
    const dx=event.clientX-g.x,dy=event.clientY-g.y,ax=Math.abs(dx),ay=Math.abs(dy);
    if(Math.hypot(dx,dy)>=8)g.moved=true;
    if(g.axis==='pending') {
      if(Math.max(ax,ay)<11)return;
      // A hesitant diagonal is handed to the browser for the remainder of this contact.
      g.axis=ax>=ay*1.65?'horizontal':'native';
      if(g.axis==='native')return;
      g.art.dataset.axis='horizontal';
      try{g.art.setPointerCapture(g.id);}catch{}
      holdInk=false;syncInk();
    }
    if(g.axis!=='horizontal')return;
    if(g.art===orbit){manual=g.startAngle-dx/Math.max(180,g.width*1.12);paint();}
    else {
      const increment=Math.abs(dx)>=clamp(g.width*.13,30,55)?-Math.sign(dx):0;
      select(g.art,g.startIndex+increment);
    }
  },{capture:true,passive:true});
  function endContact(event) {
    fingers.delete(event.pointerId);
    if(gesture?.id===event.pointerId)release(gesture.moved || event.type==='pointercancel');
  }
  document.addEventListener('pointerup',endContact,{capture:true,passive:true});
  document.addEventListener('pointercancel',endContact,{capture:true,passive:true});
  window.addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse' || !fine.matches || reduced.matches || active!==first || gesture || fingers.size || document.querySelector('dialog[open]'))return;
    if(event.target.closest?.('header,nav,button,a,input,dialog'))return;
    touchMode=false;
    const x=clamp(event.clientX/Math.max(1,innerWidth)*2-1,-1,1);
    aimAt(Math.sign(x)*Math.max(0,Math.abs(x)-.055)/.945);
  },{passive:true});
  window.addEventListener('pointerout',event=>{if(event.pointerType==='mouse'&&!event.relatedTarget)aimAt(0);});
  window.addEventListener('blur',()=>{fingers.clear();release(true);aimAt(0);endMaterialPreview();});
  reduced.addEventListener('change',()=>{aim=look=0;paint();});
  function update(section,progress=0) {
    const next=typeof section==='string'?sections.find(s=>s.dataset.section===section):section;
    if(active!==next) {
      active=next;
      if(gesture && gesture.art.closest('.chapter')!==active)release(true);
      if(active!==first){clearTimeout(materialTimer);hoverMaterial=false;aim=look=0;++textureTicket;textureKey='';}
      setMaterial();syncInk();
    }
    scrollProgress=clamp(Number(progress)||0,0,1);
    paint();
  }
  window.ChapterArt={update};
  syncInk();paint();
})();
