// Site do PLF Performance Hub. Sem bibliotecas.
// 1) Download: aponta para a versão mais recente publicada (o mesmo latest.json que o app usa).
// 2) Preço e compra do PRO: a página já nasce com a venda aberta. config.json traz o preço e o endereço
//    da loja; com sale_open false, fecha tudo (o texto de venda fechada mora em data-closed).
// 3) Movimento: a rolagem põe --p (0 a 1) nas seções com data-progress; o CSS faz o resto só com
//    transform e opacity. Movimento reduzido: nada anda sozinho e tudo fica no estado final.
// 4) Vídeos: o do topo escolhe a versão de celular; os outros só carregam perto da tela e só
//    tocam quando aparecem.
// 5) A bancada em 3D mora em 3d/palco.js (fonte em web3d/) e só baixa perto da tela.
// 6) Testes: monitor, reflexo e mira. Tudo medido no navegador da pessoa; nada é enviado.

document.documentElement.classList.add("js");

const LATEST = "https://raw.githubusercontent.com/BrunoGSW/plf-performance-hub-updates/main/latest.json";
// Muita gente desliga as animações do Windows para jogar, e o navegador entende como "reduzir movimento".
// O site respeita, e um aviso oferece ligar o movimento só aqui (classe "mexe", posta no cabeçalho da página).
const calmSystem = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const reduce = calmSystem && !document.documentElement.classList.contains("mexe");
const small = window.matchMedia("(max-width: 760px)").matches;
const saveData = Boolean(navigator.connection && navigator.connection.saveData);
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** "0.96.0" é mais nova que "0.95.2"? */
const newer = (a, b) => {
  const [x, y] = [a, b].map((v) => String(v).split(".").map(Number));
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
};

async function pointToLatest() {
  try {
    const response = await fetch(LATEST, { cache: "no-store" });
    if (!response.ok) return;
    const latest = await response.json();
    const url = latest?.platforms?.["windows-x86_64"]?.url;
    if (typeof url !== "string" || !url.startsWith("https://raw.githubusercontent.com/BrunoGSW/plf-performance-hub-updates/")) return;
    // O GitHub guarda o latest.json por até 5 minutos: se ele for mais velho que a página, vale o que a página já traz.
    const here = $("[data-version]")?.textContent.trim() ?? "";
    if (typeof latest.version !== "string" || (here && !newer(latest.version, here))) return;
    for (const link of $$("[data-download]")) link.href = url;
    for (const el of $$("[data-version]")) el.textContent = latest.version;
  } catch {
    // Sem rede: vale o link da página, que já leva o número da versão.
  }
}

async function showPrice() {
  for (const buy of $$("[data-buy]")) buy.addEventListener("click", (e) => { if (buy.getAttribute("aria-disabled") === "true") e.preventDefault(); });
  try {
    const response = await fetch("config.json", { cache: "no-store" });
    if (!response.ok) return;
    const pro = (await response.json())?.pro;
    if (typeof pro?.price_brl === "number") {
      const price = pro.price_brl.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
      for (const el of $$("[data-price]")) el.textContent = price;
    }
    const https = (v) => (typeof v === "string" && v.startsWith("https://") ? v : null);
    const checkout = https(pro?.checkout_url);
    const orders = https(pro?.orders_url);
    if (pro?.sale_open === true && checkout) {
      for (const buy of $$("[data-buy], [data-orders-buy]")) buy.href = checkout;
      if (orders) for (const link of $$("[data-orders]")) link.href = orders;
    } else if (pro?.sale_open === false) {
      for (const buy of $$("[data-buy]")) {
        buy.removeAttribute("href");
        buy.setAttribute("aria-disabled", "true");
        buy.textContent = "Venda abre em breve";
      }
      for (const link of $$("[data-orders], [data-orders-buy]")) link.hidden = true;
      for (const el of $$("[data-sale]")) el.textContent = el.dataset.closed ?? "";
    }
  } catch {
    // Sem o arquivo, valem os links e textos da própria página.
  }
}

// Barra do topo sólida depois do vídeo.
function watchBar() {
  const bar = $(".bar");
  const hero = $(".hero");
  const set = () => bar.classList.toggle("is-solid", window.scrollY > hero.offsetHeight - 90);
  set();
  window.addEventListener("scroll", set, { passive: true });
}

