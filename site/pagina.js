// Peças comuns das páginas que abrem um código do Hub. Tudo o que vem de outra pessoa entra como texto.
export const FUNCOES = "https://heptlvsdaevhlwrmushk.supabase.co/functions/v1";
export const BAIXAR = "https://raw.githubusercontent.com/BrunoGSW/plf-performance-hub-updates/main/releases/PLF-Performance-Hub_0.99.1_x64-setup.exe";

export function no(tag, classe, texto, filhos = []) {
  const n = document.createElement(tag);
  if (classe) n.className = classe;
  if (texto) n.textContent = texto;
  n.append(...filhos.filter(Boolean));
  return n;
}
export const windows = () => /Windows/i.test(navigator.userAgent);

/** O código depois do `?`, ou vazio. */
export function codigo(forma) {
  try {
    const c = decodeURIComponent(location.search.slice(1).split("&")[0]).trim().toUpperCase();
    return forma.test(c) ? c : "";
  } catch {
    return "";
  }
}

/** `null` = sem resposta. */
export async function pede(caminho, corpo) {
  const r = await fetch(`${FUNCOES}/${caminho}`, corpo ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corpo) } : { cache: "no-store" }).catch(() => null);
  const dados = r && (await r.json().catch(() => null));
  return r ? { status: r.status, ...(dados ?? {}) } : null;
}
export const porque = (r, sumiu) => (!r ? "Sem conexão. Tente de novo." : r.status === 429 ? "Muita gente abrindo agora. Tente de novo em alguns minutos." : r.status >= 500 ? "Não deu para abrir agora. Tente de novo em alguns minutos." : sumiu);

/** No Windows, baixar. Fora dele, o instalador não abre: o que ajuda é levar o link para o PC. */
export function baixarOuMandar(link) {
  if (windows()) {
    const a = no("a", "btn", "Baixar o PLF Hub");
    a.href = BAIXAR;
    return a;
  }
  const b = no("button", "btn", "Mandar para o meu PC");
  b.type = "button";
  b.onclick = async () => {
    try {
      if (navigator.share) await navigator.share({ title: "PLF Hub", url: link });
      else {
        await navigator.clipboard.writeText(link);
        b.textContent = "Link copiado. Abra no PC";
      }
    } catch {
      // Fechou a lista de aplicativos: nada a fazer.
    }
  };
  return b;
}
