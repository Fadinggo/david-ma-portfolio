(() => {
  const archive = document.querySelector("#archive .ar-title")?.closest("#archive");
  if (!archive) return;
  const wall = archive.querySelector("#tiles");
  const viewButtons = [...archive.querySelectorAll("[data-presentation-option]")];
  const storageKey = "david-ma:archive:" + location.pathname.replace(/index\.html$/, "");
  const mobile = matchMedia("(max-width:660px)");
  const desktopHover = matchMedia("(hover:hover) and (pointer:fine)");
  let resizeFrame = 0;
  let lastWidth = -1;

  function arrange() {
    if (archive.dataset.presentation !== "wall") return;
    const width = wall.clientWidth;
    if (!width) return;
    const small = mobile.matches;
    const gap = parseFloat(getComputedStyle(wall).columnGap) || 0;
    const members = small ? 2 : 3;
    const cards = [...wall.children].filter(card => !card.hidden);
    for (let i = 0; i < cards.length; i += members) {
      const row = cards.slice(i, i + members);
      const ratios = row.map(card => Math.min(2.12, Math.max(.82, Number(card.dataset.ratio) || 1.33)));
      const total = ratios.reduce((a,b) => a+b, 0);
      const slots = row.length === members ? 12 : row.length * (small ? 6 : 4);
      const weights = ratios.map(ratio => ratio / total * slots);
      const spans = weights.map(Math.floor);
      const remain = slots - spans.reduce((a,b) => a+b, 0);
      const remainders = weights.map((w,idx) => ({idx,fraction:w-spans[idx]}));
      remainders.sort((a,b) => b.fraction-a.fraction);
      for (let j = 0; j < remain; j++) spans[remainders[j].idx]++;
      const usedWidth = (width + gap) * slots / 12 - gap * row.length;
      const height = Math.min(small ? 214 : 365, Math.max(small ? 105 : 155, usedWidth / total));
      row.forEach((card,index) => {
        card.style.setProperty("--ar-span", String(spans[index]));
        card.style.setProperty("--ar-row-height", Math.round(height) + "px");
      });
    }
  }
  function choose(mode, remember) {
    archive.dataset.presentation = mode === "list" ? "list" : "wall";
    viewButtons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.presentationOption === archive.dataset.presentation)));
    if (remember) {
      try { sessionStorage.setItem(storageKey, archive.dataset.presentation); } catch {}
    }
    arrange();
  }
  let remembered;
  try { remembered = sessionStorage.getItem(storageKey); } catch {}
  choose(remembered,false);
  archive.querySelector(".ar-switch").hidden=false;
  viewButtons.forEach(button => button.addEventListener("click", () => choose(button.dataset.presentationOption,true)));

  // The original index exclusively owns search, filtering, pagination and return focus.
  new MutationObserver(arrange).observe(archive.querySelector("#counter"), {childList:true});
  new ResizeObserver(entries => {
    const width=Math.round(entries[0].contentRect.width);
    if (width === lastWidth) return;
    lastWidth=width;
    cancelAnimationFrame(resizeFrame);
    resizeFrame=requestAnimationFrame(arrange);
  }).observe(wall);

  function preview(event) {
    if (!desktopHover.matches || archive.dataset.presentation !== "wall") return;
    const card=event.target.closest(".tile");
    const img=card?.querySelector(".ar-detail");
    if (!img || img.hasAttribute("src")) return;
    img.addEventListener("load",() => card.classList.add("ar-ready"),{once:true});
    img.src=img.dataset.preview;
  }
  wall.addEventListener("pointerover",preview);
  wall.addEventListener("focusin",preview);
})();
