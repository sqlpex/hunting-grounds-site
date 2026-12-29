{
  const $ = (id) => document.getElementById(id), all = (q) => [...document.querySelectorAll(q)];
  const root = document.documentElement;
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window */ } },
  };
  let lang = "bg";
  const say = (bg, en) => (lang === "bg" ? bg : en);
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
  const ease = (t) => t * t * (3 - 2 * t);
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), narrow = matchMedia("(max-width: 760px), (max-width: 1000px) and (orientation: portrait)"), phone = matchMedia("(max-width: 760px)");

  // ---- The day: one entry per [data-scene] section, in page order ----
  // t: hours since midnight before the hunt. eye/to: camera. slide: moves the picture aside for the
  // text (x on wide screens, y on phones). far: how much further away the camera stands on phones.
  // sky: top, middle, horizon. sun: compass bearing and height of the light. haze: mist in the valleys.
  const DAY = { sky: ["#74a7b8", "#bcd6cf", "#eef0d8"], light: "#fff1d2", power: 0.86, amb: "#8b9a92", night: 0, stars: 0, fog: 0.0062 };
  const SCENES = [
    { t: 16.87, label: ["Залез 16:57", "Sunset 16:57"], eye: [-4, 25, 88], to: [-2, 32, 0], sky: ["#1d4048", "#d2714a", "#ffbd6b"], light: "#ff9a4d", power: 1.25, amb: "#4d5a5a", sun: [-9, 13], night: 0.6, stars: 0.12, fog: 0.0062, haze: 0.22 },
    { t: 19.5, label: ["Предната вечер", "The evening before"], eye: [0, 98, 88], to: [0, 0, 2], slide: [0.44, 0.42], far: 1.62, sky: ["#0a1414", "#12292c", "#24474a"], light: "#a9cdd0", power: 0.6, amb: "#3b5150", sun: [-50, 42], night: 1, stars: 0.9, fog: 0.0042, haze: 0.05 },
    { t: 30.33, label: ["Преди изгрев", "Before sunrise"], eye: [44, 34, 62], to: [2, 8, -14], slide: [0.1, 0], sky: ["#0a1313", "#152729", "#3c4d4a"], light: "#8fb3b8", power: 0.42, amb: "#30413f", sun: [70, 24], night: 1, stars: 0.7, fog: 0.0056, haze: 0.16 },
    { t: 31.83, label: ["Изгрев 7:50", "Sunrise 7:50"], eye: [40, 58, 72], to: [0, 0, 0], slide: [-0.4, 0.44], far: 1.45, sky: ["#6d9dac", "#f0c08d", "#ffe0ab"], light: "#ffcf8f", power: 1.05, amb: "#75807c", sun: [100, 17], night: 0, stars: 0, fog: 0.0062, haze: 0.42 },
    { ...DAY, t: 36.6, label: ["На чакалото", "At the stand"], eye: [-20, 58, 58], to: [-2, 0, 0], slide: [0.36, 0.42], far: 1.75, sun: [125, 34], haze: 0.12 },
    { ...DAY, t: 37.6, label: ["Вятърът се обръща", "The wind turns"], eye: [8, 62, 48], to: [8, 0, -3], slide: [-0.38, 0.4], far: 1.5, sun: [150, 42], haze: 0.04 },
    { ...DAY, t: 38.5, label: ["Следобед", "Afternoon"], eye: [8, 80, 60], to: [8, 0, -3], sun: [185, 46], haze: 0.05 },
    { t: 40.87, label: ["Залез 16:57", "Sunset 16:57"], eye: [-34, 30, 74], to: [0, 14, -10], slide: [0.05, 0], sky: ["#173338", "#8f4632", "#e8803f"], light: "#ff8a42", power: 1.1, amb: "#3f4847", sun: [-24, 11], night: 1, stars: 0.2, fog: 0.0074, haze: 0.5 },
    { t: 43.5, label: ["Край огъня", "By the fire"], eye: [-6, 32, 86], to: [-4, 29, 0], sky: ["#071011", "#102426", "#2c4c4c"], light: "#9fc4c4", power: 0.5, amb: "#2c3d3c", sun: [30, 38], night: 1, stars: 1, fog: 0.007, haze: 0.5 },
    { t: 45.25, label: ["Пълнолуние", "Full moon"], eye: [-6, 26, 86], to: [-4, 29, 0], sky: ["#071011", "#102a2c", "#38605d"], light: "#bfe0da", power: 0.62, amb: "#2c3f3d", sun: [9, 14], night: 1, stars: 1, fog: 0.0074, haze: 0.62 },
  ];
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  for (const s of SCENES) {
    s.sky = s.sky.flatMap(rgb); s.light = rgb(s.light).map((v) => v * s.power); s.amb = rgb(s.amb);
    s.slide ??= [0, 0]; s.far ??= 1; s.moon = s.night === 1 && s.power < 0.7 ? 1 : 0;
  }
  // How strong each shade behind the text is per scene: from below, from the side, all over.
  const SHADE = (i) => [i === 0 || i === 9 ? 1 : 0, i === 1 || i === 2 || i === 7 ? 1 : 0, i === 8 ? 0.84 : narrow.matches && (i === 2 || i === 7) ? 0.6 : 0];
  const blend = (a, b, t) => Array.isArray(a) ? a.map((v, i) => mix(v, b[i], t)) : mix(a, b, t);
  const sections = all("[data-scene]");

  // Where the page is: how far into each scene, plus progress through the two tall ones.
  const place = () => {
    const vh = innerHeight;
    let u = 0, load = 0, track = 0, covered = false;
    sections.forEach((el, i) => {
      const r = el.getBoundingClientRect();
      if (i) u += clamp(1 - r.top / vh);
      const p = clamp(-r.top / Math.max(1, r.height - vh));
      if (el.id === "area") load = clamp(p * 1.25);
      if (el.id === "hunt") track = clamp(p * 1.2);
      if (el.id === "kit") { const fade = Math.min(vh * 0.46, 420); covered = r.top <= -fade && r.bottom >= vh + fade; }
    });
    return { u, load, track, covered };
  };

  // ---- Pins on the land ----
  const seen = [[-6, -28, "wild_boar", 4, 0.42], [-23.5, 0, "roe_deer", 2, 0.24], [21, 5, "fox", 1, 0.68]];
  const around = [["wild_boar", "дивата свиня", "the wild boar", 135], ["roe_deer", "сърната", "the roe deer", 270], ["fox", "лисицата", "the fox", 0]];
  const stand = [8, -4], reach = 19;
  const spots = [[4, 8], [-14, 12], [22, -10], [-12, -14], [12, 20], [30, 8]];
  const saved = [];
  let wind = 0, pins = [], step = 0;
  const pinHTML = (animal, n = 1) => `<b><img src="img/${animal}.png" alt="">${n > 1 ? `<span>${n}</span>` : ""}</b>`;
  const addPin = (x, z, html, show, cls = "") => {
    const el = document.createElement("div");
    el.className = cls; el.innerHTML = html;
    $("pins").append(el);
    const p = { x, z, el, show }; pins.push(p);
    return p;
  };
  for (const [x, z, a, n, at] of seen) addPin(x, z, pinHTML(a, n), (s) => (s.near === 3 && s.track > at) || s.near === 4);
  const me = addPin(0, 0, "<b></b>", (s) => (s.near === 3 && s.track > 0.002) || s.near === 5, "me");
  const winded = around.map(([a, , , deg]) => {
    const r = (deg * Math.PI) / 180;
    return addPin(stand[0] + reach * Math.sin(r), stand[1] - reach * Math.cos(r), pinHTML(a), (s) => s.near === 5);
  });
  const drawSaved = () => {
    pins = pins.filter((p) => !p.mine || (p.el.remove(), false));
    saved.forEach((s, i) => { addPin(...spots[s.spot], pinHTML(s.animal, s.count), (v) => v.near === 4, i === saved.length - 1 && step === 3 ? "new" : "").mine = true; });
    wake();
  };

  // ---- Draw loop: runs only while something is changing ----
  const canvas = $("land");
  let render = null;
  try { render = Scene.start(canvas); } catch (e) { console.warn("3D background unavailable:", e); }
  if (!render) root.classList.add("flat");
  canvas.addEventListener("webglcontextlost", () => { render = null; root.classList.add("flat"); });

  const now = { u: 0, load: 0, track: 0, turn: 135, px: 0, py: 0 }, pointer = [0, 0];
  let turn = 135, quality = 1, slow = 0, frames = 0, last = 0, ticking = false, lively = true, W = 0, Hh = 0, skyKey = "", hudKey = "";
  const size = () => {
    W = innerWidth; Hh = canvas.clientHeight || innerHeight;
    const k = Math.min(devicePixelRatio || 1, narrow.matches ? 2 : 1.6) * quality;
    canvas.width = Math.round(W * k); canvas.height = Math.round(Hh * k);
  };

  const hud = (load, track, hour, label) => {
    const key = [Math.round(load * 200), Math.round(track * 258), Math.round(hour * 60), label[0], lang].join();
    if (key === hudKey) return;
    hudKey = key;
    const m = Math.round(hour * 60) % 1440;
    $("clock").textContent = `${String((m / 60) | 0).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    $("clockText").textContent = say(...label);
    const dec = (n, d) => n.toFixed(d).replace(".", say(",", "."));
    $("mb").textContent = load >= 0.995 ? "7" : dec(load * 7, 1);
    $("loadBar").style.transform = `scaleX(${load})`;
    $("loadText").textContent = load >= 0.995 ? say("Готово офлайн", "Ready offline") : say(`Изтегляне: ${Math.round(load * 100)}%`, `Downloading: ${Math.round(load * 100)}%`);
    document.querySelector(".load").classList.toggle("done", load >= 0.995);
    [...$("bars").children].forEach((b, i) => (b.style.opacity = load < 1 - i * 0.02 - 0.02 ? 1 : 0.2));
    const mins = Math.round(track * 258), km = track * 3.4;
    $("hTime").textContent = mins < 60 ? say(`${mins} мин`, `${mins} min`) : say(`${(mins / 60) | 0} ч ${mins % 60} м`, `${(mins / 60) | 0} h ${mins % 60} m`);
    $("hDist").textContent = km < 1 ? say(`${Math.round(km * 100) * 10} м`, `${Math.round(km * 100) * 10} m`) : say(`${dec(km, 2)} км`, `${dec(km, 2)} km`);
    $("hSeen").textContent = seen.reduce((n, s) => n + (track > s[4] ? s[3] : 0), 0);
    $("huntState").textContent = track >= 0.995 ? say("Ловът е в дневника", "The hunt is in the journal") : say("Записва", "Recording");
    document.querySelector(".live").classList.toggle("done", track >= 0.995);
  };

  const frame = (time) => {
    ticking = false;
    const dt = Math.min(0.1, (time - last) / 1000 || 0.016); last = time;
    const at = place(), still = calm.matches;
    const go = (k, v, rate) => { now[k] = still ? v : Math.abs(v - now[k]) < 0.0004 ? v : mix(now[k], v, 1 - Math.exp(-dt * rate)); return now[k] !== v; };
    let moving = [go("u", still ? Math.round(at.u) : at.u, 7), go("load", still && at.u > 0.5 ? 1 : at.load, 6), go("track", still && at.u > 2.5 ? 1 : at.track, 6), go("turn", turn, 6), go("px", still ? 0 : pointer[0], 3), go("py", still ? 0 : pointer[1], 3)].some(Boolean);

    const u = clamp(now.u, 0, SCENES.length - 1), i = Math.min(SCENES.length - 2, u | 0), f = ease(u - i), a = SCENES[i], b = SCENES[i + 1], near = Math.round(u);
    const v = (k) => blend(a[k], b[k], f);
    hud(now.load, now.track, mix(a.t + (i === 3 ? now.track * 4.3 : 0), b.t, u - i), near === 3 && now.track > 0.06 ? ["На лов", "On the hunt"] : SCENES[near].label);
    // Red light belongs to its own section, so it ends when the visitor scrolls on.
    if (shot === "red" && near !== 2) setShot(beforeRed);
    [...$("shade").children].forEach((el, k) => { el.style.opacity = mix(SHADE(i)[k], SHADE(i + 1)[k], f).toFixed(3); });
    if (at.covered) return void (moving && wake());

    const sky = v("sky"), far = narrow.matches ? v("far") : 1, to = v("to"), slide = v("slide");
    let eye = v("eye").map((e, k) => to[k] + (e - to[k]) * far);
    const swing = now.px * 0.05 + (i === 3 || near === 3 ? (now.track - 0.5) * 0.5 * (1 - Math.abs(u - 3)) : 0);
    const dx = eye[0] - to[0], dz = eye[2] - to[2];
    eye = [to[0] + dx * Math.cos(swing) - dz * Math.sin(swing), eye[1] - now.py * 1.5, to[2] + dx * Math.sin(swing) + dz * Math.cos(swing)];
    eye[1] = Math.max(eye[1], Scene.height(eye[0], eye[2]) + 5);
    const [az, el] = v("sun").map((d) => (d * Math.PI) / 180), sunDir = [Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)];
    const M = Scene.viewProj(eye, to, narrow.matches ? 0.95 : 0.8, W / Hh, narrow.matches ? 0 : slide[0], narrow.matches ? slide[1] : 0);
    const cone = clamp(1.4 - Math.abs(u - 5) * 2);

    if (render) {
      const t0 = performance.now();
      render({ eye, sunDir, sun: v("light"), amb: v("amb"), hor: sky.slice(6).map((c, k) => mix(sky[3 + k], c, 0.45)), night: v("night"), fog: v("fog") / Math.sqrt(far), haze: v("haze"), load: now.load, track: now.track, time: still ? 0 : time / 1000, wind: now.turn, stand, cone }, M);
      // Slow device: draw fewer pixels, then stop the idle movement.
      if (moving || lively) { slow = mix(slow, Math.max(dt * 1000, performance.now() - t0), 0.08); if (++frames > 30 && slow > 34) { frames = 0; slow = 16; if (quality > 0.55) { quality *= 0.8; size(); moving = true; } else lively = false; } }
    }

    // Sky, sun and stars follow the camera.
    const flat = Scene.norm([to[0] - eye[0], 0, to[2] - eye[2]]), hz = Scene.project(M, flat, 0), line = Math.round(clamp(hz.depth > 0 ? hz.y : 0.5, -0.6, 1.2) * 1000) / 10;
    const css = (k) => `rgb(${sky.slice(k, k + 3).map((c) => Math.round(c * 255))})`;
    const key = [css(0), css(3), css(6), line].join();
    if (key !== skyKey) { skyKey = key; $("sky").style.backgroundImage = `linear-gradient(${css(0)} ${line - 75}%,${css(3)} ${line - 22}%,${css(6)} ${line}%)`; }
    const sun = Scene.project(M, sunDir, 0), moon = v("moon");
    $("sun").style.opacity = sun.depth > 0 ? 1 : 0;
    $("sun").style.transform = `translate(${sun.x * W}px,${sun.y * Hh}px)`;
    const face = moon > 0.5 ? "moon" : "sun";
    if ($("sun").dataset.face !== face) {
      $("sun").dataset.face = face;
      $("sun").style.background = moon > 0.5 ? "radial-gradient(circle,#f4f3df 0 2.6%,#cfe6dc40 2.8%,#cfe6dc00 24%)" : "radial-gradient(circle,#fff3d0 0 4.4%,#ffd48a99 4.8%,#ffb45e55 14%,#ffb45e00 60%)";
    }
    $("stars").style.opacity = v("stars");

    me.x = stand[0]; me.z = stand[1];
    if (near !== 5) [me.x, me.z] = Scene.onTrack(now.track);
    const state = { near: Math.abs(u - near) < 0.36 ? near : -1, track: now.track };
    for (const p of pins) {
      const q = Scene.project(M, [p.x, Scene.height(p.x, p.z), p.z]);
      p.el.style.transform = `translate(${(q.x * W).toFixed(1)}px,${(q.y * Hh).toFixed(1)}px)`;
      p.el.classList.toggle("on", q.depth > 0 && p.show(state));
    }
    if (moving || (lively && !still && cone > 0 && render)) wake();
  };
  const wake = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener("scroll", wake, { passive: true });
  addEventListener("resize", () => { size(); wake(); });
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { pointer[0] = (e.clientX / W) * 2 - 1; pointer[1] = (e.clientY / Hh) * 2 - 1; wake(); } }, { passive: true });
  document.addEventListener("visibilitychange", wake);
  calm.addEventListener("change", wake);

  // Stars, once.
  {
    const c = $("stars"), g = c.getContext("2d");
    c.width = 1600; c.height = 1000;
    for (let i = 0; i < 420; i++) {
      const y = Math.random() ** 1.5 * 760;
      g.globalAlpha = (0.25 + Math.random() * 0.75) * (1 - y / 900);
      g.fillStyle = "#eef3e2"; g.beginPath(); g.arc(Math.random() * 1600, y, 0.5 + Math.random() ** 4 * 1.5, 0, 7); g.fill();
    }
  }

  // Current section in the menu.
  const links = all("#menu a");
  const spy = new IntersectionObserver((es) => {
    for (const e of es) for (const a of links) if (a.hash === `#${e.target.id}`) e.isIntersecting ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
  }, { rootMargin: "-50% 0px -50% 0px" });
  sections.forEach((s) => spy.observe(s));
  $("menu").addEventListener("click", (e) => { if (e.target.closest("a") && $("menu").matches(":popover-open")) $("menu").hidePopover(); });

  // ---- Try it: record a sighting ----
  const animals = [
    ["wild_boar", "Дива свиня", "Wild boar"], ["roe_deer", "Сърна", "Roe deer"], ["jackal", "Чакал", "Jackal"],
    ["fox", "Лисица", "Fox"], ["roe_buck", "Сръндак", "Roe buck"], ["bear", "Мечка", "Bear"],
    ["wild_cat", "Дива котка", "Wildcat"], ["wolf", "Вълк", "Wolf"], ["other", "Друго", "Other"],
  ];
  const kinds = [
    ["Видяно", "Seen"], ["Чуто", "Heard"], ["Следи", "Signs"], ["Изпражнения", "Droppings"],
    ["Ровене", "Rooting"], ["Чесане", "Rubbing"], ["Калище", "Wallow"], ["Лежище", "Bed"],
  ];
  let animal = null, kind = null, nextSpot = 0;
  const drawSheet = (focus) => {
    const taps = `<div class="taps">${[1, 2, 3].map((n) => `<i class="${n <= step ? "on" : ""}"></i>`).join("")}<span>${say(`${step} от 3 докосвания`, `${step} of 3 taps`)}</span></div>`;
    const name = animal && say(animal[1], animal[2]);
    $("sheet").innerHTML = taps + [
      () => `<button class="plus" data-act="plus" aria-label="${say("Добави наблюдение", "Add a sighting")}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M12 3v18M3 12h18"/></svg></button><p class="hint">${say("Нещо мръдна при потока.", "Something moved by the stream.")}</p>`,
      () => `<h3>${say("Какво видяхте?", "What did you see?")}</h3><div class="tiles">${animals.map((a, i) => `<button data-act="animal" data-i="${i}"><img src="img/${a[0]}.png" alt="">${say(a[1], a[2])}</button>`).join("")}</div>`,
      () => `<h3>${name}: ${say("какво открихте?", "what did you find?")}</h3><div class="tiles kinds">${kinds.map((k, i) => `<button data-act="kind" data-i="${i}">${say(...k)}</button>`).join("")}</div>`,
      () => `<h3>${say("Запазено на картата", "Saved on the map")}</h3><div class="done-row"><img src="img/${animal[0]}.png" alt=""><div><b>${name}</b>${say(...kind)}</div></div>
        <div class="steps"><button data-act="less" aria-label="${say("По-малко", "Fewer")}">−</button><span class="n" role="status">${saved.at(-1).count}</span><button data-act="more" aria-label="${say("Повече", "More")}">+</button></div>
        <div class="steps"><button data-act="undo">${say("Отмени", "Undo")}</button><button class="go" data-act="again">${say("Още едно", "Add another")}</button></div>`,
    ][step]();
    drawSaved();
    if (focus) $("sheet").focus({ preventScroll: true });
  };
  $("sheet").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const act = b.dataset.act, lastOne = saved.at(-1);
    if (act === "less" || act === "more") {
      lastOne.count = clamp(lastOne.count + (act === "more" ? 1 : -1), 1, 99);
      $("sheet").querySelector(".n").textContent = lastOne.count;
      return drawSaved();
    }
    if (act === "plus" || act === "again") step = 1;
    if (act === "animal") { animal = animals[b.dataset.i]; step = 2; }
    if (act === "kind") {
      kind = kinds[b.dataset.i];
      if (saved.length === spots.length) saved.shift();
      saved.push({ animal: animal[0], count: 1, spot: nextSpot++ % spots.length });
      step = 3;
      navigator.vibrate?.(30);
    }
    if (act === "undo") { saved.pop(); nextSpot += spots.length - 1; step = 0; }
    drawSheet(true);
  });

  // ---- Wind ----
  const dirs = [["С", "N"], ["СИ", "NE"], ["И", "E"], ["ЮИ", "SE"], ["Ю", "S"], ["ЮЗ", "SW"], ["З", "W"], ["СЗ", "NW"]];
  wind = 7;
  const drawWind = () => {
    const to = (wind * 45 + 180) % 360;
    turn += ((to - turn) % 360 + 540) % 360 - 180; // the short way round
    $("dial").querySelectorAll("button").forEach((b, i) => { b.setAttribute("aria-pressed", i === wind); b.textContent = say(...dirs[i]); });
    $("dial").querySelector("svg").style.transform = `rotate(${turn}deg)`;
    let hit = null;
    around.forEach((a, i) => { const on = Math.abs(((a[3] - to + 540) % 360) - 180) <= 26; winded[i].el.classList.toggle("smell", on); if (on) hit = a; });
    const goal = dirs[(wind + 4) % 8];
    $("windText").textContent = say(`Вятър от ${dirs[wind][0]}, миризмата ви отива на ${goal[0]}. `, `Wind from ${dirs[wind][1]}, your scent goes ${goal[1]}. `) +
      (hit ? say(`Там е ${hit[1]}.`, `That is where ${hit[2]} is.`) : say("Там няма дивеч.", "No game there."));
    wake();
  };
  $("dial").innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="#b3a1f7" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21V3M5 10l7-7 7 7"/></svg>` +
    dirs.map((_, i) => `<button type="button" style="transform:translate(${(Math.sin(i * Math.PI / 4) * 100).toFixed(1)}%,0)"></button>`).join("");
  const ring = () => $("dial").querySelectorAll("button").forEach((b, i) => { const r = $("dial").clientWidth / 2 - 30, g = (i * Math.PI) / 4; b.style.transform = `translate(${(Math.sin(g) * r).toFixed(1)}px,${(-Math.cos(g) * r).toFixed(1)}px)`; });
  const pickWind = (n) => { if (n !== wind) { wind = n; drawWind(); } };
  $("dial").addEventListener("click", (e) => { const i = [...$("dial").querySelectorAll("button")].indexOf(e.target.closest("button")); if (i >= 0) pickWind(i); });
  const aim = (e) => {
    const r = $("dial").getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    if (Math.hypot(x, y) > 14) pickWind((Math.round(Math.atan2(x, -y) / (Math.PI / 4)) + 8) % 8);
  };
  $("dial").addEventListener("pointerdown", aim);
  $("dial").addEventListener("pointermove", (e) => e.buttons && aim(e));
  addEventListener("resize", ring);

  // ---- Day, night, red light ----
  let shot = "night", beforeRed = "night";
  const drawModes = () => {
    for (const b of all("[data-set]")) b.setAttribute("aria-pressed", b.dataset.set === shot);
    for (const i of $("modePhone").children) i.setAttribute("aria-hidden", i.dataset.shot !== shot);
    // The screenshot is red already, so the page's red layer is all that is added.
    root.toggleAttribute("data-red", shot === "red");
  };
  const setShot = (s) => { if (s !== "red") beforeRed = s; shot = s; drawModes(); };
  document.querySelector(".modes").addEventListener("click", (e) => e.target.dataset.set && setShot(e.target.dataset.set));

  // ---- Kit ----
  $("kitList").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const was = b.closest("li").classList.contains("on");
    if (was && !phone.matches) return;
    for (const li of $("kitList").children) {
      const on = !was && li.contains(b);
      li.classList.toggle("on", on);
      li.querySelector("button").setAttribute("aria-expanded", on);
    }
    // On phones the item above has just folded away, so bring the tapped one back into view.
    if (phone.matches && !was) setTimeout(() => { const y = b.getBoundingClientRect().top; if (y < 80) scrollBy({ top: y - 90, behavior: calm.matches ? "auto" : "smooth" }); }, 420);
  });

  // ---- Language ----
  const setLang = (next) => {
    lang = root.lang = next;
    for (const el of all("[data-en]")) { el.dataset.bg ??= el.innerHTML; el.innerHTML = el.dataset[lang]; }
    for (const [key, attr, q] of [["enAlt", "alt", "[data-en-alt]"], ["enLabel", "aria-label", "[data-en-label]"]])
      for (const el of all(q)) { el.dataset.bgAttr ??= el.getAttribute(attr); el.setAttribute(attr, lang === "en" ? el.dataset[key] : el.dataset.bgAttr); }
    $("lang").textContent = lang === "bg" ? "EN" : "БГ";
    $("lang").setAttribute("aria-label", lang === "bg" ? "English" : "Български");
    $("lang").lang = lang === "bg" ? "en" : "bg";
    drawSheet(); drawWind();
  };
  $("lang").addEventListener("click", () => { setLang(lang === "bg" ? "en" : "bg"); store.set("lang", lang); });

  size(); ring(); drawModes();
  setLang(store.get("lang") ?? "bg"); // Bulgarian unless the visitor chose English
  Object.assign(now, place()); now.turn = turn;
  wake();
}