// Vídeo do topo.
function heroVideo() {
  const video = $(".hero-video");
  const toggle = $("[data-video-toggle]");
  if (!video) return;
  if (small && video.dataset.posterMobile) video.poster = video.dataset.posterMobile;
  let userPaused = reduce || saveData;
  const load = () => { if (!video.src) video.src = small ? video.dataset.srcMobile : video.dataset.src; };
  const show = (paused) => {
    toggle.classList.toggle("is-paused", paused);
    toggle.setAttribute("aria-label", paused ? "Tocar o vídeo" : "Pausar o vídeo");
  };
  video.muted = true;
  if (!userPaused) { load(); video.play().catch(() => show(true)); }
  show(userPaused);
  toggle.addEventListener("click", () => {
    if (video.paused) { load(); userPaused = false; video.play().catch(() => {}); show(false); }
    else { userPaused = true; video.pause(); show(true); }
  });
  // Fora da tela, o vídeo para (economiza bateria); volta se a pessoa não tinha pausado.
  new IntersectionObserver(([entry]) => {
    if (userPaused || !video.src) return;
    if (entry.isIntersecting) video.play().catch(() => {}); else video.pause();
  }).observe($(".hero"));
}

// Vídeos das seções: carregam perto da tela, tocam quando aparecem.
function lazyVideos() {
  const videos = $$("[data-lazy-video]");
  const load = (v) => { if (!v.src) { v.muted = true; v.loop = true; v.src = v.dataset.src; } };
  const near = new IntersectionObserver((entries) => {
    for (const entry of entries) if (entry.isIntersecting) { load(entry.target); near.unobserve(entry.target); }
  }, { rootMargin: "400px 0px" });
  const seen = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const v = entry.target;
      if (reduce) continue;
      if (entry.isIntersecting) { load(v); v.play().catch(() => {}); } else v.pause();
    }
  }, { threshold: 0.35 });
  for (const v of videos) {
    if (reduce) { v.controls = true; v.preload = "metadata"; v.src = v.dataset.src; continue; }
    near.observe(v);
    seen.observe(v);
  }
}

// Um clique: a reação visual entra no instante do clique real da gravação.
function oneClick() {
  const video = $("[data-oneclick]");
  const device = video?.closest(".device");
  if (!video || !device) return;
  const CLICK = 7.57, CALM = 10.8, AUTH = 11.2;
  let running = false;
  const tick = () => {
    const t = video.currentTime;
    device.classList.toggle("is-burst", t >= CLICK && t < CALM);
    device.classList.toggle("is-auth", t >= AUTH);
    if (running) requestAnimationFrame(tick);
  };
  video.addEventListener("play", () => { if (!running) { running = true; requestAnimationFrame(tick); } });
  video.addEventListener("pause", () => { running = false; });
}

// Rolagem macia. O Windows com as animações desligadas também desliga a rolagem suave do navegador: cada clique da
// roda salta 100 pixels de uma vez. Aqui a roda leva até um destino, e a página desliza até ele no ritmo do monitor.
// Touchpad e toque já são contínuos: ficam com o navegador.
const glide = { on: false, calm: 0 };
window.addEventListener("scroll", () => { glide.calm = performance.now(); }, { passive: true });
/** Espera a página parar de rolar (e o navegador ficar à toa) antes de um trabalho pesado. */
const whenCalm = async (patience = 60000) => {
  const since = performance.now();
  while (performance.now() - glide.calm < 260 && performance.now() - since < patience) await wait(120);
  await new Promise((r) => ("requestIdleCallback" in window ? requestIdleCallback(r, { timeout: 500 }) : setTimeout(r, 30)));
};

