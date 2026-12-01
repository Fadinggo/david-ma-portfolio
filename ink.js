(() => {
  const art = document.getElementById("roll-art");
  const canvas = document.getElementById("roll-ink");
  const source = window.rollInkField;
  if (!art || !canvas || !source) return;

  let ctx;
  try {ctx = canvas.getContext("2d", {alpha:true});} catch {return;}
  if (!ctx) return;

  const depthRuns = "AAgSDXZ6i4aLiIaHh4OCgnwACCIGcHRzb2tnAAkQGYeTlJSSj46OjoyLiYeFgX9rcHJ1c3BuamYACg8ak5eVl5iXlpSSkI6MioiEgoB4eHZ2c3Fua2UACw8ZkpeamZmYl5manJ6Ni4eEgYB9e3d1dHFtagAMDxSKlpmZmJianZ2eoqKJhoOBf318eAAMKAVfX19cWgANEBKOlpiXlZSho6GiiomEgoJ+fXkADSYJYmJiY2FfXVpVAA4REJGWlZOSko+Ni4mHhYOBf30ADiULYmRlZGRjYF1bV1AADxEPiZGTkpGQjoyKiIaEgoB8AA8kDGJlZWZmZWJgXFpXVAAQCwaRk5OTkI4AEBMOkZGPj42MioeGhIB/dXEAECQMZGZmZmVjYF9WWVhTABEKJ5aXl5aWlJSRi4KEh4uMi4mHg4GAenZyb21jZWZmZ15eX11bU1VTTgASCSiYmZmYmJeVk5KPhIeLjIyKiISCfnt5d3R0cm9rZmZkYWFfXltRU1JNABMIKZiZmpqYmJaUlZORjIyNi4uIh4OAfXt5d3V0cnBua2dlYmJgX11YUlFMABQIKJmampmZl5aUlJKQkI6MioODg4KAfHt5eHZzcGppaGdkYWBgXVtSUlAAFQcPl5mampqYl5WTk5KRj46LABUXC3yBgoF+fHx6eHZ0ABUjDWJjZGRiXF5cWVNRUE0AFgcNl5mamZiYlpWUkpGOigAWGAZ5fn5+e3sAFiMNWmBgYF9bUlBQVVFOSgAXBw2WmZmXl5aVlZOSj4uGABckC1teXlxaV1VTUlBMABgHDZWYmJaWlJKTjoyLiIQAGCUJW1xbWVdVU1FNABkHDZOWl5WUk4+OjYmHhYEAGSYHVlhYVFNQTgAaBw2RlJWUkJCPjoyHhoR/ABopAVEAGwgLkpOTkY6MiYiGhYAAHAkJj5CPjYuJh4WBAB0KB4yMioqHhH8AHgsFhYeGhYABBxQBagEIEA+Hh4uJh4eHh4aGhYKCgX0BCCMEeHdzcgEJDhKJiouPj4+Ojo2MjIqKiIeEg4ABCSIHdHp6d3VzcAEKDhuJkZKSk5KRkpGOjIyKiIeFgoF5eHh6eXh2c3EBCw8akJKSk5OUl5menouLiIaFg4GAfnx7eXh1cnABDA8WhpKSkZKZnJyeoIuJh4WEg4KAfnx5eAENEBKPkJCPj5+fi4qKiIWEg4OBf3wBDSgHZ2lqaWdlYgEOEBGDjo6OjY2MiomIh4WEg4KBfgEOJgppbGtsbGtqaWZjAQ8LBIaGhYYBDxEPhoyMjIyKiYiIhoWDgoF+AQ8lDGdsbW5ubWxraGdkXwEQCQiJjI2Mi4qIhAEQEw6KioqJiYmHhoWDgIB4dAEQJA1la21ubm9qamhnZmRhAREIG4yNjo6NjYyLi4d/goWIiYiHhoOCgX96eHVybgERJA5pbG5vb2xqaGNgZGViXAESByuMjo6Ojo6NjY2LiIOEiIiIiIaFgoF+e3p5d3Z0cm1sbm5uaWtoZ2VfYmFeARMGLIqNjo6OjY6NjIyLiYmIiIeHhoWDgH59e3p5eHh2dXNxbm1samtpaWdcYGBdARQGLIuNjo6Njo2Li4uKiomIhoR/gYGAgH17e3p6eHd2dHRvb2xramtpaWdkX19cARUGDoqMjY2MjYyLi4uKiYiFARUXC3yAgH59fHt7enh3ARUjD21tbWxramlpaGdjX15eVwEWBg6Ki4yMjIyLjIuKh4SAfgEWGAZ5e3x8e3kBFiQNZWdqZ2BlZWRiX11dXAEXBg6Ji4uLiouLiomFhIN/eQEXJA1iZWdnZGFbWmBgXVpYARgGDYiJiomJh4aEhISDgH0BGCULYWNlY2JgX15dXFkBGQYNhYiJh4WFhYSDgH5+ewEZJglgYWJhX15dXFkBGgYNhIaGhoWEgoF/f317dQEaKAZdXV1dWlcBGwcLgoSEhIKBgH9+e3gBHAgIf4CBgYB/fHsBHQoGen19e3t4AgcUAnBrAggQD4aGh4eGhoWFhYSEgoKBfAIIIwJ3dwIJDhKGhoeLi4uKiomKioiJh4aFhH8CCSMFfX98enoCCg4chouLjI2NjZGRi4qJiIiHhYODfHt8f39+fHx6dgILDxuKi4uNlJSXnZmKiYiHhoWFg4KAgIB/fn17encCDA8bhoqKiZibmp6diIiIhoWFhISCgX9/fn58enh2Ag0QEoeJiImaiYiHh4eGhISEg4KCgAIOEBF+h4eIiIeHh4aGhYSEhIODfwIOJwhuc3R0dHN0cQIPCAh7gYCAgYF/fAIPERCFhoeGhoaGhoWEhIOCgYB7Ag8mC3F0dXZ2dnV1c3JtAhAHCn+AgoKDg4ODgn4CEBIPcXqFhoaFhYSEhIKCf3lvAhAlDG5zdXZ4d3Z2dHNxcQIRBh1+gYGCg4ODhIODgXx4fYSFhYSEgoGBgYB7eXh2cgIRJQ1ydXZ3eHZ0cXNycnFtAhIGLH+AgoKCg4ODhIODf4GDg4SEg4OBgH5+fHt6eXl3dXBzdXd3dXRyb2pxcnBuAhMFLnyAgYKCgoKCg4OCg4KDgoKDgoKCfn59fXx8e3t7e3d3c3V2cHN0c3JyYW9vbWcCFAUPfH+AgICBgYGBgYKCgYKBAhQWHXt/fn5+fHt8e3t7e3p6d3V1dHR0dXR0c29rbmxnAhUFDnx9f4CAgYGCgoGCf316AhUXHHx9fX18fXx8fHtyc3RzdHZ0c3N0c3NzcWxtamUCFgUOe3x+fn6AgICAf398e3cCFhkEe3t7fAIWHgJ5ewIWJA5vcHJycnJycXBua2xragIXBQ55e3x9fX18fHt8fHp5dgIXJQ1tbm9sZG5ubWlrampoAhgFDnd6e3t6ent6enh3d3ZzAhglDWxsbWxraGdnbGppZ2UCGQYMeHl5eXh4eHl3dnV0AhkmC2pra2tqaWlpaWZjAhoHC3d4d3d3dnZ1dXNxAhonCWdpaWloaGhmYQIbCAh0dXZ1dXV0cgIbKQVlZmZlZQIcCQZwcXJycnADBxAKeX59fXx+fn5/egMIDhF8fIGCgoGBgoKCgYODgoKCfAMJDhKBgoWFhoaGh4eHh4iGh4aGhIEDCSMEhIOAfwMKDhuBg4WGiIyRkYyIiIeHh4aGhYR9fHyFhYSDgoEDCw8bgYOFjpCXmZeIh4iGhoaGhoWEg4SFhYSEg4KAAwwPG4CCgpKVlpqXhoaGhYaGhoaFhYSEhISDhIKDgAMNEBV/gYGDhISEhYWFhISFhYWFhYSDg4QDDggIbnN0dnZ1c3MDDhEQfoCCgoODg4SEhISFhYWEgwMOKgN4eHkDDwcKcXV2d3h4enh3dAMPEg9/gYGBg4OCgoSDhISCgYADDycIeXx/f39/fn0DEAYbcHR2dnd4eXp5e3lzb3h/goKCg4ODg4KCgX1vAxAmC3p9foGBgICAf395AxEGHXJ0dXZ3eHl7e3t4dXp+gIGCgYCAgYGBgX17e3ZtAxElDXh8f4CBgYCBgIB+fXgDEgUtb3FzdXZ4eHh6enp6fH19f3+AgH9/f359fXx8e3p6dHB6fX9/fn9/fX9/f318AxMFLW5xc3R2dnd3eHp7e3x8fH55fX58fXx9fX19fX5+fHt4eXx/enp9fHx3fX99ewMUBQ5vcXF0dXV3eHd5enp6eQMUFh15fHx8e3t9fX1+f39/f317e3t6fn59fX11fH17dgMVBQ5ub3BycnV2eHh3d3RzcQMVFxx7e3t7fX1+fn59fHl7e3x9fHx+fn9/f3h8fHp2AxYFDmxub3BxcXFxcnR0cnFvAxYYCHh6enx7en1+AxYjEHh6ent7e31+fn5+dnp6eXUDFwUOam1tbW5ucHBwb29xcG0DFyUNdnh3cnx6eXp6eHl5eAMYBg1qbGxsbW9vb25ub21pAxglDXN1d3VwdnZxd3d4eHUDGQcLaWtra2xsbW1tbGoDGSUNb3R0dHR0c3d3dnZ1dAMaBwplaGpra2trbGprAxomC3Bzc3N0dHV1dXNxAxsJBmRoaGhpZwMbJwltcnJzc3Nzcm4DHCkFbHBwcG0EBhcCXl0EBw8Mb3l6eXp6e3t7fXp6BAgOEXd3fX5/f4GAgYKCgoKCgoJ8BAkOEnl7foCAhISFhIWFhoaGhoeFfwQJIwKEhQQKDxJ6fYSIjJGMh4WGhoeHh4eHhX0ECiMFiYqJiIYECw8aeXuPjpWWkISEhYWGhoeHh4WFhYqKi4uKiokEDBAaeXyQf5WBgoOEhISGh4iIiIiIiYqKi4qLiYQEDQkGZ2hrbGtqBA0QGXd6fX5/gIGCg4SDhYaHh4iIh4mKioqJiogEDgcaZGdqbGxub25va3l8fX5/gIGCgoSFhoaHh4UEDwYMYGZoamxubnBxcW9sBA8TDXt8foCBgYKDhIWEhYQEDygFgIaFhoYEEAYbYmVoamxub3Fyc3BubHl9fn+AgYKDgoODgnpzBBAmCYKFh4iJiouJiAQRBhxjZmhqbG1ucXJzcnV3ent+fn5+f4CBgn5+fHp3BBElC3+Eh4mKiouMi4yJBBIFLFxjZmdqa2xtcHBzdHZ3eXp7fX19fn1+fn5+fn59eXV6g4aJioqLi4uMi4uJBBMFD1tjY2dpamxub3Fyc3V2cgQTFR11e3p7fHx9fn9/gIGAgHx+g4aHh4iJh4qLjIyKhAQUBQ9aYWJlZmprbm5ub3Bua2YEFBYceXl6e3t8fn6AgYKDg4KAg4WDhIeIiIeKjIuLiAQVBg5gYWNlZmdpbGxsbGtpZAQVFxt3eXp8fn6AgICCg4ODgoOEhIeHiIiIhImKiYgEFgYNX2BgYmNlZmdqamtqZwQWGQd5fHt5f4CABBYiEH5/gYODhIeIiYqKiYWJiYcEFwYNWl5fYGJkZWVlZmhnZgQXJA59gYKDhoeIiYmIhoiHhgQYBwtcXmBgYWJjZWZmZgQYJA56fX58gISEhIWFhoeGhQQZCApaXl9gYWNkY2RfBBklDXp8fX15eXiDg4SFhH0EGgoGXF1gX2FeBBolDHh7fH19fX+BgoOCggQbDAJaXgQbJgp2eXx9fn+AgYB/BBwoB3t6fX59fn0EHSoDeHp6BQYRBG1ycnIFBhcDY2JdBQcPDW1xdXV2eHp6ent6enoFCA8QcnZ4enx8fn+BgoGCgoOBfAUJDxFydXp/hIR/gYKEhIWGiIeEgAUKDxJxdIKMj42HgoOEhoaHiIiIg30FCiIEjo6MjAULEBhzioyRjn6AgoOEhoeIiYmFho2Pj5CQkI8FDAoFWl1fX18FDBAZcHR4eXx9f4GDg4WGiImKi4uOjpCRkpKSkAUNCSBbXmFiZGRkY3F2eHp8fX+BgoSFh4mKi4uNj5CRkZKRkAUOCBlZXWBiZGVoaWdkc3d5en1+gIKEhoeIiYmIBQ4lA5CRkQUPBxlUWlxfYmNnaGppZmV2eXt9foCBgoWFhoaFBRAHGVVZXF9iY2hqa2pobnV4enx+f4KCg4SEgnsFECYHiY2PkpOTjgURBxtWWVxfYWNnaGttb3J1d3p7e3x+gIKDgH9/e3YFESUJiI2Qk5SVlZaVBRIHHFVWW11hY2Voa2xucHR1eHl5ent9fn5/gICAfnkFEiQLh4uQkpSUlpeXl5YFEwcNVFVZXmBkZWdna2xsZAUTFRtxdXh6e3x+f4GBg4OCgn2IjZGRkZSVl5eYl5QFFAcNUlVYWV9hYmVlZWVlYgUUFhp1d3l5e35/goSEhoWFhIqOjpCSk4+Vl5iYlgUVBw1PU1NXWlteYmNjZGNhBRUXGnZ4eXx+gIKDhYeIiIeJiYmPkJGSkZeYmJeTBRYHDUxSVFZXW1xdXWFiYl4FFhkYd3t7f4GCgH+ChYeJi4yQkZOTk4+Xl5aTBRcIC09TVFVYWVteX2BfBRcjDoaIioyQkZOVlJCWlpaTBRgJCk5TVFdYWlxdXVoFGCMOfoWJio6QkZSTjpSVlZIFGQoIT1NVVllaWVMFGSQNgoWEioyNj4+Rk5STkQUaDARTVFRVBRokDH+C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";
  const units = {width:179, height:118};
  const cosElevation = 12 / Math.hypot(12, 3.69);
  const sinElevation = 3.69 / Math.hypot(12, 3.69);
  const cols = source.columns, rows = source.rows;
  const frames = new Array(source.frames.length);
  const depthWidth = Math.ceil(cols / 4), depthHeight = Math.ceil(rows / 4);
  const depths = new Uint8Array(depthWidth * depthHeight * frames.length);
  const rawDepth = atob(depthRuns);
  for (let i = 0; i < rawDepth.length;) {
    const view = rawDepth.charCodeAt(i++), row = rawDepth.charCodeAt(i++);
    const x = rawDepth.charCodeAt(i++), n = rawDepth.charCodeAt(i++);
    const start = (view * depthHeight + row) * depthWidth + x;
    for (let j = 0; j < n; j++) depths[start + j] = rawDepth.charCodeAt(i++);
  }

  const colors = ["#5a777b", "#739297", "#8faeaf", "#adc7c5",
    "#c5d9d2", "#deeee0", "#f0f6e7", "#fffae9"];
  const paths = colors.map(() => []);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = {x:0, y:0, amount:0, target:0, velocity:0};
  let size = {width:0, height:0, pitch:0, radius:0};
  let progress = 0, wanted = true, inView = true, pending = 0, lastTime = 0;
  let seed = 443151;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const grain = Array.from({length:cols * rows}, () => ({
    x:(random() - .5) * .89, y:(random() - .5) * .89,
    size:random(), select:random(), phase:random()
  }));

  function decode(index) {
    if (frames[index]) return frames[index];
    const raw = atob(source.frames[index]);
    const points = [];
    for (let at = 0; at < raw.length;) {
      const row = raw.charCodeAt(at++), start = raw.charCodeAt(at++), n = raw.charCodeAt(at++);
      for (let j = 0; j < n; j++) {
        const col = start + j, tone = raw.charCodeAt(at++) / 255;
        const g = grain[row * cols + col];
        if (g.select > .27 + .84 * tone) continue;
        const block = (index * depthHeight + (row >> 2)) * depthWidth + (col >> 2);
        const depth = depths[block] ? depths[block] - 114 : 0;
        const near = Math.min(1, Math.max(0, .54 + depth / 173));
        const x = col + .5 + g.x - cols / 2;
        const up = rows / 2 - row - .5 - g.y;
        const toneIndex = Math.min(7, Math.max(0, Math.floor(tone * 7.9 + (near - .5) * 1.20)));
        points.push({
          x, radial:depth * cosElevation - up * sinElevation,
          z:depth * sinElevation + up * cosElevation,
          radius:(.12 + .35 * tone) * (.77 + .44 * g.size) * (.80 + .37 * near),
          color:toneIndex, phase:g.phase, near, noise:g.x
        });
      }
    }
    frames[index] = points;
    return points;
  }

  function plot(index, delta, mix, incoming) {
    const cos = Math.cos(delta), sin = Math.sin(delta);
    const {width, height, pitch, radius} = size;
    for (const p of decode(index)) {
      if (incoming ? p.phase >= mix : p.phase < mix) continue;
      // Reproject the visible surface through the same orthographic lens as the source images.
      const horizontal = p.x * cos - p.radial * sin;
      const up = p.z * cosElevation - (p.radial * cos + p.x * sin) * sinElevation;
      let x = width / 2 + horizontal * pitch, y = height / 2 - up * pitch;
      const ax = x - pointer.x, ay = y - pointer.y;
      if (pointer.amount > 0 && ax * ax + ay * ay < radius * radius) {
        const distance = Math.max(1, Math.hypot(ax, ay));
        const force = (1 - distance / radius) ** 2 * radius * pointer.amount * (.58 + .52 * p.near);
        x += force * (ax / distance - ay / distance * .27 + p.noise * .45);
        y += force * (ay / distance + ax / distance * .27);
      }
      paths[p.color].push(x, y, Math.max(.4, pitch * p.radius));
    }
  }
  function draw(now) {
    pending = 0;
    if (!wanted || !inView || document.hidden || !size.pitch || ctx.isContextLost?.()) return;
    const dt = lastTime ? Math.min(2, Math.max(.3, (now - lastTime) / 16.67)) : 1;
    lastTime = now;
    if (reduced.matches) {
      pointer.amount = 0;
      pointer.velocity = 0;
    } else {
      pointer.velocity += (pointer.target - pointer.amount) * .17 * dt;
      pointer.velocity *= Math.pow(.69, dt);
      pointer.amount += pointer.velocity * dt;
    }
    const moving = Math.abs(pointer.velocity) + Math.abs(pointer.target - pointer.amount) > .004;
    if (!moving) {
      pointer.amount = pointer.target;
      pointer.velocity = 0;
    }
    ctx.clearRect(0, 0, size.width, size.height);
    paths.forEach(path => {path.length = 0;});
    const position = (progress * frames.length) % frames.length;
    const base = Math.floor(position), fraction = position - base;
    const angleStep = Math.PI * 2 / frames.length;
    plot(base, fraction * angleStep, fraction, false);
    if (fraction) plot((base + 1) % frames.length, (fraction - 1) * angleStep, fraction, true);
    for (let k = 0; k < paths.length; k++) {
      const path = paths[k];
      ctx.fillStyle = colors[k];
      ctx.beginPath();
      for (let i = 0; i < path.length; i += 3) {
        const x = path[i], y = path[i+1], r = path[i+2];
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    art.classList.add("ink-ready");
    if (moving) schedule();
  }
  function schedule() {
    if (!pending && wanted && inView && !document.hidden) pending = requestAnimationFrame(draw);
  }
  function resize() {
    const width = art.clientWidth, height = art.clientHeight;
    if (!width || !height) return;
    const dpr = Math.min(devicePixelRatio || 1, 2, 2400 / Math.max(width, height));
    const wp = Math.round(width * dpr), hp = Math.round(height * dpr);
    if (canvas.width !== wp || canvas.height !== hp) {canvas.width = wp;canvas.height = hp;}
    ctx.setTransform(wp / width, 0, 0, hp / height, 0, 0);
    size = {width, height, pitch:Math.min(width / units.width, height / units.height),
      radius:Math.max(44, Math.min(130, width * .115))};
    schedule();
  }
  function leave() {
    if (pointer.target) {pointer.target = 0;schedule();}
  }
  function react(e) {
    if (!wanted || !inView || reduced.matches || !e.isPrimary) return;
    const box = art.getBoundingClientRect();
    if (!box.width || !box.height) return;
    let x = (e.clientX - box.left) * size.width / box.width;
    let y = (e.clientY - box.top) * size.height / box.height;
    const transform = getComputedStyle(art).transform;
    if (transform !== "none") {
      const {a,b,c,d} = new DOMMatrixReadOnly(transform);
      const determinant = a * d - b * c;
      if (!determinant) return;
      // Reconstruct the pre-rotation pointer in the canvas plane, including ancestor scale.
      const tx = (e.clientX - box.left - box.width / 2) *
        (Math.abs(a) * size.width + Math.abs(c) * size.height) / box.width;
      const ty = (e.clientY - box.top - box.height / 2) *
        (Math.abs(b) * size.width + Math.abs(d) * size.height) / box.height;
      x = size.width / 2 + (d * tx - c * ty) / determinant;
      y = size.height / 2 + (a * ty - b * tx) / determinant;
    }
    if (x < 0 || y < 0 || x > size.width || y > size.height) {leave();return;}
    pointer.x = x;pointer.y = y;pointer.target = 1;schedule();
  }
  // The parent may place a transparent title or navigation layer above the art.
  window.addEventListener("pointermove", react, {passive:true});
  window.addEventListener("pointerdown", react, {passive:true});
  window.addEventListener("pointerout", e => {if (!e.relatedTarget) leave();});
  window.addEventListener("pointercancel", leave);
  window.addEventListener("pointerup", e => {if (e.pointerType !== "mouse") leave();});
  window.addEventListener("blur", leave);
  canvas.addEventListener("contextlost", () => art.classList.remove("ink-ready"));
  canvas.addEventListener("contextrestored", resize);
  document.addEventListener("visibilitychange", () => {if (!document.hidden) schedule();});
  reduced.addEventListener("change", () => {leave();pointer.amount = 0;pointer.velocity = 0;schedule();});
  new ResizeObserver(resize).observe(art);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {inView = entry.isIntersecting;if (inView) schedule();else leave();}).observe(art);
  }
  window.RollInk = {
    seek(value) {
      if (!Number.isFinite(value)) return;
      const next = Math.max(0, Math.min(1, value));
      if (next !== progress) {progress = next;schedule();}
    },
    setVisible(yes) {
      wanted = !!yes;
      if (wanted) {schedule();return;}
      cancelAnimationFrame(pending);pending = 0;lastTime = 0;
      pointer.target = 0;pointer.amount = 0;pointer.velocity = 0;
    }
  };
  resize();
})();
