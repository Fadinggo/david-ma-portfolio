(() => {
  const gallery = document.querySelector('.cs-gallery');
  if (!gallery) return;
  const frames = [...gallery.querySelectorAll('.cs-frame')];
  const thumbs = [...gallery.querySelectorAll('.cs-thumb')];
  const modal = document.querySelector('#case-inspect');
  const inspection = modal.querySelector('.cs-inspection');
  const largeImage = inspection.querySelector('img');
  const magnifyButton = modal.querySelector('#cs-scale');
  const caption = modal.querySelector('.cs-modal-caption');
  const closeButton = modal.querySelector('.cs-close');
  let current = -1;
  let hoverPreview = null;
  let enlarged = false;
  let offset = {x: 0, y: 0};
  let opener = null;
  let consumedTouchUntil = 0;
  document.addEventListener('pointerdown', () => {consumedTouchUntil = 0;},true);
  document.addEventListener('click', event => {
    if (event.detail && performance.now() < consumedTouchUntil) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  },true);
  // A browser may discard a synthetic mouse click immediately after a touch pan.
  // Activate real touch taps on release; retain native click for mouse and keyboard.
  function onPress(button, action) {
    let touch = null;
    button.addEventListener('pointerdown', event => {
      touch = event.pointerType === 'touch' && event.isPrimary ? {x:event.clientX,y:event.clientY} : null;
    });
    button.addEventListener('pointercancel', () => {touch = null;});
    button.addEventListener('pointerup', event => {
      if (!touch) return;
      const tapped = Math.hypot(event.clientX - touch.x, event.clientY - touch.y) <= 9;
      touch = null;
      if (!tapped) return;
      event.preventDefault();
      consumedTouchUntil = performance.now() + 500;
      action();
    });
    button.addEventListener('click', action);
  }

  const context = new URLSearchParams(location.search);
  if (/^work-[a-z0-9-]+$/.test(context.get('origin') || '')) {
    const back = new URL('../index.html', location.href);
    ['q', 'group', 'show'].forEach(key => {
      if (context.has(key)) back.searchParams.set(key, context.get(key));
    });
    back.hash = context.get('origin');
    document.querySelectorAll('a[href="../index.html#archive"]').forEach(link => {link.href = back.href;});
    document.querySelectorAll('.cs-related-link').forEach(link => {
      const url = new URL(link.href);
      url.search = context;
      link.href = url.href;
    });
  }

  function setOffset(x, y) {
    const width = inspection.clientWidth;
    const height = inspection.clientHeight;
    const ratio = Math.min(width / (largeImage.naturalWidth || width), height / (largeImage.naturalHeight || height));
    const maxX = enlarged ? Math.max(0, (ratio * largeImage.naturalWidth * 2 - width) / 2) : 0;
    const maxY = enlarged ? Math.max(0, (ratio * largeImage.naturalHeight * 2 - height) / 2) : 0;
    offset = {x: Math.max(-maxX, Math.min(maxX, x)), y: Math.max(-maxY, Math.min(maxY, y))};
    inspection.style.setProperty('--cs-x', offset.x + 'px');
    inspection.style.setProperty('--cs-y', offset.y + 'px');
  }

  function setMagnification(active, point) {
    enlarged = active;
    inspection.style.setProperty('--cs-scale', active ? '2' : '1');
    inspection.classList.toggle('cs-magnified', active);
    magnifyButton.setAttribute('aria-pressed', String(active));
    magnifyButton.setAttribute('aria-label', active ? '還原完整圖片' : '放大兩倍檢視細節');
    const box = inspection.getBoundingClientRect();
    setOffset(point ? box.left + box.width / 2 - point.clientX : 0, point ? box.top + box.height / 2 - point.clientY : 0);
  }

  function renderInspection() {
    const image = frames[current].querySelector('img');
    largeImage.src = image.src;
    largeImage.alt = image.alt;
    setMagnification(false);
    const figureCaption = frames[current].querySelector('figcaption span:last-child').textContent;
    const position = document.createElement('small');
    position.textContent = String(current + 1).padStart(2,'0') + ' / ' + String(frames.length).padStart(2,'0');
    caption.replaceChildren(position, document.createTextNode(figureCaption));
  }

  function cancelPreview() {
    if (!hoverPreview) return;
    clearTimeout(hoverPreview.timer);
    hoverPreview = null;
  }

  function select(index) {
    cancelPreview();
    const next = (index % frames.length + frames.length) % frames.length;
    if (current === next) return;
    current = next;
    frames.forEach((frame, i) => {
      frame.hidden = i !== current;
      frame.classList.toggle('cs-show', i === current);
    });
    thumbs.forEach((thumb, i) => thumb.setAttribute('aria-pressed', String(i === current)));
    if (modal.open) renderInspection();
  }

  function stepByKey(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || frames.length < 2) return;
    const direction = {ArrowLeft: -1, ArrowRight: 1}[event.key];
    if (direction) {
      event.preventDefault();
      const focusOnPhoto = document.activeElement?.closest('.cs-photo');
      const focusOnThumb = document.activeElement?.closest('.cs-thumb');
      select(current + direction);
      if (focusOnPhoto) frames[current].querySelector('a').focus({preventScroll:true});
      if (focusOnThumb) thumbs[current].focus({preventScroll:true});
    }
  }

  const canHover = matchMedia('(any-hover: hover) and (any-pointer: fine)');
  thumbs.forEach((thumb, i) => {
    thumb.addEventListener('pointermove', event => {
      if (!canHover.matches || event.pointerType === 'touch' || event.buttons || modal.open) return;
      // Pointer movement shows intent. A scroll can fire pointerenter on a stationary mouse.
      if (i === current || hoverPreview?.index === i) return;
      cancelPreview();
      const image = frames[i].querySelector('img');
      image.loading = 'eager';
      const request = {index:i, timer:0};
      hoverPreview = request;
      const preview = () => {
        if (hoverPreview === request && !modal.open) select(i);
      };
      request.timer = setTimeout(() => {
        if (image.complete || !image.decode) preview();
        else image.decode().then(preview, preview);
      }, 65);
    });
    thumb.addEventListener('pointerleave', () => {
      if (hoverPreview?.index === i) cancelPreview();
    });
    thumb.addEventListener('focus', () => {
      if (thumb.matches(':focus-visible')) select(i);
    });
    onPress(thumb, () => select(i));
  });
  document.querySelectorAll('[data-step]').forEach(button => {
    onPress(button, () => select(current + Number(button.dataset.step)));
  });
  gallery.addEventListener('keydown', stepByKey);
  const requestedView = Number(/^#view-(\d+)$/.exec(location.hash)?.[1]);
  select(requestedView >= 1 && requestedView <= frames.length ? requestedView - 1 : 0);
  gallery.classList.add('cs-ready');
  const rail = gallery.querySelector('.cs-rail');
  if (rail) {
    const reading = document.querySelector('.cs-reading');
    const credit = reading.querySelector('aside');
    credit.classList.add('cs-credit');
    const desktop = matchMedia('(min-width:821px)');
    const placeCredit = () => (desktop.matches ? rail : reading).append(credit);
    placeCredit();
    desktop.addEventListener('change',placeCredit);
  }

  if (typeof modal.showModal !== 'function') return;
  function openFrame(i) {
    opener = frames[i].querySelector('a');
    select(i);
    modal.showModal();
    renderInspection();
    closeButton.focus({preventScroll:true});
  }
  frames.forEach((frame, i) => frame.querySelector('a').addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openFrame(i);
  }));
  onPress(magnifyButton, () => setMagnification(!enlarged));
  onPress(closeButton, () => modal.close());
  modal.addEventListener('close', () => {
    setMagnification(false);
    if (opener) frames[current].querySelector('a').focus({preventScroll:true});
    opener = null;
  });
  modal.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === '+' || event.key === '=' || event.key === '-') {
      event.preventDefault(); setMagnification(event.key !== '-'); return;
    }
    const delta = {ArrowLeft:[45,0],ArrowRight:[-45,0],ArrowUp:[0,45],ArrowDown:[0,-45]}[event.key];
    if (enlarged && delta) {
      event.preventDefault(); setOffset(offset.x + delta[0], offset.y + delta[1]);
    } else stepByKey(event);
  });
  window.addEventListener('resize', () => {if (modal.open && enlarged) setOffset(offset.x, offset.y);});

  function addGestures(surface, isModal) {
    let start = null;
    let ignoreClickUntil = 0;
    surface.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      ignoreClickUntil = 0;
      start = {id:event.pointerId, x:event.clientX, y:event.clientY, sx:offset.x, sy:offset.y};
      if (isModal && enlarged) {
        surface.setPointerCapture(event.pointerId);
        surface.classList.add('cs-panning');
      }
    });
    surface.addEventListener('pointermove', event => {
      if (start?.id !== event.pointerId || !isModal || !enlarged) return;
      setOffset(start.sx + event.clientX - start.x, start.sy + event.clientY - start.y);
    });
    surface.addEventListener('pointerup', event => {
      if (start?.id !== event.pointerId) return;
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      start = null;
      surface.classList.remove('cs-panning');
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 12) ignoreClickUntil = performance.now() + 450;
      if (event.pointerType === 'touch') consumedTouchUntil = performance.now() + 500;
      if (!(isModal && enlarged) && frames.length > 1 && Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        select(current + (dx < 0 ? 1 : -1));
      } else if (event.pointerType === 'touch' && Math.max(Math.abs(dx), Math.abs(dy)) <= 9) {
        // Chrome can suppress the next emulated click after a swipe replaces its target.
        event.preventDefault();
        ignoreClickUntil = performance.now() + 450;
        if (isModal) setMagnification(!enlarged, event);
        else if (event.target.closest('.cs-photo')) openFrame(current);
      }
    });
    surface.addEventListener('pointercancel', () => {start = null; surface.classList.remove('cs-panning');});
    surface.addEventListener('click', event => {
      if (performance.now() < ignoreClickUntil) {
        event.preventDefault(); event.stopImmediatePropagation(); return;
      }
      if (isModal) setMagnification(!enlarged, event);
    }, true);
    surface.addEventListener('dragstart', event => event.preventDefault());
  }
  addGestures(gallery.querySelector('.cs-slides'), false);
  addGestures(inspection, true);
})();
