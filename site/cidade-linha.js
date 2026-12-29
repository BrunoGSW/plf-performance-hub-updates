// A linha que o dono cola no server.cfg. Quem lê é a função `cidade` (nucleo.ts); o teste do servidor confere os dois lados.
export const NOMES = {
  fps: "Mais FPS",
  equilibrado: "Equilibrado",
  bonito: "Mais bonito",
  "textura=normal": "Textura no máximo em Normal",
  "textura=alta": "Textura no máximo em Alta",
  "sem-populacao": "Sem pedestres e carros do jogo",
  "sem-grama": "Grama no mínimo",
  "sombra-leve": "Sombra leve",
  "sem-reflexo": "Reflexo no mínimo",
  "sem-distancia": "Sem distância estendida",
};
/** O "Mais FPS" já põe estes no mínimo. */
export const NO_FPS = ["sem-populacao", "sem-grama", "sombra-leve", "sem-reflexo", "sem-distancia"];

/** @param {{ jeito: string, limites: string[], ram: number, vram: number }} config */
export function linha({ jeito, limites, ram, vram }) {
  const partes = [jeito, ...limites.filter((l) => jeito !== "fps" || !NO_FPS.includes(l))];
  if (ram) partes.push(`ram=${ram}`);
  if (vram) partes.push(`vram=${vram}`);
  return partes.join(" ");
}
export const avisoLimpo = (t) => t.replace(/["\\^;]/g, "").replace(/\s+/g, " ").trim().slice(0, 120);
/** @param {{ jeito: string, limites: string[], ram: number, vram: number }} config */
export function linhas(config, aviso = "") {
  const a = avisoLimpo(aviso);
  return [`sets plf_hub "${linha(config)}"`, ...(a.length >= 2 ? [`sets plf_hub_aviso "${a}"`] : [])].join("\n");
}
