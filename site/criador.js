// Kit do criador: copiar os textos e tocar um vídeo de cada vez. O resto da página funciona sem isto.
document.querySelectorAll("[data-copiar]").forEach((b) => {
  const p = b.previousElementSibling;
  b.onclick = async () => {
    try {
      await navigator.clipboard.writeText(p.textContent);
      b.textContent = "Copiado";
    } catch {
      getSelection().selectAllChildren(p);
      b.textContent = "Selecionado";
    }
    setTimeout(() => (b.textContent = "Copiar"), 2200);
  };
});
const videos = [...document.querySelectorAll("video")];
videos.forEach((v) => v.addEventListener("play", () => videos.forEach((o) => o !== v && o.pause())));
