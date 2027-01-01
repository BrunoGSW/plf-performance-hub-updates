// "Bate a minha mira": corre 30 segundos na mesma pista de quem mandou o link e manda a revanche. O motor é o do
// aplicativo (mira-motor.js). O nome e a corrida só vão para o servidor quando a pessoa cria o próprio link.
import { decodeGhost, encodeGhost, pacer, PACES, scoreLine, startRace, weekSeed } from "./mira-motor.js";

const API = "https://heptlvsdaevhlwrmushk.supabase.co/functions/v1/desafio/";
const BAIXAR = "https://raw.githubusercontent.com/BrunoGSW/plf-performance-hub-updates/main/releases/PLF-Performance-Hub_0.99.1_x64-setup.exe";
const $ = (s) => document.querySelector(s);
const no = (tag, classe, texto, filhos = []) => {
  const n = document.createElement(tag);
  if (classe) n.className = classe;
  if (texto) n.textContent = texto;
  n.append(...filhos.filter(Boolean));
  return n;
};
const botao = (classe, texto, acao) => {
  const b = no("button", classe, texto);
  b.type = "button";
  b.onclick = acao;
  return b;
};
const pontos = (n) => Math.round(n).toLocaleString("pt-BR");
const total = (n) => (n === 1 ? "1 ponto" : `${pontos(n)} pontos`);
const tela = $("[data-tela]"), pista = $("[data-pista]");
const DEDO = matchMedia("(pointer: coarse)").matches;
const WINDOWS = /Windows/i.test(navigator.userAgent);
const mostra = (...itens) => {
  tela.replaceChildren(...itens.filter(Boolean));
  scrollTo(0, 0);
};

/** @typedef {{ nome: string, corrida: any, toque: boolean, hub?: boolean }} Rival */
let desafio = null;

function corre(rival) {
  const semente = rival?.corrida.seed ?? weekSeed(Date.now());
  pista.hidden = false;
  document.documentElement.style.overflow = "hidden";
  $("[data-ele]").textContent = rival ? "0" : "";
  $("[data-quem]").textContent = rival ? rival.nome : "";
  const gap = $("[data-gap]");
  gap.textContent = "";
  let para = () => undefined;
  const fecha = () => {
    para();
    pista.hidden = true;
    document.documentElement.style.overflow = "";
    $("[data-sair]").onclick = null;
  };
  para = startRace($("[data-canvas]"), {
    seed: semente,
    ghost: rival?.corrida ?? null,
    ghostName: rival?.nome ?? "",
    crosshair: { shape: "cross", color: "#ffffff", size: 10, thickness: 2, gap: 4, opacity: 1, outline: true },
    accent: "#f32028",
    font: "Barlow, sans-serif",
    top: 76,
    beep: () => undefined,
    onHud: ({ me, ghost, left }) => {
      $("[data-eu]").textContent = pontos(me);
      $("[data-tempo]").textContent = left.toFixed(1).replace(".", ",");
      if (!rival) return;
      $("[data-ele]").textContent = pontos(ghost);
      gap.textContent = me >= ghost ? `+${pontos(me - ghost)}` : `-${pontos(ghost - me)}`;
      gap.dataset.naFrente = me >= ghost ? "sim" : "nao";
    },
    onEnd: (minha, toque) => {
      fecha();
      if (minha) resultado(minha, toque, rival);
      else inicio();
    },
  });
  $("[data-sair]").onclick = () => {
    fecha();
    inicio();
  };
}

/** Os dois placares, segundo a segundo. */
function linhas(minha, rival) {
  const [a, b] = [scoreLine(minha), scoreLine(rival.corrida)];
  const topo = Math.max(1, a[30], b[30]);
  const risco = (l) => l.map((v, i) => `${(8 + i * 16.8).toFixed(1)},${(118 - (v / topo) * 106).toFixed(1)}`).join(" ");
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 520 126");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Placar segundo a segundo");
  for (const [pts, cor, traco, largura] of [[risco(b), "#8a868c", "5 5", 2], [risco(a), "#f32028", "", 3]]) {
    const p = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    for (const [k, v] of Object.entries({ points: pts, fill: "none", stroke: cor, "stroke-width": largura, "stroke-dasharray": traco, "stroke-linejoin": "round" })) if (v !== "") p.setAttribute(k, v);
    svg.append(p);
  }
  const legenda = no("figcaption");
  legenda.append(no("b", "", "Você"), ` e ${rival.nome} (tracejado), segundo a segundo.`);
  return no("figure", "mi-linha", "", [svg, legenda]);
}

function resultado(minha, toque, rival) {
  const acertos = minha.outcomes.filter((o) => o.hit).length;
  let titulo = `${pontos(minha.score)} pontos`, tom = "";
  if (rival) {
    const dif = minha.score - rival.corrida.score;
    tom = dif > 0 ? "ganhou" : dif < 0 ? "perdeu" : "";
    titulo = dif === 0 ? `Empate com ${rival.nome}` : dif > 0 ? `Você venceu ${rival.nome} por ${total(dif)}` : `${rival.nome} venceu por ${total(-dif)}`;
  }
  const h1 = no("h1", rival ? "is-frase" : "", titulo);
  if (tom) h1.dataset.tom = tom;
  const num = (v, t) => no("div", "", "", [no("dd", "", v), no("dt", "", t)]);
  mostra(
    h1,
    no("dl", "mi-nums", "", [rival && num(pontos(minha.score), "seus pontos"), num(String(acertos), acertos === 1 ? "acerto" : "acertos"), num(String(minha.misses), minha.misses === 1 ? "clique fora" : "cliques fora")]),
    rival && linhas(minha, rival),
    no("div", "mi-faz", "", [botao("btn", "Correr de novo", () => corre(rival))]),
    minha.score > 0 && manda(minha, toque, rival),
    no("p", "mi-hub", "", ["O PLF Hub é um aplicativo de Windows que deixa o PC pronto para o FiveM e treina a mira. ", Object.assign(no("a", "", WINDOWS ? "Baixar grátis" : "Conhecer"), { href: WINDOWS ? BAIXAR : "/" })]),
  );
}

