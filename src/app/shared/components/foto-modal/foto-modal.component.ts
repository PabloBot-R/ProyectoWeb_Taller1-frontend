import { Component, inject, input, output, signal, OnDestroy } from "@angular/core";
import { PerfilService } from "../../../core/services/perfil.service";
import { mensaje } from "../../../core/services/biblioteca-api.service";

@Component({
  selector: "app-foto-modal",
  standalone: true,
  templateUrl: './foto-modal.component.html',
})
export class FotoModalComponent implements OnDestroy {
  actual = input("usuario.png");
  cerrar = output<void>();
  guardado = output<void>();

  private api = inject(PerfilService);
  archivo: File | null = null;
  vista = signal("");
  error = signal("");
  ocupado = signal(false);

  elegir(e: Event) {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (!f) return;
    this.error.set("");
    this.archivo = null;
    if (!["image/jpeg", "image/png"].includes(f.type) || f.size > 2 * 1024 * 1024) {
      this.error.set("Usa JPG/PNG de hasta 2 MB");
      return;
    }
    URL.revokeObjectURL(this.vista());
    this.archivo = f;
    this.vista.set(URL.createObjectURL(f));
  }

  guardar() {
    if (!this.archivo || this.ocupado()) return;
    this.ocupado.set(true);
    this.api.subirFoto(this.archivo).subscribe({
      next: () => {
        this.ocupado.set(false);
        this.guardado.emit();
      },
      error: (e) => {
        this.ocupado.set(false);
        this.error.set(mensaje(e));
      },
    });
  }

  ngOnDestroy() {
    URL.revokeObjectURL(this.vista());
  }
}