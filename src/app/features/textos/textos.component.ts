import { Component, OnDestroy, OnInit, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DomSanitizer, SafeResourceUrl } from "@angular/platform-browser";
import { BibliotecaApi, Fila, Pagina, mensaje } from "../../core/services/biblioteca-api.service";
import { ConfirmService } from "../../core/services/confirm.service";
import { abrirImpresion, imprimirEn } from "../../shared/impresion";

@Component({
  selector: "app-textos",
  standalone: true,
  imports: [FormsModule],
  templateUrl: './textos.component.html',
  styleUrl: './textos.component.css',
})
export class TextosComponent implements OnInit, OnDestroy {
  private api = inject(BibliotecaApi);
  private confirm = inject(ConfirmService);
  private sanitizer = inject(DomSanitizer);

  texto = "";
  filtroArea = 0;
  estado = signal(1);
  pagina = signal(0);
  filas = signal<Fila[]>([]);
  totalElementos = signal(0);
  totalPaginas = signal(0);

  areas = signal<Fila[]>([]);
  editoriales = signal<Fila[]>([]);
  tipos = signal<Fila[]>([]);
  autores = signal<Fila[]>([]);

  aviso = signal("");
  esError = signal(false);

  modalAbierto = signal(false);
  editandoId = signal<number | null>(null);
  guardando = signal(false);
  errorModal = signal("");
  documentosActuales = new Map<number, string>();
  private tiposDelTexto: Fila[] = [];
  private archivosPdf = new Map<number, File>();

  autoresSeleccionados = signal<number[]>([]);
  tiposSeleccionados = signal<number[]>([]);

  form = {
    titulo: "",
    resumen: "",
    isbn: "",
    edicion: null as number | null,
    fechapub: "",
    coda: null as number | null,
    code: null as number | null,
  };

  visorAbierto = signal(false);
  visorTitulo = signal("");
  visorUrl = signal<SafeResourceUrl | null>(null);
  private blobUrlActual: string | null = null;

  ngOnInit(): void {
    this.api.get<any>("/textos/catalogos").subscribe({
      next: (cat) => {
        this.areas.set(cat.areas ?? []);
        this.editoriales.set(cat.editoriales ?? []);
        this.tipos.set(cat.tipos ?? []);
        this.autores.set(cat.autores ?? []);
      },
      error: (e) => this.notificar(mensaje(e), true),
    });
    this.cargar();
  }

  ngOnDestroy(): void {
    this.liberarBlob();
  }

  cargar(): void {
    this.api
      .get<Pagina>("/textos", {
        texto: this.texto,
        coda: this.filtroArea,
        estado: this.estado(),
        pagina: this.pagina(),
      })
      .subscribe({
        next: (p) => {
          this.filas.set(p.contenido);
          this.totalElementos.set(p.totalElementos);
          this.totalPaginas.set(p.totalPaginas);
        },
        error: (e) => this.notificar(mensaje(e), true),
      });
  }

  cambiarEstado(est: number): void {
    this.estado.set(est);
    this.pagina.set(0);
    this.cargar();
  }

  irPagina(p: number): void {
    this.pagina.set(p);
    this.cargar();
  }

  abrirNuevo(): void {
    this.editandoId.set(null);
    this.form = { titulo: "", resumen: "", isbn: "", edicion: null, fechapub: "", coda: null, code: null };
    this.autoresSeleccionados.set([]);
    this.tiposSeleccionados.set([]);
    this.tiposDelTexto = [];
    this.documentosActuales.clear();
    this.archivosPdf.clear();
    this.errorModal.set("");
    this.modalAbierto.set(true);
  }

  abrirEditar(t: Fila): void {
    this.errorModal.set("");
    this.archivosPdf.clear();
    this.api.get<any>(`/textos/${t["codt"]}`).subscribe({
      next: (det) => {
        this.editandoId.set(det.codt);
        this.form = {
          titulo: det.titulo ?? "",
          resumen: det.resumen ?? "",
          isbn: det.isbn ?? "",
          edicion: det.edicion ?? null,
          fechapub: det.fechapub ?? "",
          coda: det.coda ?? null,
          code: det.code ?? null,
        };
        this.autoresSeleccionados.set((det.autores ?? []).map((a: any) => a.coda));
        this.tiposDelTexto = det.tipos ?? [];
        this.tiposSeleccionados.set(this.tiposDelTexto.map(tp => tp['codtipo']));
        this.documentosActuales.clear();
        for (const tipo of this.tiposDelTexto) {
          if (tipo['docum']) this.documentosActuales.set(tipo['codtipo'], tipo['docum']);
        }
        this.modalAbierto.set(true);
      },
      error: (e) => this.notificar(mensaje(e), true),
    });
  }

  toggleAutor(coda: number): void {
    const actual = this.autoresSeleccionados();
    this.autoresSeleccionados.set(
      actual.includes(coda) ? actual.filter((x) => x !== coda) : [...actual, coda]
    );
  }

  tiposFormulario(): Fila[] {
    const activos = this.tipos();
    return [...activos, ...this.tiposDelTexto.filter(tipo =>
      !activos.some(activo => activo['codtipo'] === tipo['codtipo']))];
  }

  tiposDigitalesSeleccionados(): Fila[] {
    return this.tiposFormulario().filter(tipo =>
      tipo['sw'] === 1 && this.tiposSeleccionados().includes(tipo['codtipo']));
  }

