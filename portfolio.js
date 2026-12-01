(() => {
  const grid = document.querySelector("#tiles");
  if (grid) {
    const cards = Array.from(grid.children);
    const filters = Array.from(document.querySelectorAll("[data-filter]"));
    const search = document.querySelector("#search");
    const more = document.querySelector("#more");
    const count = document.querySelector("#counter");
    const empty = document.querySelector("#empty");
    const norm = text => text.normalize("NFKC").toLocaleLowerCase().replace(/\s+/g, " ").trim();
    const keywords = new Map(cards.map(card => [card, norm(card.dataset.search)]));
    const query = new URLSearchParams(location.search);
    let category = filters.some(b => b.dataset.filter === query.get("group")) ? query.get("group") : "全部";
    let limit = Math.min(cards.length, Math.max(9, parseInt(query.get("show"),10) || 9));
    cards.forEach(card => {
      card.dataset.path=card.getAttribute("href");
      card.id="work-"+card.dataset.path.split("/").pop().replace(/\.html$/,"");
    });
    search.value = query.get("q") || "";
    function draw() {
      const terms = norm(search.value).split(" ").filter(Boolean);
      const matches = cards.filter(card => (category === "全部" || card.dataset.bucket === category) && terms.every(t => keywords.get(card).includes(t)));
      const visible = new Set(matches.slice(0, limit));
      cards.forEach(card => {
        card.hidden = !visible.has(card);
        if (card.hidden) return;
        const context = new URLSearchParams({origin:card.id,show:String(limit)});
        if (search.value.trim()) context.set("q",search.value.trim());
        if (category!=="全部") context.set("group",category);
        card.href=card.dataset.path+"?"+context;
      });
      filters.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.filter === category)));
      count.textContent = matches.length + " 件作品";
      more.hidden = matches.length <= limit;
      more.textContent = "再看 " + Math.min(9, Math.max(0,matches.length-limit)) + " 件作品　↓";
      empty.hidden = matches.length > 0;
    }
    function change() {
      limit = 9;
      const url = new URL(location.href);
      url.searchParams.delete("show");
      if (url.hash.startsWith("#work-")) url.hash="archive";
      for (const [key,value] of [["q",search.value.trim()],["group",category === "全部" ? "" : category]]) {
        if (value) url.searchParams.set(key,value); else url.searchParams.delete(key);
      }
      try { history.replaceState(null,"",url); } catch { /* File viewers may disallow address changes. */ }
      draw();
    }
    filters.forEach(b => b.addEventListener("click",() => { category=b.dataset.filter; change(); }));
    search.addEventListener("input",change);
    more.addEventListener("click",() => {
      const before = new Set(cards.filter(card => !card.hidden));
      limit += 9; draw();
      const current = new URL(location.href); current.searchParams.set("show",String(limit));
      try { history.replaceState(null,"",current); } catch {}
      const firstNew = cards.find(card => !card.hidden && !before.has(card));
      if (firstNew) firstNew.focus({preventScroll:true});
    });
    document.querySelector("#reset").addEventListener("click",() => { search.value=""; category="全部"; change(); search.focus(); });
    draw();
    if (location.hash.startsWith("#work-")) {
      const target = document.getElementById(location.hash.slice(1));
      if (target && !target.hidden) requestAnimationFrame(() => {
        target.focus({preventScroll:true});target.scrollIntoView({block:"center",behavior:"instant"});
      });
    }
  }
  const dialog = document.querySelector("#lightbox");
  if (!dialog) return;
  const context = new URLSearchParams(location.search);
  if (/^work-[a-z0-9-]+$/.test(context.get("origin") || "")) {
    const back = new URL("../index.html",location.href);
    ["q","group","show"].forEach(k => { if(context.has(k)) back.searchParams.set(k,context.get(k)); });
    back.hash=context.get("origin");
    document.querySelectorAll('a[href="../index.html#archive"]').forEach(link => { link.href=back.href; });
    document.querySelectorAll(".related-link").forEach(link => { const url=new URL(link.href);url.search=context;link.href=url; });
  }
  const photos = Array.from(document.querySelectorAll("[data-photo] img"));
  const full = dialog.querySelector("#full");
  const prev = dialog.querySelector("#previous");
  const next = dialog.querySelector("#next");
  const label = dialog.querySelector("#photo-caption");
  let index=0;
  function show(i) {
    index=Math.min(photos.length-1,Math.max(0,i));
    full.src=photos[index].src;
    full.alt=photos[index].alt;
    label.textContent=(index+1)+" / "+photos.length+"　"+full.alt;
    prev.disabled=index===0;
    next.disabled=index===photos.length-1;
  }
  photos.forEach((img,i) => img.parentElement.addEventListener("click",() => { show(i); dialog.showModal(); }));
  prev.addEventListener("click",() => show(index-1));
  next.addEventListener("click",() => show(index+1));
  dialog.querySelector("#close").addEventListener("click",() => dialog.close());
  dialog.addEventListener("keydown",event => {
    if (event.key==="ArrowLeft") { event.preventDefault();show(index-1); }
    if (event.key==="ArrowRight") { event.preventDefault();show(index+1); }
  });
  dialog.addEventListener("click",event => { if (event.target===dialog && (event.clientX<dialog.getBoundingClientRect().left || event.clientX>dialog.getBoundingClientRect().right || event.clientY<dialog.getBoundingClientRect().top || event.clientY>dialog.getBoundingClientRect().bottom)) dialog.close(); });
})();
