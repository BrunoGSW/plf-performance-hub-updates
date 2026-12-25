// Página "PLF no celular": mapa de botões, copiar comando e abas.
// Os botões vêm de celular-botoes.js, gerado junto com o arquivo que o iPhone importa.
{
  const $ = (s) => document.querySelector(s);
  const mapa = $("#mapa");
  const ordem = ["area", "comum", "forte"];

  const mostrar = (b) => {
    $("#det-nome").textContent = b.nome;
    $("#det-faz").textContent = b.faz;
    $("#det-cmd").textContent = b.cmd;
    for (const el of mapa.children) el.setAttribute("aria-pressed", String(el.dataset.id === b.id));
  };

  for (const b of window.PLF_BOTOES || []) {
    const el = document.createElement("button");
    const rotulo = document.createElement("span");
    el.type = "button";
    el.className = `pb ${b.forma} ${b.tipo || "comum"}`;
    el.dataset.id = b.id;
    el.setAttribute("aria-label", b.nome);
    rotulo.textContent = b.rotulo;
    el.append(rotulo);
    // Tamanhos em décimos de milésimo do lado maior da tela, como no app.
    Object.assign(el.style, { left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.l / 100}cqw`, height: `${b.a / 100}cqw`, zIndex: b.id === "mirar" ? 0 : 1 + ordem.indexOf(b.tipo || "comum") });
    el.addEventListener("click", () => mostrar(b));
    mapa.append(el);
  }
  const primeiro = (window.PLF_BOTOES || []).find((b) => b.id === "tiro-mira");
  if (primeiro) mostrar(primeiro);

  for (const botao of document.querySelectorAll("[data-copy-from]")) {
    botao.addEventListener("click", async () => {
      const alvo = document.getElementById(botao.dataset.copyFrom);
      try {
        await navigator.clipboard.writeText(alvo.textContent);
        botao.textContent = "Copiado";
      } catch {
        // Sem permissão para copiar: deixa o texto selecionado para copiar à mão.
        getSelection().selectAllChildren(alvo);
        botao.textContent = "Selecionado";
      }
      setTimeout(() => { botao.textContent = "Copiar"; }, 1800);
    });
  }

  const abas = [...document.querySelectorAll('[role="tab"]')];
  const abrir = (aba) => {
    for (const a of abas) {
      const sim = a === aba;
      a.setAttribute("aria-selected", String(sim));
      a.tabIndex = sim ? 0 : -1;
      document.getElementById(a.getAttribute("aria-controls")).hidden = !sim;
    }
  };
  abas.forEach((aba, i) => {
    aba.addEventListener("click", () => abrir(aba));
    aba.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const outra = abas[(i + (e.key === "ArrowRight" ? 1 : abas.length - 1)) % abas.length];
      abrir(outra);
      outra.focus();
    });
  });
  if (/Android/i.test(navigator.userAgent)) abrir($("#t-and"));
}
