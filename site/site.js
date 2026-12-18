// Site do PLF Performance Hub.
// 1) O botão de download aponta para a versão mais recente publicada: o mesmo
//    arquivo que o aplicativo consulta para se atualizar. Se a consulta falhar,
//    fica o endereço que já está na página.
// 2) As telas do aplicativo entram com um movimento curto quando aparecem.
// 3) A régua da primeira dobra é só um traço de instrumento, sem números.

document.documentElement.classList.add("js");

const LATEST = "https://raw.githubusercontent.com/BrunoGSW/plf-performance-hub-updates/main/latest.json";

async function pointToLatest() {
  try {
    const response = await fetch(LATEST, { cache: "no-store" });
    if (!response.ok) return;
    const latest = await response.json();
    const url = latest?.platforms?.["windows-x86_64"]?.url;
    if (typeof url !== "string" || !url.startsWith("https://raw.githubusercontent.com/BrunoGSW/plf-performance-hub-updates/")) return;
    for (const link of document.querySelectorAll("[data-download]")) link.href = url;
    if (typeof latest.version === "string") for (const el of document.querySelectorAll("[data-version]")) el.textContent = latest.version;
  } catch {
    // Sem rede ou bloqueado: vale o endereço fixo da página.
  }
}

// O preço do PRO vem de config.json, não do texto da página: muda em um lugar só.
async function showPrice() {
  try {
    const response = await fetch("config.json", { cache: "no-store" });
    if (!response.ok) return;
    const pro = (await response.json())?.pro;
    if (typeof pro?.price_brl !== "number") return;
    const price = pro.price_brl.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    for (const el of document.querySelectorAll("[data-price]")) el.textContent = price;
    if (pro.sale_open === true) for (const el of document.querySelectorAll("[data-sale]")) el.textContent = "";
  } catch {
    // Sem o arquivo, a página continua dizendo "Em breve".
  }
}

function revealFrames() {
  const frames = document.querySelectorAll(".frame");
  if (!("IntersectionObserver" in window)) {
    for (const frame of frames) frame.classList.add("is-in");
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-in");
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -12% 0px" },
  );
  for (const frame of frames) observer.observe(frame);
}

function drawRuler() {
  const group = document.getElementById("ticks");
  if (!group) return;
  let marks = "";
  for (let i = 0; i <= 120; i += 1) {
    const major = i % 10 === 0;
    marks += `<line x1="${i * 10}" x2="${i * 10}" y1="${major ? 6 : 14}" y2="21"${major ? ' class="is-major"' : ""}/>`;
  }
  group.innerHTML = marks;
}

drawRuler();
revealFrames();
void pointToLatest();
showPrice();
