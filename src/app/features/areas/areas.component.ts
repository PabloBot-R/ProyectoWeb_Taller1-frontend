import { Component, OnInit, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { BibliotecaApi, Fila, Pagina, mensaje } from "../../core/services/biblioteca-api.service";
import { ConfirmService } from "../../core/services/confirm.service";
import { abrirImpresion, imprimirEn } from "../../shared/impresion";

@Component({
  selector: "app-areas",
  standalone: true,
  imports: [FormsModule],
  templateUrl: './areas.component.html',
})
export class AreasComponent implements OnInit {
  private api = inject(BibliotecaApi);
  private confirm = inject(ConfirmService);

  texto = "";
  estado = signal(1);
  pagina = signal(0);
  filas = signal<Fila[]>([]);
  totalElementos = signal(0);
  totalPaginas = signal(0);

  aviso = signal("");
  esError = signal(false);

  modalAbierto = signal(false);
  editandoId = signal<number | null>(null);
  formNombre = "";
  formNivel = 1;
  guardando = signal(false);
  errorModal = signal("");

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.api
      .get<Pagina>("/areas", {
        texto: this.texto,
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
    this.formNombre = "";
    this.formNivel = 1;
    this.errorModal.set("");
    this.modalAbierto.set(true);
  }

  abrirEditar(a: Fila): void {
    this.editandoId.set(a["coda"]);
    this.formNombre = a["nombre"] ?? "";
    this.formNivel = a["nivel"] ?? 1;
    this.errorModal.set("");
    this.modalAbierto.set(true);
  }

  async guardar(): Promise<void> {
    if (!this.formNombre.trim()) {
      this.errorModal.set("El nombre es obligatorio");
      return;
    }
    const id = this.editandoId();
    const ok = await this.confirm.confirmar(
      id === null ? "¿Seguro de registrar esta área?" : "¿Seguro de modificar esta área?"
    );
    if (!ok) return;

    this.guardando.set(true);
    const body = { nombre: this.formNombre.trim(), nivel: this.formNivel };
    const req = id === null ? this.api.post("/areas", body) : this.api.put(`/areas/${id}`, body);

    req.subscribe({
      next: () => {
        this.guardando.set(false);
        this.modalAbierto.set(false);
        this.notificar(id === null ? "Área registrada" : "Área actualizada", false);
        this.cargar();
      },
      error: (e) => {
        this.guardando.set(false);
        this.errorModal.set(mensaje(e));
      },
    });
  }

  async darBaja(a: Fila): Promise<void> {
    const ok = await this.confirm.confirmar("¿Seguro de dar de baja esta área?", a["nombre"]);
    if (!ok) return;
    this.api.put(`/areas/${a["coda"]}/baja`).subscribe({
      next: () => {
        this.notificar("Área dada de baja", false);
        this.cargar();
      },
      error: (e) => this.notificar(mensaje(e), true),
    });
  }

  async habilitar(a: Fila): Promise<void> {
    const ok = await this.confirm.confirmar("¿Seguro de habilitar esta área?", a["nombre"]);
    if (!ok) return;
    this.api.put(`/areas/${a["coda"]}/habilitar`).subscribe({
      next: () => {
        this.notificar("Área habilitada", false);
        this.cargar();
      },
      error: (e) => this.notificar(mensaje(e), true),
    });
  }

  imprimir(a: Fila): void {
    const w = abrirImpresion();
    imprimirEn(w, `Ficha de Área: ${a["nombre"]}`, a);
  }

  private notificar(msg: string, error: boolean): void {
    this.aviso.set(msg);
    this.esError.set(error);
    setTimeout(() => this.aviso.set(""), 4000);
  }
}