function softScroll() {
  if (reduce || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  document.documentElement.classList.add("desliza");
  const root = document.scrollingElement;
  let now = 0, to = 0, last = 0, mine = 0, trip = null;
  const limit = (y) => Math.min(root.scrollHeight - window.innerHeight, Math.max(0, y));
  const stop = () => { glide.on = false; trip = null; };
  const step = (t) => {
    if (!glide.on) return;
    // Outra coisa rolou a página (barra lateral, busca do navegador): ela manda.
    if (Math.abs(window.scrollY - mine) > 3) return stop();
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    if (trip) {
      trip.time += dt;
      const k = Math.min(1, trip.time / trip.length);
      now = trip.from + (to - trip.from) * (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
      if (k >= 1) now = to;
    } else {
      now += (to - now) * (1 - Math.exp(-dt * 10));
      if (Math.abs(to - now) < 0.4) now = to;
    }
    window.scrollTo({ top: now, behavior: "instant" });
    mine = window.scrollY;
    if (now === to) return stop();
    requestAnimationFrame(step);
  };
  const go = (y, length = 0) => {
    if (!glide.on) now = mine = window.scrollY;
    to = limit(y);
    trip = length ? { from: now, time: 0, length } : null;
    if (glide.on) return;
    glide.on = true;
    last = performance.now();
    requestAnimationFrame(step);
  };
  const by = (d) => go((glide.on && !trip ? to : window.scrollY) + d);
  window.addEventListener("wheel", (e) => {
    if (e.ctrlKey || e.shiftKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    // Roda de clique: múltiplos de 120. O resto é touchpad, já contínuo.
    if (e.deltaMode === 0 && (!e.wheelDeltaY || e.wheelDeltaY % 120 !== 0)) return stop();
    const line = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? window.innerHeight * 0.9 : 1;
    e.preventDefault();
    by(e.deltaY * line);
    // Na captura: a bancada em 3D segura a roda antes de ela subir.
  }, { passive: false, capture: true });
  window.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.target instanceof Element && e.target.closest("input, textarea, select, button, a, summary, [tabindex]")) return;
    const page = window.innerHeight * 0.86;
    const d = { ArrowDown: 90, ArrowUp: -90, PageDown: page, PageUp: -page, " ": e.shiftKey ? -page : page, Home: -1e7, End: 1e7 }[e.key];
    if (d === undefined) return;
    e.preventDefault();
    if (Math.abs(d) > 1e6) go(d, 1.2); else by(d);
  });
  window.addEventListener("pointerdown", () => { if (glide.on && !trip) stop(); }, { passive: true });
  // Links da própria página: a viagem dura de 0,7 a 1,5 s, conforme a distância.
  document.addEventListener("click", (e) => {
    const link = e.target.closest?.("a[href^='#']");
    if (!link || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const id = link.getAttribute("href").slice(1);
    const target = id === "topo" ? document.body : document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    history.pushState(null, "", `#${id}`);
    const margin = target === document.body || target.matches("[data-lab]") ? 0 : 88;
    const y = limit(target.getBoundingClientRect().top + window.scrollY - margin);
    go(y, Math.min(1.5, 0.7 + Math.abs(y - window.scrollY) / 9000));
    if (link.classList.contains("skip")) { target.tabIndex = -1; target.focus({ preventScroll: true }); }
  });
}

// Rolagem: --p em cada seção com data-progress. A posição das seções é medida só quando a página muda de tamanho, e
// --p persegue a rolagem com uma folga curta: as cenas deslizam em vez de pular junto com a roda.
function scrollProgress() {
  if (reduce) return;
  const items = $$("[data-progress]").map((el) => ({ el, mode: el.dataset.progress, final: el.classList.contains("final"), top: 0, height: 1, p: -1, near: false }));
  let vh = 1, running = false, last = 0;
  const wish = (it, y) => {
    const top = it.top - y;
    if (it.mode === "leave") return clamp01(-top / it.height);
    if (it.mode === "enter") return clamp01((vh - top) / (vh * 0.85));
    return clamp01(-top / Math.max(1, it.height - vh));
  };
  const update = (t) => {
    const y = window.scrollY;
    const dt = Math.min(0.05, Math.max(0.001, (t - last) / 1000));
    last = t;
    let moving = false;
    for (const it of items) {
      const near = it.top - y < vh * 1.6 && it.top + it.height - y > -vh * 0.6;
      if (near !== it.near) { it.near = near; it.el.classList.toggle("perto", near); }
      const to = wish(it, y);
      if (to === it.p) continue;
      let p = near && it.p >= 0 ? it.p + (to - it.p) * (1 - Math.exp(-dt * 16)) : to;
      if (Math.abs(to - p) < 0.0004) p = to; else moving = true;
      it.p = p;
      it.el.style.setProperty("--p", p.toFixed(4));
      if (it.final) it.el.classList.toggle("is-done", p > 0.62);
    }
    if (moving) requestAnimationFrame(update); else running = false;
  };
  const queue = () => { if (running) return; running = true; last = performance.now(); requestAnimationFrame(update); };
  const measure = () => {
    vh = window.innerHeight;
    for (const it of items) { const r = it.el.getBoundingClientRect(); it.top = r.top + window.scrollY; it.height = r.height; }
    queue();
  };
  new ResizeObserver(measure).observe(document.body);
  window.addEventListener("resize", measure);
  window.addEventListener("scroll", queue, { passive: true });
  measure();
}

// As seções chegam de leve quando entram na tela. A animação é do navegador (transform e opacity), não da rolagem.
function reveal() {
  if (reduce) return;
  const els = $$(".sec-head, .arena, .oc-steps, .explore-stage, .ba, .tier-panels, .games-hero, .games-grid, .plan-grid, .passos-grid, .dl-main, .reqs");
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add("chegou"); io.unobserve(e.target); }
  }, { rootMargin: "0px 0px -12% 0px" });
  for (const el of els) if (el.getBoundingClientRect().top > window.innerHeight) { el.classList.add("chega"); io.observe(el); }
}

