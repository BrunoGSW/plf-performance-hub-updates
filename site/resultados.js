// Mural de resultados. Tudo o que aparece aqui foi publicado por quem mediu, no próprio Hub, e vem da função `mural`.
// Sem resultado, a página diz que não há: nada é inventado para encher a lista.
const API = "https://heptlvsdaevhlwrmushk.supabase.co/functions/v1/mural/ver";
const MUDOU = { otimizar: "Otimizar meu PC", config: "a config do GTA", windows: "ajustes do Windows", driver: "o driver de vídeo", peca: "uma peça nova", outro: "outra coisa" };
const $ = (s) => document.querySelector(s);
const no = (tag, classe, texto, filhos = []) => {
  const n = document.createElement(tag);
  if (classe) n.className = classe;
  if (texto) n.textContent = texto;
  n.append(...filhos.filter(Boolean));
  return n;
};
const lista = $("[data-lista]"), conta = $("[data-conta]"), fim = $("[data-fim]"), campo = $("[data-form] input");
const inteiro = (n) => Math.round(Number(n)).toLocaleString("pt-BR");
const data = (s) => new Date(s * 1000).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });

function linha(r) {
  const troca = ((r.fps_depois - r.fps_antes) * 100) / r.fps_antes;
  const tom = r.veredito === "igual" ? "sem diferença medida" : `${troca > 0 ? "+" : "−"}${Math.abs(troca).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}% de FPS médio`;
  const pagina = r.link && r.nome && no("a", "", `PC de ${r.nome}`);
  if (pagina) pagina.href = `/u?${encodeURIComponent(r.link)}`;
  const li = no("li", "", "", [
    no("div", "", "", [
      no("p", "mu-fps", "", [no("span", "", inteiro(r.fps_antes)), no("i"), no("b", "", inteiro(r.fps_depois))]),
      no("p", "mu-baixo", `Nos piores momentos: ${inteiro(r.baixo_antes)} antes, ${inteiro(r.baixo_depois)} depois`),
    ]),
    no("div", "mu-pc", "", [
      no("b", "", r.gpu),
      no("span", "", [r.cpu, r.ram_gb && `${r.ram_gb} GB de RAM`].filter(Boolean).join(", ")),
      no("p", "", `Mudou ${MUDOU[r.mudou] ?? MUDOU.outro}, no ${r.jogo === "gta" ? "GTA V" : "FiveM"}. ${r.rodadas === 1 ? "1 rodada" : `${r.rodadas} rodadas`} de cada lado.`),
    ]),
    no("div", "mu-tom", tom, [pagina, no("small", "", data(r.quando))]),
  ]);
  li.dataset.v = r.veredito;
  return li;
}

let pedido = 0;
async function busca(antes) {
  const meu = ++pedido;
  const q = campo.value.trim();
  const p = new URLSearchParams({ ...(q ? { q } : {}), ...(antes ? { antes: String(antes) } : {}) });
  if (!antes) conta.textContent = "Procurando…";
  let r = null;
  try {
    r = await (await fetch(`${API}?${p}`)).json();
  } catch {
    // Sem rede: a mensagem abaixo explica.
  }
  if (meu !== pedido) return;
  fim.replaceChildren();
  if (!r?.ok) {
    conta.textContent = "";
    if (!antes) lista.replaceChildren();
    return fim.append(no("p", "mu-vazio", "Não deu para abrir o mural agora. Tente de novo em um minuto."));
  }
  const { melhor, igual, pior } = r.total;
  const total = melhor + igual + pior;
  if (!antes) lista.replaceChildren();
  lista.append(...r.resultados.map(linha));
  if (total === 0) {
    conta.textContent = "";
    return fim.append(no("p", "mu-vazio", q ? `Ninguém publicou um resultado com "${q}" ainda.` : "Ainda não há resultados publicados.", [no("span", "", "Meça o seu no Hub, em Histórico, Antes e depois, e seja o primeiro.")]));
  }
  conta.replaceChildren(no("b", "", total === 1 ? "1 resultado" : `${mil(total)} resultados`), `: ${mil(melhor)} ${melhor === 1 ? "melhorou" : "melhoraram"}, ${mil(igual)} sem diferença, ${mil(pior)} ${pior === 1 ? "piorou" : "pioraram"}.`);
  const ultimo = r.resultados.at(-1);
  if (r.resultados.length === 24 && ultimo) {
    const mais = no("button", "btn", "Mostrar mais");
    mais.type = "button";
    mais.onclick = () => busca(ultimo.id);
    fim.append(mais);
  }
}
const mil = (n) => n.toLocaleString("pt-BR");
let espera;
$("[data-form]").addEventListener("submit", (e) => {
  e.preventDefault();
  void busca();
});
campo.addEventListener("input", () => {
  clearTimeout(espera);
  espera = setTimeout(() => void busca(), 350);
});
const inicial = new URLSearchParams(location.search).get("q");
if (inicial) campo.value = inicial.slice(0, 40);
void busca();