  toggleTipo(codtipo: number): void {
    const actual = this.tiposSeleccionados();
    this.archivosPdf.delete(codtipo);
    this.tiposSeleccionados.set(
      actual.includes(codtipo) ? actual.filter((x) => x !== codtipo) : [...actual, codtipo]
    );
  }

  elegirPdf(codtipo: number, e: Event): void {
    const input = e.target as HTMLInputElement;
    const f = input.files?.[0];
    this.archivosPdf.delete(codtipo);
    if (!f) return;
    if (!f.name.toLowerCase().endsWith(".pdf")) {
      input.value = "";
      this.errorModal.set("Solo se permiten archivos .pdf");
      return;
    }
    if (f.size > 20 * 1024 * 1024) {
      input.value = "";
      this.errorModal.set("El PDF no debe superar los 20 MB");
      return;
    }
    this.errorModal.set("");
    this.archivosPdf.set(codtipo, f);
  }

  async guardar(): Promise<void> {
    if (!this.form.titulo.trim() || !this.form.coda || !this.form.code) {
      this.errorModal.set("Completa Título, Área y Editorial");
      return;
    }
    if (this.autoresSeleccionados().length === 0 || this.tiposSeleccionados().length === 0) {
      this.errorModal.set("Selecciona al menos un autor y un tipo de texto");
      return;
    }

    const sinPdf = this.tiposDigitalesSeleccionados().find(tipo =>
      !this.archivosPdf.has(tipo['codtipo']) && !this.documentosActuales.has(tipo['codtipo']));
    if (sinPdf) {
      this.errorModal.set("Adjunta un PDF para " + sinPdf['nombre']);
      return;
    }

    const id = this.editandoId();
    const ok = await this.confirm.confirmar(
      id === null ? "¿Seguro de registrar este texto?" : "¿Seguro de modificar este texto?"
    );
    if (!ok) return;

    this.guardando.set(true);
    const body = {
      ...this.form,
      titulo: this.form.titulo.trim(),
      autores: this.autoresSeleccionados(),
      tipos: this.tiposSeleccionados(),
    };

    let datos: typeof body | FormData = body;
    if (this.archivosPdf.size > 0) {
      const formulario = new FormData();
      formulario.append("texto", new Blob([JSON.stringify(body)], { type: "application/json" }));
      for (const [codtipo, pdf] of this.archivosPdf) {
        formulario.append("pdf-" + codtipo, pdf);
      }
      datos = formulario;
    }

    const req = id === null
      ? this.api.post<{ codt: number }>("/textos", datos)
      : this.api.put<{ codt: number }>("/textos/" + id, datos);

    req.subscribe({
      next: () => this.finalizarGuardado(id === null ? "Texto registrado" : "Texto actualizado"),
      error: (e) => {
        this.guardando.set(false);
        this.errorModal.set(mensaje(e));
      },
    });
  }

  private finalizarGuardado(msg: string): void {
    this.guardando.set(false);
    this.modalAbierto.set(false);
    this.notificar(msg, false);
    this.cargar();
  }

  abrirPdf(docum: string, titulo: string): void {
    this.liberarBlob();
    this.visorTitulo.set(titulo);
    this.visorUrl.set(null);
    this.visorAbierto.set(true);

    this.api.getBlob(`/textos/pdf/${docum}`).subscribe({
      next: (blob) => {
        this.blobUrlActual = URL.createObjectURL(blob);
        this.visorUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(this.blobUrlActual));
      },
      error: (e) => {
        this.visorAbierto.set(false);
        this.notificar(mensaje(e), true);
      },
    });
  }

  cerrarVisor(): void {
    this.visorAbierto.set(false);
    this.liberarBlob();
  }

  private liberarBlob(): void {
    if (this.blobUrlActual) {
      URL.revokeObjectURL(this.blobUrlActual);
      this.blobUrlActual = null;
    }
    this.visorUrl.set(null);
  }

  async darBaja(t: Fila): Promise<void> {
    const ok = await this.confirm.confirmar("¿Seguro de dar de baja este texto?", t["titulo"]);
    if (!ok) return;
    this.api.put(`/textos/${t["codt"]}/baja`).subscribe({
      next: () => {
        this.notificar("Texto dado de baja", false);
        this.cargar();
      },
      error: (e) => this.notificar(mensaje(e), true),
    });
  }

  async habilitar(t: Fila): Promise<void> {
    const ok = await this.confirm.confirmar("¿Seguro de habilitar este texto?", t["titulo"]);
    if (!ok) return;
    this.api.put(`/textos/${t["codt"]}/habilitar`).subscribe({
      next: () => {
        this.notificar("Texto habilitado", false);
        this.cargar();
      },
      error: (e) => this.notificar(mensaje(e), true),
    });
  }

  imprimir(t: Fila): void {
    const w = abrirImpresion();
    if (!w) return;
    this.api.get(`/textos/${t["codt"]}`).subscribe({
      next: (det) => imprimirEn(w, `Ficha Bibliográfica: ${t["titulo"]}`, det),
      error: () => w.close(),
    });
  }

  private notificar(msg: string, error: boolean): void {
    this.aviso.set(msg);
    this.esError.set(error);
    setTimeout(() => this.aviso.set(""), 4500);
  }
}