// Números: contam quando aparecem. Só contas (ms por quadro, ms por envio), nenhum ganho.
function counters() {
  const fmt = (v, d) => v.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
  const els = $$("[data-count]");
  const run = (el) => {
    const target = Number(el.dataset.count);
    const d = Number(el.dataset.decimals || 0);
    if (reduce) { el.textContent = fmt(target, d); return; }
    const start = performance.now();
    const step = (now) => {
      const k = clamp01((now - start) / 1300);
      el.textContent = fmt(target * (1 - Math.pow(1 - k, 3)), d);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) if (entry.isIntersecting) { run(entry.target); io.unobserve(entry.target); }
  }, { threshold: 0.6 });
  for (const el of els) io.observe(el);
}

// Gráfico do tempo de cada quadro. Cada clique cria uma travada, e a média e o 1% low são refeitos na hora,
// com a mesma conta do aplicativo (1% low = média do 1% de quadros mais lentos).
function frameGraph() {
  const svg = $(".ft-graph");
  if (!svg) return;
  const line = $(".ft-line", svg);
  const grid = $(".ft-grid", svg);
  const spikesG = $(".ft-spikes", svg);
  const out = $("[data-ft]");
  const N = 140;
  const SPIKES = { 24: 26, 25: 14, 61: 31, 62: 19, 98: 22, 121: 28 };
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const ms = Array.from({ length: N }, (_, i) => SPIKES[i] ?? 6.9 + (rand() - 0.5) * 1.6);
  const draw = () => {
    const w = svg.clientWidth || 1000;
    const h = svg.clientHeight || 160;
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    const y = (v) => h - 6 - (v / 44) * (h - 14);
    grid.innerHTML = [4.2, 6.9, 16.7, 33.3].map((v) => `<line x1="0" x2="${w}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/>`).join("");
    line.setAttribute("d", ms.map((v, i) => `${i ? "L" : "M"}${((i / (N - 1)) * w).toFixed(1)} ${y(v).toFixed(1)}`).join(""));
    spikesG.innerHTML = ms.map((v, i) => (v > 20 ? `<circle cx="${((i / (N - 1)) * w).toFixed(1)}" cy="${y(v).toFixed(1)}" r="11"/>` : "")).join("");
    svg.style.setProperty("--len", Math.ceil(line.getTotalLength()));
  };
  const numbers = () => {
    const avg = (ms.length * 1000) / ms.reduce((a, b) => a + b, 0);
    const slow = [...ms].sort((a, b) => b - a).slice(0, Math.max(1, Math.round(ms.length * 0.01)));
    const low = (slow.length * 1000) / slow.reduce((a, b) => a + b, 0);
    out.innerHTML = `FPS médio <b>${Math.round(avg)}</b>, 1% low <b class="is-bad">${Math.round(low)}</b>.`;
  };
  svg.addEventListener("pointerdown", (e) => {
    const r = svg.getBoundingClientRect();
    const i = Math.min(N - 1, Math.max(0, Math.round(((e.clientX - r.left) / r.width) * (N - 1))));
    ms[i] = ms[i] > 20 ? 6.9 : 36 + Math.random() * 6;
    draw();
    numbers();
  });
  draw();
  window.addEventListener("resize", draw);
  const heights = [62, 70, 58, 66, 72, 64, 60, 68, 74, 57, 63, 71, 22, 65, 69, 61, 67, 18, 73, 59];
  $$(".bars i").forEach((bar, i) => { bar.style.setProperty("--h", `${heights[i]}%`); if (heights[i] < 30) bar.classList.add("is-low"); });
}

// Abas acessíveis (setas, Home e End).
function tabs() {
  for (const list of $$("[role='tablist']")) {
    const buttons = $$("[role='tab']", list);
    const select = (btn, focus) => {
      for (const b of buttons) {
        const on = b === btn;
        b.setAttribute("aria-selected", String(on));
        b.tabIndex = on ? 0 : -1;
        const panel = b.getAttribute("aria-controls") && document.getElementById(b.getAttribute("aria-controls"));
        if (panel) panel.hidden = !on;
      }
      if (focus) btn.focus();
      list.dispatchEvent(new CustomEvent("tabchange", { detail: btn }));
    };
    list.addEventListener("click", (e) => { const b = e.target.closest("[role='tab']"); if (b) select(b, false); });
    list.addEventListener("keydown", (e) => {
      const i = buttons.indexOf(document.activeElement);
      if (i < 0) return;
      const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: buttons.length - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      select(buttons[(next + buttons.length) % buttons.length], true);
    });
  }
}