/** Cria o link com a corrida da pessoa e abre o compartilhar do celular, ou copia. */
function manda(minha, toque, rival) {
  const input = no("input");
  Object.assign(input, { maxLength: 16, placeholder: "Seu nome", autocomplete: "nickname", ariaLabel: "Seu nome" });
  try {
    input.value = localStorage.getItem("plf.mira.nome") ?? "";
  } catch {
    // Sem armazenamento, a pessoa digita de novo.
  }
  const enviar = no("button", "btn", rival && !rival.hub ? "Mandar a revanche" : "Desafiar um amigo");
  const erro = no("p", "mi-erro");
  const form = no("form", "", "", [input, enviar]);
  const caixa = no("section", "mi-manda", "", [no("h2", "", rival && !rival.hub ? "Mande o seu resultado de volta" : "Agora é a vez de um amigo"), form, erro]);
  form.onsubmit = async (e) => {
    e.preventDefault();
    erro.textContent = "";
    if (input.value.trim().length < 2) return void (erro.textContent = "Escreva o seu nome, com 2 letras ou mais.");
    enviar.disabled = true;
    const r = await fetch(`${API}criar`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ nome: input.value, toque, corrida: encodeGhost(minha) }) }).catch(() => null);
    const c = await r?.json().catch(() => null);
    enviar.disabled = false;
    if (!c?.ok) return void (erro.textContent = c?.motivo === "nome" ? "Use letras e números no nome." : c?.motivo === "muitas_tentativas" ? "Muitos desafios em pouco tempo. Espere alguns minutos." : "Não deu para criar o link agora. Tente de novo.");
    try {
      localStorage.setItem("plf.mira.nome", input.value.trim());
    } catch {
      // Só não lembra o nome na próxima.
    }
    const link = `https://hub.plfpvp.com.br/mira?${c.codigo}`, texto = `Fiz ${pontos(minha.score)} pontos. Bate a minha mira?`;
    const copia = botao("btn", "Copiar o link", () => navigator.clipboard.writeText(`${texto} ${link}`).then(() => (copia.textContent = "Copiado"), () => (copia.textContent = "Selecione e copie")));
    const zap = Object.assign(no("a", "btn btn-line", "Mandar no WhatsApp"), { href: `https://wa.me/?text=${encodeURIComponent(`${texto} ${link}`)}`, target: "_blank", rel: "noreferrer" });
    const outros = navigator.share && botao("mi-txt", "Outros", () => navigator.share({ text: texto, url: link }).catch(() => undefined));
    caixa.replaceChildren(no("h2", "", "Link pronto"), no("p", "mi-link", link), no("div", "mi-faz", "", [copia, zap, outros]));
  };
  return caixa;
}

function inicio() {
  if (desafio) {
    const { nome, corrida, toque } = desafio;
    const lead = no("p", "mi-lead");
    lead.append("30 segundos, os mesmos alvos. A mira de ", no("b", "", nome), " corre ao lado da sua.", toque && !DEDO ? " Foi com o dedo, no celular." : !toque && DEDO ? " Foi no PC, com mouse: com o dedo é outra história." : "");
    return mostra(no("h1", "is-frase", `${nome} fez ${pontos(corrida.score)} pontos. Bate?`), lead, no("div", "mi-faz", "", [botao("btn btn-xl", "Aceitar o desafio", () => corre(desafio))]));
  }
  const ritmo = PACES[1], semana = weekSeed(Date.now());
  mostra(
    no("h1", "", "", ["Bate a ", no("em", "", "minha mira")]),
    no("p", "mi-lead", "30 segundos acertando alvos. Faça os seus pontos, mande o link e o seu amigo corre contra a sua mira, nos mesmos alvos."),
    no("div", "mi-faz", "", [botao("btn btn-xl", "Começar", () => corre(null)), botao("mi-txt", "Correr contra um ritmo feito pelo Hub", () => corre({ nome: ritmo.name, corrida: pacer(semana, ritmo), toque: false, hub: true }))]),
  );
}

async function abre() {
  const codigo = location.search.slice(1).split("&")[0].toUpperCase();
  if (!/^[0-9A-Z]{8}$/.test(codigo)) return inicio();
  const r = await fetch(`${API}ver?c=${codigo}`, { cache: "no-store" }).catch(() => null);
  const d = (await r?.json().catch(() => null))?.desafio;
  const corrida = d && decodeGhost(d.corrida);
  if (corrida) desafio = { nome: d.nome, corrida, toque: d.toque === true };
  inicio();
  if (!corrida) tela.prepend(no("p", "mi-erro", r?.status === 404 ? "Este desafio não existe mais. Faça o seu:" : "O desafio não abriu agora. Tente de novo ou faça o seu:"));
}
abre();
