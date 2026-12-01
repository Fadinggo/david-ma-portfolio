(() => {
  const opener = document.querySelector('#open-directory');
  const scenes = [...document.querySelectorAll('section.scene[data-slug][data-category][data-title]')];
  if (!opener || !scenes.length) return;

  const groups = new Map();
  for (const scene of scenes) {
    const name = scene.dataset.category;
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(scene);
  }
  const sections = [...groups];
  const covers = ['roll', 'beauty-peony', 'tinta', 'lingshan', 'noto'];
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const norm = text => (text || '').normalize('NFKC').toLocaleLowerCase().replace(/[\s·・‐‑–—_-]/g,'');
  const terms = new Map(scenes.map(scene => [scene,norm([scene.dataset.title,scene.dataset.en,scene.dataset.slug,scene.dataset.category].join(' '))]));

  const dialog = document.createElement('dialog');
  dialog.className = 'directory-dialog';
  dialog.id = 'works-directory';
  dialog.setAttribute('aria-labelledby','directory-heading');
  dialog.innerHTML = `
    <div class="directory-shell">
      <header class="directory-head">
        <h2 id="directory-heading">跳至作品</h2>
        <label class="directory-search">
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="10" cy="10" r="6.6"/><path d="m15.2 15.2 5 5"/></svg>
          <input type="search" aria-label="搜尋全部作品" placeholder="搜尋全部作品" autocomplete="off" />
        </label>
        <button class="directory-close" type="button" aria-label="關閉作品導覽"><span aria-hidden="true">×</span></button>
      </header>
      <div class="directory-folds" role="tablist" aria-label="作品分類"></div>
      <div class="directory-collection">
        <div class="directory-subhead">
          <p class="directory-legend" aria-live="polite" aria-atomic="true"></p>
          <div class="directory-arrows">
            <button type="button" aria-label="往前瀏覽作品"><span aria-hidden="true">←</span></button>
            <button type="button" aria-label="往後瀏覽作品"><span aria-hidden="true">→</span></button>
          </div>
        </div>
        <div class="directory-strip" id="directory-picks" role="tabpanel"></div>
      </div>
    </div>`;
  document.body.append(dialog);
  opener.setAttribute('aria-haspopup','dialog');
  opener.setAttribute('aria-controls',dialog.id);
  opener.setAttribute('aria-expanded','false');
  const root = dialog.querySelector('.directory-folds');
  const strip = dialog.querySelector('.directory-strip');
  const search = dialog.querySelector('input');
  const legend = dialog.querySelector('.directory-legend');
  const arrows = dialog.querySelector('.directory-arrows');
  const [prev, next] = arrows.children;
  let active = -1;
  let destination = null;
  let built = false;
  let frame = 0;
  let intent = '';
  let openTimer, exitTimer, panFrame=0, panVelocity=0, panTime=0, scrollQuietUntil=0;
  let previewCard=null, previewFold=null;

  function stopPan() {
    cancelAnimationFrame(panFrame);
    panFrame=0;panTime=0;panVelocity=0;
  }
  function clearPreview() {
    previewCard?.classList.remove('is-previewed');
    previewFold?.classList.remove('is-previewing');
    dialog.classList.remove('has-project-preview');
    previewCard=null;previewFold=null;
  }
  function preview(card) {
    if (!card || card===previewCard) return;
    const scene=scenes.find(item=>item.dataset.slug===card.dataset.go);
    const index=sections.findIndex(([name])=>name===scene?.dataset.category);
    if (index<0) return;
    clearPreview();
    previewCard=card;previewFold=root.children[index];
    const image=previewFold.querySelector('.directory-audition');
    image.src=scene.dataset.thumb;
    previewFold.querySelector('.directory-work-title').textContent=scene.dataset.title;
    card.classList.add('is-previewed');previewFold.classList.add('is-previewing');
    dialog.classList.add('has-project-preview');
  }
  function advancePan(now) {
    panFrame=0;
    if (!panVelocity || !dialog.open) return;
    const step=Math.min(32,now-(panTime||now-16))/1000;
    panTime=now;
    const previous=strip.scrollLeft;
    strip.scrollLeft+=panVelocity*step;
    if (Math.abs(strip.scrollLeft-previous)<.1) {stopPan();return;}
    panFrame=requestAnimationFrame(advancePan);
  }
  function trackPointer(event) {
    if (!finePointer.matches || event.pointerType!=='mouse' || event.buttons) return;
    const bounds=strip.getBoundingClientRect();
    if (strip.scrollWidth-strip.clientWidth<2) return;
    const edge=Math.min(122,Math.max(48,bounds.width*.16));
    const left=Math.max(0,1-(event.clientX-bounds.left)/edge);
    const right=Math.max(0,1-(bounds.right-event.clientX)/edge);
    const amount=Math.max(-1,Math.min(1,right-left));
    if (Math.abs(amount)<.08) {stopPan();return;}
    if (reduced.matches) {
      if (Math.abs(amount)>.83) strip.scrollLeft=amount>0?strip.scrollWidth:0;
      return;
    }
    panVelocity=Math.sign(amount)*Math.max(85,amount*amount*Math.max(820,bounds.width*1.6));
    if (!panFrame) panFrame=requestAnimationFrame(advancePan);
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  function thumb(scene, lazy=true) {
    const img = document.createElement('img');
    img.alt = '';
    img.decoding = 'async';
    if (lazy) img.loading = 'lazy';
    const source = scene.dataset.thumb;
    if (source) img.src = source;
    return img;
  }
  function updateArrows() {
    const limit = strip.scrollWidth - strip.clientWidth;
    arrows.hidden = limit < 2;
    prev.disabled = strip.scrollLeft < 2;
    next.disabled = strip.scrollLeft >= limit - 2;
  }
  function scheduleArrows() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(updateArrows);
  }
  function showWorks(projects, label) {
    stopPan();
    clearPreview();
    const fragment = document.createDocumentFragment();
    for (const scene of projects) {
      const card = el('button','directory-project');
      card.type = 'button';
      card.dataset.go = scene.dataset.slug;
      const media = el('span','directory-preview');
      media.append(thumb(scene));
      const title = el('span','directory-name',scene.dataset.title);
      card.append(media,title);
      fragment.append(card);
    }
    if (!projects.length) fragment.append(el('p','directory-empty','試試作品名稱、英文名或分類。'));
    legend.textContent = label + '　／　' + projects.length + ' 件';
    strip.replaceChildren(fragment);
    strip.scrollLeft = 0;
    scheduleArrows();
  }
  function choose(index, explicit=false) {
    if (search.value.trim() && !explicit) return;
    if (index === active && !search.value.trim()) return;
    active = index;
    search.value = '';
    dialog.classList.remove('directory-searching');
    [...root.children].forEach((button,i) => {
      button.setAttribute('aria-selected',String(i===index));
      button.tabIndex = i===index ? 0 : -1;
    });
    strip.setAttribute('aria-labelledby',root.children[index].id);
    strip.removeAttribute('aria-label');
    showWorks(sections[index][1],sections[index][0]);
  }
  function build() {
    if (built) return;
    built = true;
    sections.forEach(([name, projects],i) => {
      const button = el('button','directory-fold');
      button.type = 'button';
      button.id = 'directory-fold-' + i;
      button.setAttribute('role','tab');
      button.setAttribute('aria-controls',strip.id);
      button.setAttribute('aria-label',name + '，' + projects.length + ' 件作品');
      const cover = projects.find(scene => covers.includes(scene.dataset.slug)) || projects[0];
      const pane = el('span','directory-glass');
      const audition = el('img','directory-audition');
      audition.alt='';
      pane.append(thumb(cover,false),audition);
      const caption = el('span','directory-label');
      caption.append(el('span','directory-fold-name',name),el('span','directory-count',String(projects.length) + ' 件'),el('span','directory-work-title'));
      button.append(pane,caption);
      button.addEventListener('pointerenter',e => {
        if (finePointer.matches && e.pointerType!=='touch') {clearPreview();choose(i);}
      });
      button.addEventListener('focus',() => choose(i));
      button.addEventListener('click',() => choose(i,true));
      root.append(button);
    });
  }
  function positionPanel() {
    dialog.style.setProperty('--directory-anchor',Math.ceil(opener.getBoundingClientRect().bottom+9)+'px');
  }
  function cancelTimers() {clearTimeout(openTimer);clearTimeout(exitTimer);}
  function closePeek() {
    cancelTimers();
    if(intent!=='peek') return;
    stopPan();clearPreview();
    intent='';delete dialog.dataset.intent;
    dialog.removeAttribute('open');
    opener.setAttribute('aria-expanded','false');
  }
  function openDirectory(mode, focusTarget=null) {
    cancelTimers();
    if(intent==='pinned' || (mode==='peek' && dialog.open)) return;
    positionPanel();
    if (intent==='peek') {
      // Removing the non-modal attribute permits showModal() without a queued native close event.
      dialog.removeAttribute('open');
      intent='pinned';dialog.dataset.intent=intent;
      dialog.showModal();
      (focusTarget || root.children[active]).focus({preventScroll:true});
      return;
    }
    build();
    destination=null;
    search.value='';
    active=-1;
    const middle = innerHeight * .45;
    const current = scenes.find(scene => scene.dataset.slug===window.Exhibition?.current) || scenes.find(scene => {
      const bounds = scene.getBoundingClientRect();
      return bounds.top <= middle && bounds.bottom > middle;
    });
    const index = Math.max(0,sections.findIndex(([name]) => name===current?.dataset.category));
    choose(index,true);
    intent=mode;dialog.dataset.intent=mode;
    opener.setAttribute('aria-expanded','true');
    if(mode==='peek') {
      // Native inertness and focus trapping are reserved for deliberate activation.
      dialog.setAttribute('open','');
    } else {
      root.children[index].setAttribute('autofocus','');
      dialog.showModal();
      root.children[index].removeAttribute('autofocus');
      root.children[index].focus({preventScroll:true});
    }
    scheduleArrows();
  }
  opener.addEventListener('click',()=>openDirectory('pinned'));
  opener.addEventListener('pointerenter',event=>{
    clearTimeout(exitTimer);
    if (!finePointer.matches || event.pointerType!=='mouse' || dialog.open || event.buttons || performance.now()<scrollQuietUntil) return;
    openTimer=setTimeout(()=>{
      if (opener.matches(':hover') && performance.now()>=scrollQuietUntil) openDirectory('peek');
    },430);
  });
  function exitSoon() {clearTimeout(openTimer);clearTimeout(exitTimer);if(intent==='peek')exitTimer=setTimeout(closePeek,240);}
  opener.addEventListener('pointerleave',exitSoon);
  dialog.addEventListener('pointerenter',()=>clearTimeout(exitTimer));
  dialog.addEventListener('pointerleave',exitSoon);
  function quietOnScroll() {scrollQuietUntil=performance.now()+420;clearTimeout(openTimer);}
  window.addEventListener('scroll',quietOnScroll,{passive:true});
  window.addEventListener('wheel',event=>{
    quietOnScroll();
    if(intent==='peek' && Math.abs(event.deltaY)>Math.abs(event.deltaX)) closePeek();
  },{capture:true,passive:true});
  window.addEventListener('blur',closePeek);
  window.addEventListener('resize',()=>{if(dialog.open) positionPanel();});
  document.addEventListener('keydown',event=>{
    if(intent!=='peek') return;
    if(event.key==='Escape') {event.preventDefault();closePeek();}
    else if(event.key==='Tab' && !dialog.contains(event.target)) closePeek();
  });
  dialog.addEventListener('focusin',event=>{
    if(intent==='peek' && event.target!==dialog) openDirectory('pinned',event.target);
  });
  root.addEventListener('keydown',event => {
    const index = [...root.children].indexOf(event.target);
    if (index<0) return;
    const length = sections.length;
    const where = {ArrowRight:(index+1)%length,ArrowLeft:(index+length-1)%length,ArrowDown:(index+1)%length,ArrowUp:(index+length-1)%length,Home:0,End:length-1};
    if (!(event.key in where)) return;
    event.preventDefault();
    choose(where[event.key],true);
    root.children[where[event.key]].focus({preventScroll:true});
  });
  search.addEventListener('input',() => {
    const raw = search.value.trim();
    if (!raw) {
      const restore = active;
      active=-1;
      choose(restore,true);
      return;
    }
    dialog.classList.add('directory-searching');
    [...root.children].forEach(button => button.setAttribute('aria-selected','false'));
    strip.removeAttribute('aria-labelledby');
    strip.setAttribute('aria-label','符合搜尋的作品');
    const words = raw.split(/\s+/).map(norm);
    const results = scenes.filter(scene => words.every(word => terms.get(scene).includes(word)));
    showWorks(results,results.length ? '搜尋結果' : '沒有符合的作品');
  });
  search.addEventListener('keydown',event => {
    if (event.key === 'ArrowDown' && strip.querySelector('button')) {
      event.preventDefault();
      strip.querySelector('button').focus();
    }
  });
  strip.addEventListener('click',event => {
    const button = event.target.closest('[data-go]');
    if (!button) return;
    destination = scenes.find(scene => scene.dataset.slug===button.dataset.go);
    // A click on a hovered thumbnail is an explicit selection even before the panel is pinned.
    if (intent==='peek') {
      openDirectory('pinned',button);
    }
    dialog.close();
  });
  strip.addEventListener('pointerover',event=>{
    if(finePointer.matches && event.pointerType==='mouse')preview(event.target.closest('[data-go]'));
  });
  strip.addEventListener('pointermove',trackPointer);
  strip.addEventListener('pointerdown',stopPan);
  strip.addEventListener('pointerleave',()=>{
    stopPan();
    if(!strip.contains(document.activeElement))clearPreview();
  });
  strip.addEventListener('focusin',event=>preview(event.target.closest('[data-go]')));
  strip.addEventListener('focusout',event=>{if(!strip.contains(event.relatedTarget))clearPreview();});
  strip.addEventListener('keydown',event => {
    const card = event.target.closest('[data-go]');
    if (!card || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    const targets = [...strip.querySelectorAll('[data-go]')];
    const step = event.key === 'ArrowLeft' ? -1 : 1;
    const position = event.key === 'Home' ? 0 : event.key === 'End' ? targets.length-1 : Math.min(targets.length-1,Math.max(0,targets.indexOf(card)+step));
    event.preventDefault();
    targets[position].focus({preventScroll:true});
    targets[position].scrollIntoView({block:'nearest',inline:'nearest',behavior:reduced.matches?'instant':'smooth'});
  });
  [prev,next].forEach((button,i) => button.addEventListener('click',() => {
    strip.scrollBy({left:(i ? 1 : -1)*strip.clientWidth*.8,behavior:reduced.matches?'instant':'smooth'});
  }));
  strip.addEventListener('scroll',scheduleArrows,{passive:true});
  if ('ResizeObserver' in window) new ResizeObserver(scheduleArrows).observe(strip);
  const dismiss=()=>intent==='peek'?closePeek():dialog.close();
  dialog.querySelector('.directory-close').addEventListener('click',dismiss);
  dialog.addEventListener('click',event => {if(event.target===dialog)dismiss();});
  dialog.addEventListener('keydown',event => {
    if (event.key==='Escape') {event.preventDefault();dismiss();}
  });
  dialog.addEventListener('close',() => {
    stopPan();clearPreview();cancelTimers();
    intent='';delete dialog.dataset.intent;opener.setAttribute('aria-expanded','false');
    scrollQuietUntil=performance.now()+420;
    const chosen = destination;
    destination=null;
    if (!chosen) {opener.focus({preventScroll:true});return;}
    if (!chosen.hasAttribute('tabindex')) chosen.tabIndex=-1;
    chosen.focus({preventScroll:true});
    if (typeof window.Exhibition?.go==='function') window.Exhibition.go(chosen.dataset.slug);
    else chosen.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
  });
})();
