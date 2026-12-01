(() => {
  const opener = document.getElementById('play-reel');
  if (!opener || !window.HTMLDialogElement) return;
  const reduce = matchMedia('(prefers-reduced-motion:reduce)');
  const scenes = [
    {id:'roll', title:'ROLL', name:'ROLL 咖啡賽車', detail:'概念機車環繞視角', image:'assets/projects/roll/1.webp'},
    {id:'ferro', title:'Ferrofluid', name:'磁流體盆栽音響', detail:'玻璃、磁流體與聲音', image:'assets/projects/ferrofluid/1.webp', alt:'assets/projects/ferrofluid/3.webp'},
    {id:'fire', title:'Fire Pan', name:'火盤', detail:'從產品外觀到零件分解', image:'assets/projects/fire-pan/1.webp', alt:'assets/projects/fire-pan/2.webp'},
    {id:'lancelot', title:'Lancelot', name:'Lancelot 騎士機殼', detail:'機殼的外觀與桌面配置', image:'assets/projects/lancelot/1.webp', alt:'assets/projects/lancelot/2.webp'}
  ];
  const duration = 16000;
  const chapter = duration / scenes.length;
  const cap = n => Math.max(0,Math.min(1,n));
  const pad = n => String(n).padStart(2,'0');
  const dialog = document.createElement('dialog');
  dialog.id='dm-reel';
  dialog.setAttribute('aria-labelledby','rf-title');
  dialog.innerHTML = `<div class="rf-layout">
    <header class="rf-head"><p id="rf-title"><b>David Ma</b><span>作品精選</span></p><button class="rf-close" type="button" aria-label="關閉精選展演"><span aria-hidden="true">×</span> 關閉</button></header>
    <div class="rf-screen"><div class="rf-halo" aria-hidden="true"></div><p class="rf-type" lang="en" aria-hidden="true"></p><div class="rf-art"><img class="rf-main" alt=""><img class="rf-second" alt=""></div><div class="rf-shutter" aria-hidden="true"></div>
    <div class="rf-id"><p class="rf-kind"></p><h2 class="rf-name"></h2></div><span class="rf-counter" aria-hidden="true"></span></div>
    <div class="rf-controls"><div class="rf-bar"><button class="rf-toggle" type="button"></button><span class="rf-clock"></span><label class="rf-seek"><span class="rf-sr">展演進度</span><input type="range" min="0" max="16000" step="100" value="0"></label></div><div class="rf-cuts" aria-label="選擇作品">${scenes.map((s,i)=>`<button type="button" data-cut="${i}" aria-label="跳至${s.name}"><i>${pad(i+1)}</i><b>${s.title}</b></button>`).join('')}</div></div>
    </div>`;
  document.body.append(dialog);
  const get = s => dialog.querySelector(s);
  const screen=get('.rf-screen'), toggle=get('.rf-toggle'), clock=get('.rf-clock'), seek=get('.rf-seek input');
  const main=get('.rf-main'), second=get('.rf-second'), cuts=[...dialog.querySelectorAll('[data-cut]')];
  let elapsed=0, active=-1, running=false, last=0, frame=0, lastOrbit='', pendingSeek=false, loaded=false;
  const depot=new Map();
  const orbit=[];
  let nextFrame=1, fetching=0;
  const currentView = () => Math.min(scenes.length-1, Math.floor(elapsed/chapter));
  function image(url) {
    if (!depot.has(url)) {
      const item=new Image();item.decoding='async';item.src=url;depot.set(url,item);
    }
    return depot.get(url);
  }
  function queue() {
    while(dialog.open && fetching<4 && nextFrame<orbit.length) {
      const found=image(orbit[nextFrame++]);
      if (found.complete) continue;
      fetching++;
      const done=()=>{fetching--;queue();};
      found.addEventListener('load',done,{once:true});
      found.addEventListener('error',done,{once:true});
    }
  }
  function prepare() {
    if (loaded) {queue();return;}
    loaded=true;
    const stage=document.querySelector('#selected[data-count]');
    const count=Math.max(1,Math.min(120,Number(stage?.dataset.count)||1));
    const folder=matchMedia('(max-width:700px)').matches ? 'orbit-mobile' : 'orbit';
    const limited=navigator.connection?.saveData || reduce.matches;
    const samples=limited?1:Math.min(36,count);
    for(let i=0;i<samples;i++){
      const index=Math.floor(i*count/samples);
      orbit.push('assets/'+folder+'/roll-'+pad(index)+'.webp');
    }
    image(orbit[0]).addEventListener('load',()=>{if(dialog.open && active===0 && !running)draw();},{once:true});
    scenes.forEach(s=>{image(s.image);if(s.alt) image(s.alt);});
    queue();
  }
  function rotate(progress) {
    const desired=Math.min(orbit.length-1,Math.floor(cap(progress)*orbit.length));
    for(let n=desired;n>=0;n--){
      const src=orbit[n], asset=depot.get(src);
      if (asset?.complete && asset.naturalWidth>0) {
        if (src!==lastOrbit) {main.src=src;lastOrbit=src;}
        return;
      }
    }
  }
  function draw() {
    const index=currentView(), scene=scenes[index], p=cap((elapsed-index*chapter)/chapter);
    if (index!==active) {
      active=index;lastOrbit='';screen.dataset.scene=scene.id;
      get('.rf-type').textContent=scene.title;
      get('.rf-name').textContent=scene.name;
      get('.rf-kind').textContent=scene.detail;
      get('.rf-counter').textContent=pad(index+1)+' / '+pad(scenes.length);
      main.src=scene.image;
      main.alt=scene.name;
      if(scene.alt){second.src=scene.alt;second.hidden=false;} else {second.hidden=true;second.removeAttribute('src');}
      cuts.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===active)));
    }
    const still=reduce.matches;
    if(index===0) rotate(still?0:p);
    // Mask opens from a dark seam; the next cut briefly closes it. No full-screen flash.
    const reveal=still?1:1-Math.pow(1-cap(p/.18),3);
    const exit=still||elapsed===duration?0:cap((p-.90)/.10);
    screen.style.setProperty('--rf-p',still?'.52':p.toFixed(4));
    screen.style.setProperty('--rf-reveal',reveal.toFixed(4));
    screen.style.setProperty('--rf-exit',(exit*exit).toFixed(4));
    screen.style.setProperty('--rf-mix',still?'.5':cap((p-.38)/.24).toFixed(4));
    seek.value=String(elapsed);
    const seconds=Math.floor(elapsed/1000);
    if(clock.dataset.seconds!==String(seconds)){
      clock.dataset.seconds=String(seconds);
      seek.setAttribute('aria-valuetext',seconds+' 秒，共 16 秒');
      clock.textContent='00:'+pad(seconds)+' / 00:16';
    }
    seek.style.setProperty('--rf-progress',(100*elapsed/duration).toFixed(2)+'%');
  }
  function setRunning(play) {
    if(frame) cancelAnimationFrame(frame);
    frame=0;running=play && dialog.open;
    toggle.textContent=running?'暫停':elapsed>=duration?'重播':'播放';
    toggle.setAttribute('aria-label',running?'暫停展演':elapsed>=duration?'重新播放展演':'播放展演');
    toggle.dataset.running=String(running);
    if(running){last=performance.now();frame=requestAnimationFrame(tick);}
  }
  function tick(now) {
    if(!running || !dialog.open) return;
    elapsed=Math.min(duration,elapsed+(now-last));last=now;draw();
    if(elapsed>=duration){setRunning(false);return;}
    frame=requestAnimationFrame(tick);
  }
  function jump(i){
    elapsed=Math.max(0,Math.min(scenes.length-1,i))*chapter+(reduce.matches?0:350);
    last=performance.now();draw();setRunning(running);
  }
  function togglePlay(){
    if(elapsed>=duration) {elapsed=0;active=-1;draw();}
    setRunning(!running);
  }
  opener.addEventListener('click',()=>{
    if(dialog.open)return;
    dialog.showModal();prepare();elapsed=reduce.matches?0:260;active=-1;draw();
    setRunning(!reduce.matches);get('.rf-close').focus({preventScroll:true});
  });
  get('.rf-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{setRunning(false);pendingSeek=false;opener.focus({preventScroll:true});});
  cuts.forEach((b,i)=>b.addEventListener('click',()=>jump(i)));
  toggle.addEventListener('click',togglePlay);
  seek.addEventListener('pointerdown',()=>{pendingSeek=running;setRunning(false);});
  seek.addEventListener('input',()=>{elapsed=Number(seek.value);last=performance.now();draw();});
  function finishSeek(){if(pendingSeek){pendingSeek=false;setRunning(elapsed<duration);}}
  seek.addEventListener('change',finishSeek);seek.addEventListener('pointerup',finishSeek);seek.addEventListener('pointercancel',finishSeek);
  dialog.addEventListener('keydown',e=>{
    if(e.altKey || e.ctrlKey || e.metaKey || e.target===seek) return;
    if(e.key==='ArrowLeft' || e.key==='ArrowRight'){e.preventDefault();jump(active+(e.key==='ArrowRight'?1:-1));}
    if(e.code==='Space' && e.target.tagName!=='BUTTON'){e.preventDefault();togglePlay();}
  });
  reduce.addEventListener('change',()=>{if(dialog.open && reduce.matches){setRunning(false);draw();}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden && dialog.open)setRunning(false);});
})();
