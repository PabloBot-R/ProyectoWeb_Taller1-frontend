import { Component, OnInit, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { BibliotecaApi, Fila, Pagina, mensaje } from "../../core/services/biblioteca-api.service";
import { ConfirmService } from "../../core/services/confirm.service";
import { abrirImpresion, imprimirEn } from "../../shared/impresion";

@Component({
  selector: "app-ejemplares",
  standalone: true,
  imports: [FormsModule],
  templateUrl: './ejemplares.component.html',
})
export class EjemplaresComponent implements OnInit {
  private api = inject(BibliotecaApi);
  private confirm = inject(ConfirmService);

  texto = "";
  estado = signal(1);
  pagina = signal(0);
  filas = signal<Fila[]>([]);
  totalElementos = signal(0);
  totalPaginas = signal(0);
  textosActivos = signal<Fila[]>([]);

  aviso = signal("");
  esError = signal(false);

  modalAbierto = signal(false);
  formCodt: number | null = null;
  formCodinv: number | null = null;
  editando: number | null = null;
  guardando = signal(false);
  errorModal = signal("");

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.api
      .get<Pagina>("/ejemplares", {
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
    this.formCodt = null;
    this.formCodinv = null;
    this.editando = null;
    this.errorModal.set("");
    this.api.get<Fila[]>("/textos/activos").subscribe({
      next: (lista) => {
        this.textosActivos.set(lista);
        this.modalAbierto.set(true);
      },
      error: (e) => this.notificar(mensaje(e), true),
    });
  }

  abrirEditar(ej: Fila): void {
    this.editando = ej['codinv'];
    this.formCodinv = ej['codinv'];
    this.formCodt = ej['codt'];
    this.textosActivos.set([{ codt: ej['codt'], titulo: ej['titulo'], editorial: '' }]);
    this.errorModal.set("");
    this.modalAbierto.set(true);
  }

  async guardar(): Promise<void> {
    if (this.guardando()) return;
    if (!Number.isInteger(this.formCodinv) || this.formCodinv! < 1 || this.formCodinv! > 2147483647) {
      this.errorModal.set("Ingrese un número de inventario entero entre 1 y 2147483647");
      return;
    }
    if (!this.formCodt) {
      this.errorModal.set("Selecciona un texto");
      return;
    }
    const ok = await this.confirm.confirmar(`¿Guardar el ejemplar con número de inventario ${this.formCodinv}?`);
    if (!ok) return;

    this.guardando.set(true);
    const solicitud = this.editando === null
      ? this.api.post("/ejemplares", { codt: this.formCodt, codinv: this.formCodinv })
      : this.api.put(`/ejemplares/${this.editando}`, { codinv: this.formCodinv });
    solicitud.subscribe({
      next: () => {
        this.guardando.set(false);
        this.modalAbierto.set(false);
        this.notificar("Ejemplar guardado", false);
        this.cargar();
      },
      error: (e) => {
        this.guardando.set(false);
        this.errorModal.set(mensaje(e));
      },
    });
  }

  async darBaja(ej: Fila): Promise<void> {
    const ok = await this.confirm.confirmar(`¿Dar de baja el ejemplar #${ej["codinv"]}?`, ej["titulo"]);
    if (!ok) return;
    this.api.put(`/ejemplares/${ej["codinv"]}/baja`).subscribe({
      next: () => {
        this.notificar("Ejemplar dado de baja", false);
        this.cargar();
      },
      error: (e) => this.notificar(mensaje(e), true),
    });
  }

  async habilitar(ej: Fila): Promise<void> {
    const ok = await this.confirm.confirmar(`¿Habilitar el ejemplar #${ej["codinv"]}?`, ej["titulo"]);
    if (!ok) return;
    this.api.put(`/ejemplares/${ej["codinv"]}/habilitar`).subscribe({
      next: () => {
        this.notificar("Ejemplar habilitado", false);
        this.cargar();
      },
      error: (e) => this.notificar(mensaje(e), true),
    });
  }

  imprimir(ej: Fila): void {
    const w = abrirImpresion();
    imprimirEn(w, `Etiqueta Inventario #${ej["codinv"]}`, ej);
  }

  private notificar(msg: string, error: boolean): void {
    this.aviso.set(msg);
    this.esError.set(error);
    setTimeout(() => this.aviso.set(""), 4000);
  }
}