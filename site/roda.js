// "Seu PC roda?": a pessoa escolhe as peças e vê a mesma lista que o Hub monta. As regras não estão aqui: vêm prontas do
// núcleo do aplicativo, em roda.json (cargo test -p plf-core site_table). Nada do que ela escolhe sai do navegador.
const BAIXAR = "https://raw.githubusercontent.com/BrunoGSW/plf-performance-hub-updates/main/releases/PLF-Performance-Hub_0.98.0_x64-setup.exe";
const $ = (s, em = document) => em.querySelector(s);
const no = (tag, classe, texto, filhos = []) => {
  const n = document.createElement(tag);
  if (classe) n.className = classe;
  if (texto) n.textContent = texto;
  n.append(...filhos.filter(Boolean));
  return n;
};
const simples = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const slug = (t) => simples(t).replace(/ /g, "-");
const WINDOWS = /Windows/i.test(navigator.userAgent);

const LISTAS = { placa: window.PLACAS, processador: window.PROCESSADORES };
const escolha = { placa: null, processador: null, ram: 16, quer: "fps" };
let tabela = null;

/** Cada palavra digitada precisa aparecer no nome. "4060ti" acha "RTX 4060 Ti", e o desktop vem antes do notebook. */
function acha(lista, texto) {
  const junto = (t) => simples(t).replace(/ /g, "");
  const palavras = simples(texto).split(" ").filter(Boolean);
  const tudo = junto(texto);
  return lista
    .filter((p) => palavras.every((w) => simples(p.nome).includes(w)) || (tudo.length > 2 && junto(p.nome).includes(tudo)))
    .sort((a, b) => Number(/^Notebook/.test(a.nome)) - Number(/^Notebook/.test(b.nome)))
    .slice(0, 40);
}

function campo(qual) {
  const caixa = $(`[data-campo="${qual}"]`), input = $("input", caixa), ul = $("ul", caixa);
  let achados = [], em = -1;
  const fecha = () => {
    ul.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
  };
  const marca = (i) => {
    em = achados.length ? (i + achados.length) % achados.length : -1;
    [...ul.children].forEach((li, k) => li.setAttribute("aria-selected", String(k === em)));
    if (em >= 0) {
      ul.children[em].scrollIntoView({ block: "nearest" });
      input.setAttribute("aria-activedescendant", ul.children[em].id);
    }
  };
  const usa = (p) => {
    escolha[qual] = p;
    input.value = p.nome;
    caixa.classList.add("is-ok");
    fecha();
    mostra();
  };
  const abre = () => {
    achados = acha(LISTAS[qual], escolha[qual]?.nome === input.value ? "" : input.value);
    ul.replaceChildren(
      ...(achados.length
        ? achados.map((p, i) => {
            const li = no("li", "", p.nome);
            li.id = `${ul.id}-${i}`;
            li.role = "option";
            li.onpointerdown = (e) => e.preventDefault();
            li.onclick = () => usa(p);
            return li;
          })
        : [no("li", "is-nada", "Não achei. Tente só o número, como 4060 ou 5600.")]),
    );
    ul.hidden = false;
    input.setAttribute("aria-expanded", "true");
    marca(input.value && achados.length ? 0 : -1);
  };
  input.onfocus = () => {
    input.select();
    abre();
  };
  input.oninput = () => {
    caixa.classList.remove("is-ok");
    escolha[qual] = null;
    abre();
  };
  input.onblur = () => {
    // Nome certo digitado inteiro vale como escolha; o resto espera a pessoa tocar na lista.
    const certo = !escolha[qual] && LISTAS[qual].find((p) => simples(p.nome) === simples(input.value));
    if (certo) usa(certo);
    fecha();
  };
  input.onkeydown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (ul.hidden) abre();
      else marca(em + (e.key === "ArrowDown" ? 1 : -1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (!ul.hidden && achados[Math.max(em, 0)]) usa(achados[Math.max(em, 0)]);
    } else if (e.key === "Escape") fecha();
  };
  return usa;
}

/** O que o FiveM pede, pelo suporte oficial: no mínimo 8 GB de RAM e placa de 1 GB; o recomendado é 16 GB, placa de 2 GB. */
function veredito({ placa, processador, ram }) {
  if (ram < 8) return ["aviso", "Vai sofrer", "O FiveM pede 8 GB de RAM no mínimo. Com 4 GB ele pode nem abrir direito."];
  if (placa.n === 0) return ["ok", "Roda, no leve", "Sem placa dedicada, o vídeo divide a RAM com o resto do PC. A config abaixo tira tudo o que pesa."];
  if (ram >= 16 && placa.n >= 2 && processador.n >= 4) return ["ok", "Roda", "O seu PC atende o que o FiveM recomenda."];
  return ["ok", "Roda", ram < 16 ? "Passa do mínimo do FiveM. O recomendado é 16 GB de RAM: servidor cheio usa bastante." : "Passa do mínimo do FiveM."];
}

