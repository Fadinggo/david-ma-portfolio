(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canMove = () => !reduced.matches && typeof Element.prototype.animate === 'function';
  const travelKey = 'david-ma:door-travel:v1';
  const opening = 'cubic-bezier(.20,.78,.20,1)';
  const closing = 'cubic-bezier(.56,.01,.68,.52)';
  let clearStage = () => {};
  let pageDoors;
  let navigation;
  let navigationTimer;

  function makeDoors(kind) {
    const doors = document.createElement('div');
    doors.className = 'motion-doors ' + kind;
    doors.setAttribute('aria-hidden', 'true');
    doors.inert = true;
    for (let i=0; i<2; i++) {
      const panel = document.createElement('span');
      panel.className = 'motion-door';
      doors.append(panel);
    }
    return doors;
  }
  function animateDoors(doors, movement, duration, direction=1) {
    return [...doors.children].map((panel, i) => {
      const outside = 'translateX(' + (i ? '101%' : '-101%') + ')';
      const closed = 'translateX(0%)';
      const leading = direction === 1 ? i === 0 : i === 1;
      const keyframes = movement === 'switch' ? [
        {transform:outside,offset:0,easing:closing},
        {transform:closed,offset:leading ? .29 : .34},
        {transform:closed,offset:leading ? .41 : .46,easing:opening},
        {transform:outside,offset:1}
      ] : movement === 'open' ? [
        {transform:closed},{transform:outside}
      ] : [{transform:outside},{transform:closed}];
      return panel.animate(keyframes, {
        duration,
        easing: movement === 'switch' ? 'linear' : movement === 'open' ? opening : closing,
        fill:'both'
      });
    });
  }
  function afterAnimation(animations, done) {
    Promise.all(animations.map(animation => animation.finished)).then(done, () => {});
  }

  function prepareExhibit(stage, direction=1) {
    clearStage();
    if (!canMove() || !stage) return null;
    const snapshot = stage.cloneNode(true);
    function freezeStyle(source, target, properties) {
      if (!source || !target) return;
      const style = getComputedStyle(source);
      properties.forEach(key => target.style.setProperty(key,style.getPropertyValue(key),'important'));
    }
    freezeStyle(stage, snapshot, ['background-image','background-color']);
    freezeStyle(stage.querySelector('#exhibit-image'),snapshot.querySelector('#exhibit-image'),
      ['opacity','display','position','object-fit','object-position','transform','z-index']);
    freezeStyle(stage.querySelector('.orbit-floor'),snapshot.querySelector('.orbit-floor'),['opacity']);
    const originalCanvases = stage.querySelectorAll('canvas');
    snapshot.querySelectorAll('canvas').forEach((canvas,index) => {
      const original = originalCanvases[index];
      freezeStyle(original,canvas,['display','opacity','position','top','right','bottom','left','width','height','z-index','transform']);
      if (original.width && original.height) canvas.getContext('2d')?.drawImage(original,0,0);
    });
    snapshot.removeAttribute('id');
    snapshot.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
    snapshot.querySelectorAll('[name]').forEach(el => el.removeAttribute('name'));
    snapshot.querySelectorAll('[loading]').forEach(el => el.removeAttribute('loading'));
    snapshot.classList.add('motion-stage-snapshot');
    snapshot.setAttribute('aria-hidden', 'true');
    snapshot.inert = true;
    const doors = makeDoors('motion-stage-doors');
    let timer = 0;
    const remove = () => {
      clearTimeout(timer);
      doors.remove();
      snapshot.remove();
      if (clearStage === remove) clearStage = () => {};
    };
    clearStage = remove;
    // Insert only once the new state exists. This keeps IDs, events and queries on the live scene.
    return () => {
      if (clearStage !== remove || !canMove()) { remove(); return; }
      stage.append(snapshot, doors);
      const animations = animateDoors(doors, 'switch', 630, direction);
      const cover = snapshot.animate([
        {opacity:1,offset:0},{opacity:1,offset:.35},{opacity:0,offset:.36},{opacity:0,offset:1}
      ],{duration:630,fill:'both'});
      afterAnimation([...animations, cover], remove);
      timer = setTimeout(remove, 850);
    };
  }
  window.PortfolioMotion = {prepareExhibit};

  function clearPage() {
    clearTimeout(navigationTimer);
    pageDoors?.remove();
    pageDoors = null;
    navigation = null;
  }
  function revealPage() {
    clearPage();
    if (!canMove()) return;
    const doors = makeDoors('motion-page-doors');
    pageDoors = doors;
    document.body.append(doors);
    afterAnimation(animateDoors(doors, 'open', 510), () => {
      if (pageDoors === doors) clearPage();
    });
    navigationTimer = setTimeout(() => { if (pageDoors === doors) clearPage(); }, 740);
  }
  function consumeArrival() {
    try {
      const receipt = JSON.parse(sessionStorage.getItem(travelKey) || 'null');
      sessionStorage.removeItem(travelKey);
      return receipt && receipt.path === location.pathname && Date.now() - receipt.at < 15000;
    } catch { return false; }
  }
  function go() {
    if (!navigation) return;
    const target = navigation;
    navigation = null;
    clearTimeout(navigationTimer);
    try { sessionStorage.setItem(travelKey,JSON.stringify({path:target.pathname,at:Date.now()})); } catch {}
    location.assign(target.href);
    // If another handler cancels the browser navigation the current page is still usable.
    navigationTimer = setTimeout(clearPage, 700);
  }
  window.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || !canMove()) return;
    const link = event.target.closest?.('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const target = new URL(link.href,location.href);
    if (target.origin !== location.origin || !/^(https?:|file:)$/.test(target.protocol) || target.pathname === location.pathname) return;
    const isCase = path => /\/projects\/[a-z0-9-]+\.html$/i.test(path);
    const isIndex = path => /\/(?:index\.html)?$/i.test(path);
    if (!(isCase(target.pathname) || (isCase(location.pathname) && isIndex(target.pathname)))) return;
    event.preventDefault();
    if (navigation) { navigation = target; return; }
    clearPage();
    navigation = target;
    pageDoors = makeDoors('motion-page-doors');
    document.body.append(pageDoors);
    afterAnimation(animateDoors(pageDoors, 'close', 245), go);
    navigationTimer = setTimeout(go, 330);
  });
  const arrived = consumeArrival();
  const historyVisit = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
  if (arrived || historyVisit) revealPage();
  window.addEventListener('pagehide', () => { clearPage(); clearStage(); });
  window.addEventListener('pageshow', event => { if (event.persisted) revealPage(); });
  reduced.addEventListener('change', () => {
    if (reduced.matches) { if (navigation) go(); clearPage(); clearStage(); }
  });

  const archive = document.querySelector('#archive');
  if (!archive || !document.querySelector('.theatre')) return;
  const cards = [...archive.querySelectorAll('.tile')];
  const sources = ['roll','tinta','ferrofluid'].map(slug =>
    cards.find(card => new URL(card.href,location.href).pathname.endsWith('/' + slug + '.html'))?.querySelector('.tile-media img')
  ).filter(Boolean);
  if (sources.length !== 3) return;
  const gate = document.createElement('div');
  gate.className = 'motion-index-gate';
  gate.setAttribute('aria-hidden','true');
  const film = document.createElement('div');
  film.className = 'motion-film';
  for (const source of sources) {
    const frame = document.createElement('img');
    frame.src = source.currentSrc || source.src;
    frame.alt = '';
    frame.loading = 'lazy';
    frame.decoding = 'async';
    film.append(frame);
  }
  gate.append(film, makeDoors('motion-index-doors'));
  archive.before(gate);
  let scheduled = false;
  let near = true;
  let lastProgress = -1;
  function updateGate() {
    scheduled = false;
    if (!near || reduced.matches) return;
    const viewport = document.documentElement.clientHeight;
    const progress = Math.min(1,Math.max(0,(viewport * .92 - gate.getBoundingClientRect().top) / (viewport * .55)));
    const percent = Math.round(progress * progress * (3 - 2 * progress) * 1010) / 10;
    if (percent === lastProgress) return;
    lastProgress = percent;
    gate.style.setProperty('--gate-left', -percent + '%');
    gate.style.setProperty('--gate-right', percent + '%');
  }
  function requestGate() {
    if (!scheduled && near) { scheduled = true; requestAnimationFrame(updateGate); }
  }
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => {
    near = entry.isIntersecting;
    requestGate();
  }, {rootMargin:'100% 0px'}).observe(gate);
  window.addEventListener('scroll',requestGate,{passive:true});
  window.addEventListener('resize',requestGate,{passive:true});
  window.addEventListener('pageshow',requestGate);
  reduced.addEventListener('change',requestGate);
  updateGate();
})();
