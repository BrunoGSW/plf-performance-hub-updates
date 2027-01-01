// PRO de presente: hub.plfpvp.com.br/presente?CODIGO. Mostra o que quem deu escreveu, e leva para o Hub. Abrir esta página
// não gasta o presente: ele só entra na conta de quem abrir dentro do Hub. Tudo o que vem de fora entra como texto.
const API = "https://heptlvsdaevhlwrmushk.supabase.co/functions/v1/presente/ver?c=";
const BAIXAR = "https://raw.githubusercontent.com/BrunoGSW/plf-performance-hub-updates/main/releases/PLF-Performance-Hub_0.99.0_x64-setup.exe";
const WINDOWS = /Windows/i.test(navigator.userAgent);
const tela = document.querySelector("[data-tela]");
const no = (tag, classe, texto, filhos = []) => {
  const n = document.createElement(tag);
  if (classe) n.className = classe;
  if (texto) n.textContent = texto;
  n.append(...filhos.filter(Boolean));
  return n;
};
const elo = (classe, texto, href) => {
  const a = no("a", classe, texto);
  a.href = href;
  return a;
};
const aviso = (titulo, texto) => tela.replaceChildren(no("h1", "is-aviso", titulo), no("p", "pr-diz", texto), no("div", "pr-faz", "", [elo("btn btn-lg", "Conhecer o PLF Hub", "/")]));

function mostra(p, codigo) {
  document.title = `${p.para}, abra o seu presente · PLF Hub`;
  const mandar = no("button", "btn btn-lg", "Mandar para o meu PC");
  mandar.type = "button";
  mandar.onclick = async () => {
    try {
      if (navigator.share) await navigator.share({ title: "Meu presente", url: location.href });
      else {
        await navigator.clipboard.writeText(location.href);
        mandar.textContent = "Link copiado. Abra no PC";
      }
    } catch {
      // Fechou a lista de aplicativos: nada a fazer.
    }
  };
  tela.replaceChildren(
    ...[
      no("h1", "", p.para),
      no("p", "pr-diz", p.de ? `${p.de} te deu o PRO do PLF Hub.` : "Você ganhou o PRO do PLF Hub."),
      p.recado && no("blockquote", "pr-recado", p.recado),
      p.usado
        ? no("p", "pr-nota", "Este presente já foi aberto. O PRO está na conta do Discord de quem abriu.")
        : no("div", "pr-faz", "", WINDOWS ? [elo("btn btn-lg", "Baixar o PLF Hub", BAIXAR), elo("pr-txt", "Já tenho o Hub, abrir o presente", `plfhub://presente/${codigo}`)] : [mandar]),
      !p.usado &&
        no("ol", "pr-passos", "", [
          no("li", "", WINDOWS ? "Baixe e abra o Hub. É um programa grátis para Windows, que deixa o PC pronto para o FiveM." : "Abra este link no computador em que você joga e baixe o Hub. É grátis, para Windows 10 e 11."),
          no("li", "", "", ["No Hub, entre em ", no("b", "", "Conta"), " e toque em ", no("b", "", "Ganhei um presente"), "."]),
          no("li", "", "Cole este link, entre com o Discord e o PRO é seu, para sempre."),
        ]),
      !p.usado && no("p", "pr-nota", "O presente é de quem abrir primeiro no Hub. Não mande este link para mais ninguém."),
    ].filter(Boolean),
  );
}

async function abrir() {
  const codigo = (location.search.slice(1).split("&")[0] ?? "").trim().toUpperCase();
  if (!/^[0-9A-Z]{12}$/.test(codigo)) return aviso("Falta o código", "Peça o link de novo para quem mandou o presente.");
  try {
    const r = await (await fetch(API + codigo, { cache: "no-store" })).json();
    if (r.ok) return mostra(r, codigo);
    if (r.motivo === "presente_encerrado") return aviso("Este presente acabou", "Ele não vale mais. Fale com quem mandou.");
    if (r.motivo === "muitas_tentativas") return aviso("Espere um pouco", "Muitas tentativas seguidas. Tente de novo em alguns minutos.");
    aviso("Não achei", "Este presente não existe. Confira o link com quem mandou.");
  } catch {
    aviso("Sem conexão", "Não deu para abrir agora. Tente de novo em um minuto.");
  }
}
void abrir();
