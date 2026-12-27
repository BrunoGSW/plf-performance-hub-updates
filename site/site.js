// Site do PLF Performance Hub. Sem bibliotecas.
// 1) Download: aponta para a versão mais recente publicada (o mesmo latest.json que o app usa).
// 2) Preço e compra do PRO: a página já nasce com a venda aberta. config.json traz o preço e o endereço
//    da loja; com sale_open false, fecha tudo (o texto de venda fechada mora em data-closed).
// 3) Movimento: a rolagem põe --p (0 a 1) nas seções com data-progress; o CSS faz o resto só com
//    transform e opacity. Movimento reduzido: nada anda sozinho e tudo fica no estado final.
// 4) Vídeos: o do topo escolhe a versão de celular; os outros só carregam perto da tela e só
//    tocam quando aparecem.

document.documentElement.classList.add("js");

const LATEST = "https://raw.githubusercontent.com/BrunoGSW/plf-performance-hub-updates/main/latest.json";
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const small = window.matchMedia("(max-width: 760px)").matches;
const saveData = Boolean(navigator.connection && navigator.connection.saveData);
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const clamp01 = (v) => Math.min(1, Math.max(0, v));

async function pointToLatest() {
  try {
    const response = await fetch(LATEST, { cache: "no-store" });
    if (!response.ok) return;
    const latest = await response.json();
    const url = latest?.platforms?.["windows-x86_64"]?.url;
    if (typeof url !== "string" || !url.startsWith("https://raw.githubusercontent.com/BrunoGSW/plf-performance-hub-updates/")) return;
    for (const link of $$("[data-download]")) link.href = url;
    if (typeof latest.version === "string") for (const el of $$("[data-version]")) el.textContent = latest.version;
  } catch {
    // Sem rede: vale o link fixo da página, que sempre aponta para o instalador mais novo.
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

// Rolagem: --p em cada seção com data-progress.
function scrollProgress() {
  if (reduce) {
    for (const el of $$("[data-steps] [data-step], [data-steps] [data-part]")) el.classList.add("is-on");
    return;
  }
  const items = $$("[data-progress]");
  let queued = false;
  const update = () => {
    queued = false;
    const vh = window.innerHeight;
    for (const el of items) {
      const r = el.getBoundingClientRect();
      if (r.bottom < -vh || r.top > vh * 2) continue;
      const mode = el.dataset.progress;
      let p;
      if (mode === "leave") p = -r.top / r.height;
      else if (mode === "enter") p = (vh - r.top) / (vh * 0.85);
      else p = -r.top / Math.max(1, r.height - vh);
      p = clamp01(p);
      el.style.setProperty("--p", p.toFixed(4));
      const steps = Number(el.dataset.steps);
      if (steps) {
        const step = Math.min(steps - 1, Math.floor(p * steps));
        for (const s of $$("[data-step]", el)) s.classList.toggle("is-on", Number(s.dataset.step) === step);
        for (const s of $$("[data-part]", el)) s.classList.toggle("is-on", Number(s.dataset.part) === step);
      }
      if (el.classList.contains("final")) el.classList.toggle("is-done", p > 0.62);
    }
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  update();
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

// Gráfico ilustrativo do tempo de cada quadro (desenhado em pixels, sem distorção).
function frameGraph() {
  const svg = $(".ft-graph");
  if (!svg) return;
  const line = $(".ft-line", svg);
  const grid = $(".ft-grid", svg);
  const spikesG = $(".ft-spikes", svg);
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
    const y = (v) => h - 6 - (v / 34) * (h - 14);
    grid.innerHTML = [4.2, 6.9, 16.7, 33.3].map((v) => `<line x1="0" x2="${w}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/>`).join("");
    line.setAttribute("d", ms.map((v, i) => `${i ? "L" : "M"}${((i / (N - 1)) * w).toFixed(1)} ${y(v).toFixed(1)}`).join(""));
    spikesG.innerHTML = Object.keys(SPIKES).filter((i) => SPIKES[i] > 20).map((i) => `<circle cx="${((i / (N - 1)) * w).toFixed(1)}" cy="${y(SPIKES[i]).toFixed(1)}" r="11"/>`).join("");
    svg.style.setProperty("--len", Math.ceil(line.getTotalLength()));
  };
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

// Partículas discretas no topo (só em telas grandes e sem movimento reduzido).
function embers() {
  const canvas = $(".embers");
  if (!canvas || reduce || small) return;
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  let w = 0, h = 0, on = false;
  const parts = Array.from({ length: 44 }, () => ({ x: Math.random(), y: Math.random(), v: 0.0006 + Math.random() * 0.0016, s: 0.6 + Math.random() * 1.8, a: 0.25 + Math.random() * 0.6, d: Math.random() * 6.28 }));
  const size = () => { w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  const frame = () => {
    if (!on) return;
    ctx.clearRect(0, 0, w, h);
    for (const p of parts) {
      p.y -= p.v; p.d += 0.01;
      if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
      ctx.fillStyle = `rgba(255, ${60 + Math.round(p.s * 30)}, 40, ${p.a * (0.5 + 0.5 * Math.sin(p.d))})`;
      ctx.fillRect(p.x * w + Math.sin(p.d) * 6, p.y * h, p.s, p.s);
    }
    requestAnimationFrame(frame);
  };
  size();
  window.addEventListener("resize", size);
  new IntersectionObserver(([entry]) => { const was = on; on = entry.isIntersecting; if (on && !was) requestAnimationFrame(frame); }).observe(canvas);
}

watchBar();
heroVideo();
lazyVideos();
oneClick();
frameGraph();
scrollProgress();
counters();
tabs();
compare();
embers();
void pointToLatest();
void showPrice();
