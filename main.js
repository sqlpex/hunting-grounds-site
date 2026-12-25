{
  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;
  const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window */ } },
  };
  let lang = "bg";
  const say = (bg, en) => (lang === "bg" ? bg : en);

  /** An animal badge on a map; count and ring are optional. */
  const pin = ([x, y, animal, count = 1, ring], size = 58) =>
    `<g class="pin">${ring ? `<circle class="ring" cx="${x}" cy="${y}" r="${size * 0.6}"/>` : ""}
      <image href="img/${animal}.png" x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}"/>
      ${count > 1 ? `<text x="${x}" y="${y + size * 0.72}">${count}</text>` : ""}</g>`;

  $("heroPins").innerHTML = [
    [850, 385, "wild_boar", 4], [812, 690, "roe_deer", 2], [1462, 400, "fox"], [1400, 716, "roe_buck"],
  ].map((p) => pin(p)).join("");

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
  const spots = [[800, 440], [900, 560], [690, 400], [940, 390], [650, 560], [830, 320]];
  const saved = [];
  let step = 0, animal = null, kind = null;

  const drawPins = () => {
    $("demoPins").innerHTML =
      pin([600, 470, "roe_deer", 2], 52) + pin([985, 480, "fox"], 52) +
      saved.map((s, i) => pin([...spots[i % spots.length], s.animal, s.count, i === saved.length - 1 && step === 3], 60)).join("");
  };
  const drawSheet = (focus) => {
    const taps = `<div class="taps">${[1, 2, 3].map((n) => `<i class="${n <= step ? "on" : ""}"></i>`).join("")}<span>${say(`${step} от 3 докосвания`, `${step} of 3 taps`)}</span></div>`;
    const name = animal && say(animal[1], animal[2]);
    const last = saved[saved.length - 1];
    $("sheet").innerHTML = taps + [
      () => `<button class="plus" data-act="plus" aria-label="${say("Добави наблюдение", "Add a sighting")}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M12 3v18M3 12h18"/></svg></button><p class="hint">${say("Нещо мръдна при потока.", "Something moved by the stream.")}</p>`,
      () => `<h3>${say("Какво видяхте?", "What did you see?")}</h3><div class="tiles">${animals.map((a, i) => `<button data-act="animal" data-i="${i}"><img src="img/${a[0]}.png" alt="">${say(a[1], a[2])}</button>`).join("")}</div>`,
      () => `<h3>${name}: ${say("какво открихте?", "what did you find?")}</h3><div class="tiles kinds">${kinds.map((k, i) => `<button data-act="kind" data-i="${i}">${say(...k)}</button>`).join("")}</div>`,
      () => `<h3>${say("Запазено", "Saved")}</h3><div class="done"><img src="img/${animal[0]}.png" alt=""><div><b>${name}</b>${say(...kind)}</div></div>
        <div class="row"><button data-act="less" aria-label="${say("По-малко", "Fewer")}">−</button><span class="n">${last.count}</span><button data-act="more" aria-label="${say("Повече", "More")}">+</button></div>
        <div class="row"><button data-act="undo">${say("Отмени", "Undo")}</button><button class="go" data-act="again">${say("Още едно", "Add another")}</button></div>`,
    ][step]();
    drawPins();
    if (focus) $("sheet").focus({ preventScroll: true });
  };
  $("sheet").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const act = b.dataset.act, last = saved[saved.length - 1];
    if (act === "less" || act === "more") {
      last.count = Math.min(99, Math.max(1, last.count + (act === "more" ? 1 : -1)));
      $("sheet").querySelector(".n").textContent = last.count;
      return drawPins();
    }
    if (act === "plus") step = 1;
    if (act === "animal") { animal = animals[b.dataset.i]; step = 2; }
    if (act === "kind") {
      kind = kinds[b.dataset.i];
      if (saved.length === spots.length) saved.shift();
      saved.push({ animal: animal[0], count: 1 });
      step = 3;
      navigator.vibrate?.(30);
    }
    if (act === "undo") { saved.pop(); step = 0; }
    if (act === "again") step = 1;
    drawSheet(true);
  });

  // ---- Wind ----
  const dirs = [
    ["СЗ", "NW", 315], ["С", "N", 0], ["СИ", "NE", 45], ["З", "W", 270], null,
    ["И", "E", 90], ["ЮЗ", "SW", 225], ["Ю", "S", 180], ["ЮИ", "SE", 135],
  ];
  const at = [1030, 420]; // the stand
  const around = [["wild_boar", "дивата свиня", "the wild boar", 135, 270], ["roe_deer", "сърната", "the roe deer", 270, 235], ["fox", "лисицата", "the fox", 20, 270]];
  let wind = 0;
  let turn = dirs[wind][2] + 180;
  const drawWind = () => {
    const [bg, en, from] = dirs[wind];
    const to = (from + 180) % 360;
    turn += ((to - turn) % 360 + 540) % 360 - 180; // the short way round
    $("cone").style.transform = `translate(${at[0]}px,${at[1]}px) rotate(${turn}deg)`;
    $("dial").innerHTML = dirs.map((d, i) => d
      ? `<button type="button" data-i="${i}" aria-pressed="${i === wind}">${say(d[0], d[1])}</button>`
      : `<svg viewBox="0 0 24 24" fill="none" stroke="#a690f5" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="transform:rotate(${turn}deg)" aria-hidden="true"><path d="M12 21V3M5 10l7-7 7 7"/></svg>`).join("");
    const smells = around.filter((a) => Math.abs(((a[3] - to + 540) % 360) - 180) <= 26);
    $("windPins").innerHTML = around.map((a) => {
      const r = (a[3] * Math.PI) / 180;
      return pin([at[0] + a[4] * Math.sin(r), at[1] - a[4] * Math.cos(r), a[0], 1, smells.includes(a)], 62);
    }).join("") + `<circle cx="${at[0]}" cy="${at[1]}" r="17" fill="#fff"/><circle cx="${at[0]}" cy="${at[1]}" r="11" fill="#3b86e0"/>`;
    const goal = dirs.find((d) => d && d[2] === to);
    $("windText").textContent = say(`Вятър от ${bg}, миризмата ви отива на ${goal[0]}. `, `Wind from ${en}, your scent goes ${goal[1]}. `) +
      (smells.length ? say(`Там е ${smells[0][1]}.`, `That is where ${smells[0][2]} is.`) : say("Там няма дивеч.", "No game there."));
  };
  $("dial").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    wind = +b.dataset.i;
    drawWind();
    $("dial").querySelector("[aria-pressed=true]").focus({ preventScroll: true });
  });

  // ---- Day, night, red light ----
  const darkScheme = matchMedia("(prefers-color-scheme: dark)");
  const auto = () => root.dataset.theme === "dark" || (root.dataset.theme !== "light" && darkScheme.matches) ? "night" : "day";
  let beforeRed = auto();
  const drawRed = () => {
    $("redBtn").textContent = root.dataset.mode === "red"
      ? say("Изключи червената светлина", "Turn red light off")
      : say("Направи страницата червена", "Turn this page red");
  };
  const setMode = (mode) => {
    if (mode !== "red") beforeRed = mode;
    root.dataset.mode = mode;
    for (const b of document.querySelectorAll("[data-set]")) b.setAttribute("aria-pressed", b.dataset.set === mode);
    for (const i of $("heroPhone").children) i.setAttribute("aria-hidden", i.dataset.shot !== mode);
    drawRed();
  };
  document.querySelector(".modes").addEventListener("click", (e) => e.target.dataset.set && setMode(e.target.dataset.set));
  $("redBtn").addEventListener("click", () => setMode(root.dataset.mode === "red" ? beforeRed : "red"));
  darkScheme.addEventListener("change", () => setMode(auto()));

  // ---- Reel ----
  const slide = (n) => $("reel").scrollBy({ left: n * ($("reel").firstElementChild.offsetWidth + 20), behavior: "smooth" });
  $("prev").addEventListener("click", () => slide(-1));
  $("next").addEventListener("click", () => slide(1));

  // ---- Language ----
  const setLang = (next) => {
    lang = root.lang = next;
    for (const el of document.querySelectorAll("[data-en]")) {
      el.dataset.bg ??= el.innerHTML;
      el.innerHTML = el.dataset[lang];
    }
    for (const [key, attr] of [["enAlt", "alt"], ["enLabel", "aria-label"]])
      for (const el of document.querySelectorAll(key === "enAlt" ? "[data-en-alt]" : "[data-en-label]")) {
        el.dataset.bgAttr ??= el.getAttribute(attr);
        el.setAttribute(attr, lang === "en" ? el.dataset[key] : el.dataset.bgAttr);
      }
    $("lang").textContent = lang === "bg" ? "English" : "Български";
    $("lang").lang = lang === "bg" ? "en" : "bg";
    drawSheet();
    drawWind();
    drawRed();
  };
  $("lang").addEventListener("click", () => { setLang(lang === "bg" ? "en" : "bg"); store.set("lang", lang); });

  setMode(auto());
  setLang(store.get("lang") ?? "bg"); // Bulgarian unless the visitor chose English
}
