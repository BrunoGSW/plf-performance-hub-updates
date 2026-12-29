// Página pública do perfil: hub.plfpvp.com.br/u?<link>. O cartaz é o mesmo da prévia do aplicativo (src/components/Vitrine.tsx).
// Tudo o que veio de outra pessoa entra como texto, nunca como HTML.
const API = "https://heptlvsdaevhlwrmushk.supabase.co/functions/v1/perfil/";
const NOMES = { gpu: "Placa de vídeo", cpu: "Processador", memoria: "Memória", placa_mae: "Placa-mãe", ssd: "Armazenamento", monitor: "Monitor", mouse: "Mouse", teclado: "Teclado", headset: "Headset", microfone: "Microfone", webcam: "Webcam", controle: "Controle", gabinete: "Gabinete", fonte: "Fonte", cooler: "Cooler", mousepad: "Mousepad", cadeira: "Cadeira", mesa: "Mesa", luz: "Iluminação" };
const ORDEM = Object.keys(NOMES);
const MOTIVOS = [["ofensa", "Ofensa ou preconceito"], ["contato", "Tem contato ou golpe"], ["engano", "Finge ser outra pessoa"], ["menor", "Expõe um menor de idade"], ["outro", "Outro motivo"]];
const cor = (v) => (/^#[0-9a-f]{6}$/i.test(v) ? v : "#ec1b23");
const de = (v, lista) => (lista.includes(v) ? v : lista[0]);

function no(tag, classe, texto, filhos = []) {
  const n = document.createElement(tag);
  if (classe) n.className = classe;
  if (texto) n.textContent = texto;
  n.append(...filhos.filter(Boolean));
  return n;
}

function cartaz(p, topo) {
  const v = p.visual ?? {};
  const [base, luz] = ["img/u/pc-base.webp", "img/u/pc-luz.webp"];
  const foto = no("img");
  foto.src = base;
  foto.alt = "";
  const a = no("article", "vit", "", [
    no("div", "vit-corpo", "", [
      no("div", "vit-fundo"),
      no("figure", "vit-pc", "", [foto, no("i")]),
      no("header", "vit-quem", "", [p.pro && no("span", "vit-selo", "PLF PRO"), no("h1", `vit-nome${p.nome.length > 12 ? " is-longo" : ""}`, p.nome), p.frase && no("p", "vit-frase", p.frase)]),
      no("dl", "vit-duas", "", topo.map((x) => no("div", "", "", [no("dt", "", NOMES[x.t]), no("dd", "", x.n)]))),
    ]),
  ]);
  a.dataset.moldura = de(v.moldura, ["nenhuma", "cantos", "dupla", "corte", "brilho"]);
  a.dataset.fundo = de(v.fundo, ["preto", "halo", "grade", "listras"]);
  a.style.setProperty("--cor", cor(v.cor));
  a.style.setProperty("--luz", cor(v.luz));
  a.style.setProperty("--mascara", `url("${new URL(luz, location.href).href}")`);
  return a;
}

function codigo(p) {
  const botao = no("button", "btn", "Copiar este setup");
  botao.type = "button";
  botao.onclick = () => navigator.clipboard.writeText(p.codigo).then(() => (botao.textContent = "Copiado. Cole no Hub, em Setup"), () => (botao.textContent = p.codigo));
  return no("section", "", "", [no("h2", "", "Jogue com este setup"), no("p", "pu-nota", "O código leva os ajustes, sem nada pessoal. No Hub você vê o que muda antes de usar."), botao]);
}

function denuncia(p) {
  const area = no("div", "pu-fim", "Este perfil é de um jogador, não da PLF. ");
  const abre = no("button", "", "Denunciar");
  abre.type = "button";
  abre.onclick = () => {
    const lista = no("div", "pu-motivos", "", MOTIVOS.map(([id, nome]) => {
      const b = no("button", "", nome);
      b.type = "button";
      b.onclick = async () => {
        const r = await fetch(`${API}denunciar`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ link: p.link, motivo: id }) }).catch(() => null);
        lista.replaceWith(no("p", "", r?.ok ? "Denúncia enviada. A equipe vai olhar." : "Não deu para enviar agora. Tente de novo em alguns minutos."));
      };
      return b;
    }));
    abre.replaceWith(lista);
  };
  area.append(abre);
  return area;
}

async function abrir() {
  const tela = document.getElementById("perfil");
  const vazio = (texto) => tela.replaceChildren(no("p", "pu-vazio", texto));
  const link = decodeURIComponent(location.search.slice(1).split("&")[0]).toLowerCase();
  if (!/^[a-z0-9_]{3,20}$/.test(link)) return vazio("Este link não tem um perfil.");
  const r = await fetch(`${API}ver?n=${link}`, { cache: "no-store" }).catch(() => null);
  if (!r) return vazio("Sem conexão. Tente de novo.");
  const p = (await r.json().catch(() => null))?.perfil;
  if (!r.ok || !p) return vazio(r.status === 404 ? "Este perfil não existe ou saiu do ar." : "Não deu para abrir agora. Tente de novo em alguns minutos.");
  const pecas = (p.pecas ?? []).filter((x) => NOMES[x.t]).sort((a, b) => ORDEM.indexOf(a.t) - ORDEM.indexOf(b.t));
  const topo = pecas.filter((x) => x.t === "gpu" || x.t === "cpu");
  const resto = pecas.filter((x) => !topo.includes(x));
  document.title = `${p.nome} · PLF Hub`;
  tela.replaceChildren(
    ...[
      cartaz(p, topo),
      p.fps && no("section", "", "", [no("h2", "", "FPS na última partida"), no("div", "pu-fps", "", [no("p", "", "", [no("b", "", String(p.fps.media)), no("span", "", "de média")]), no("p", "", "", [no("b", "", String(p.fps.baixo)), no("span", "", "nos piores momentos")])]), no("p", "pu-nota", "Medido pelo PLF Hub no PC do jogador.")]),
      resto.length > 0 && no("section", "", "", [no("h2", "", "O resto do setup"), no("dl", "pu-pecas", "", resto.map((x) => no("div", "", "", [no("dt", "", NOMES[x.t]), no("dd", "", x.n)])))]),
      p.codigo && codigo(p),
      denuncia(p),
    ].filter(Boolean),
  );
}
abrir();
