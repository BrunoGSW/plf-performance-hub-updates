// Config oficial da cidade. Sem código no endereço: o dono monta a linha do server.cfg. Com código: o jogador vê o que a
// cidade pede e abre o Hub. O nome e a config vêm da lista de servidores da Cfx.re, pela função `cidade`.
import { linhas, NO_FPS, NOMES } from "./cidade-linha.js";

const API = "https://heptlvsdaevhlwrmushk.supabase.co/functions/v1/cidade/ver?c=";
const BAIXAR = "https://raw.githubusercontent.com/BrunoGSW/plf-performance-hub-updates/main/releases/PLF-Performance-Hub_0.99.0_x64-setup.exe";
const SITE = "https://hub.plfpvp.com.br/cidade?";
const WINDOWS = /Windows/i.test(navigator.userAgent);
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
  b.onclick = () => acao(b);
  return b;
};
const elo = (classe, texto, href) => {
  const a = no("a", classe, texto);
  a.href = href;
  return a;
};
const copia = async (b, texto) => {
  const antes = b.textContent;
  try {
    await navigator.clipboard.writeText(texto);
    b.textContent = "Copiado";
  } catch {
    b.textContent = "Selecione e copie";
  }
  setTimeout(() => (b.textContent = antes), 2200);
};
const codigoDe = (t) => /^[0-9a-z]{4,10}$/.exec(t.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^(www\.)?cfx\.re\/join\//, "").replace(/\/+$/, ""))?.[0] ?? null;
const mil = (n) => n.toLocaleString("pt-BR");
const ERROS = {
  cidade_inexistente: "Não achei esta cidade. Confira o código e se ela está aberta agora.",
  codigo_invalido: "Este código não é de uma cidade.",
  cfx_fora: "A lista de servidores do FiveM não respondeu. Tente de novo em um minuto.",
  muitas_tentativas: "Muitas consultas seguidas. Espere alguns minutos.",
};

async function pergunta(codigo, novo = false) {
  try {
    const r = await (await fetch(API + codigo + (novo ? "&novo=1" : ""))).json();
    return r.ok ? { cidade: r.cidade } : { erro: ERROS[r.motivo] ?? "Não deu para consultar agora.", motivo: r.motivo };
  } catch {
    return { erro: "Sem conexão com o servidor do Hub. Tente de novo.", motivo: "rede" };
  }
}

const MODS = { alguns: "Só os de som e os gráficos conhecidos", nenhum: "Não aceita nenhum" };

/* O jogador */
async function jogador(codigo) {
  const tela = $("[data-jogador]");
  tela.hidden = false;
  const { cidade, erro } = await pergunta(codigo);
  const outra = elo("cd-txt", "Sou dono de uma cidade", "/cidade");
  if (!cidade) return tela.replaceChildren(no("h1", "", "Não deu"), no("p", "cd-lead", erro), no("div", "cd-faz", "", [botao("btn btn-lg", "Tentar de novo", () => location.reload()), outra]));
  document.title = `${cidade.nome} · Config oficial · PLF Hub`;
  const { config } = cidade;
  const item = (nome, valor) => no("li", "", "", [no("span", "", nome), no("b", "", valor)]);
  const lista = no("ul", "cd-tem", "", [
    config && item("Config do jogo", NOMES[config.jeito]),
    ...(config?.limites ?? []).map((l) => item(NOMES[l], "pedido da cidade")),
    config?.ram && item("Memória RAM que a cidade pede", `${config.ram} GB`),
    config?.vram && item("Placa de vídeo que a cidade pede", `${config.vram} GB`),
    MODS[cidade.mods] && item("Mods no jogo", MODS[cidade.mods]),
  ]);
  tela.replaceChildren(
    ...[
      no("h1", "", cidade.nome),
      no("p", "cd-lead", "", [no("b", "", `${mil(cidade.online)} de ${mil(cidade.vagas)}`), " na cidade agora. ", config ? "Esta é a config oficial: um clique e o Hub põe no seu PC, com o antes guardado." : "Ela ainda não publicou uma config oficial."]),
      lista.children.length > 0 && lista,
      cidade.aviso && no("p", "cd-recado", cidade.aviso),
      no("div", "cd-faz", "", [
        config && WINDOWS && elo("btn btn-lg", "Pôr no meu PC", `plfhub://cidade/${codigo}`),
        elo(config && WINDOWS ? "btn" : "btn btn-lg", "Entrar na cidade", `https://cfx.re/join/${codigo}`),
        !config && outra,
      ]),
      config && (WINDOWS
        ? no("p", "cd-nota", "", ["Precisa do PLF Hub, grátis para Windows. ", elo("", "Baixar o Hub", BAIXAR), ". Já tem e não abriu? No Hub, vá em Jogos, FiveM, Config da cidade, e cole ", no("b", "", codigo), "."])
        : no("p", "cd-nota", "Abra este link no computador em que você joga.")),
    ].filter(Boolean),
  );
}

/* O dono */
function dono() {
  $("[data-dono]").hidden = false;
  const form = $("[data-form]");
  const grupo = (nome, tipo, itens, marcado) =>
    $(`[data-grupo="${nome}"]`).append(
      ...itens.map(([valor, texto]) => {
        const i = no("input");
        Object.assign(i, { type: tipo, name: nome, value: valor, checked: valor === marcado });
        return no("label", "", "", [i, no("span", "", texto)]);
      }),
    );
  grupo("jeito", "radio", ["fps", "equilibrado", "bonito"].map((j) => [j, NOMES[j]]), "fps");
  grupo("textura", "radio", [["", "O PC decide"], ["textura=alta", "Alta"], ["textura=normal", "Normal"]], "");
  grupo("extras", "checkbox", NO_FPS.map((l) => [l, NOMES[l]]));
  const opcoes = (nome, lista) => form.elements[nome].append(...[["", "Não pedir"], ...lista.map((n) => [n, `${n} GB`])].map(([v, t]) => new Option(t, v)));
  opcoes("ram", [8, 12, 16, 24, 32]);
  opcoes("vram", [2, 3, 4, 6, 8, 10, 12, 16]);

  const agora = () => {
    const d = new FormData(form);
    return { jeito: d.get("jeito"), limites: [d.get("textura"), ...d.getAll("extras")].filter(Boolean), ram: Number(d.get("ram")), vram: Number(d.get("vram")) };
  };
  const desenha = () => {
    const c = agora();
    $("[data-extras]").hidden = c.jeito === "fps";
    $("[data-linhas]").textContent = linhas(c, form.elements.aviso.value);
  };
  form.addEventListener("input", desenha);
  form.addEventListener("submit", (e) => e.preventDefault());
  desenha();
  $("[data-copiar]").onclick = (e) => copia(e.currentTarget, $("[data-linhas]").textContent);

  const achou = $("[data-achou]");
  const diz = (texto, tom = "") => {
    achou.textContent = texto;
    achou.dataset.tom = tom;
  };
  const procura = async () => {
    const codigo = codigoDe(form.elements.codigo.value);
    if (!form.elements.codigo.value.trim()) return diz("É o que vem depois de cfx.re/join/.");
    if (!codigo) return diz(ERROS.codigo_invalido, "aviso");
    diz("Procurando…");
    const { cidade, erro } = await pergunta(codigo);
    if (cidade) diz(`${cidade.nome}, ${mil(cidade.online)} na cidade agora.`, "ok");
    else diz(erro, "aviso");
  };
  form.elements.codigo.addEventListener("change", procura);

  const resposta = $("[data-resposta]");
  $("[data-conferir]").onclick = async (e) => {
    const b = e.currentTarget;
    const codigo = codigoDe(form.elements.codigo.value);
    if (!codigo) {
      resposta.replaceChildren(no("p", "", "Escreva primeiro o código da sua cidade."));
      return form.elements.codigo.focus();
    }
    b.disabled = true;
    b.textContent = "Conferindo…";
    const { cidade, erro } = await pergunta(codigo, true);
    b.disabled = false;
    b.textContent = "Conferir a minha cidade";
    if (!cidade) return resposta.replaceChildren(no("p", "", erro));
    if (cidade.config) {
      const link = SITE + codigo;
      const texto = `Config oficial da ${cidade.nome}: um clique e o seu jogo fica do jeito que a cidade pede. ${link}`;
      return resposta.replaceChildren(
        ...[
          no("h2", "", `${cidade.nome} está no ar`),
          no("p", "cd-link", link),
          cidade.problema?.startsWith("aviso:") && no("p", "", "O recado não apareceu: ele não pode ter link nem contato."),
          no("div", "cd-faz", "", [botao("btn", "Copiar o link", (x) => copia(x, link)), botao("btn", "Copiar o texto pronto", (x) => copia(x, texto)), elo("cd-txt", "Ver como o jogador vê", `?${codigo}`)]),
        ].filter(Boolean),
      );
    }
    resposta.replaceChildren(
      no("p", "", cidade.problema ? `Achei a linha em ${cidade.nome}, mas não consegui ler${cidade.problema === "linha" ? "" : ` "${cidade.problema}"`}. Copie de novo daqui.` : `${cidade.nome} ainda não mostra a linha. Depois de reiniciar, a lista do FiveM pode levar alguns minutos.`),
    );
  };
}

const codigo = codigoDe(decodeURIComponent(location.search.slice(1).split("&")[0] ?? ""));
if (codigo) void jogador(codigo);
else dono();
