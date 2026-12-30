// Me ajuda aqui: hub.plfpvp.com.br/ajuda?CODIGO. Mostra o diagnóstico que a pessoa mandou e deixa apontar até três itens.
// Não há campo de texto nem comando: só dá para escolher o que já está na lista.
import { codigo, no, pede, porque } from "./pagina.js";

const MAXIMO = 3;
const SUMIU = "Este link já venceu ou foi encerrado. Peça outro para o seu amigo.";
const tela = document.querySelector("[data-tela]");
const vazio = (texto) => tela.replaceChildren(no("p", "aj-espera", texto));
const inteiro = (v) => String(Math.round(v));

function lista(titulo, itens) {
  return no("section", "aj-lista", "", [
    no("h2", "", titulo),
    ...itens.map((i) => {
      const caixa = no("input");
      caixa.type = "checkbox";
      caixa.value = i.id;
      const texto = no("div", "", "", [no("b", "", i.titulo), i.detalhe && no("span", "", i.detalhe), i.dica && no("span", "", i.dica)]);
      return no("label", "", "", [caixa, texto]);
    }),
  ]);
}

function mostrar(c, r) {
  const d = r.dados;
  const graves = d.itens.filter((i) => i.nivel !== "dica"), dicas = d.itens.filter((i) => i.nivel === "dica");
  const venceEm = Date.now() + r.resta * 1000;
  const estado = no("p", "", ""), mandar = no("button", "btn", "Mandar para ele");
  mandar.type = "button";
  estado.setAttribute("role", "status");
  const barra = no("div", "aj-barra", "", [estado, mandar]);
  const partida = d.partida && no("p", "aj-fps", "", [no("b", "", inteiro(d.partida.fps)), no("span", "", `FPS de média${d.partida.baixo ? `, ${inteiro(d.partida.baixo)} nos piores momentos` : ""}${d.partida.jogo ? `, em ${d.partida.jogo}` : ""}`)]);
  const linhas = [...d.pc];
  if (d.partida?.placa_c) linhas.push(["Placa na partida", `até ${inteiro(d.partida.placa_c)} °C`]);
  if (d.partida?.cpu_c) linhas.push(["Processador na partida", `até ${inteiro(d.partida.cpu_c)} °C`]);
  if (d.partida?.ping) linhas.push(["Ping médio", `${inteiro(d.partida.ping)} ms`]);
  tela.replaceChildren(
    no("h1", "", "O PC do seu amigo"),
    no("p", "aj-lead", d.itens.length ? "Marque até três coisas para ele ver primeiro. Você só aponta: quem mexe no PC é ele." : "O Hub não achou nada para corrigir neste PC."),
    ...[partida].filter(Boolean),
    no("dl", "aj-pc", "", linhas.map(([nome, valor]) => no("div", "", "", [no("dt", "", nome), no("dd", "", valor)]))),
    ...(graves.length ? [lista("Merece atenção", graves)] : []),
    ...(dicas.length ? [lista("Dá para melhorar", dicas)] : []),
    ...(d.itens.length ? [barra] : []),
  );
  const caixas = [...tela.querySelectorAll("input")];
  caixas.forEach((x) => (x.checked = r.apontados.includes(x.value)));
  let mandado = r.apontados.length > 0;
  const atualizar = () => {
    const n = caixas.filter((x) => x.checked).length, resta = Math.ceil((venceEm - Date.now()) / 60000);
    if (resta <= 0) return vazio(SUMIU);
    caixas.forEach((x) => (x.disabled = !x.checked && n >= MAXIMO));
    mandar.disabled = n === 0;
    estado.className = mandado ? "is-ok" : "";
    estado.textContent = mandado ? "Mandado. Ele já vê no Hub dele." : `${n === 0 ? "Nada marcado" : n === 1 ? "1 marcado" : `${n} marcados`}. O link vence em ${resta} min.`;
  };
  tela.onchange = () => {
    mandado = false;
    atualizar();
  };
  mandar.onclick = async () => {
    mandar.disabled = true;
    const x = await pede("ajuda/apontar", { codigo: c, itens: caixas.filter((k) => k.checked).map((k) => k.value) });
    if (x?.ok) {
      mandado = true;
      return atualizar();
    }
    if (x?.status === 404) return vazio(SUMIU);
    mandar.disabled = false;
    estado.textContent = porque(x, "Não deu para mandar. Tente de novo.");
  };
  atualizar();
  setInterval(() => tela.contains(barra) && atualizar(), 20000);
}

const c = codigo(/^[0-9A-Z]{10}$/);
if (!c) vazio("Falta o código no link. Peça de novo para o seu amigo.");
else {
  const r = await pede(`ajuda/ver?c=${c}`);
  if (r?.ok) mostrar(c, r);
  else vazio(porque(r, SUMIU));
}
