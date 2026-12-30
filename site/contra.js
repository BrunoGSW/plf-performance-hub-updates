// PC contra PC: hub.plfpvp.com.br/contra?CODIGO. Mostra o que o amigo mediu; a comparação é feita no Hub de quem abre,
// porque só ele sabe o que o PC da pessoa faz.
import { baixarOuMandar, codigo, no, pede, porque, windows } from "./pagina.js";

const tela = document.querySelector("[data-tela]");
const vazio = (texto) => tela.replaceChildren(no("p", "aj-espera", texto));
const inteiro = (v) => String(Math.round(v));

function mostrar(c, { nome, dados: d }) {
  const abrir = windows() && no("a", "", "Já tenho o Hub, comparar");
  if (abrir) abrir.href = `plfhub://contra/${c}`;
  const linhas = [["Placa de vídeo", d.gpu + (d.notebook ? " (notebook)" : "")], ["Processador", d.cpu], d.ram_gb && ["Memória", `${d.ram_gb} GB`], d.tela && ["Resolução do jogo", `${d.tela[0]} x ${d.tela[1]}`], d.hz && ["Monitor", `${d.hz} Hz`]].filter(Boolean);
  const passo = (...partes) => no("li", "", "", partes.map((p) => (typeof p === "string" ? document.createTextNode(p) : p)));
  tela.replaceChildren(
    no("h1", "", `${nome} te desafiou`),
    no("div", "ct-placar", "", [no("b", "", inteiro(d.fps), [no("small", "", "FPS")]), no("p", "", `${inteiro(d.baixo)} nos piores momentos, em ${d.minutos} min de ${d.jogo === "gta" ? "GTA V" : "FiveM"}. Medido pelo Hub no PC dele.`)]),
    no("dl", "aj-pc", "", linhas.map(([t, v]) => no("div", "", "", [no("dt", "", t), no("dd", "", v)]))),
    no("div", "aj-faz", "", [baixarOuMandar(`https://hub.plfpvp.com.br/contra?${c}`), abrir]),
    no("ol", "aj-passos", "", [
      passo(windows() ? "Baixe e abra o Hub. É grátis, para Windows 10 e 11." : "Abra este link no computador em que você joga e baixe o Hub. É grátis, para Windows 10 e 11."),
      passo("Em ", no("b", "", "Jogos, FiveM"), ", ligue ", no("b", "", "Medir FPS"), " e jogue 2 minutos."),
      passo("Em ", no("b", "", "Social, PC contra PC"), ", cole este link e veja o que vocês usam de diferente."),
    ]),
  );
}

const c = codigo(/^[0-9A-Z]{8}$/);
if (!c) vazio("Falta o código no link. Peça de novo para o seu amigo.");
else {
  const r = await pede(`contra/ver?c=${c}`);
  if (r?.ok) mostrar(c, r);
  else vazio(porque(r, "Esta comparação não existe mais. O link vale por 30 dias, ou até a pessoa apagar."));
}