// Antes e depois: duas telas reais do mesmo PC de exemplo.
function compare() {
  const fig = $(".ba");
  if (!fig) return;
  const range = $(".ba-range", fig);
  const after = $(".ba-after", fig);
  const before = $(".ba-before img", fig);
  const caption = $("[data-ba-caption]");
  const SETS = {
    setup: { ratio: "1600 / 912", x: 64, b: "Antes: Minha mesa com o monitor a 60 Hz", a: "Depois: Minha mesa com o monitor a 144 Hz",
      cap: "Antes: monitor de 144 Hz rodando a 60 Hz. Depois: na frequência máxima. O app aponta e leva você ao ajuste do Windows." },
    mouse: { ratio: "1600 / 864", x: 50, b: "Antes: 2 de 4 ajustes do mouse ligados e a aceleração do Windows ligada", a: "Depois: os 4 ajustes ligados e sem aceleração",
      cap: "Antes: aceleração do Windows ligada e Mira 1:1 desligada. Depois: Mira 1:1 ligada, o mouse responde direto." },
    diag: { ratio: "1600 / 873", x: 50, b: "Antes: Diagnóstico com 7 pontos e nota 86 de 100", a: "Depois: 4 pontos e nota 93 de 100",
      cap: "Antes: 7 pontos, nota 86. Depois das três correções: 4 pontos, nota 93. Os 4 que sobram pedem ação sua, como atualizar driver e ligar o XMP na BIOS." },
  };
  const setX = (v) => fig.style.setProperty("--x", `${v}%`);
  let touched = false;
  range.addEventListener("input", () => { touched = true; setX(range.value); });
  // Na primeira vez que aparece, a divisória faz uma varredura curta para mostrar que dá para arrastar.
  const sweep = (end) => {
    if (reduce) return;
    const keys = [[0, end], [0.35, 18], [0.75, 86], [1, end]];
    const start = performance.now();
    const step = (now) => {
      if (touched) return;
      const k = Math.min(1, (now - start) / 2600);
      let i = 1;
      while (keys[i][0] < k) i += 1;
      const [k0, v0] = keys[i - 1], [k1, v1] = keys[i];
      const f = (k - k0) / (k1 - k0 || 1);
      const v = v0 + (v1 - v0) * (0.5 - Math.cos(Math.PI * f) / 2);
      setX(v.toFixed(2));
      range.value = Math.round(v);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  new IntersectionObserver(([entry], io) => { if (entry.isIntersecting) { io.disconnect(); sweep(SETS.setup.x); } }, { threshold: 0.6 }).observe(fig);
  setX(SETS.setup.x);
  range.value = SETS.setup.x;
  $(".compare-tabs").addEventListener("tabchange", (e) => {
    const key = e.detail.dataset.ba;
    const set = SETS[key];
    if (!set) return;
    const src = (kind, w) => `img/w/${key}-${kind}-${w}.webp`;
    after.src = src("depois", 1600);
    after.srcset = `${src("depois", 800)} 800w, ${src("depois", 1600)} 1600w`;
    after.alt = set.a;
    before.src = src("antes", 1600);
    before.srcset = `${src("antes", 800)} 800w, ${src("antes", 1600)} 1600w`;
    before.alt = set.b;
    fig.style.setProperty("--ratio", set.ratio);
    caption.textContent = set.cap;
    range.value = set.x;
    setX(set.x);
  });
}

// Fagulhas no topo: fogem do ponteiro, e o clique solta um punhado. Só em telas grandes e com movimento.
function embers() {
  const canvas = $(".embers");
  const hero = $(".hero");
  if (!canvas || reduce || small) return;
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  let w = 0, h = 0, on = false;
  const hand = { x: -999, y: -999 };
  const born = (x, y, kick) => ({ x, y, vx: kick ? (Math.random() - 0.5) * 9 : 0, vy: kick ? -Math.random() * 8 - 1 : 0, rise: 0.4 + Math.random() * 1.1, s: 0.8 + Math.random() * 2, a: 0.3 + Math.random() * 0.6, d: Math.random() * 6.28, life: kick ? 90 : Infinity });
  let parts = [];
  const size = () => { w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  let drawn = 0;
  const frame = (now) => {
    if (!on) return;
    requestAnimationFrame(frame);
    // 60 por segundo bastam: o monitor rápido fica para a rolagem.
    if (now - drawn < 14) return;
    drawn = now;
    ctx.clearRect(0, 0, w, h);
    parts = parts.filter((p) => p.life > 0);
    for (const p of parts) {
      const dx = p.x - hand.x, dy = p.y - hand.y, d2 = dx * dx + dy * dy;
      if (d2 < 19600) { const d = Math.sqrt(d2) || 1, f = (1 - d / 140) * 1.5; p.vx += (dx / d) * f; p.vy += (dy / d) * f; }
      p.vx *= 0.94; p.vy *= 0.94; p.d += 0.02; p.life -= 1;
      p.x += p.vx + Math.sin(p.d) * 0.3; p.y += p.vy - p.rise;
      if (p.y < -10 && p.life === Infinity) { p.y = h + 10; p.x = Math.random() * w; }
      const glow = Math.min(1, Math.hypot(p.vx, p.vy) / 4);
      const alpha = p.a * (0.55 + 0.45 * Math.sin(p.d)) + glow * 0.5;
      ctx.fillStyle = `rgba(255, ${70 + Math.round(glow * 130)}, ${40 + Math.round(glow * 70)}, ${Math.min(1, alpha) * Math.min(1, p.life / 30)})`;
      ctx.fillRect(p.x, p.y, p.s + glow * 1.6, p.s + glow * 1.6);
    }
  };
  size();
  parts = Array.from({ length: 130 }, () => born(Math.random() * w, Math.random() * h, false));
  window.addEventListener("resize", size);
  const at = (e) => { const r = canvas.getBoundingClientRect(); hand.x = e.clientX - r.left; hand.y = e.clientY - r.top; };
  hero.addEventListener("pointermove", at);
  hero.addEventListener("pointerleave", () => { hand.x = -999; });
  hero.addEventListener("pointerdown", (e) => { at(e); if (parts.length < 600) for (let i = 0; i < 40; i += 1) parts.push(born(hand.x, hand.y, true)); });
  new IntersectionObserver(([entry]) => { const was = on; on = entry.isIntersecting; if (on && !was) requestAnimationFrame(frame); }).observe(canvas);
}

// A bancada em 3D. No computador ela se prepara com a página parada, logo depois de abrir: montar o PC no meio da
// rolagem travava a página por alguns quadros. No celular, só quando a pessoa chega perto.
function lab() {
  const root = $("[data-lab]");
  if (!root) return;
  let asked = false;
  const load = async () => {
    if (asked) return;
    asked = true;
    await whenCalm();
    import("./3d/palco.js").then((m) => m.mount(root, whenCalm)).catch(() => root.classList.add("is-still"));
  };
  new IntersectionObserver(([entry], io) => { if (entry.isIntersecting) { io.disconnect(); load(); } }, { rootMargin: "700px 0px" }).observe(root);
  if (!small && !saveData) window.addEventListener("load", () => setTimeout(load, 900), { once: true });
}

const mean = (list) => Math.round(list.reduce((a, b) => a + b, 0) / list.length);
const results = {};

// Teste do monitor: conta quantos quadros o navegador desenha por segundo. As três pistas andam na mesma
// velocidade; só muda quantas vezes por segundo cada uma é redesenhada.
function screenTest() {
  const box = $("[data-pistas]");
  if (!box) return;
  const runners = $$("[data-corre]", box).map((el) => ({ el, fps: Number(el.dataset.corre), last: 0 }));
  const num = $("[data-hz]"), text = $("[data-hz-texto]"), short = $("[data-hz-curto]");
  let on = false, last = 0, gaps = [], shown = 0;
  const read = () => {
    // A mediana dos intervalos ignora um quadro perdido aqui e ali.
    const sorted = [...gaps].sort((a, b) => a - b);
    const hz = Math.round(1000 / sorted[Math.floor(sorted.length / 2)]);
    const near = [30, 48, 50, 60, 75, 90, 100, 120, 144, 165, 170, 180, 200, 240, 280, 300, 360, 480, 500, 540].reduce((a, b) => (Math.abs(b - hz) < Math.abs(a - hz) ? b : a));
    const value = Math.abs(near - hz) <= near * 0.03 ? near : hz;
    if (value === shown) return;
    shown = value;
    num.textContent = value;
    short.textContent = `${value}`;
    text.textContent = value < 75
      ? "Se o seu monitor é de 120 Hz ou mais, o Windows pode estar em uma taxa menor. O Hub confere e leva você ao ajuste."
      : "Sua tela está rápida. Compare as três linhas: a de baixo é a sua.";
  };
  const frame = (now) => {
    if (!on) return;
    requestAnimationFrame(frame);
    if (last && now - last < 200) { gaps.push(now - last); if (gaps.length > 240) gaps.shift(); if (gaps.length >= 60 && gaps.length % 30 === 0) read(); }
    last = now;
    if (reduce) return;
    const w = box.clientWidth;
    for (const r of runners) {
      if (r.fps && now - r.last < 1000 / r.fps - 1) continue;
      r.last = now;
      r.el.style.transform = `translateX(${((now * 0.42) % (w + 90)) - 90}px)`;
    }
  };
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) { last = 0; gaps = []; requestAnimationFrame(frame); } }, { threshold: 0.2 }).observe(box);
}

