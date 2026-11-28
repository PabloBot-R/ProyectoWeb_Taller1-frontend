export function abrirImpresion(): Window | null {
  const w = window.open("", "_blank", "width=900,height=700");
  if (!w) window.alert("Permite ventanas emergentes para imprimir.");
  else w.document.body.textContent = "Cargando ficha...";
  return w;
}

export function imprimirEn(w: Window | null, titulo: string, datos: unknown): void {
  if (!w) return;
  w.document.title = titulo;
  w.document.body.replaceChildren();

  const h = w.document.createElement("h1");
  h.textContent = titulo;

  const p = w.document.createElement("pre");
  p.textContent = JSON.stringify(datos, null, 2);
  p.style.cssText = "white-space: pre-wrap; font: 14px monospace";

  const b = w.document.createElement("button");
  b.textContent = "Imprimir / Guardar PDF";
  b.onclick = () => w.print();

  w.document.body.append(h, p, b);

  const s = w.document.createElement("style");
  s.textContent = "@media print{button{display:none}}";
  w.document.head.append(s);
}