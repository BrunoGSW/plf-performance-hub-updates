// Página /aviso: versão, link e código (SHA-256) do instalador publicado, e os botões de copiar.
const REPO = "https://raw.githubusercontent.com/BrunoGSW/plf-performance-hub-updates/main/";
const $$ = (s) => [...document.querySelectorAll(s)];

(async () => {
  const alvo = document.querySelector("[data-sha]");
  try {
    const r = await fetch(REPO + "releases/sha256.json", { cache: "no-store" });
    const d = await r.json();
    if (!r.ok || !/^[0-9a-f]{64}$/i.test(d.sha256) || !/^[\d.]+$/.test(d.version)) throw 0;
    alvo.textContent = d.sha256.toUpperCase();
    document.querySelector('[data-copia="sha"]').hidden = false;
    for (const el of $$("[data-version]")) el.textContent = d.version;
  } catch {
    alvo.textContent = "Não deu para carregar agora. Atualize a página ou peça o código no Discord.";
  }
})();

for (const b of $$("[data-copia]")) b.addEventListener("click", async () => {
  const el = document.getElementById(b.dataset.copia);
  try { await navigator.clipboard.writeText(el.textContent); b.textContent = "Copiado"; }
  catch { getSelection().selectAllChildren(el); b.textContent = "Aperte Ctrl+C"; }
  setTimeout(() => { b.textContent = "Copiar"; }, 1800);
});