// Teste de reflexo: do quadro vermelho ao clique. 5 tentativas, média de todas.
function reflexTest() {
  const pad = $("[data-reflexo]");
  if (!pad) return;
  const title = $("[data-reflexo-t]"), sub = $("[data-reflexo-s]"), num = $("[data-reflexo-n]"), text = $("[data-reflexo-r]"), copy = $("[data-copiar='reflexo']");
  let state = "idle", timer = 0, since = 0, tries = [];
  const set = (s, t, u) => { state = s; pad.dataset.estado = s; title.textContent = t; sub.textContent = u; };
  const arm = () => {
    set("wait", "Espere…", `Tentativa ${tries.length + 1} de 5`);
    timer = setTimeout(() => requestAnimationFrame((now) => { since = now; set("go", "Agora!", ""); }), 1200 + Math.random() * 2600);
  };
  const press = (when) => {
    if (state === "idle" || state === "done") { tries = []; num.textContent = "--"; copy.hidden = true; text.textContent = "5 tentativas. O tempo inclui o atraso do mouse e da tela."; return arm(); }
    if (state === "wait") { clearTimeout(timer); return set("early", "Cedo demais", "Clique para tentar de novo."); }
    if (state === "early" || state === "hit") return arm();
    const ms = Math.max(1, Math.round(when - since));
    tries.push(ms);
    num.textContent = mean(tries);
    if (tries.length < 5) return set("hit", `${ms} ms`, "Clique para a próxima.");
    set("done", `${mean(tries)} ms`, "Clique para começar de novo.");
    text.textContent = `Melhor: ${Math.min(...tries)} ms. Pior: ${Math.max(...tries)} ms.`;
    results.reflexo = `Fiz ${mean(tries)} ms de média no teste de reflexo do PLF Hub (melhor: ${Math.min(...tries)} ms). Faz o seu:`;
    copy.hidden = false;
  };
  // pointerdown conta o instante do aperto; o teclado usa o clique.
  pad.addEventListener("pointerdown", (e) => { if (e.button === 0) press(e.timeStamp); });
  pad.addEventListener("click", (e) => { if (e.detail === 0) press(e.timeStamp); });
}

