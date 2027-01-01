// Convite: hub.plfpvp.com.br/i?CODIGO. Confere o código no servidor e mostra quantos dias de PRO ele dá.
// Do amigo comum não aparece nome nenhum. O nome do streamer foi escrito pela equipe e entra como texto.
const API = "https://heptlvsdaevhlwrmushk.supabase.co/functions/v1/convite/ver";
const BAIXAR = "https://raw.githubusercontent.com/BrunoGSW/plf-performance-hub-updates/main/releases/PLF-Performance-Hub_0.99.0_x64-setup.exe";

function no(tag, classe, texto, filhos = []) {
  const n = document.createElement(tag);
  if (classe) n.className = classe;
  if (texto) n.textContent = texto;
  n.append(...filhos.filter(Boolean));
  return n;
}
const dias = (n) => (n === 1 ? "1 dia" : `${n} dias`);

function convite(c) {
  const link = `https://hub.plfpvp.com.br/i?${c.codigo}`;
  const celular = !/Windows/i.test(navigator.userAgent);
  const aviso = no("span", "", "Toque para copiar o código");
  const codigo = no("button", "cv-cod", "", [no("b", "", c.codigo), aviso]);
  codigo.type = "button";
  codigo.onclick = () => navigator.clipboard.writeText(c.codigo).then(() => (aviso.textContent = "Código copiado"), () => (aviso.textContent = "Escreva este código no Hub"));
  const baixar = no("a", "btn", "Baixar o PLF Hub");
  baixar.href = BAIXAR;
  // No celular o instalador não abre: o que ajuda é levar o link para o PC.
  const mandar = no("button", "btn", "Mandar para o meu PC");
  mandar.type = "button";
  mandar.onclick = async () => {
    try {
      if (navigator.share) await navigator.share({ title: "PLF Hub", url: link });
      else {
        await navigator.clipboard.writeText(link);
        mandar.textContent = "Link copiado. Abra no PC";
      }
    } catch {
      // Fechou a lista de aplicativos: nada a fazer.
    }
  };
  // Quem já tem o Hub (0.95 ou mais novo) abre direto, com o código escrito.
  const abrirNoHub = !celular && no("a", "cv-ja", "Já tenho o Hub");
  if (abrirNoHub) abrirNoHub.href = `plfhub://amigo/${c.codigo}`;
  const passo = (titulo, linha) => no("li", "", "", [no("div", "", "", [no("b", "", titulo), no("span", "", linha)])]);
  return [
    no("section", "", "", [
      no("h1", "", c.nome ? `${c.nome} deu ${dias(c.dias)} de PRO para você` : `Você ganhou ${dias(c.dias)} de PRO`),
      no("p", "cv-lead", "O PLF Hub deixa o seu PC pronto para o FiveM. É grátis, e com este código você usa o PRO inteiro."),
      codigo,
      no("div", "cv-faz", "", [celular ? mandar : baixar, abrirNoHub]),
    ]),
    no("section", "", "", [
      no("ol", "", "", [
        passo(celular ? "Abra este link no PC e baixe" : "Baixe e abra o Hub", "Funciona no Windows 10 e 11."),
        passo("Entre em Conta e toque em Tenho o código de um amigo", `Escreva ${c.codigo}.`),
        passo("Toque em Testar com o código", "Entre com o Discord e o PRO liga na hora."),
      ]),
      no("p", "cv-nota", "Vale uma vez por pessoa e por computador, para quem ainda não usou o PRO. Quando acabar, nada é cobrado e os seus ajustes continuam como estão."),
    ]),
  ];
}

async function abrir() {
  const tela = document.getElementById("convite");
  const vazio = (texto) => tela.replaceChildren(no("p", "cv-vazio", texto));
  let codigo = "";
  try {
    codigo = decodeURIComponent(location.search.slice(1).split("&")[0]).trim().toUpperCase();
  } catch {
    // Endereço quebrado: cai na mensagem de código inválido.
  }
  if (!/^[A-Z0-9]{4,16}$/.test(codigo)) return vazio("Este convite não tem um código. Peça o link de novo para quem mandou.");
  const r = await fetch(`${API}?c=${codigo}`, { cache: "no-store" }).catch(() => null);
  if (!r) return vazio("Sem conexão. Tente de novo.");
  const c = await r.json().catch(() => null);
  if (!c?.ok) return vazio(r.status === 429 ? "Muita gente abrindo agora. Tente de novo em alguns minutos." : r.status >= 500 ? "Não deu para abrir agora. Tente de novo em alguns minutos." : "Este código não existe ou não vale mais. Confira com quem mandou.");
  tela.replaceChildren(...convite(c));
}
abrir();