const nomeDoPc = () => `${escolha.placa.nome}, ${escolha.processador.nome}, ${escolha.ram === 32 ? "32 GB ou mais" : `${escolha.ram} GB`} de RAM`;
const endereco = () => `https://hub.plfpvp.com.br/roda?g=${slug(escolha.placa.nome)}&c=${slug(escolha.processador.nome)}&r=${escolha.ram}&q=${escolha.quer}`;

async function copiar(botao, texto, feito) {
  const antes = botao.textContent;
  try {
    await navigator.clipboard.writeText(texto);
    botao.textContent = feito;
  } catch {
    botao.textContent = "O navegador não deixou copiar";
  }
  setTimeout(() => (botao.textContent = antes), 2200);
}

function mostra() {
  const sai = $("[data-sai]");
  if (!escolha.placa || !escolha.processador || !tabela) return;
  const { placa, processador, ram } = escolha;
  const caso = tabela.casos[placa.n === 0 ? "integrado" : `${placa.n}|${Math.min(ram, 16)}|${processador.n <= 4 ? 1 : 0}`];
  const aim = tabela.objetivos.findIndex((o) => o.id === escolha.quer);
  const valores = tabela.listas[caso.listas[aim]];
  const [tom, titulo, linha] = veredito(escolha);
  const h2 = no("h2", "", titulo);
  h2.dataset.tom = tom;
  const linhas = tabela.linhas.map((l, i) => ({ ...l, valor: valores[i] }));

  const abertas = new Set([...sai.querySelectorAll("details[open]")].map((d) => d.dataset.id));
  const secoes = [...new Set(linhas.map((l) => l.secao))].map((s) =>
    no("section", "", "", [
      no("h3", "", s),
      ...linhas.filter((l) => l.secao === s).map((l) => {
        const d = no("details", "", "", [no("summary", "", "", [no("span", "", l.nome, [l.peso === "heavy" && no("i", "", "pesa muito")]), no("b", "", l.valor)]), no("p", "", l.motivo)]);
        d.dataset.id = l.id;
        d.open = abertas.has(l.id);
        return d;
      }),
    ]),
  );
  const quer = no("div", "rd-quer", "", tabela.objetivos.map((o) => {
    const b = no("button", "", o.nome);
    b.type = "button";
    b.dataset.quer = o.id;
    b.setAttribute("aria-pressed", String(o.id === escolha.quer));
    b.onclick = () => {
      escolha.quer = o.id;
      mostra();
      $(`[data-quer="${o.id}"]`)?.focus({ preventScroll: true });
    };
    return b;
  }));
  quer.setAttribute("role", "group");
  quer.setAttribute("aria-label", "O que você quer");

  const texto = no("button", "btn btn-line", "Copiar a lista");
  texto.type = "button";
  texto.onclick = () => copiar(texto, [`Config do GTA: ${tabela.objetivos[aim].nome}`, nomeDoPc(), "", ...linhas.map((l) => `${l.nome}: ${l.valor}`), "", endereco()].join("\n"), "Lista copiada");
  const link = no("button", "btn btn-line", "Copiar o link");
  link.type = "button";
  link.onclick = () => copiar(link, endereco(), "Link copiado");

  sai.replaceChildren(...[
    h2,
    no("p", "rd-diz", linha),
    placa.n > 0 && no("p", "rd-diz", caso.motivos.join(" ")),
    quer,
    no("p", "rd-linha", tabela.objetivos[aim].linha),
    no("div", "rd-lista", "", secoes),
    no("div", "rd-faz", "", [texto, link]),
  ].filter(Boolean));
  $("[data-hub]").hidden = false;
  try {
    history.replaceState(null, "", endereco().replace("https://hub.plfpvp.com.br/roda", location.pathname));
  } catch {
    // Aberto fora do site: o endereço fica como está.
  }
}

async function comeca() {
  // No celular o instalador não abre: o botão leva para conhecer o Hub.
  if (WINDOWS) Object.assign($("[data-baixar]"), { href: BAIXAR, textContent: "Baixar o Hub grátis" });
  const usa = { placa: campo("placa"), processador: campo("processador") };
  for (const r of document.querySelectorAll('[name="ram"]')) r.onchange = () => {
    escolha.ram = Number(r.value);
    mostra();
  };
  $("[data-pc]").onsubmit = (e) => e.preventDefault();
  try {
    tabela = await (await fetch("roda.json")).json();
  } catch {
    $("[data-sai]").replaceChildren(no("p", "rd-espera", "Sem conexão. Recarregue a página."));
    return;
  }
  // Link de um amigo: já abre com o PC dele.
  const q = new URLSearchParams(location.search);
  const ram = document.querySelector(`[name="ram"][value="${Number(q.get("r"))}"]`);
  if (ram) {
    ram.checked = true;
    escolha.ram = Number(ram.value);
  }
  if (tabela.objetivos.some((o) => o.id === q.get("q"))) escolha.quer = q.get("q");
  for (const [qual, chave] of [["placa", "g"], ["processador", "c"]]) {
    const p = LISTAS[qual].find((x) => slug(x.nome) === q.get(chave));
    if (p) usa[qual](p);
  }
  mostra();
}
comeca();