// Teste de mira: 20 alvos, um por vez, dentro da arena.
function aimTest() {
  const box = $("[data-mira]");
  if (!box) return;
  const go = $("[data-mira-go]"), num = $("[data-mira-n]"), text = $("[data-mira-r]"), copy = $("[data-copiar='mira']");
  const TOTAL = 20;
  let hits = [], miss = 0, since = 0, target = null;
  const place = () => {
    target?.remove();
    target = document.createElement("i");
    target.className = "alvo";
    const size = Math.max(34, Math.min(60, box.clientWidth * 0.06));
    target.style.cssText = `width:${size}px;height:${size}px;left:${Math.random() * (box.clientWidth - size)}px;top:${Math.random() * (box.clientHeight - size)}px`;
    box.append(target);
    since = performance.now();
  };
  const end = () => {
    target?.remove();
    target = null;
    box.classList.remove("is-on");
    go.hidden = false;
    $("b", go).textContent = "De novo";
    const rate = Math.round((TOTAL / (TOTAL + miss)) * 100);
    num.textContent = mean(hits);
    text.textContent = `Precisão de ${rate}%. ${miss === 0 ? "Nenhum clique fora." : miss === 1 ? "1 clique fora." : `${miss} cliques fora.`}`;
    results.mira = `Fiz ${mean(hits)} ms por alvo com ${rate}% de precisão no teste de mira do PLF Hub. Faz o seu:`;
    copy.hidden = false;
  };
  go.addEventListener("click", () => {
    hits = []; miss = 0; copy.hidden = true;
    num.textContent = "0/20";
    text.textContent = "Clique fora do alvo conta como erro.";
    go.hidden = true;
    box.classList.add("is-on");
    place();
  });
  box.addEventListener("pointerdown", (e) => {
    if (!target || e.button !== 0) return;
    e.preventDefault();
    const r = box.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const shot = document.createElement("i");
    const good = e.target === target;
    shot.className = good ? "tiro is-bom" : "tiro";
    shot.style.cssText = `left:${x}px;top:${y}px`;
    shot.addEventListener("animationend", () => shot.remove());
    box.append(shot);
    if (!good) { miss += 1; return; }
    hits.push(performance.now() - since);
    num.textContent = `${hits.length}/20`;
    if (hits.length >= TOTAL) end(); else place();
  });
}

function copyResult() {
  for (const b of $$("[data-copiar]")) {
    b.addEventListener("click", async () => {
      const said = b.textContent;
      try { await navigator.clipboard.writeText(`${results[b.dataset.copiar]} ${location.origin}/#teste`); b.textContent = "Copiado"; }
      catch { b.textContent = "Não deu para copiar"; }
      await wait(1600);
      b.textContent = said;
    });
  }
}

// O teclado e o mouse do visitante acendem o desenho da seção Input.
function liveInput() {
  const section = $(".input");
  if (!section) return;
  let on = false;
  new IntersectionObserver(([e]) => { on = e.isIntersecting; }, { threshold: 0.1 }).observe(section);
  const keys = Object.fromEntries($$(".keys [data-tecla]", section).map((k) => [k.dataset.tecla, k]));
  const light = (e, down) => {
    if (!on) return;
    const k = keys[e.code];
    if (!k) return;
    if (down) $(".keys", section).classList.add("is-live");
    k.classList.toggle("is-down", down);
  };
  window.addEventListener("keydown", (e) => light(e, true));
  window.addEventListener("keyup", (e) => light(e, false));
  const mouse = $(".mouse-art", section);
  section.addEventListener("pointerdown", (e) => mouse.classList.add(e.button === 2 ? "is-r" : "is-l"));
  window.addEventListener("pointerup", () => mouse.classList.remove("is-l", "is-r"));
  section.addEventListener("wheel", (e) => mouse.style.setProperty("--roda", `${Math.sign(e.deltaY) * 7}px`), { passive: true });
}

// O cartão do PRO inclina com o ponteiro, e a luz acompanha.
function tilt() {
  if (reduce || !window.matchMedia("(hover: hover)").matches) return;
  for (const card of $$(".plan-pro, .ficha figure")) {
    card.classList.add("inclina");
    card.addEventListener("pointermove", (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.setProperty("--rx", `${(0.5 - y) * 7}deg`);
      card.style.setProperty("--ry", `${(x - 0.5) * 9}deg`);
      card.style.setProperty("--mx", `${x * 100}%`);
      card.style.setProperty("--my", `${y * 100}%`);
    });
    card.addEventListener("pointerleave", () => { card.style.setProperty("--rx", "0deg"); card.style.setProperty("--ry", "0deg"); });
  }
}

function motionNotice() {
  const box = $("[data-aviso-mov]");
  if (!box || !reduce) return;
  let said = null;
  try { said = localStorage.getItem("plf.movimento"); } catch { /* sem armazenamento, o aviso aparece de novo */ }
  if (said === "0") return;
  box.hidden = false;
  const keep = (v) => { try { localStorage.setItem("plf.movimento", v); } catch { /* vale só nesta visita */ } };
  $("[data-mov-sim]", box).addEventListener("click", () => { keep("1"); location.reload(); });
  $("[data-mov-nao]", box).addEventListener("click", () => { keep("0"); box.hidden = true; });
}

// Depois do clique em baixar: o que fazer se o Windows avisar, bem na hora em que o aviso aparece.
function afterDownload() {
  const box = $("[data-pos-baixar]");
  if (!box) return;
  for (const link of $$("[data-download]")) link.addEventListener("click", () => { setTimeout(() => { box.hidden = false; }, 700); });
  $("[data-pos-fechar]", box).addEventListener("click", () => { box.hidden = true; });
}

afterDownload();
motionNotice();
watchBar();
heroVideo();
lazyVideos();
oneClick();
frameGraph();
softScroll();
scrollProgress();
reveal();
counters();
tabs();
compare();
embers();
lab();
screenTest();
reflexTest();
aimTest();
copyResult();
liveInput();
tilt();
void pointToLatest();
void showPrice();
// O Firefox não conhece -webkit-user-drag: segura aqui o arrasto de imagens e links.
document.addEventListener("dragstart", (e) => e.preventDefault());
